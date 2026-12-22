import { ArrowLeft } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNews } from '../data/news'
import type { NewsStudy } from '../types/news'
import { LoadingState } from './LoadingState'
import { NewsCard } from './NewsCard'
import './HomeNewsV3.css'

type StudyFilter = 'todas' | NewsStudy

const filterLabels: Record<StudyFilter, string> = { todas: 'Todas', ibid: 'IBID', clp: 'CLP', outro: 'Outros estudos' }

/** Página "Todas as notícias" (#/noticias): a lista completa do que foi publicado, com filtro por estudo. */
export function NewsPage({ onBack }: { onBack(): void }) {
  const news = useNews()
  const [filter, setFilter] = useState<StudyFilter>('todas')

  // A página é aberta pelo link no fim da página inicial; sem isso, ela abriria já rolada para baixo.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const items = news.items ?? []
  const filters = useMemo(() => {
    const present = new Set(items.map((item) => item.study))
    return (['todas', 'ibid', 'clp', 'outro'] as const).filter((value) => value === 'todas' || present.has(value))
  }, [items])
  const activeFilter = filters.includes(filter) ? filter : 'todas'
  const visible = activeFilter === 'todas' ? items : items.filter((item) => item.study === activeFilter)

  return (
    <main className="page-shell news-page">
      <div className="dashboard-intro">
        <div className="max-w-[900px]">
          <button className="news-page-back" onClick={onBack} type="button">
            <ArrowLeft aria-hidden="true" size={16} /> Voltar para o início
          </button>
          <h1 className="text-xl font-semibold text-brand-700">Notícias</h1>
          <p className="mt-1.5 text-sm text-black">
            Novas edições, resultados e destaques do IBID, do CLP e de outros estudos sobre o Piauí. Cada notícia leva ao site da fonte original.
          </p>
        </div>
        {filters.length > 2 && (
          <div aria-label="Filtrar por estudo" className="segment-control" role="group">
            {filters.map((value) => (
              <button
                aria-pressed={activeFilter === value}
                className={activeFilter === value ? 'segment-active' : ''}
                key={value}
                onClick={() => setFilter(value)}
                type="button"
              >
                {filterLabels[value]}
              </button>
            ))}
          </div>
        )}
      </div>

      {news.status === 'loading' ? (
        <LoadingState label="Carregando notícias" />
      ) : visible.length ? (
        <>
          <p aria-live="polite" className="news-page-count">
            {visible.length} {visible.length === 1 ? 'notícia' : 'notícias'}
          </p>
          <ul className="news-page-grid">
            {visible.map((item) => <NewsCard item={item} key={item.id} />)}
          </ul>
        </>
      ) : (
        <p className="news-page-empty">Nenhuma notícia publicada no momento.</p>
      )}
    </main>
  )
}
