import type { PageId } from '../components/HeaderIntegration'

/** Endereço de cada página. O servidor devolve o index.html para qualquer caminho, então todos abrem direto. */
const paths: Record<PageId, string> = {
  sobre: '/',
  noticias: '/noticias',
  ibid: '/ibid',
  'clp-estados': '/clp',
  'clp-municipios': '/clp/municipios',
  comparativo: '/comparativo',
}

const isEnabled = (page: PageId, newsEnabled: boolean) => page !== 'noticias' || newsEnabled

export function pathFor(page: PageId) {
  return paths[page]
}

/** Página de um caminho ("/clp/municipios/" também vale); null se o caminho não for de nenhuma página. */
export function pageFromPath(pathname: string, newsEnabled: boolean): PageId | null {
  const normalized = (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname).toLowerCase()
  const page = (Object.keys(paths) as PageId[]).find((id) => paths[id] === normalized)
  return page && isEnabled(page, newsEnabled) ? page : null
}

/** Links antigos, do tempo em que a página ia depois do "#": "/#/ibid", "/#/clp-estados"... */
export function pageFromLegacyHash(hash: string, newsEnabled: boolean): PageId | null {
  const id = hash.replace(/^#\/?/, '').replace(/\/+$/, '') as PageId
  return Object.hasOwn(paths, id) && isEnabled(id, newsEnabled) ? id : null
}
