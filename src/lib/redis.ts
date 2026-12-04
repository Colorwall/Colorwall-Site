import Redis from "ioredis";

declare global {
    // eslint-disable-next-line no-var
    var __cwRedis: Redis | undefined;
    // eslint-disable-next-line no-var
    var __cwSessionsRedis: Redis | undefined;
}

function createRedisClient(url: string, label: string): Redis {
    const isTls = url.startsWith("rediss://");
    const client = new Redis(url, {
        tls: isTls ? {} : undefined,
        connectTimeout: 2500,
        commandTimeout: 2000,
        maxRetriesPerRequest: 1,
        lazyConnect: true,
    });

    client.on("error", (err) => {
        console.warn(`${label} redis warning:`, err.message);
    });

    return client;
}

async function ensureConnected(client: Redis): Promise<Redis | null> {
    if (client.status === "wait") {
        try {
            await client.connect();
        } catch {
            return null;
        }
    }
    return client;
}

// primary upstash redis singleton dedicated to creator handles and auth rate limits
export async function getRedis(): Promise<Redis | null> {
    const url = process.env.REDIS_URL;
    if (!url) return null;

    if (!globalThis.__cwRedis) {
        globalThis.__cwRedis = createRedisClient(url, "creators");
    }
    return ensureConnected(globalThis.__cwRedis);
}

// isolated upstash redis singleton for session recordings so telemetry never impacts creator handle quota
export async function getSessionsRedis(): Promise<Redis | null> {
    const url = process.env.SESSIONS_REDIS_URL;
    if (!url) return null;

    if (!globalThis.__cwSessionsRedis) {
        globalThis.__cwSessionsRedis = createRedisClient(url, "sessions");
    }
    return ensureConnected(globalThis.__cwSessionsRedis);
}

// simple fixed-window ip rate limiter backed by upstash redis
export async function checkRateLimit(
    key: string,
    maxRequests: number,
    windowSeconds: number,
    useSessionsRedis = false
): Promise<boolean> {
    const redis = useSessionsRedis ? await getSessionsRedis() : await getRedis();
    if (!redis) return true;

    try {
        const count = await redis.incr(key);
        if (count === 1) {
            await redis.expire(key, windowSeconds);
        }
        return count <= maxRequests;
    } catch {
        return true;
    }
}

// permanent lifetime counter check (no ttl) used to cap handle claims per ip forever
export async function getLifetimeCount(key: string): Promise<number> {
    const redis = await getRedis();
    if (!redis) return 0;

    try {
        const val = await redis.get(key);
        return val ? parseInt(val, 10) || 0 : 0;
    } catch {
        return 0;
    }
}

export async function incrementLifetimeCount(key: string): Promise<void> {
    const redis = await getRedis();
    if (!redis) return;

    try {
        await redis.incr(key);
    } catch {
        // non-fatal redis counter error
    }
}
