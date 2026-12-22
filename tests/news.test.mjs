import assert from 'node:assert/strict'
import test from 'node:test'
import { toNewsItem } from '../server/newsService.ts'
import { fallbackNews, formatNewsDate, newsDateTime } from '../src/data/news.ts'

const row = (extra = {}) => ({
  id: 'clp-estados-2026',
  titulo: '  Ranking de Competitividade dos Estados 2026  ',
  resumo: 'Edição avalia as 27 UFs.',
  url: 'https://rankingdecompetitividade.org.br/',
  fonte: 'CLP · Estados',
  estudo: 'clp',
  data_publicacao: '2026-08-27',
  data_precisao: 'dia',
  imagem: null,
  ...extra,
})

test('converte a linha do banco para o formato público', () => {
  assert.deepEqual(toNewsItem(row({ imagem: '/assets/news-teresina.png', data_precisao: 'mes' })), {
    id: 'clp-estados-2026',
    title: 'Ranking de Competitividade dos Estados 2026',
    summary: 'Edição avalia as 27 UFs.',
    url: 'https://rankingdecompetitividade.org.br/',
    source: 'CLP · Estados',
    study: 'clp',
    date: '2026-08-27',
    datePrecision: 'month',
    image: '/assets/news-teresina.png',
  })
})

test('descarta notícias com link que não seja https', () => {
  for (const url of ['http://exemplo.gov.br', 'javascript:alert(1)', 'data:text/html,oi', 'exemplo.gov.br', '']) {
    assert.equal(toNewsItem(row({ url })), null, url)
  }
})

test('descarta estudo, precisão ou data fora do padrão', () => {
  assert.equal(toNewsItem(row({ estudo: 'outra-coisa' })), null)
  assert.equal(toNewsItem(row({ data_precisao: 'semana' })), null)
  assert.equal(toNewsItem(row({ data_publicacao: '27/08/2026' })), null)
  assert.equal(toNewsItem(row({ titulo: '   ' })), null)
})

test('só aceita imagem hospedada no próprio site', () => {
  for (const imagem of ['https://outro.site/foto.jpg', '//outro.site/foto.jpg', '/assets/../index.html', 'assets/foto.png', '/assets/foto.png?x=1']) {
    assert.equal(toNewsItem(row({ imagem })).image, null, imagem)
  }
  assert.equal(toNewsItem(row({ imagem: '/assets/noticias/foto_1.webp' })).image, '/assets/noticias/foto_1.webp')
})

test('formata a data conforme a precisão cadastrada, sem depender do fuso', () => {
  assert.equal(formatNewsDate('2026-08-27', 'day'), '27 ago 2026')
  assert.equal(formatNewsDate('2026-01-01', 'day'), '1 jan 2026')
  assert.equal(formatNewsDate('2026-08-01', 'month'), 'ago 2026')
  assert.equal(formatNewsDate('2025-01-01', 'year'), '2025')
  assert.equal(newsDateTime('2026-08-27', 'month'), '2026-08')
  assert.equal(newsDateTime('2025-01-01', 'year'), '2025')
})

test('a lista de reserva segue as mesmas regras da API', () => {
  assert.equal(new Set(fallbackNews.map((item) => item.id)).size, fallbackNews.length)
  for (const item of fallbackNews) {
    assert.ok(item.url.startsWith('https://'), item.id)
    assert.ok(item.image === null || item.image.startsWith('/assets/'), item.id)
  }
})
