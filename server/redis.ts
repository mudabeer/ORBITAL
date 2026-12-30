import { createClient } from 'redis';

const redisUrl = process.env.REDIS_URL?.trim();

if (!redisUrl && process.env.NODE_ENV === 'production') {
    console.warn('REDIS_URL is not set in production; Redis caching will be unavailable.');
}

const redis = createClient({
    ...(redisUrl ? { url: redisUrl } : {}),
});

redis.on("error", (error) => {
    console.error("Redis connection error:", error);
});

redis.on("connect", () => {
    console.log("Connecting to Redis Cloud...");
});

redis.on("ready", () => {
    console.log("Redis is ready");
});

/** Connect once; concurrent callers share the same in-flight connection attempt. */
let connectPromise: Promise<void> | undefined;

export async function connectRedis(): Promise<void> {
    if (redis.isReady) return;
    if (connectPromise) {
        await connectPromise;
        return;
    }
    if (!redis.isOpen) {
        connectPromise = redis.connect()
            .then(() => undefined)
            .finally(() => {
                connectPromise = undefined;
            });
        await connectPromise;
        return;
    }
    // Client is open and reconnecting; wait briefly for ready state or throw cleanly
    throw new Error("Redis client is currently reconnecting.");
}

export default redis;
