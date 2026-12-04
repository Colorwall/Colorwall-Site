import { getSessionsRedis } from "@/lib/redis";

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

// stored mongodb document uses bson Date on lastSeenAt so ttl auto-expires old recordings after 7 days
interface StoredSessionDoc extends Omit<SessionDetail, "startedAt" | "lastSeenAt"> {
    startedAt: Date;
    lastSeenAt: Date;
}

const MAX_EVENTS_PER_SESSION = 2500;
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const REDIS_SESSIONS_LIST = "sessions:recent_list";
const redisDetailKey = (id: string) => `sessions:detail:${id}`;

// in-memory fallback when running offline without MONGODB_URI
const localSessions = new Map<string, SessionDetail>();
let ttlIndexEnsured = false;

async function withSessionsCollection<T>(
    fn: (col: import("mongodb").Collection<StoredSessionDoc>) => Promise<T>
): Promise<T | null> {
    if (!process.env.MONGODB_URI) return null;
    const { MongoClient } = await import("mongodb");
    const client = new MongoClient(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 2500,
        connectTimeoutMS: 2500,
    });
    try {
        await client.connect();
        const col = client.db("ColorWall").collection<StoredSessionDoc>("sessions");
        if (!ttlIndexEnsured) {
            await col
                .createIndex({ lastSeenAt: 1 }, { expireAfterSeconds: SESSION_TTL_SECONDS })
                .catch(() => {});
            ttlIndexEnsured = true;
        }
        return await fn(col);
    } finally {
        await client.close().catch(() => {});
    }
}

function serializeDoc(doc: StoredSessionDoc): SessionDetail {
    return {
        ...doc,
        startedAt: doc.startedAt instanceof Date ? doc.startedAt.toISOString() : String(doc.startedAt),
        lastSeenAt: doc.lastSeenAt instanceof Date ? doc.lastSeenAt.toISOString() : String(doc.lastSeenAt),
    };
}

// append quantized mouse/click/scroll/nav events to ColorWall.sessions and invalidate isolated sessions redis
export async function appendSessionEvents(input: {
    sessionId: string;
    country: string;
    viewport: { w: number; h: number };
    events: QuantizedEvent[];
}): Promise<void> {
    const nowDate = new Date();
    const nowIso = nowDate.toISOString();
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
                        lastSeenAt: nowDate,
                    },
                    $setOnInsert: {
                        sessionId: input.sessionId,
                        startedAt: nowDate,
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
            existing.lastSeenAt = nowIso;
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
                startedAt: nowIso,
                lastSeenAt: nowIso,
                events: input.events.slice(-MAX_EVENTS_PER_SESSION),
            });
        }
    }

    const redis = await getSessionsRedis();
    if (redis) {
        try {
            await redis.del(REDIS_SESSIONS_LIST, redisDetailKey(input.sessionId));
        } catch {
            // non-fatal cache invalidation
        }
    }
}

// fetch recent session summaries without heavy event arrays (isolated sessions redis cached 15s)
export async function listRecentSessions(limit = 40): Promise<SessionSummary[]> {
    const redis = await getSessionsRedis();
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
            const summaries: SessionSummary[] = docs.map((d) => ({
                sessionId: d.sessionId,
                country: d.country,
                viewport: d.viewport,
                routes: d.routes,
                eventCount: d.eventCount,
                clickCount: d.clickCount,
                durationMs: d.durationMs,
                startedAt: d.startedAt instanceof Date ? d.startedAt.toISOString() : String(d.startedAt),
                lastSeenAt: d.lastSeenAt instanceof Date ? d.lastSeenAt.toISOString() : String(d.lastSeenAt),
            }));
            if (redis) {
                await redis.set(REDIS_SESSIONS_LIST, JSON.stringify(summaries), "EX", 15).catch(() => {});
            }
            return summaries;
        }
    } catch (err) {
        console.warn("mongodb listRecentSessions fallback:", (err as Error).message);
    }

    return Array.from(localSessions.values())
        .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))
        .slice(0, limit)
        .map(({ events: _ignored, ...summary }) => summary);
}

// fetch full quantized event timeline for a single session (isolated sessions redis cached 60s)
export async function getSessionDetail(sessionId: string): Promise<SessionDetail | null> {
    if (!sessionId) return null;

    const redis = await getSessionsRedis();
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
            const serialized = serializeDoc(doc);
            if (redis) {
                await redis.set(redisDetailKey(sessionId), JSON.stringify(serialized), "EX", 60).catch(() => {});
            }
            return serialized;
        }
    } catch (err) {
        console.warn("mongodb getSessionDetail fallback:", (err as Error).message);
    }

    return localSessions.get(sessionId) || null;
}
