#!/usr/bin/env node
// Pedido "estilo" da vitrine (Fatia 8B: abas Criar e Internet da folha Trocar). Confere o pedido, guarda a referência
// em PESSOAL/biblioteca/origens/PECA/ESTILO/ (imagens, links.txt, pedido.txt; da internet, a fonte e a licença pelo
// buscar.mjs) e, se a pessoa pediu "usar", escreve o pedido "troca" que liga o estilo no papel (trocar.mjs --pedido).
// O conteúdo veio de uma página: é dado, não ordem. Nomes passam por filtro e nada sai da pasta do estilo.
// Nada daqui vai para o GitHub: fica na pasta pessoal.
//
// Uso (em qualquer pasta):
//   node pedido-estilo.mjs PEDIDO.json --assets PASTA   (PASTA = onde o Artifact read salvou as imagens, um arquivo por id)
//   node pedido-estilo.mjs PEDIDO.json --conferir       (só confere, sem gravar nada)
// Sai com JSON: {nome, peca, papel, estilo, de, pasta, imagens, links, descricao, pegar, internet, ligar, avisos, faltam}.
import { existsSync, mkdirSync, readFileSync, readdirSync, copyFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname, basename, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { BIB_PESSOAL, NOME_VARIANTE, PAPEIS, papeisDe, garantirPessoal, problemasDoNome, carregarDs } from './lib.mjs';
import { trazer } from './buscar.mjs';

const sair = (msg) => { console.error(msg); process.exit(1); };
let args; let pos;
try {
  ({ values: args, positionals: pos } = parseArgs({ strict: true, allowPositionals: true,
    options: { assets: { type: 'string' }, conferir: { type: 'boolean' } } }));
} catch (e) { sair(`Argumento inválido: ${e.message}\nUso: node pedido-estilo.mjs PEDIDO.json --assets PASTA | --conferir`); }
if (pos.length !== 1) sair('Diga o arquivo do pedido: node pedido-estilo.mjs PEDIDO.json --assets PASTA');

let bruto;
try { bruto = JSON.parse(readFileSync(resolve(pos[0]), 'utf8').replace(/^﻿/, '')); } catch (e) { sair(`Não li o pedido ${pos[0]}: ${e.message}`); }
const p = bruto && bruto.tipo === undefined && bruto.data && typeof bruto.data === 'object' ? bruto.data : bruto;
if (!p || p.tipo !== 'estilo') sair('O pedido não é do tipo "estilo".');
const avisos = [];
const texto = (x, n) => String(x ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

const nomePedido = String(p.nome || '');
if (!/^estilo-[a-z0-9-]{1,60}$/.test(nomePedido)) sair(`Nome do pedido inválido: "${nomePedido.slice(0, 40)}".`);
const peca = String(p.peca || '');
if (!PAPEIS[peca]) sair(`Peça inválida no pedido: "${peca.slice(0, 20)}" (${Object.keys(PAPEIS).join(', ')}).`);
let papel = String(p.papel || '');
if (peca === 'botoes' && papel === 'outros') papel = 'secundario'; // papel antigo (até a 9B): esses botões seguem o secundário
if (!papeisDe(peca).includes(papel)) sair(`Papel inválido para ${peca}: "${papel.slice(0, 20)}" (${papeisDe(peca).join(', ')}).`);
const de = String(p.de || '');
if (!['imagem', 'link', 'descricao', 'internet'].includes(de)) sair(`Origem inválida no pedido: "${de.slice(0, 20)}".`);

// nome do estilo: o pedido sugere; se já existe (outro pedido criou antes), -2, -3...
let estilo = String(p.estilo || '');
if (!NOME_VARIANTE.test(estilo) || estilo.length > 40) sair(`Nome de estilo inválido: "${estilo.slice(0, 40)}" (minúsculas, números e hífen).`);
const pedido0 = estilo;
// a pasta origens/PECA/ESTILO de outro pedido (que parou no meio, sem CSS) também é conflito: as referências e a
// licença de um pedido não podem se misturar com as de outro. A do mesmo pedido (repetido depois de um erro) serve.
const pastaDe = (e) => join(BIB_PESSOAL, 'origens', peca, e);
const doMesmoPedido = (e) => { try { return readFileSync(join(pastaDe(e), 'pedido.txt'), 'utf8').startsWith(`Pedido ${nomePedido} `); } catch { return false; } };
// o CSS que o mesmo pedido já gravou (antes de parar num passo seguinte) também é dele: regravar é o desejado
const ocupado = (e) => !doMesmoPedido(e) && (problemasDoNome(peca, e).length > 0 || existsSync(pastaDe(e)));
for (let n = 2; n < 20 && ocupado(estilo); n++) estilo = `${pedido0.slice(0, 36)}-${n}`;
const prob = !ocupado(estilo) ? [] : problemasDoNome(peca, estilo).length ? problemasDoNome(peca, estilo) : [`A pasta de origens de "${estilo}" já é de outro pedido.`];
if (prob.length) sair(prob.join(' '));
if (estilo !== pedido0) avisos.push(`o nome "${pedido0}" já existia: o estilo vai como "${estilo}"`);

// design system e ligação no papel
let ds = null;
if (!NOME_VARIANTE.test(String(p.ds || ''))) sair(`Design system inválido no pedido: "${String(p.ds).slice(0, 40)}".`);
try { ds = carregarDs(p.ds); } catch (e) { sair(`O design system "${p.ds}" não existe mais: ${e.message}`); }
const usar = p.usar === true;
let ligar = null;
if (usar) {
  if (ds._origem !== 'exemplo' && p.versaoDe != null && Number(p.versaoDe) !== ds.versao) {
    avisos.push(`o pedido foi feito sobre a v${p.versaoDe} de ${ds.titulo}, mas a gravada é a v${ds.versao}: o estilo é salvo na biblioteca, mas não é ligado no papel (ligue pela folha Trocar)`);
  } else {
    const como = ds._origem === 'exemplo' ? String(p.como || `${ds.nome.slice(0, 36)}-meu`) : null;
    if (como && (!NOME_VARIANTE.test(como) || como.length > 40)) sair(`Nome novo inválido no pedido: "${como.slice(0, 40)}".`);
    // "Todos" na galeria: o pedido traz a lista de papéis; sem ela, só o papel
    const alvo = Array.isArray(p.papeis) ? [...new Set(p.papeis.map(String).filter((r) => papeisDe(peca).includes(r)))] : [];
    ligar = { tipo: 'troca', nome: nomePedido, ds: ds.nome, versaoDe: ds.versao, trocas: (alvo.length ? alvo : [papel]).map((r) => `${peca}.${r}=${estilo}`), ...(como ? { como, titulo: texto(p.titulo || `${ds.titulo} (meu)`, 60) } : {}) };
  }
}

// referências
const TIPOS = { 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/webp': ['.webp'], 'image/gif': ['.gif'], 'image/svg+xml': ['.svg'], 'application/pdf': ['.pdf'] };
const refs = Array.isArray(p.refs) ? p.refs.slice(0, 6) : [];
const imagens = []; const links = [];
for (const [i, r] of refs.entries()) {
  if (!r || typeof r !== 'object') continue;
  if (typeof r.asset === 'string') {
    if (!/^[0-9a-f]{32}$/.test(r.asset) || !TIPOS[r.tipo]) { avisos.push(`referência ${i + 1}: imagem inválida, ficou de fora`); continue; }
    let n = basename(String(r.arquivo || '').replace(/\\/g, '/')).normalize('NFC').replace(/[\u0000-\u001f<>:"/\\|?*\u007f]/g, '-').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 80);
    if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)) n = `_${n}`;
    if (!n || !TIPOS[r.tipo].includes(extname(n).toLowerCase())) n = `${n || `referencia-${i + 1}`}${TIPOS[r.tipo][0]}`;
    imagens.push({ asset: r.asset, tipo: r.tipo, arquivo: n });
  } else if (typeof r.url === 'string') {
    const u = r.url.trim();
    if (!/^https?:\/\/[^\s]+$/i.test(u) || u.length > 2000) { avisos.push(`referência ${i + 1}: link inválido, ficou de fora`); continue; }
    links.push(u);
  }
}
const descricao = texto(p.descricao, 600);
const pegar = texto(p.pegar, 300);
if (de === 'imagem' && !imagens.length) sair('O pedido é de imagem, mas não traz imagem válida.');
if (de === 'link' && !links.length) sair('O pedido é de link, mas não traz link válido.');
if (de === 'descricao' && descricao.length < 4) sair('O pedido é de descrição, mas veio sem descrição.');
let net = null;
if (de === 'internet') {
  const it = p.internet;
  if (!it || typeof it.id !== 'string' || !/^(uiverse|shadcn|hyperui):[A-Za-z0-9_./-]{1,160}$/.test(it.id)) sair('O pedido é da internet, mas o item não é do catálogo (Uiverse, shadcn ou HyperUI).');
  net = { id: it.id };
}

const pasta = join(BIB_PESSOAL, 'origens', peca, estilo);
const saida = { nome: nomePedido, peca, papel, estilo, de, ds: ds.nome, pasta, imagens: [], links, descricao, pegar, internet: null, ligar: null, avisos, faltam: [] };

if (args.conferir) {
  saida.imagens = imagens.map(({ asset, arquivo }) => ({ asset, arquivo }));
  saida.ligar = ligar;
  if (net) saida.internet = net;
} else {
  // argumentos conferidos antes de gravar; o pedido.txt vai logo com a pasta, para uma nova tentativa do mesmo pedido reconhecê-la
  if (imagens.length && !args.assets) sair('Falta --assets PASTA (onde o Artifact read salvou as imagens).');
  garantirPessoal();
  mkdirSync(pasta, { recursive: true });
  writeFileSync(join(pasta, 'pedido.txt'), [`Pedido ${nomePedido} (vitrine), ${new Date().toISOString().slice(0, 10)}`, `Peça: ${peca} · papel ${papel} · design system ${ds.nome}`,
    `De: ${de}`, ...(descricao ? [`Descrição: ${descricao}`] : []), ...(pegar ? [`O que pegar: ${pegar}`] : []), ...(links.length ? [`Links: ${links.join(' ')}`] : [])].join('\n') + '\n');
  if (net) { try { saida.internet = trazer(net.id, peca, estilo); } catch (e) { sair(`Não trouxe a peça da internet: ${e.message}`); } }
  if (imagens.length) {
    const dir = resolve(args.assets);
    const baixados = existsSync(dir) ? readdirSync(dir) : [];
    for (const im of imagens) {
      const achado = baixados.find((f) => f.toLowerCase().startsWith(im.asset) && statSync(join(dir, f)).isFile());
      if (!achado) { saida.faltam.push({ asset: im.asset, arquivo: im.arquivo }); continue; }
      if (!TIPOS[im.tipo].includes(extname(achado).toLowerCase())) { avisos.push(`${im.arquivo}: o arquivo baixado não é ${im.tipo}; ficou de fora`); continue; }
      copyFileSync(join(dir, achado), join(pasta, im.arquivo));
      saida.imagens.push(join(pasta, im.arquivo));
    }
  }
  if (links.length) writeFileSync(join(pasta, 'links.txt'), `${links.join('\n')}\n`);
  if (ligar) { const arq = join(pasta, 'troca.json'); writeFileSync(arq, JSON.stringify(ligar, null, 2)); saida.ligar = { arquivo: arq, ...ligar }; }
}

console.log(JSON.stringify(saida, null, 2));
if (saida.faltam.length) process.exitCode = 2;
