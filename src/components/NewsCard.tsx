import type { NewsItem, NewsStudy } from '../types/news'
import { formatNewsDate, newsDateTime } from '../data/news'
import './HomeNewsV3.css'

const studyLogos: Record<NewsStudy, { src: string; alt: string }> = {
  clp: { src: '/assets/clp.png', alt: 'Marca CLP' },
  ibid: { src: '/assets/ibid.png', alt: 'Marca IBID' },
  outro: { src: '/assets/evidencia-logo.svg', alt: 'Marca EvidencIA Inovação' },
}

/** Faixa colorida das fotos no Figma: amarela no CLP, verde no IBID. */
const studyStripes: Partial<Record<NewsStudy, 'yellow' | 'green'>> = { clp: 'yellow', ibid: 'green' }

function NewsCardImage({ item }: { item: NewsItem }) {
  if (!item.image) {
    const logo = studyLogos[item.study]
    return (
      <div className="home-news-image home-news-image-logo">
        <i /><i /><i /><i /><i /><i />
        <span><img alt={logo.alt} src={logo.src} /></span>
      </div>
    )
  }

  const stripe = studyStripes[item.study]
  return (
    <div aria-hidden="true" className="home-news-image home-news-image-photo">
      <img alt="" loading="lazy" src={item.image} />
      {stripe && <b className={`home-news-stripe home-news-stripe-${stripe}`} />}
    </div>
  )
}

/** Card de notícia (Figma 3911:9909). O link sempre leva à fonte original, em nova aba. */
export function NewsCard({ item, focusable = true }: { item: NewsItem; focusable?: boolean }) {
  return (
    <li className="home-news-card">
      <NewsCardImage item={item} />
      <div className="home-news-card-body">
        <p className="home-news-meta">
          <span>{item.source}</span>
          <time dateTime={newsDateTime(item.date, item.datePrecision)}>{formatNewsDate(item.date, item.datePrecision)}</time>
        </p>
        <h3>{item.title}</h3>
        <p className="home-news-summary">{item.summary}</p>
        <a className="home-news-read" href={item.url} rel="noreferrer" tabIndex={focusable ? undefined : -1} target="_blank">
          Ler notícia <span className="sr-only">: {item.title} (abre o site da fonte em nova aba)</span>
          <img alt="" aria-hidden="true" height="16" src="/assets/news-arrow-right.svg" width="16" />
        </a>
      </div>
    </li>
  )
}
