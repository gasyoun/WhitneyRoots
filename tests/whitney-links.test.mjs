// Run with: node --test tests/whitney-links.test.mjs (Node 22+).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { migrateAppDataSchema } from '../src/core/data.js';

const base = 'https://samskrtam.ru/whitney-roots/';
const raw = JSON.parse(readFileSync(new URL('../src/app_data.json', import.meta.url), 'utf8'));
const migrated = migrateAppDataSchema(structuredClone(raw));
const links = new Map(migrated.lexicon.map(item => [item.root, item.link]));

test('root cards and detail views get the published Whitney filenames (#38)', () => {
  for (const [root, slug] of [
    ['ṛś', '_rz'], ['pṛś', 'p_rz'], ['plī', 'plii'], ['sul', 'sul'], ['mokṣ', 'mok_s'],
    ['mlā', 'mlaa'], ['sthā', 'sthaa'], ['aṅg', 'a_gg'], ['añj', 'a_jj'],
    ['1 kṛ', '1_k_r'], ['2 kṛ', '2_k_r'], ['3 kṛ', '3_k_r'],
    ['1 phal', '1_phal'], ['2 phal', '2_phal'], ['1 ṛj', '1__rj'],
    ['kṛś', 'k_rz'], ['kṛṣ', 'k_r_s'], ['1 jṛ', 'j_r'], ['2 jṛ', '2_j_r'],
    ['1 dīv', 'diiv'], ['2 dīv', '2_diiv'], ['gam', 'gam'],
  ]) {
    assert.equal(links.get(root), base + 'root_' + slug + '.html', root);
  }
});

test('different roots do not share a destination; migration changes links only', () => {
  assert.equal(new Set(links.values()).size, raw.lexicon.length);
  const withoutLinks = data => data.lexicon.map(({ link, ...entry }) => entry);
  assert.deepEqual(withoutLinks(migrated), withoutLinks(raw));
  assert.deepEqual(migrateAppDataSchema(structuredClone(migrated)), migrated);
});

test('custom links and unknown root notation are not rewritten', () => {
  const data = {lexicon: [
    { id: 'a', root: 'mlā', link: 'https://example.org/entry' },
    { id: 'b', root: 'unlisted?', link: base + 'root_legacy.html' },
  ]};
  assert.deepEqual(migrateAppDataSchema(structuredClone(data)).lexicon, data.lexicon);
});
