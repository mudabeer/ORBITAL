import 'dotenv/config';
import { createClient } from 'redis';

const redisUrl = process.env.REDIS_URL;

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

/** Connect once; concurrent callers share the same connection attempt. */
let connectPromise: Promise<void> | undefined;

export async function connectRedis(): Promise<void> {
    if (redis.isReady) return;
    if (!redis.isOpen) {
        connectPromise ??= redis.connect().then(() => undefined).finally(() => {
            connectPromise = undefined;
        });
        await connectPromise;
    }
}

export default redis;
