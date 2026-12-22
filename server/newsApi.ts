import type { IncomingMessage, ServerResponse } from 'node:http'
import type pg from 'pg'
import type { NewsItem, NewsResponse } from '../src/types/news.js'
import { isMissingNewsTable, listPublishedNews } from './newsService.js'

/** Curto de propósito: retirar uma notícia do ar precisa refletir no site em até um minuto. */
const cacheTtlMs = 60_000

function json(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify(body))
}

/** Handler de GET /api/noticias, usado pelo servidor do Vite (dev e VPS) e pela Function da Vercel. */
export function createNewsHandler(getPool: () => pg.Pool | undefined) {
  let cache: { expiresAt: number; items: NewsItem[] } | undefined
  let pending: Promise<NewsItem[]> | undefined

  return async function handleNews(request: IncomingMessage, response: ServerResponse) {
    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET')
      json(response, 405, { error: 'Método não permitido.' })
      return
    }
    if (cache && cache.expiresAt > Date.now()) {
      json(response, 200, { items: cache.items } satisfies NewsResponse)
      return
    }

    const pool = getPool()
    if (!pool) {
      json(response, 503, { error: 'SUPABASE_URL não foi configurada no servidor.' })
      return
    }

    try {
      pending ??= listPublishedNews(pool).finally(() => { pending = undefined })
      const items = await pending
      cache = { expiresAt: Date.now() + cacheTtlMs, items }
      json(response, 200, { items } satisfies NewsResponse)
    } catch (error) {
      if (isMissingNewsTable(error)) {
        json(response, 503, { error: 'A tabela de notícias ainda não foi criada (db/noticias.sql).' })
        return
      }
      console.error('Falha ao consultar as notícias:', error)
      json(response, 500, { error: 'Falha ao consultar as notícias.' })
    }
  }
}
