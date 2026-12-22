import { Play } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useNews } from '../data/news'
import { handleLinkClick, pathFor } from '../data/routes'
import { NewsCard } from './NewsCard'
import './HomeNewsV3.css'

/** Tempo de cada página antes da troca automática, em milissegundos. */
const pageDuration = 8000

function cardsPerPage(width: number) {
  if (width >= 1100) return 3
  if (width >= 680) return 2
  return 1
}

const pad = (value: number) => String(value).padStart(2, '0')

export function HomeNewsV3() {
  const news = useNews()
  const items = news.items ?? []
  const viewportRef = useRef<HTMLDivElement>(null)
  const pageRefs = useRef<(HTMLUListElement | null)[]>([])
  const [perPage, setPerPage] = useState(3)
  const [viewportHeight, setViewportHeight] = useState<number>()
  const [page, setPage] = useState(0)
  const [paused, setPaused] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const [interacting, setInteracting] = useState(false)

  const loading = news.status === 'loading'
  const pageCount = Math.max(1, Math.ceil(items.length / perPage))
  const currentPage = Math.min(page, pageCount - 1)
  const hasPages = !loading && pageCount > 1

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const observer = new ResizeObserver(([entry]) => setPerPage(cardsPerPage(entry.contentRect.width)))
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  // O carrossel acompanha a altura da página visível; sem isso, a página mais alta abriria um vão antes da paginação.
  useLayoutEffect(() => {
    const current = pageRefs.current[currentPage]
    if (!current) return
    const update = () => setViewportHeight(current.offsetHeight)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(current)
    return () => observer.disconnect()
  }, [currentPage, perPage, news.items])

  const goTo = (target: number) => setPage((target + pageCount) % pageCount)

  // Troca automática: o tempo restante é guardado ao pausar, para a barra de progresso e o timer seguirem juntos.
  const remainingRef = useRef(pageDuration)
  const timerKeyRef = useRef('')
  const timerKey = `${currentPage}-${perPage}`
  const running = hasPages && !paused && !interacting

  useEffect(() => {
    if (timerKeyRef.current !== timerKey) {
      timerKeyRef.current = timerKey
      remainingRef.current = pageDuration
    }
    if (!running) return

    const startedAt = performance.now()
    const timer = window.setTimeout(() => setPage((value) => (value + 1) % pageCount), remainingRef.current)
    return () => {
      window.clearTimeout(timer)
      remainingRef.current = Math.max(0, remainingRef.current - (performance.now() - startedAt))
    }
  }, [pageCount, running, timerKey])

  // Sem nenhuma notícia publicada, a seção sai da página inicial em vez de mostrar um bloco vazio.
  if (news.status === 'ready' && !items.length) return null

  return (
    <section aria-busy={loading} aria-labelledby="news-title" className="home-news-v3" data-node-id="3911:9817">
      <header className="home-news-header">
        <div>
          <p className="home-news-badge">
            <img alt="" aria-hidden="true" height="18" src="/assets/badge-isotipo-indices.svg" width="12" />
            Notícias
          </p>
          <h2 id="news-title">Notícias</h2>
          <p>Novas edições, resultados e destaques do IBID, do CLP e de outros estudos sobre o Piauí.</p>
        </div>
        <div className="home-news-nav">
          <a className="home-news-all" href={pathFor('noticias')} onClick={handleLinkClick('noticias')}>
            Ver todas as notícias
            <img alt="" aria-hidden="true" height="16" src="/assets/news-arrow-right.svg" width="16" />
          </a>
          {hasPages && (
            <div className="home-news-arrows">
              <button aria-controls="home-news-track" aria-label="Notícias anteriores" className="home-news-prev" onClick={() => goTo(currentPage - 1)} type="button">
                <img alt="" aria-hidden="true" height="20" src="/assets/news-chevron-left.svg" width="20" />
              </button>
              <button aria-controls="home-news-track" aria-label="Próximas notícias" className="home-news-next" onClick={() => goTo(currentPage + 1)} type="button">
                <img alt="" aria-hidden="true" height="20" src="/assets/news-chevron-right.svg" width="20" />
              </button>
            </div>
          )}
        </div>
      </header>

      <div
        aria-label="Notícias"
        aria-roledescription="carrossel"
        className="home-news-viewport"
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false) }}
        onFocus={() => setInteracting(true)}
        onMouseEnter={() => setInteracting(true)}
        onMouseLeave={() => setInteracting(false)}
        ref={viewportRef}
        role="region"
        style={{ height: viewportHeight }}
      >
        {/* Cada página é uma linha própria: os cards igualam a altura só com os vizinhos da mesma página, como no Figma. */}
        <div
          className="home-news-track"
          id="home-news-track"
          style={{ '--news-per-page': perPage, '--news-page': currentPage } as CSSProperties}
        >
          {loading ? (
            <ul aria-hidden="true" className="home-news-page" ref={(element) => { pageRefs.current[0] = element }}>
              {Array.from({ length: perPage }, (_, index) => <li className="home-news-card home-news-card-skeleton" key={index} />)}
            </ul>
          ) : Array.from({ length: pageCount }, (_, pageIndex) => {
            const visible = pageIndex === currentPage
            return (
              <ul aria-hidden={!visible} className="home-news-page" key={pageIndex} ref={(element) => { pageRefs.current[pageIndex] = element }}>
                {items.slice(pageIndex * perPage, (pageIndex + 1) * perPage).map((item) => (
                  <NewsCard focusable={visible} item={item} key={item.id} />
                ))}
              </ul>
            )
          })}
        </div>
        {loading && <span className="sr-only">Carregando notícias…</span>}
      </div>

      {hasPages && (
        <div className="home-news-pagination">
          <div className="home-news-indicators">
            {Array.from({ length: pageCount }, (_, index) => (
              <button
                aria-current={index === currentPage ? 'true' : undefined}
                aria-label={`Ir para a página ${index + 1} de notícias`}
                className={index === currentPage ? 'is-active' : undefined}
                key={index}
                onClick={() => goTo(index)}
                type="button"
              >
                {index === currentPage && (
                  <span
                    className="home-news-progress"
                    key={timerKey}
                    style={{ animationDuration: `${pageDuration}ms`, animationPlayState: running ? 'running' : 'paused' }}
                  />
                )}
              </button>
            ))}
          </div>
          <p aria-hidden="true">{pad(currentPage + 1)} / {pad(pageCount)}</p>
          <span className="sr-only" aria-live="polite">Página {currentPage + 1} de {pageCount}</span>
          <button className="home-news-pause" onClick={() => setPaused((value) => !value)} type="button">
            {paused
              ? <Play aria-hidden="true" size={14} strokeWidth={1.5} />
              : <img alt="" aria-hidden="true" height="14" src="/assets/news-pause.svg" width="14" />}
            {paused ? 'Retomar' : 'Pausar'}
          </button>
        </div>
      )}
    </section>
  )
}
