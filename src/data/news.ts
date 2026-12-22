import { useEffect, useState } from 'react'
import type { NewsDatePrecision, NewsItem, NewsResponse } from '../types/news'

const clpUrl = 'https://rankingdecompetitividade.org.br/'
const ibidUrl = 'https://www.gov.br/inpi/pt-br/inpi-data/indice-brasil-de-inovacao-e-desenvolvimento-ibid'

/**
 * Notícias de reserva, iguais à carga inicial de db/noticias.sql. Só aparecem se a API falhar
 * (banco fora do ar ou tabela ainda não criada), para a página inicial nunca ficar sem a seção.
 */
export const fallbackNews: NewsItem[] = [
  {
    id: 'clp-estados-2026',
    title: 'Ranking de Competitividade dos Estados 2026: Santa Catarina assume a liderança pela primeira vez',
    summary: 'Edição avalia as 27 UFs em 100 indicadores e 10 pilares. Veja onde o Piauí aparece.',
    url: clpUrl, source: 'CLP · Estados', study: 'clp', date: '2026-08-27', datePrecision: 'day', image: null,
  },
  {
    id: 'clp-municipios-teresina',
    title: 'Teresina está entre os 100 municípios mais competitivos do país',
    summary: 'A capital ocupa a 90ª posição entre os 423 municípios avaliados no ranking de 2026.',
    url: clpUrl, source: 'CLP · Municípios', study: 'clp', date: '2026-08-27', datePrecision: 'day', image: '/assets/news-teresina.png',
  },
  {
    id: 'ibid-2025',
    title: 'IBID 2025: Piauí avança no ranking nacional de inovação',
    summary: 'Segunda edição do índice do INPI traz dados inéditos de 2025 para os 27 estados.',
    url: ibidUrl, source: 'IBID · INPI', study: 'ibid', date: '2025-08-29', datePrecision: 'day', image: '/assets/news-pedra-furada.png',
  },
  {
    id: 'clp-potencial-mercado',
    title: 'Piauí é o 4º estado com maior Potencial de Mercado',
    summary: 'Resultado do pilar no Ranking de Competitividade dos Estados 2025, à frente de estados do Sul e do Sudeste.',
    url: clpUrl, source: 'CLP · Estados', study: 'clp', date: '2025-01-01', datePrecision: 'year', image: '/assets/news-piaui-market.png',
  },
  {
    id: 'clp-esg-ods',
    title: 'CLP divulga o Ranking de Sustentabilidade dos Estados: ESG e ODS 2026',
    summary: 'Um outro olhar sobre os indicadores de competitividade, com foco em desenvolvimento sustentável.',
    url: clpUrl, source: 'CLP · ESG e ODS', study: 'clp', date: '2026-08-01', datePrecision: 'month', image: null,
  },
  {
    id: 'ibid-serie-historica',
    title: 'INPI publica a série histórica do IBID com dados de 2014 a 2024',
    summary: 'Estudo relaciona inovação, PIB e IDH dos estados ao longo de uma década.',
    url: ibidUrl, source: 'IBID · INPI', study: 'ibid', date: '2025-05-01', datePrecision: 'month', image: null,
  },
]

const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** "27 ago 2026", "ago 2026" ou "2025", conforme a precisão cadastrada. Lê a data como texto para não sofrer com fuso. */
export function formatNewsDate(date: string, precision: NewsDatePrecision) {
  const [year, month, day] = date.split('-').map(Number)
  if (precision === 'year' || !month) return String(year)
  const monthLabel = months[month - 1] ?? ''
  return precision === 'month' || !day ? `${monthLabel} ${year}` : `${day} ${monthLabel} ${year}`
}

/** Valor do atributo datetime: só a parte da data que foi cadastrada. */
export function newsDateTime(date: string, precision: NewsDatePrecision) {
  return precision === 'year' ? date.slice(0, 4) : precision === 'month' ? date.slice(0, 7) : date
}

async function fetchNews(signal: AbortSignal): Promise<NewsItem[]> {
  const response = await fetch('/api/noticias', { signal })
  const body = await response.json() as NewsResponse | { error?: string }
  if (!response.ok || !('items' in body) || !Array.isArray(body.items)) {
    throw new Error('error' in body && body.error ? body.error : 'Não foi possível carregar as notícias.')
  }
  return body.items
}

export type NewsState = { status: 'loading'; items: null } | { status: 'ready'; items: NewsItem[] }

/** Notícias publicadas. Se a API falhar, usa a lista de reserva; se responder vazia, a lista fica vazia mesmo. */
export function useNews(): NewsState {
  const [state, setState] = useState<NewsState>({ status: 'loading', items: null })

  useEffect(() => {
    const controller = new AbortController()
    fetchNews(controller.signal).then(
      (items) => setState({ status: 'ready', items }),
      (reason: unknown) => {
        if (controller.signal.aborted) return
        console.warn('Notícias indisponíveis na API; exibindo a lista de reserva.', reason)
        setState({ status: 'ready', items: fallbackNews })
      },
    )
    return () => controller.abort()
  }, [])

  return state
}
