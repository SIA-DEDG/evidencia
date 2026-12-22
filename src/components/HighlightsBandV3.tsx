import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Check, ChevronDown, Info, Trophy } from 'lucide-react'
import type { BandHighlight, HighlightLevel } from './Highlights'
import './HighlightsBandV3.css'

type Filter = 'all' | 'up' | 'down' | 'top'
type TopTier = 'any' | 3 | 5 | 10
type LevelFilter = 'all' | Exclude<HighlightLevel, 'geral'>

interface HighlightsBandV3Props {
  items: BandHighlight[]
  place: string
  year: number
}

const cardLimit = 3

const levelOptions: { id: LevelFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'pilar', label: 'Pilares' },
  { id: 'dimensao', label: 'Dimensões' },
  { id: 'indicador', label: 'Indicadores' },
]

const topOptions: { id: TopTier; label: string }[] = [
  { id: 'any', label: 'Todos no topo' },
  { id: 3, label: 'Top 3' },
  { id: 5, label: 'Top 5' },
  { id: 10, label: 'Top 10' },
]

/** Estados que pedem artigo antes do nome ("o Piauí", "a Bahia"); os demais e os municípios ficam sem artigo. */
const placeArticles: Record<string, 'o' | 'a'> = {
  Acre: 'o', Amapá: 'o', Amazonas: 'o', Ceará: 'o', 'Distrito Federal': 'o', 'Espírito Santo': 'o', Maranhão: 'o',
  'Mato Grosso': 'o', 'Mato Grosso do Sul': 'o', Pará: 'o', Paraná: 'o', Piauí: 'o', 'Rio de Janeiro': 'o',
  'Rio Grande do Norte': 'o', 'Rio Grande do Sul': 'o', Tocantins: 'o', Bahia: 'a', Paraíba: 'a',
}

export function placeWithArticle(place: string) {
  const name = place.replace(/\s*\([A-Z]{2}\)$/, '').trim()
  const article = placeArticles[name]
  return article ? `${article} ${name}` : name
}

function category(item: BandHighlight) {
  if (item.level === 'geral') return 'Nota geral'
  if (item.level === 'pilar') return 'Pilar'
  return item.level === 'dimensao' ? 'Dimensão' : 'Indicador'
}

function cardLabel(item: BandHighlight) {
  // Como no Figma: só o indicador leva o pilar ("Indicador · Educação"); pilares e dimensões mostram apenas o nível.
  const pillar = item.level === 'indicador' ? item.pillarTitle : undefined
  return [item.study, category(item), pillar].filter(Boolean).join(' · ')
}

function matchesTop(item: BandHighlight, tier: TopTier) {
  return Boolean(item.topTier) && (tier === 'any' || (item.topTier ?? 99) <= tier)
}

function HighlightCard({ item }: { item: BandHighlight }) {
  const trend = item.change > 0 ? 'up' : item.change < 0 ? 'down' : 'steady'
  const moved = item.previousPosition > 0 && item.previousPosition !== item.currentPosition
  const label = cardLabel(item)
  return (
    <article className={`highlight-v3-card is-${trend}`}>
      <div className="highlight-v3-card-identity">
        <div className="highlight-v3-card-heading">
          <span title={label}>{label}</span>
          {item.topTier && <span className="highlight-v3-top-badge">Top {item.topTier}</span>}
        </div>
        <h3>{item.title}</h3>
      </div>
      <div className="highlight-v3-result">
        <div className="highlight-v3-positions">
          {moved && <><span>{item.previousPosition}º</span><span aria-label="para">→</span></>}
          <strong>{item.currentPosition}º</strong><small>no Brasil</small>
        </div>
        <div className="highlight-v3-change">
          <img alt="" aria-hidden="true" height="12" src={`/assets/highlight-trend-${trend}.svg`} width="12" />
          {item.change === 0 ? 'Manteve' : `${Math.abs(item.change)} ${Math.abs(item.change) === 1 ? 'posição' : 'posições'}`}
        </div>
        {item.counterpart && <p className="highlight-v3-counterpart">No {item.counterpart.study}: {item.counterpart.title}</p>}
      </div>
    </article>
  )
}

