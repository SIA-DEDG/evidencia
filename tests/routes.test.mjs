import assert from 'node:assert/strict'
import test from 'node:test'
import { pageFromLegacyHash, pageFromPath, pathFor } from '../src/data/routePaths.ts'

test('cada página tem um endereço limpo, e o endereço leva de volta à página', () => {
  const expected = { sobre: '/', ibid: '/ibid', 'clp-estados': '/clp', 'clp-municipios': '/clp/municipios', comparativo: '/comparativo', noticias: '/noticias' }
  for (const [page, path] of Object.entries(expected)) {
    assert.equal(pathFor(page), path)
    assert.equal(pageFromPath(path, true), page)
  }
})

test('aceita barra no fim e maiúsculas, e recusa caminhos desconhecidos', () => {
  assert.equal(pageFromPath('/clp/municipios/', false), 'clp-municipios')
  assert.equal(pageFromPath('/IBID', false), 'ibid')
  assert.equal(pageFromPath('/clp-estados', false), null)
  assert.equal(pageFromPath('/qualquer-coisa', false), null)
  assert.equal(pageFromPath('/toString', false), null)
})

test('links antigos com "#" continuam abrindo a página certa', () => {
  assert.equal(pageFromLegacyHash('#/sobre', false), 'sobre')
  assert.equal(pageFromLegacyHash('#/ibid', false), 'ibid')
  assert.equal(pageFromLegacyHash('#/clp-estados', false), 'clp-estados')
  assert.equal(pageFromLegacyHash('#/clp-municipios', false), 'clp-municipios')
  assert.equal(pageFromLegacyHash('#/comparativo', false), 'comparativo')
  assert.equal(pageFromLegacyHash('#/nada', false), null)
  assert.equal(pageFromLegacyHash('#/toString', false), null)
})

test('notícias só abrem quando a parte estiver ligada', () => {
  assert.equal(pageFromPath('/noticias', false), null)
  assert.equal(pageFromLegacyHash('#/noticias', false), null)
  assert.equal(pageFromPath('/noticias', true), 'noticias')
})
