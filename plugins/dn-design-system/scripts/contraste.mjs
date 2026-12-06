#!/usr/bin/env node
// Confere o contraste WCAG (AA) de uma paleta de cores (da sua pasta pessoal ou do plugin), sem dependência.
// Uso: node scripts/contraste.mjs estudio      (uma paleta, pelo nome: biblioteca/cores da pasta pessoal e depois do plugin)
//      node scripts/contraste.mjs caminho.json (uma paleta fora da biblioteca)
//      node scripts/contraste.mjs --todas      (todas as paletas: as suas e as do plugin)
// Cor com transparência (rgba) é resolvida sobre o fundo da paleta. Sai com código 1 se algum par reprovar.
// Par que reprova por decisão da pessoa (ex. cor exata da referência) fica em "aceitos" na paleta: [{ "par": "a / b", "motivo": "..." }].
// Ele aparece como ACEITO, com o motivo, e não reprova a paleta.
import { readFileSync, existsSync } from 'node:fs';
import { basename } from 'node:path';
import { arquivoVariante, listarVariantes } from './lib.mjs';
import { corContraste } from './cores.mjs';

// Os pares conferidos e as contas estão em cores.mjs (os mesmos que a vitrine usa para avisar na tela).
function conferir(id, paleta) {
  let linhas;
  try { linhas = corContraste(paleta.tokens || {}); } catch (e) { throw new Error(`${id}: ${e.message}`); }
  return linhas.map((l) => {
    const aceito = (paleta.aceitos || []).find((x) => x.par === l.par);
    return { ...l, aceito: !l.falta && l.r < l.min && aceito ? aceito.motivo : null };
  });
}

const fmt = (n) => (Number.isFinite(n) ? n.toFixed(2).replace('.', ',') : '—');

function imprimir(id, paleta, linhas) {
  console.log(`\n${paleta.nome || id} (${id}, tema ${paleta.tema || '?'})`);
  const larg = Math.max(...linhas.map((l) => l.par.length));
  for (const l of linhas) {
    const marca = l.falta ? 'FALTA TOKEN' : l.ok ? 'ok' : l.aceito ? 'ACEITO' : 'REPROVA';
    console.log(`  ${l.par.padEnd(larg)}  ${fmt(l.r).padStart(6)} : 1  (mín ${fmt(l.min)})  ${marca.padEnd(11)} ${l.uso}${l.aceito ? ` (${l.aceito})` : ''}`);
  }
  const medidas = linhas.filter((l) => Number.isFinite(l.r));
  if (!medidas.length) throw new Error(`${id}: nenhum par mensurável (faltam os tokens de texto e fundo).`);
  const pior = medidas.reduce((p, l) => (l.r / l.min < p.r / p.min ? l : p));
  console.log(`  pior: ${pior.par} ${fmt(pior.r)} : 1`);
  return pior;
}

const arg = process.argv[2];
if (!arg) { console.error('Uso: node scripts/contraste.mjs NOME | caminho.json | --todas'); process.exit(2); }
const alvos = arg === '--todas'
  ? listarVariantes('cores').map((id) => ({ id, arq: arquivoVariante('cores', id) }))
  : [existsSync(arg) ? { id: basename(arg).replace(/\.json$/, ''), arq: arg } : { id: arg, arq: arquivoVariante('cores', arg) || `biblioteca/cores/${arg}.json` }];

let reprovou = false;
const resumo = [];
for (const { id, arq } of alvos) {
  if (!existsSync(arq)) { console.error(`Paleta "${id}" não encontrada (${arq}).`); process.exit(2); }
  const paleta = JSON.parse(readFileSync(arq, 'utf8'));
  const linhas = conferir(id, paleta);
  const pior = imprimir(id, paleta, linhas);
  const falhas = linhas.filter((l) => !l.ok && !l.aceito).length;
  const aceitos = linhas.filter((l) => l.aceito).length;
  if (falhas) reprovou = true;
  resumo.push({ id, pior, falhas, aceitos });
}
if (resumo.length > 1) {
  console.log('\nResumo (pior razão de cada paleta)');
  for (const r of resumo) console.log(`  ${r.id.padEnd(12)} ${fmt(r.pior.r).padStart(6)} : 1  ${r.pior.par.padEnd(32)} ${r.falhas ? `${r.falhas} REPROVA` : r.aceitos ? `AA, ${r.aceitos} aceito(s) por decisão` : 'tudo AA'}`);
}
process.exit(reprovou ? 1 : 0);
