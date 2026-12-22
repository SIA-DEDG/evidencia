/**
 * Partes do site ainda em validação. Para reativar uma delas, troque para `true` e publique de novo.
 */
export const features: { news: boolean } = {
  /**
   * Notícias: seção da página inicial, página #/noticias e atalho na busca do cabeçalho.
   * Desligada até a curadoria ser validada (ver docs/NOTICIAS.md). A rota /api/noticias continua
   * disponível para testar a tabela antes de religar o site.
   */
  news: false,
}
