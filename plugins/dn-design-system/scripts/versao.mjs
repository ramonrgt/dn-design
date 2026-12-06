#!/usr/bin/env node
// Versão nova do plugin: confere no repositório público (ramonrgt/dn-design) se há versão mais nova que a instalada e
// devolve o aviso para a pessoa, com o passo de atualizar e o de ligar a atualização automática (que o Claude Code deixa
// desligada em marketplace de terceiros). Confere no máximo uma vez por dia (data e última versão vista no config.json da
// pasta pessoal); sem rede ou com erro, fica calado. Nunca muda nada além dessas duas chaves do config.json.
// O pasta.mjs usa avisoDeVersaoNova() e põe o texto no campo versaoNova; o /ds-vitrine mostra o aviso à pessoa.
// Uso direto: node versao.mjs   (mostra o aviso, se houver; --agora confere sem esperar o dia)
// DN_DS_SEM_AVISO_VERSAO=1 desliga (testes e a fábrica, se quiser).
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RAIZ, lerJson, lerConfig, gravarConfig } from './lib.mjs';

export const URL_VERSAO = 'https://raw.githubusercontent.com/ramonrgt/dn-design/main/plugins/dn-design-system/.claude-plugin/plugin.json';
const UM_DIA = 24 * 60 * 60 * 1000;

export const versaoInstalada = () => lerJson(join(RAIZ, '.claude-plugin', 'plugin.json')).version;

// 1 se a é mais nova que b, -1 se mais velha, 0 se igual ou se alguma não é uma versão (aí não avisa).
export function compararVersao(a, b) {
  const p = (v) => (/^\d+\.\d+\.\d+$/.test(String(v || '')) ? String(v).split('.').map(Number) : null);
  const x = p(a), y = p(b);
  if (!x || !y) return 0;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1;
  return 0;
}

export const textoDoAviso = (instalada, nova) => [
  `Tem versão nova do DN Design System: ${nova} (a sua é ${instalada}).`,
  'Para atualizar, na caixa de mensagem do Claude Code, um de cada vez: /plugin marketplace update dn-design e depois /reload-plugins. Em seguida rode /ds-vitrine de novo para a vitrine ganhar as novidades.',
  'Para receber as próximas sozinho: /plugin, aba Marketplaces, dn-design, ligar a atualização automática.',
  'A sua pasta pessoal (os seus design systems e a vitrine) não muda com a atualização.',
].join('\n');

// buscar(url) devolve a versão publicada (ou lança); agora e instalada podem vir de fora (testes).
export async function avisoDeVersaoNova({ agora = Date.now(), forcar = false, instalada = versaoInstalada(), buscar = buscarVersao } = {}) {
  if (process.env.DN_DS_SEM_AVISO_VERSAO === '1') return null;
  const cfg = lerConfig();
  let ultima = cfg.versaoUltima || null;
  const conferida = Date.parse(cfg.versaoConferidaEm || '') || 0;
  if (forcar || !(agora - conferida < UM_DIA && agora >= conferida)) {
    try { ultima = await buscar(URL_VERSAO) || ultima; } catch { /* sem rede: fica a última vista */ }
    try { gravarConfig({ versaoConferidaEm: new Date(agora).toISOString(), versaoUltima: ultima }); } catch { /* aviso nunca para um comando */ }
  }
  return compararVersao(ultima, instalada) > 0 ? textoDoAviso(instalada, ultima) : null;
}

async function buscarVersao(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(4000), headers: { 'user-agent': 'dn-design-system' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()).version;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const aviso = await avisoDeVersaoNova({ forcar: process.argv.includes('--agora') });
  console.log(aviso || `Você está na versão mais nova (${versaoInstalada()}).`);
}
