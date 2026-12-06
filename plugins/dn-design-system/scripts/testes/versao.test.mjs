// Aviso de versão nova: compara as versões, confere no máximo uma vez por dia, cala sem rede e chega ao pasta.mjs --json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
const PASTA = mkdtempSync(join(tmpdir(), 'dn-versao-'));
process.env.DN_DS_PASTA = PASTA;
delete process.env.DN_DS_SEM_AVISO_VERSAO;
const { compararVersao, avisoDeVersaoNova, versaoInstalada } = await import('../versao.mjs');
const CONFIG = join(PASTA, 'config.json');
const config = (c) => { mkdirSync(PASTA, { recursive: true }); writeFileSync(CONFIG, JSON.stringify(c)); };
const lerCfg = () => JSON.parse(readFileSync(CONFIG, 'utf8'));
const HOJE = Date.parse('2026-12-06T12:00:00Z');

test.after(() => rmSync(PASTA, { recursive: true, force: true }));

test('compara versões por número, não por texto', () => {
  assert.equal(compararVersao('0.35.0', '0.34.2'), 1);
  assert.equal(compararVersao('0.34.10', '0.34.9'), 1);
  assert.equal(compararVersao('0.34.2', '0.34.2'), 0);
  assert.equal(compararVersao('0.33.9', '0.34.0'), -1);
  assert.equal(compararVersao(null, '0.34.2'), 0);
  assert.equal(compararVersao('<b>1.0.0</b>', '0.34.2'), 0);
});

test('versão nova publicada: avisa com o passo de atualizar e o de ligar a automática, e guarda a data', async () => {
  config({ vitrine: null });
  const aviso = await avisoDeVersaoNova({ agora: HOJE, instalada: '0.34.2', buscar: async () => '0.35.0' });
  assert.match(aviso, /0\.35\.0 \(a sua é 0\.34\.2\)/);
  assert.match(aviso, /\/plugin marketplace update dn-design/);
  assert.match(aviso, /atualização automática/);
  assert.equal(lerCfg().versaoUltima, '0.35.0');
  assert.equal(lerCfg().versaoConferidaEm, new Date(HOJE).toISOString());
});

test('mesma versão ou mais velha publicada: nada', async () => {
  config({ vitrine: null });
  assert.equal(await avisoDeVersaoNova({ agora: HOJE, instalada: '0.34.2', buscar: async () => '0.34.2' }), null);
  config({ vitrine: null });
  assert.equal(await avisoDeVersaoNova({ agora: HOJE, instalada: '0.35.0', buscar: async () => '0.34.2' }), null);
});

test('no mesmo dia não vai à internet; depois de atualizar o aviso some', async () => {
  config({ vitrine: 'https://claude.ai/artifact/x', versaoConferidaEm: new Date(HOJE - 3600e3).toISOString(), versaoUltima: '0.35.0' });
  let foi = 0;
  const buscar = async () => { foi++; return '0.36.0'; };
  assert.match(await avisoDeVersaoNova({ agora: HOJE, instalada: '0.34.2', buscar }), /0\.35\.0/);
  assert.equal(await avisoDeVersaoNova({ agora: HOJE, instalada: '0.35.0', buscar }), null);
  assert.equal(foi, 0);
  assert.equal(lerCfg().vitrine, 'https://claude.ai/artifact/x');
  assert.match(await avisoDeVersaoNova({ agora: HOJE + 25 * 3600e3, instalada: '0.35.0', buscar }), /0\.36\.0/);
  assert.equal(foi, 1);
});

test('sem rede: calado, sem erro, e não tenta de novo no mesmo dia', async () => {
  config({ vitrine: null });
  let foi = 0;
  const buscar = async () => { foi++; throw new Error('sem rede'); };
  assert.equal(await avisoDeVersaoNova({ agora: HOJE, instalada: '0.34.2', buscar }), null);
  assert.equal(await avisoDeVersaoNova({ agora: HOJE + 60e3, instalada: '0.34.2', buscar }), null);
  assert.equal(foi, 1);
});

test('DN_DS_SEM_AVISO_VERSAO=1 desliga', async () => {
  config({ vitrine: null });
  process.env.DN_DS_SEM_AVISO_VERSAO = '1';
  try { assert.equal(await avisoDeVersaoNova({ agora: HOJE, instalada: '0.34.2', buscar: async () => '9.0.0' }), null); }
  finally { delete process.env.DN_DS_SEM_AVISO_VERSAO; }
});

test('pasta.mjs --json traz o aviso no campo versaoNova (e o texto puro também mostra)', () => {
  config({ vitrine: null, boasVindasEm: new Date().toISOString(), versaoConferidaEm: new Date().toISOString(), versaoUltima: '99.0.0' });
  const env = { ...process.env, DN_DS_PASTA: PASTA };
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'pasta.mjs'), '--json'], { env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(JSON.parse(r.stdout).versaoNova, new RegExp(`99\\.0\\.0 \\(a sua é ${versaoInstalada().replace(/\./g, '\\.')}\\)`));
  const t = spawnSync(process.execPath, [join(SCRIPTS, 'pasta.mjs')], { env, encoding: 'utf8' });
  assert.match(t.stdout, /Tem versão nova do DN Design System/);
  config({ vitrine: null, boasVindasEm: new Date().toISOString(), versaoConferidaEm: new Date().toISOString(), versaoUltima: versaoInstalada() });
  const s = spawnSync(process.execPath, [join(SCRIPTS, 'pasta.mjs'), '--json'], { env, encoding: 'utf8' });
  assert.equal(JSON.parse(s.stdout).versaoNova, null);
});
