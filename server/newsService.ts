import type pg from 'pg'
import type { NewsDatePrecision, NewsItem, NewsStudy } from '../src/types/news.js'

/** Linha da tabela public.noticias (ver db/noticias.sql). */
export interface NewsRow {
  id: string
  titulo: string
  resumo: string
  url: string
  fonte: string
  estudo: string
  data_publicacao: string
  data_precisao: string
  imagem: string | null
}

const studies = new Set<NewsStudy>(['ibid', 'clp', 'outro'])
const precisions: Record<string, NewsDatePrecision> = { dia: 'day', mes: 'month', ano: 'year' }
const localImage = /^\/assets\/[A-Za-z0-9/_.-]+$/
const isoDate = /^\d{4}-\d{2}-\d{2}$/

export const maxNewsItems = 60

/**
 * Converte a linha do banco no formato público. As mesmas regras do banco são checadas de novo aqui:
 * se alguém inserir dados fora do padrão, a notícia é descartada em vez de ir ao ar com link ou imagem inseguros.
 */
export function toNewsItem(row: NewsRow): NewsItem | null {
  const study = row.estudo as NewsStudy
  const datePrecision = precisions[row.data_precisao]
  if (!studies.has(study) || !datePrecision || !isoDate.test(row.data_publicacao)) return null

  let url: URL
  try {
    url = new URL(row.url)
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null

  const title = row.titulo.trim()
  const summary = row.resumo.trim()
  const source = row.fonte.trim()
  if (!title || !summary || !source) return null

  return {
    id: row.id,
    title,
    summary,
    url: url.toString(),
    source,
    study,
    date: row.data_publicacao,
    datePrecision,
    image: row.imagem && localImage.test(row.imagem) && !row.imagem.includes('..') ? row.imagem : null,
  }
}

/** Erro do PostgreSQL para tabela inexistente: o banco ainda não recebeu db/noticias.sql. */
export function isMissingNewsTable(error: unknown) {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '42P01'
}

export async function listPublishedNews(pool: pg.Pool, limit = maxNewsItems): Promise<NewsItem[]> {
  const { rows } = await pool.query<NewsRow>(
    `select id, titulo, resumo, url, fonte, estudo,
            to_char(data_publicacao, 'YYYY-MM-DD') as data_publicacao,
            data_precisao, imagem
       from public.noticias
      where status = 'publicada'
      order by prioridade desc, data_publicacao desc, criado_em desc
      limit $1`,
    [Math.min(Math.max(1, limit), maxNewsItems)],
  )
  return rows.map(toNewsItem).filter((item): item is NewsItem => item !== null)
}
