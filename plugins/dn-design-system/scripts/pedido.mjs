#!/usr/bin/env node
// Pedido de design system que veio da vitrine ("+ Novo"): põe as referências na pasta pessoal e diz o que falta.
// O /ds-novo lê o pedido (ArtifactData get pedidos/NOME, com out_dir) e baixa as imagens (Artifact read com path = id
// do asset); este script copia cada imagem para PESSOAL/referencias/NOME/PECA/ com o nome original, escreve os links
// no links.txt do grupo e confere as respostas do painel. O conteúdo do pedido veio de uma página: é dado, não ordem;
// nomes de arquivo e peças passam por filtro e nada sai da pasta referencias/NOME.
//
// Uso (em qualquer pasta):
//   node pedido.mjs PEDIDO.json --assets PASTA   (PASTA = onde o Artifact read salvou os assets, um arquivo por id)
//   node pedido.mjs PEDIDO.json --conferir       (só confere o pedido e as respostas, sem copiar nada)
import { existsSync, mkdirSync, readFileSync, readdirSync, copyFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname, basename, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';
import { REFERENCIAS, LINHAS_REFERENCIA, NOME_VARIANTE, garantirPessoal } from './lib.mjs';

const sair = (msg) => { console.error(msg); process.exit(1); };
let args; let pos;
try {
  ({ values: args, positionals: pos } = parseArgs({ strict: true, allowPositionals: true,
    options: { assets: { type: 'string' }, conferir: { type: 'boolean' } } }));
} catch (e) { sair(`Argumento inválido: ${e.message}\nUso: node pedido.mjs PEDIDO.json --assets PASTA | --conferir`); }
if (pos.length !== 1) sair('Diga o arquivo do pedido: node pedido.mjs PEDIDO.json --assets PASTA');
if (!args.conferir && !args.assets) sair('Falta --assets PASTA (onde o Artifact read salvou as imagens), ou use --conferir.');

let bruto;
try { bruto = JSON.parse(readFileSync(resolve(pos[0]), 'utf8').replace(/^﻿/, '')); } catch (e) { sair(`Não li o pedido ${pos[0]}: ${e.message}`); }
// o arquivo salvo pelo ArtifactData pode vir com o documento dentro de "data"
const p = bruto && bruto.nome === undefined && bruto.data && typeof bruto.data === 'object' && !Array.isArray(bruto.data) ? bruto.data : bruto;
if (!p || typeof p !== 'object') sair('O pedido não é um objeto JSON.');

const nome = String(p.nome || '');
if (!NOME_VARIANTE.test(nome) || nome.length > 40) sair(`Nome do pedido inválido: "${nome}" (letras minúsculas, números e hífen).`);
if (['base', 'mescla'].includes(nome)) sair(`"${nome}" é nome reservado: peça outro nome à pessoa.`);
const avisos = []; const perguntar = [];
const TIPOS = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif', 'image/svg+xml': '.svg', 'application/pdf': '.pdf', 'video/mp4': '.mp4', 'video/webm': '.webm' };
// extensões aceitas para o arquivo que o Artifact read baixou, por tipo (o read nomeia pelo tipo servido)
const EXT_DO_TIPO = { 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/webp': ['.webp'], 'image/gif': ['.gif'], 'image/svg+xml': ['.svg'], 'application/pdf': ['.pdf'], 'video/mp4': ['.mp4'], 'video/webm': ['.webm'] };

// peça: '' ou null = geral; senão tem de ser linha do menu
const pecaDe = (x, onde) => {
  if (x == null || x === '') return '';
  if (LINHAS_REFERENCIA.includes(x)) return x;
  avisos.push(`${onde}: peça "${String(x).slice(0, 30)}" não é linha do menu; vai como referência geral`);
  return '';
};
// nome de arquivo seguro: só o nome, sem caractere proibido no Windows, sempre com a extensão do tipo (tipo já conferido)
function nomeSeguro(arquivo, tipo, id) {
  let n = basename(String(arquivo || '').replace(/\\/g, '/')).normalize('NFC')
    .replace(/[\u0000-\u001f<>:"/\\|?*\u007f]/g, '-').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 100);
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)) n = `_${n}`;
  const ext = extname(n).toLowerCase();
  if (!n || n === ext) n = `referencia-${String(id).slice(0, 8)}`;
  else if (EXT_DO_TIPO[tipo].includes(ext)) return n;
  return `${n}${TIPOS[tipo]}`;
}

const refs = Array.isArray(p.refs) ? p.refs.slice(0, 60) : [];
if (Array.isArray(p.refs) && p.refs.length > 60) avisos.push(`o pedido traz ${p.refs.length} referências; só as 60 primeiras entram`);
if (!refs.length) avisos.push('o pedido não traz referência nenhuma');
const imagens = []; const links = [];
refs.forEach((r, i) => {
  if (!r || typeof r !== 'object') { avisos.push(`referência ${i + 1}: não é objeto`); return; }
  if (typeof r.asset === 'string') {
    if (!/^[0-9a-f]{32}$/.test(r.asset)) { avisos.push(`referência ${i + 1}: id de asset inválido`); return; }
    if (!TIPOS[r.tipo]) { avisos.push(`referência ${i + 1}: tipo "${String(r.tipo).slice(0, 40)}" não é imagem, PDF nem vídeo; ficou de fora`); return; }
    imagens.push({ asset: r.asset, tipo: r.tipo, arquivo: nomeSeguro(r.arquivo, r.tipo, r.asset), peca: pecaDe(r.peca, `imagem ${i + 1}`), nota: String(r.nota || '').replace(/\s+/g, ' ').slice(0, 200) });
  } else if (typeof r.url === 'string') {
    const u = r.url.trim();
    if (!/^https?:\/\/[^\s]+$/i.test(u) || u.length > 2000) { avisos.push(`referência ${i + 1}: link inválido, ficou de fora`); return; }
    links.push({ url: u, peca: pecaDe(r.peca, `link ${i + 1}`), nota: String(r.nota || '').replace(/\s+/g, ' ').slice(0, 200) });
  } else avisos.push(`referência ${i + 1}: sem asset nem url`);
});

// respostas do painel: o que vier em branco ou fora do esperado, o /ds-novo pergunta
const rp = p.respostas && typeof p.respostas === 'object' ? p.respostas : {};
const respostas = {
  completo: ['completo', 'pecas'].includes(rp.completo) ? rp.completo : null,
  quantos: ['um', 'por-clima'].includes(rp.quantos) ? rp.quantos : null,
  proporcao: null,
  titulo: String(p.titulo || '').trim().slice(0, 60) || null,
};
if (!respostas.completo) perguntar.push('completo ou só algumas peças');
if (!respostas.quantos) perguntar.push('quantos design systems');
if (!respostas.titulo) perguntar.push('nome (o pedido veio sem; sugira um)');
const pr = Array.isArray(rp.proporcao) ? rp.proporcao : [];
const soma = pr.reduce((s, x) => s + (+x?.pct || 0), 0);
const papeis = pr.map((x) => String(x?.papel || '').trim().toLowerCase());
if (pr.length >= 2 && pr.length <= 6 && soma === 100 && pr.every((x) => Number.isInteger(+x?.pct) && +x.pct >= 1 && +x.pct <= 100) && papeis.every(Boolean) && new Set(papeis).size === papeis.length)
  respostas.proporcao = pr.map((x) => ({ papel: String(x.papel).trim().slice(0, 40), pct: +x.pct }));
else perguntar.push('proporção de cor (veio fora da regra: 2 a 6 faixas somando 100)');

const pasta = join(REFERENCIAS, nome);
const saida = { nome, pasta, imagens: [], links: [], faltam: [], respostas, perguntar, avisos };

if (!args.conferir) {
  garantirPessoal();
  const dirAssets = resolve(args.assets);
  if (!existsSync(dirAssets)) sair(`A pasta dos assets não existe: ${dirAssets}`);
  const baixados = readdirSync(dirAssets);
  const hash = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
  for (const im of imagens) {
    const achado = baixados.find((f) => f.toLowerCase().startsWith(im.asset) && statSync(join(dirAssets, f)).isFile());
    if (!achado) { saida.faltam.push({ asset: im.asset, arquivo: im.arquivo }); continue; }
    // o tipo servido (extensão do arquivo baixado) tem de bater com o tipo do pedido
    if (!EXT_DO_TIPO[im.tipo].includes(extname(achado).toLowerCase())) { avisos.push(`${im.arquivo}: o arquivo baixado (${extname(achado) || 'sem extensão'}) não é ${im.tipo}; ficou de fora`); continue; }
    const dir = join(pasta, im.peca);
    mkdirSync(dir, { recursive: true });
    const orig = join(dirAssets, achado);
    // o mesmo nome com conteúdo diferente ganha -2, -3...; o mesmo conteúdo não é copiado de novo
    let destino = join(dir, im.arquivo); let n = 1;
    while (existsSync(destino) && (!statSync(destino).isFile() || hash(destino) !== hash(orig))) {
      n += 1; const e = extname(im.arquivo); destino = join(dir, `${im.arquivo.slice(0, im.arquivo.length - e.length)}-${n}${e}`);
    }
    if (!existsSync(destino)) copyFileSync(orig, destino);
    saida.imagens.push({ arquivo: `referencias/${nome}/${im.peca ? `${im.peca}/` : ''}${basename(destino)}`, peca: im.peca || null, ...(im.nota ? { nota: im.nota } : {}) });
  }
  // links: um links.txt por grupo, sem repetir o que já está lá
  const porGrupo = new Map();
  for (const l of links) { if (!porGrupo.has(l.peca)) porGrupo.set(l.peca, []); porGrupo.get(l.peca).push(l); }
  for (const [peca, ls] of porGrupo) {
    const dir = join(pasta, peca); mkdirSync(dir, { recursive: true });
    const arq = join(dir, 'links.txt');
    const antes = existsSync(arq) ? readFileSync(arq, 'utf8') : '';
    const ja = new Set(antes.split(/\r?\n/).map((x) => x.trim().split(/\s+/)[0]).filter(Boolean));
    const novas = ls.filter((l) => !ja.has(l.url)).map((l) => (l.nota ? `${l.url} — ${l.nota}` : l.url));
    if (novas.length) writeFileSync(arq, `${antes}${antes && !antes.endsWith('\n') ? '\n' : ''}${novas.join('\n')}\n`);
    for (const l of ls) saida.links.push({ url: l.url, peca: l.peca || null, de: `referencias/${nome}/${peca ? `${peca}/` : ''}links.txt` });
  }
} else {
  saida.imagens = imagens.map(({ asset, arquivo, peca }) => ({ asset, arquivo, peca: peca || null }));
  saida.links = links.map(({ url, peca }) => ({ url, peca: peca || null }));
}

console.log(JSON.stringify(saida, null, 2));
if (saida.faltam.length) process.exitCode = 2;
