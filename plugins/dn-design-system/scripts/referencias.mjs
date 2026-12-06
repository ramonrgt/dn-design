#!/usr/bin/env node
// Lista a pasta de referências de um design system, separando a referência geral das subreferências (uma por linha do menu).
// A pasta fica na pasta pessoal (Documentos/dn-design-system/referencias/NOME/), nunca no GitHub: com imagens, capturas, vídeos, PDFs e um links.txt.
//   referencias/praia/            → arquivos soltos e subpastas com outro nome = referência geral
//   referencias/praia/botoes/     → subreferência: ensina só os botões (vale fonte/, cores/, cartoes/, movimento/ ...)
// links.txt (em qualquer pasta): um link por linha; o que vier depois de " — ", " - " ou " | " é nota. Linha com # é comentário.
//
// Uso (em qualquer pasta; o caminho é relativo à pasta pessoal, e "praia" vale o mesmo que "referencias/praia"):
//   node referencias.mjs referencias/praia             (lista para ler)
//   node referencias.mjs referencias/praia --json      (lista para o /ds-novo usar)
//   node referencias.mjs referencias/praia --ds salvia (marca o que o ds.json já cita e o que é novo)
import { existsSync, readdirSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { join, relative, resolve, sep, extname, dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { PESSOAL, NOMES, LINHAS_REFERENCIA, linhaDaSubpasta, chaveDaReferencia, carregarDs } from './lib.mjs';

const sair = (msg) => { console.error(msg); process.exit(1); };
let args; let posicionais;
try {
  ({ values: args, positionals: posicionais } = parseArgs({ strict: true, allowPositionals: true,
    options: { json: { type: 'boolean' }, ds: { type: 'string' } } }));
} catch (e) { sair(`Argumento inválido: ${e.message}\nUso: node referencias.mjs referencias/NOME [--json] [--ds NOME]`); }
if (posicionais.length !== 1) sair('Diga a pasta: node referencias.mjs referencias/NOME [--json] [--ds NOME]');

// Grafia do disco nas duas pontas: o script pode ser chamado como c:/dev/... e a pasta voltar como C:\Dev\...
const raizRef = existsSync(join(PESSOAL, 'referencias')) ? realpathSync.native(join(PESSOAL, 'referencias')) : join(PESSOAL, 'referencias');
const BASE = dirname(raizRef); // a pasta pessoal na grafia do disco
const pedida = /^[^\\/]+$/.test(posicionais[0]) && !/^referencias$/i.test(posicionais[0]) ? `referencias/${posicionais[0]}` : posicionais[0];
let pasta = resolve(BASE, pedida);
const igual = (p) => (process.platform === 'win32' ? p.toLowerCase() : p); // no Windows, Referencias = referencias
if (!igual(pasta).startsWith(igual(raizRef + sep))) sair(`A pasta tem de ficar dentro de ${raizRef} (veio ${pasta}).`);
if (!existsSync(pasta) || !statSync(pasta).isDirectory()) sair(`Pasta não encontrada: ${pasta}. Crie a pasta ${join(raizRef, 'NOME')} e ponha as imagens lá.`);
pasta = realpathSync.native(pasta); // a grafia do disco (Referencias/Praia → referencias/praia), que é a que o ds.json cita
if (!pasta.startsWith(raizRef + sep)) sair(`A pasta tem de ficar dentro de ${raizRef} (veio ${pasta}).`);
if (relative(raizRef, pasta).includes(sep)) sair(`Use a pasta do design system inteira (referencias/NOME), não uma subpasta dela: ${posicionais[0]}.`);

const rel = (p) => relative(BASE, p).split(sep).join('/');
const TIPOS = { imagem: ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg', '.bmp', '.heic'], video: ['.mp4', '.mov', '.webm', '.m4v'], pdf: ['.pdf'] };
const tipoDo = (arq) => Object.keys(TIPOS).find((t) => TIPOS[t].includes(extname(arq).toLowerCase())) || 'outro';
const IGNORAR = /^(\.|Thumbs\.db$|desktop\.ini$)/i;
const NOME_LINHA = { ...NOMES, tipografia: 'Fonte', forma: 'Forma', movimento: 'Movimento da tela' };

const grupos = new Map(); // peca ('' = geral) → {peca, nome, pastas, arquivos, links}
const grupo = (peca) => {
  if (!grupos.has(peca)) grupos.set(peca, { peca: peca || null, nome: peca ? NOME_LINHA[peca] : 'Geral', pastas: [], arquivos: [], links: [] });
  return grupos.get(peca);
};
const avisos = [];
function lerLinks(arq, g) {
  readFileSync(arq, 'utf8').replace(/^﻿/, '').split(/\r?\n/).forEach((linha, i) => {
    const t = linha.trim();
    if (!t || t.startsWith('#')) return;
    const m = t.match(/^(\S+)(?:\s+(?:[—–|-]\s+)?(.*))?$/);
    if (!m || !/^https?:\/\/\S+$/.test(m[1])) { avisos.push(`${rel(arq)}:${i + 1} não começa com um link http(s): "${t.slice(0, 60)}"`); return; }
    g.links.push({ url: m[1], ...(m[2] ? { nota: m[2].trim() } : {}), de: rel(arq) });
  });
}
// Desce a pasta. A primeira subpasta com nome de linha do menu decide o grupo de tudo o que está abaixo dela.
const vistas = new Set();
function descer(dir, peca) {
  const real = realpathSync(dir);
  if (vistas.has(real)) return; // atalho que volta para uma pasta já lida
  vistas.add(real);
  const g = grupo(peca);
  if (!g.pastas.includes(rel(dir))) g.pastas.push(rel(dir));
  for (const nome of readdirSync(dir).sort((a, b) => a.localeCompare(b, 'pt-BR'))) {
    if (IGNORAR.test(nome)) continue;
    const p = join(dir, nome);
    let st; try { st = statSync(p); } catch { avisos.push(`${rel(p)}: não deu para ler`); continue; }
    if (st.isDirectory()) { descer(p, peca || linhaDaSubpasta(nome) || ''); continue; }
    if (nome.toLowerCase() === 'links.txt') { lerLinks(p, g); continue; }
    const tipo = tipoDo(nome);
    if (tipo === 'outro') { avisos.push(`${rel(p)}: tipo de arquivo que o /ds-novo não estuda (use imagem, vídeo, PDF ou links.txt)`); continue; }
    g.arquivos.push({ arquivo: rel(p), tipo, kb: Math.round(st.size / 1024) });
  }
}
descer(pasta, '');
const lista = [...grupos.values()].filter((g) => g.arquivos.length || g.links.length)
  .sort((a, b) => (a.peca ? LINHAS_REFERENCIA.indexOf(a.peca) + 1 : 0) - (b.peca ? LINHAS_REFERENCIA.indexOf(b.peca) + 1 : 0));

if (args.ds) {
  let ds; try { ds = carregarDs(args.ds); } catch (e) { sair(e.message); }
  const citados = new Set((ds.referencias || []).map(chaveDaReferencia));
  for (const g of lista) {
    for (const a of g.arquivos) a.citado = citados.has(chaveDaReferencia({ tipo: 'arquivo', arquivo: a.arquivo }));
    for (const l of g.links) l.citado = citados.has(chaveDaReferencia({ tipo: 'link', url: l.url }));
  }
}

const total = { arquivos: lista.reduce((s, g) => s + g.arquivos.length, 0), links: lista.reduce((s, g) => s + g.links.length, 0) };
if (args.json) {
  console.log(JSON.stringify({ pasta: rel(pasta), total, grupos: lista, avisos }, null, 2));
  process.exit(0);
}
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
console.log(`${rel(pasta)}/ · ${plural(total.arquivos, 'arquivo', 'arquivos')}, ${plural(total.links, 'link', 'links')}`);
if (!lista.length) console.log('A pasta está vazia: ponha imagens, capturas ou um links.txt nela.');
const marca = (x) => (x.citado === undefined ? '' : x.citado ? ' [já citado]' : ' [novo]');
for (const g of lista) {
  console.log(`\n${g.nome}${g.peca ? ` (subreferência: ensina só ${g.peca})` : ' (referência geral)'}`);
  for (const a of g.arquivos) console.log(`- ${a.arquivo} · ${a.tipo}, ${a.kb} KB${marca(a)}`);
  for (const l of g.links) console.log(`- ${l.url}${l.nota ? ` · ${l.nota}` : ''}${marca(l)}`);
}
if (avisos.length) console.log(`\nAvisos:\n- ${avisos.join('\n- ')}`);
