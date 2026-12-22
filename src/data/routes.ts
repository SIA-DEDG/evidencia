import type { MouseEvent } from 'react'
import type { PageId } from '../components/HeaderIntegration'
import { features } from '../config/features'
import { pageFromLegacyHash, pageFromPath, pathFor } from './routePaths'

export { pathFor }

/**
 * Página da URL atual. Link antigo com "#" ou caminho desconhecido têm o endereço corrigido
 * (sem nova entrada no histórico), para a barra mostrar sempre o endereço oficial da página.
 */
export function readCurrentPage(): PageId {
  const { pathname, hash, search } = window.location
  const legacy = hash.startsWith('#/') ? pageFromLegacyHash(hash, features.news) : null
  const page = legacy ?? pageFromPath(pathname, features.news) ?? 'sobre'
  const canonical = pathFor(page)
  if (legacy || hash.startsWith('#/') || pathname !== canonical) {
    window.history.replaceState(window.history.state, '', `${canonical}${legacy ? '' : search}`)
  }
  return page
}

const navigationEvent = 'evidencia:navigate'

/** Troca de página sem recarregar: grava o endereço no histórico e avisa o App. */
export function goTo(page: PageId) {
  if (window.location.pathname !== pathFor(page)) window.history.pushState(null, '', pathFor(page))
  window.dispatchEvent(new Event(navigationEvent))
}

/** Avisa quando a página muda, pelo app (goTo) ou pelos botões voltar/avançar do navegador. */
export function onPageChange(listener: () => void) {
  window.addEventListener('popstate', listener)
  window.addEventListener(navigationEvent, listener)
  return () => {
    window.removeEventListener('popstate', listener)
    window.removeEventListener(navigationEvent, listener)
  }
}

/** onClick de um <a href={pathFor(page)}>: navega dentro do app, mas deixa Ctrl/⌘/clique do meio abrirem nova aba. */
export function handleLinkClick(page: PageId) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    goTo(page)
  }
}
