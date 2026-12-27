import dotenv from "dotenv";
dotenv.config();
import express, { type Request, type Response } from 'express'
import { fileURLToPath } from 'node:url'
import {
  CelesTrakCache,
  InvalidGroupError,
  UpstreamFetchError,
} from './celestrakCache.ts'
import redis, { connectRedis } from './redis.ts'

export function createApp(cache: CelesTrakCache = new CelesTrakCache()) {
  const app = express()

  const allowedOrigins = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  app.use('/api', (req, res, next) => {
    const origin = req.get('Origin')
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Vary', 'Origin')
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers', 'Accept, Content-Type')
    }

    if (req.method === 'OPTIONS') {
      res.sendStatus(origin && allowedOrigins.includes(origin) ? 204 : 403)
      return
    }

    next()
  })

  app.get('/api/health', async (_req: Request, res: Response) => {
    try {
      await connectRedis()
      await redis.ping()
      res.json({ ok: true, redis: 'ok' })
    } catch {
      res.status(503).json({ ok: false, redis: 'unavailable' })
    }
  })

  app.get('/api/satellites', async (req: Request, res: Response) => {
    const groupParam = req.query.group

    if (groupParam !== undefined) {
      if (typeof groupParam !== 'string' || groupParam.trim() === '') {
        res.status(400).json({
          error: 'Query parameter "group" must be a non-empty string.',
        })
        return
      }

      try {
        const result = await cache.getGroup(groupParam.trim())
        res.json(result)
      } catch (error) {
        if (error instanceof InvalidGroupError) {
          res.status(400).json({ error: error.message })
          return
        }
        if (error instanceof UpstreamFetchError) {
          res.status(502).json({ error: error.message })
          return
        }
        res.status(500).json({ error: 'Unexpected server error.' })
      }
      return
    }

    try {
      const result = await cache.getAllGroups()
      res.json(result)
    } catch (error) {
      if (error instanceof UpstreamFetchError) {
        res.status(502).json({ error: error.message })
        return
      }
      res.status(500).json({ error: 'Unexpected server error.' })
    }
  })

  return app
}



const isMainModule =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url) === process.argv[1]

if (isMainModule) {
  const port = Number(process.env.PORT ?? 3001)
  const app = createApp()

  app.listen(port, () => {
    console.log(`ORBITAL CelesTrak proxy listening on http://localhost:${port}`)
  })

  
}


