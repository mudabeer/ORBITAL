import redis, { connectRedis } from './redis.ts'

export async function getCache<T>(key: string): Promise<T | null> {
  await connectRedis()
  const data = await redis.get(key)
  if (!data) return null
  return JSON.parse(data) as T
}

export async function setCache<T>(
  key: string,
  value: T,
  ttlSeconds: number,
): Promise<void> {
  await connectRedis()
  await redis.set(key, JSON.stringify(value), {
    EX: ttlSeconds,
  })
}

export async function deleteCache(key: string): Promise<void> {
  await connectRedis()
  await redis.del(key)
}