/** Menu suspenso da faixa: abre para cima, fecha com Esc ou clique fora. */
function BandMenu<T extends string | number>({ className, label, menuLabel, onSelect, options, selected, trigger, counts, width }: {
  className: string
  label: string
  menuLabel: string
  onSelect: (value: T) => void
  options: { id: T; label: string }[]
  selected: T | null
  trigger: ReactNode
  counts?: Partial<Record<string, number>>
  width: number
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape) }
  }, [open])

  return (
    <div className="highlight-v3-menu-root" ref={rootRef}>
      <button
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={label}
        className={`${className}${open ? ' is-open' : ''}`}
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        {trigger}
      </button>
      {open && (
        <ul aria-label={menuLabel} className="highlight-v3-menu" id={menuId} role="listbox" style={{ width }}>
          {options.map((option) => {
            const active = option.id === selected
            const count = counts?.[String(option.id)]
            return (
              <li key={option.id}>
                <button
                  aria-selected={active}
                  className={active ? 'is-active' : undefined}
                  onClick={() => { onSelect(option.id); setOpen(false) }}
                  role="option"
                  type="button"
                >
                  <span>{option.label}</span>
                  {count !== undefined && <b>{count}</b>}
                  {count === undefined && active && <Check aria-hidden="true" size={14} />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function HighlightsBandV3({ items, place, year }: HighlightsBandV3Props) {
  const id = useId()
  const [selectedFilter, setFilter] = useState<Filter>('all')
  const [topTier, setTopTier] = useState<TopTier>('any')
  const [level, setLevel] = useState<LevelFilter>('all')
  const [showAll, setShowAll] = useState(false)
  const ordered = useMemo(() => [...items].sort((a, b) => {
    const rank = (item: BandHighlight) => (item.level === 'geral' ? 0 : item.level === 'pilar' ? 1 : item.level === 'dimensao' ? 2 : 3) * 10000 - (item.topStatus === 'entered' ? 5000 : 0) - Math.abs(item.change)
    return rank(a) - rank(b)
  }), [items])

  useEffect(() => { setFilter('all'); setTopTier('any'); setLevel('all'); setShowAll(false) }, [items])
  if (!ordered.length) return null

  const byLevel = level === 'all' ? ordered : ordered.filter((item) => item.level === level)
  const counts = {
    all: byLevel.length,
    up: byLevel.filter((item) => item.change > 0).length,
    down: byLevel.filter((item) => item.change < 0).length,
    top: byLevel.filter((item) => matchesTop(item, topTier)).length,
  }
  const topCounts = Object.fromEntries(topOptions.map(({ id: tier }) => [String(tier), byLevel.filter((item) => matchesTop(item, tier)).length]))
  // Como no Figma, filtros sem itens somem (ex.: "Caíram" quando nada caiu); se o filtro escolhido esvaziar após trocar o nível, volta para "Todos".
  const hasTop = topCounts.any > 0
  const filter: Filter = selectedFilter === 'top' ? (hasTop ? 'top' : 'all') : selectedFilter !== 'all' && counts[selectedFilter] === 0 ? 'all' : selectedFilter
  const filtered = byLevel.filter((item) => filter === 'all' || (filter === 'up' && item.change > 0) || (filter === 'down' && item.change < 0) || (filter === 'top' && matchesTop(item, topTier)))
  const shown = showAll ? filtered : filtered.slice(0, cardLimit)
  const remaining = filtered.length - cardLimit
  const filters: { id: Exclude<Filter, 'top'>; label: string }[] = [{ id: 'all', label: 'Todos' }, { id: 'up', label: 'Subiram' }, { id: 'down', label: 'Caíram' }]
  const topLabel = topTier === 'any' ? 'No topo' : `Top ${topTier}`
  const levelLabel = levelOptions.find((option) => option.id === level)?.label ?? 'Todos'
  const choose = (next: Filter) => { setFilter(next); setShowAll(false) }

  return (
    <section aria-labelledby={`${id}-title`} className="highlight-v3">
      <div aria-hidden="true" className="highlight-v3-pixels"><i /><i /><i /><i /></div>
      <div className="highlight-v3-intro">
        <p className="highlight-v3-eyebrow">Destaques {year}</p>
        <div className="highlight-v3-title">
          <h2 id={`${id}-title`}>O que mudou para {placeWithArticle(place)}</h2>
          <div className="highlight-v3-criteria">
            <button aria-describedby={`${id}-criteria`} aria-label="Critérios de destaques" type="button"><Info aria-hidden="true" size={18} /></button>
            <span id={`${id}-criteria`} role="tooltip">Entram os itens que mudaram mais de 3 posições no ranking Brasil em relação ao ano anterior e os que entraram ou seguem entre os top 10, 5 ou 3 nacional.</span>
          </div>
        </div>
        <p className="highlight-v3-description">Maiores mudanças no ranking nacional entre {year - 1} e {year}.</p>
        <div aria-label="Filtrar destaques" className="highlight-v3-filters" role="group">
          {filters.filter(({ id: key }) => key === 'all' || counts[key] > 0).map(({ id: key, label }) => (
            <button aria-pressed={filter === key} className={filter === key ? 'is-active' : ''} key={key} onClick={() => choose(key)} type="button">
              {label}<span>{counts[key]}</span>
            </button>
          ))}
          {hasTop && <BandMenu<TopTier>
            className={`highlight-v3-top-trigger${filter === 'top' ? ' is-active' : ''}`}
            counts={topCounts}
            label={`${topLabel}: escolher faixa do topo do ranking`}
            menuLabel="Faixa do topo do ranking"
            onSelect={(tier) => { setTopTier(tier); choose('top') }}
            options={topOptions}
            selected={filter === 'top' ? topTier : null}
            trigger={<><Trophy aria-hidden="true" size={14} />{topLabel}<span>{counts.top}</span><ChevronDown aria-hidden="true" size={14} /></>}
            width={190}
          />}
        </div>
        <div className="highlight-v3-actions">
          <BandMenu<LevelFilter>
            className="highlight-v3-level-trigger"
            label={`Nível: ${levelLabel}`}
            menuLabel="Nível dos destaques"
            onSelect={(value) => { setLevel(value); setShowAll(false) }}
            options={levelOptions}
            selected={level}
            trigger={<><span>Nível:</span><strong>{levelLabel}</strong><ChevronDown aria-hidden="true" size={14} /></>}
            width={200}
          />
        </div>
      </div>
      <div className="highlight-v3-cards">
        {shown.map((item) => <HighlightCard item={item} key={`${item.study ?? ''}${item.id}`} />)}
        {!shown.length && <p className="highlight-v3-empty">Nenhum destaque para este filtro.</p>}
        {remaining > 0 && (
          <button aria-expanded={showAll} className="highlight-v3-more" onClick={() => setShowAll((value) => !value)} type="button">
            <strong>{showAll ? '−' : `+${remaining}`}</strong>
            <span>{showAll ? 'Mostrar menos' : 'Ver os outros destaques'} <ArrowRight aria-hidden="true" size={13} /></span>
          </button>
        )}
      </div>
    </section>
  )
}
