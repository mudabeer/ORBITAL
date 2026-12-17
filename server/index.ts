import express, { type Request, type Response } from 'express'
import { fileURLToPath } from 'node:url'
import {
  CelesTrakCache,
  InvalidGroupError,
  UpstreamFetchError,
} from './celestrakCache.ts'

export function createApp(cache: CelesTrakCache = new CelesTrakCache()) {
  const app = express()

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true })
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

