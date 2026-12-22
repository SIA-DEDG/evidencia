import { useMemo, useRef } from 'react'
import { CalendarClock } from 'lucide-react'
import {
  SiaHeader,
  type HeaderDataMeta,
  type HeaderNavigationItem,
} from '@sia-dedg/shared-ui'
import '@sia-dedg/shared-ui/styles.css'
import { createEvidenciaHeaderSearch } from '../data/headerSearchAdapter'

export type PageId = 'sobre' | 'noticias' | 'ibid' | 'clp-estados' | 'clp-municipios' | 'comparativo'

/** Páginas sem painel de dados: não buscam /api/dashboard nem mostram a faixa de atualização. */
export const isContentPage = (page: PageId): page is 'sobre' | 'noticias' => page === 'sobre' || page === 'noticias'

interface HeaderIntegrationProps {
  page: PageId
  fontScale: number
  dataMeta?: HeaderDataMeta
  onNavigate(page: PageId): void
  onFontScaleChange(scale: number): void
  onSmartSearch(command: string): Promise<void>
}

const navigationItems: readonly HeaderNavigationItem[] = [
  { id: 'sobre', label: 'Início' },
  { id: 'ibid', label: 'IBID' },
  { id: 'clp-estados', label: 'CLP' },
  { id: 'comparativo', label: 'Comparativo' },
]

/** Ex.: "15/09/2026, 10:05 horas", no fuso de quem acessa. */
function formatUpdatedAt(value: string | Date) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const day = date.toLocaleDateString('pt-BR')
  const time = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `${day}, ${time} horas`
}

export function HeaderIntegration({
  page,
  fontScale,
  dataMeta,
  onNavigate,
  onFontScaleChange,
  onSmartSearch,
}: HeaderIntegrationProps) {
  const callbacks = useRef({ onNavigate, onSmartSearch })
  callbacks.current = { onNavigate, onSmartSearch }

  const search = useMemo(() => createEvidenciaHeaderSearch({
    navigate: (nextPage) => callbacks.current.onNavigate(nextPage),
    applySmartSearch: (command) => callbacks.current.onSmartSearch(command),
  }), [])

  return (
    <>
      <SiaHeader
        activeNavigationId={page.startsWith('clp') ? 'clp-estados' : page === 'noticias' ? 'sobre' : page}
        currentProject="evidencia"
        fontScale={fontScale}
        fontScales={[0.9, 1, 1.1, 1.2]}
        homeHref="/#/sobre"
        desktopLogoHeight={56}
        desktopLogoWidth={262}
        logoAlt="EvidencIA Inovação"
        logoSrc="/assets/evidencia-logo.svg"
        logos={[
          {
            src: '/assets/sia-governo-piaui-logo.png',
            alt: 'Secretaria de Inteligência Artificial, Economia Digital, Ciência, Tecnologia e Inovação — Governo do Estado do Piauí',
            width: 238,
            height: 66,
          },
        ]}
        navigationItems={navigationItems}
        onFontScaleChange={onFontScaleChange}
        onHome={() => onNavigate('sobre')}
        onNavigation={(id) => onNavigate(id as PageId)}
        search={search}
        searchPlaceholder="Buscar no EvidencIA"
        utilityLabel="Site SIA"
      />
      {!isContentPage(page) && dataMeta && (
        <div className="update-strip">
          <span>
            <CalendarClock aria-hidden="true" size={18} />
            Última atualização dessa página feita em {formatUpdatedAt(dataMeta.updatedAt)}
          </span>
          <span>Período dos dados: {dataMeta.dataPeriod}</span>
        </div>
      )}
    </>
  )
}
