export type NewsStudy = 'ibid' | 'clp' | 'outro'
export type NewsDatePrecision = 'day' | 'month' | 'year'

/** Notícia publicada, como a API /api/noticias entrega ao site. */
export interface NewsItem {
  id: string
  title: string
  summary: string
  /** Link para a fonte original; sempre https. */
  url: string
  /** Rótulo da fonte exibido no card, ex.: "CLP · Estados". */
  source: string
  study: NewsStudy
  /** Data no formato AAAA-MM-DD; a precisão diz quanto dela é exibido. */
  date: string
  datePrecision: NewsDatePrecision
  /** Imagem hospedada no próprio site (/assets/...) ou null para usar a marca do estudo. */
  image: string | null
}

export interface NewsResponse {
  items: NewsItem[]
}
