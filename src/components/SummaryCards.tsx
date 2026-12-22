import type { DashboardKind, RankingItem, SummaryMetric } from '../types/dashboard'

interface SummaryCardsProps {
  summary: SummaryMetric[]
  national: RankingItem[]
  regional: RankingItem[]
  kind: DashboardKind
  labels: { national: string; regional: string }
}

/** Marca-d'água da lâmpada no canto dos cards de resumo (Figma "marca-dagua/lampada"). */
export function SummaryWatermark() {
  return (
    <span aria-hidden="true" className="summary-watermark">
      <img alt="" className="summary-watermark-top" height="118.766" src="/assets/summary-watermark-bulb-top.svg" width="113.17" />
      <img alt="" className="summary-watermark-base" height="36.6749" src="/assets/summary-watermark-bulb-base.svg" width="52.2323" />
    </span>
  )
}

export function RankingCard({ title, metric, ranking, decimals, className = '' }: { title: string; metric: string; ranking: RankingItem[]; decimals: number; className?: string }) {
  const [first, ...remaining] = ranking.slice(0, 5)
  const score = (value: number) => value.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

  return (
    <article className={`summary-card ranking-summary ${className}`.trim()}>
      <SummaryWatermark />
      <p className="eyebrow">{title} · {metric}</p>
      {first && (
        <p className="ranking-summary-first">
          <strong>{first.position}º {first.name}</strong>
          <span>nota {score(first.value)}</span>
        </p>
      )}
      {/* Leitura por linha, como no Figma: 2º e 3º na primeira linha, 4º e 5º na segunda. */}
      <ol className="ranking-summary-rest">
        {remaining.map((item) => (
          <li key={item.code ?? item.name}>
            <strong>{item.position}º {item.name}</strong>
            <span>{score(item.value)}</span>
          </li>
        ))}
      </ol>
    </article>
  )
}

export function SummaryCards({ summary, national, regional, kind, labels }: SummaryCardsProps) {
  const decimals = kind === 'ibid' ? 3 : 2
  return (
    <section className="summary-grid" aria-label="Resumo dos indicadores">
      {summary.map((item) => (
        <article className={item.emphasis === 'primary' ? 'summary-card summary-card-primary' : 'summary-card'} key={item.eyebrow}>
          <SummaryWatermark />
          <p className="eyebrow">{item.eyebrow}</p>
          <h3 className="summary-card-title">{item.title}</h3>
          <p className="summary-card-metric">{item.metric}</p>
          <p className="summary-card-rank">
            <strong>{item.rank}</strong>
            <span>{item.note}</span>
          </p>
        </article>
      ))}
      <RankingCard decimals={decimals} metric={summary[0]?.metric ?? 'Nota Geral'} ranking={national} title={labels.national} />
      <RankingCard decimals={decimals} metric={summary[0]?.metric ?? 'Nota Geral'} ranking={regional} title={labels.regional} />
    </section>
  )
}
