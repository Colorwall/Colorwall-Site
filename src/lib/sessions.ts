import { getRedis } from "@/lib/redis";

// compact quantized event tuple: [dt_ms, x_permille, y_permille, event_type, route]
export type SessionEventType = "m" | "c" | "s" | "n";
export type QuantizedEvent = [number, number, number, SessionEventType, string];

export interface SessionSummary {
    sessionId: string;
    country: string;
    viewport: { w: number; h: number };
    routes: string[];
    eventCount: number;
    clickCount: number;
    durationMs: number;
    startedAt: string;
    lastSeenAt: string;
}

export interface SessionDetail extends SessionSummary {
    events: QuantizedEvent[];
}

const MAX_EVENTS_PER_SESSION = 2500;
const REDIS_SESSIONS_LIST = "sessions:recent_list";
const redisDetailKey = (id: string) => `sessions:detail:${id}`;

// in-memory fallback when running offline without MONGODB_URI
const localSessions = new Map<string, SessionDetail>();

async function withSessionsCollection<T>(
    fn: (col: import("mongodb").Collection<SessionDetail>) => Promise<T>
): Promise<T | null> {
    if (!process.env.MONGODB_URI) return null;
    const { MongoClient } = await import("mongodb");
    const client = new MongoClient(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 2500,
        connectTimeoutMS: 2500,
    });
    try {
        await client.connect();
        const col = client.db("ColorWall").collection<SessionDetail>("sessions");
        return await fn(col);
    } finally {
        await client.close().catch(() => {});
    }
}

// append quantized mouse/click/scroll/nav events to ColorWall.sessions and invalidate redis cache
export async function appendSessionEvents(input: {
    sessionId: string;
    country: string;
    viewport: { w: number; h: number };
    events: QuantizedEvent[];
}): Promise<void> {
    const now = new Date().toISOString();
    const routesSet = new Set<string>();
    let clicks = 0;
    let totalDt = 0;

    for (const ev of input.events) {
        if (ev[4]) routesSet.add(ev[4]);
        if (ev[3] === "c") clicks += 1;
        totalDt += Math.max(0, Math.min(60000, ev[0]));
    }
    const routes = Array.from(routesSet);

    let saved = false;
    try {
        const res = await withSessionsCollection(async (col) => {
            await col.updateOne(
                { sessionId: input.sessionId },
                {
                    $set: {
                        country: input.country,
                        viewport: input.viewport,
                        lastSeenAt: now,
                    },
                    $setOnInsert: {
                        sessionId: input.sessionId,
                        startedAt: now,
                    },
                    $inc: {
                        eventCount: input.events.length,
                        clickCount: clicks,
                        durationMs: totalDt,
                    },
                    ...(routes.length > 0 ? { $addToSet: { routes: { $each: routes } } } : {}),
                    $push: {
                        events: {
                            $each: input.events,
                            $slice: -MAX_EVENTS_PER_SESSION,
                        },
                    },
                },
                { upsert: true }
            );
            return true;
        });
        if (res) saved = true;
    } catch (err) {
        console.warn("mongodb appendSessionEvents fallback:", (err as Error).message);
    }

    if (!saved) {
        const existing = localSessions.get(input.sessionId);
        if (existing) {
            existing.events = [...existing.events, ...input.events].slice(-MAX_EVENTS_PER_SESSION);
            existing.eventCount += input.events.length;
            existing.clickCount += clicks;
            existing.durationMs += totalDt;
            existing.lastSeenAt = now;
            existing.routes = Array.from(new Set([...existing.routes, ...routes]));
        } else {
            localSessions.set(input.sessionId, {
                sessionId: input.sessionId,
                country: input.country,
                viewport: input.viewport,
                routes,
                eventCount: input.events.length,
                clickCount: clicks,
                durationMs: totalDt,
                startedAt: now,
                lastSeenAt: now,
                events: input.events.slice(-MAX_EVENTS_PER_SESSION),
            });
        }
    }

    const redis = await getRedis();
    if (redis) {
        try {
            await redis.del(REDIS_SESSIONS_LIST, redisDetailKey(input.sessionId));
        } catch {
            // non-fatal cache invalidation
        }
    }
}

// fetch recent session summaries without heavy event arrays (redis cached for 15s)
export async function listRecentSessions(limit = 40): Promise<SessionSummary[]> {
    const redis = await getRedis();
    if (redis) {
        try {
            const cached = await redis.get(REDIS_SESSIONS_LIST);
            if (cached) return JSON.parse(cached) as SessionSummary[];
        } catch {
            // fallback to mongodb
        }
    }

    try {
        const docs = await withSessionsCollection(async (col) => {
            return col
                .find({}, { projection: { events: 0, _id: 0 } })
                .sort({ lastSeenAt: -1 })
                .limit(limit)
                .toArray();
        });

        if (docs) {
            if (redis) {
                await redis.set(REDIS_SESSIONS_LIST, JSON.stringify(docs), "EX", 15).catch(() => {});
            }
            return docs;
        }
    } catch (err) {
        console.warn("mongodb listRecentSessions fallback:", (err as Error).message);
    }

    return Array.from(localSessions.values())
        .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))
        .slice(0, limit)
        .map(({ events: _ignored, ...summary }) => summary);
}

// fetch full quantized event timeline for a single session (redis cached for 60s)
export async function getSessionDetail(sessionId: string): Promise<SessionDetail | null> {
    if (!sessionId) return null;

    const redis = await getRedis();
    if (redis) {
        try {
            const cached = await redis.get(redisDetailKey(sessionId));
            if (cached) return JSON.parse(cached) as SessionDetail;
        } catch {
            // fallback to mongodb
        }
    }

    try {
        const doc = await withSessionsCollection(async (col) => {
            return col.findOne({ sessionId }, { projection: { _id: 0 } });
        });

        if (doc) {
            if (redis) {
                await redis.set(redisDetailKey(sessionId), JSON.stringify(doc), "EX", 60).catch(() => {});
            }
            return doc;
        }
    } catch (err) {
        console.warn("mongodb getSessionDetail fallback:", (err as Error).message);
    }

    return localSessions.get(sessionId) || null;
}
