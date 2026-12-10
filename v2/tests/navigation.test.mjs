import test from 'node:test'
import assert from 'node:assert/strict'
import { TABS, parseTab } from '../src/lib/navigation.ts'

test("Les 4 onglets dans l'ordre validé", () => {
  assert.deepEqual(TABS.map((t) => t.label), ['Infractions', 'PVE', 'Calculs', 'Mémos'])
})

test('Un onglet inconnu ramène sur Infractions', () => {
  assert.equal(parseTab('natinf'), 'infractions')
  assert.equal(parseTab(undefined), 'infractions')
  assert.equal(parseTab('pve'), 'pve')
})
