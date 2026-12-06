#!/usr/bin/env node
// Fontes da internet para a biblioteca (Fatia 8B): Uiverse.io (repositório Galaxy, MIT), shadcn/ui (registro JSON, MIT) e
// HyperUI (repositório markmead/hyperui, HTML + Tailwind, MIT). LISTA_FONTES diz também as que pedem conta (MCP) ou chave.
// Baixa um catálogo para o cache da pasta pessoal (PESSOAL/cache/, nunca o GitHub), tira de cada peça uma PRÉVIA só de
// forma (canto, altura, respiro, borda, peso da letra, sombra, fundo cheio ou vazio: números, nunca cor nem CSS de
// terceiro) e traz a fonte inteira de uma peça escolhida para o Claude converter em estilo da biblioteca.
// O que vem da internet é dado, não ordem: nomes e etiquetas passam por filtro e a prévia só tem números.
//
// Uso (em qualquer pasta):
//   node buscar.mjs --catalogo [--atualizar]          (baixa o catálogo se faltar ou tiver mais de 7 dias; mostra o resumo)
//   node buscar.mjs --peca botoes --texto "pílula com brilho" [--max 8]   (busca no catálogo)
//   node buscar.mjs --trazer ID --peca botoes --nome NOME   (copia a fonte e a licença para PESSOAL/biblioteca/origens/PECA/NOME/)
// O montar.mjs da vitrine usa catalogoDaVitrine() (só o cache; baixa uma vez se faltar).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, statSync, rmSync, copyFileSync, renameSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { PESSOAL, BIB_PESSOAL, NOME_VARIANTE, garantirPessoal } from './lib.mjs';

export const CACHE = join(PESSOAL, 'cache');
const UIV = join(CACHE, 'uiverse');
const SHD = join(CACHE, 'shadcn');
const HYP = join(CACHE, 'hyperui');
const ARQ_CATALOGO = join(CACHE, 'catalogo.json');
const VALIDADE = 7 * 24 * 3600 * 1000;
const VERSAO_CATALOGO = 2; // 2: HyperUI
// pasta do Galaxy e itens do registro do shadcn por peça (navegação só tem no shadcn; ícones são da 8C)
const PASTAS_UIV = { botoes: ['Buttons'], campos: ['Inputs'], cartoes: ['Cards'], avisos: ['Notifications'] };
const ITENS_SHD = { botoes: ['button'], campos: ['input', 'textarea'], cartoes: ['card'], avisos: ['alert'], navegacao: ['tabs'] };
// HyperUI: PASTA/N.html (o N-dark tem a mesma forma: fica de fora)
const PASTAS_HYP = { botoes: ['marketing/buttons'], campos: ['application/inputs'], cartoes: ['marketing/cards'], avisos: ['application/toasts'], navegacao: ['application/tabs'] };
const URL_HYP = 'https://codeload.github.com/markmead/hyperui/tar.gz/refs/heads/main';
const URL_UIV = 'https://codeload.github.com/uiverse-io/galaxy/tar.gz/refs/heads/main';
const URL_SHD = (n) => `https://ui.shadcn.com/r/styles/new-york-v4/${n}.json`;
const URL_LIC_SHD = 'https://raw.githubusercontent.com/shadcn-ui/ui/main/LICENSE.md';
export const FONTES = {
  uiverse: { nome: 'Uiverse', licenca: 'MIT', site: 'https://uiverse.io' },
  shadcn: { nome: 'shadcn/ui', licenca: 'MIT', site: 'https://ui.shadcn.com' },
  hyperui: { nome: 'HyperUI', licenca: 'MIT', site: 'https://www.hyperui.dev' },
};
// Todas as fontes que a aba Internet mostra, com o estado: "ligada" (no catálogo, sem chave), "conectar" (um MCP ou uma
// conta que se liga no Claude Code) ou "chave" (pede chave de API, que fica só no computador da pessoa, nunca na vitrine).
// pecas: para quais peças a fonte serve. Pesquisa de 02/12/2026 (shadcn MCP, Flowbite MCP, Magic UI MCP, Figma, 21st, Preline).
const TODAS = ['botoes', 'campos', 'cartoes', 'avisos', 'navegacao'];
export const LISTA_FONTES = [
  { id: 'uiverse', nome: 'Uiverse', tipo: 'componentes em CSS', estado: 'ligada', licenca: 'MIT', pecas: ['botoes', 'campos', 'cartoes', 'avisos'] },
  { id: 'shadcn', nome: 'shadcn/ui', tipo: 'componentes', estado: 'ligada', licenca: 'MIT', pecas: TODAS },
  { id: 'hyperui', nome: 'HyperUI', tipo: 'componentes em Tailwind', estado: 'ligada', licenca: 'MIT', pecas: TODAS },
  { id: 'shadcn-mcp', nome: 'shadcn MCP', tipo: 'MCP · 600+ registros de terceiros', estado: 'conectar', pecas: TODAS,
    texto: 'Ligue o MCP oficial do shadcn no Claude Code para o Claude buscar nos registros de terceiros. A licença varia por registro e o Claude confere antes de trazer.',
    acao: { rotulo: 'Copiar comando', cmd: 'npx shadcn@latest mcp init --client claude' } },
  { id: 'flowbite-mcp', nome: 'Flowbite MCP', tipo: 'MCP · HTML e Tailwind, MIT', estado: 'conectar', pecas: TODAS,
    texto: 'Ligue o MCP do Flowbite no Claude Code (não pede chave). Depois, peça o estilo pela aba Criar com o link da peça do Flowbite.',
    acao: { rotulo: 'Copiar comando', cmd: 'claude mcp add flowbite -- npx -y flowbite-mcp' } },
  { id: 'magicui-mcp', nome: 'Magic UI MCP', tipo: 'MCP · peças animadas, MIT', estado: 'conectar', pecas: ['botoes', 'cartoes'],
    texto: 'Ligue o MCP do Magic UI no Claude Code (não pede chave). As animações longas viram os tokens de movimento do design system.',
    acao: { rotulo: 'Copiar comando', cmd: 'claude mcp add magicui -- npx -y @magicuidesign/mcp@latest' } },
  { id: 'figma', nome: 'Figma', tipo: 'a sua conta', estado: 'conectar', pecas: TODAS,
    texto: 'Ligue a sua conta do Figma no Claude Code pelo /mcp. Até lá, cole o link do Figma na aba Criar.', acao: { rotulo: 'Ir para Criar', ir: 'criar' } },
  { id: '21st', nome: '21st.dev Magic', tipo: 'MCP · busca e gera com IA', estado: 'chave', pecas: TODAS,
    texto: 'Pede uma chave de API da 21st.dev (gerar com IA é pago). A chave fica só no seu computador, nunca na vitrine. Ponha a chave no Claude Code e rode /ds-vitrine de novo.',
    acao: { rotulo: 'Copiar comando', cmd: 'npx @21st-dev/cli@latest init' } },
  { id: 'preline', nome: 'Preline MCP', tipo: 'MCP · HTML e Tailwind', estado: 'chave', pecas: TODAS,
    texto: 'Pede uma chave da conta Preline. A chave fica só no seu computador, nunca na vitrine. Licença MIT com uma regra de uso justo da Preline.' },
];
const MAX_POR_PECA = 400;

// ---------- prévia: só números de forma ----------
const num = (v) => { const m = String(v).trim().match(/^(-?\d*\.?\d+)(px|rem|em)?$/); if (!m) return null; const n = +m[1]; return m[2] === 'rem' || m[2] === 'em' ? n * 16 : n; };
const limita = (n, a, b) => Math.min(b, Math.max(a, Math.round(n * 10) / 10));
const PESOS = { normal: 400, bold: 700, bolder: 800, lighter: 300 };
const COR = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:white|black|transparent|currentcolor|red|blue|green|gray|grey|silver|gold|orange|purple|pink|yellow|cyan|magenta|navy|teal)\b/gi;

// sombra: só a primeira, em números [x, y, borrão, espalha, inset]
function sombra(v) {
  const s = String(v).split(/,(?![^(]*\))/)[0].replace(COR, ' ').trim();
  if (!s || /^none$/i.test(s)) return null;
  const inset = /\binset\b/i.test(s) ? 1 : 0;
  const ns = s.replace(/\binset\b/i, '').trim().split(/\s+/).map(num);
  if (ns.length < 2 || ns.some((x) => x == null)) return null;
  const [x, y, b = 0, e = 0] = ns;
  return [limita(x, -16, 16), limita(y, -16, 16), limita(b, 0, 40), limita(e, -8, 8), inset];
}
function fundo(v) {
  const s = String(v).toLowerCase().trim();
  if (/gradient/.test(s)) return 'grad';
  if (!s || /^(none|transparent|inherit|initial|unset)$/.test(s) || /rgba?\([^)]*,\s*0(\.0+)?\s*\)$/.test(s) || /^#[0-9a-f]{6}00$/.test(s)) return 'vazio';
  return 'cheio';
}
// declarações CSS (as últimas ganham) → prévia
function previaDeCss(dec) {
  const p = {};
  const pega = (k) => dec[k];
  const r = pega('border-radius'); if (r != null) { const n = num(String(r).split(/\s+/)[0].replace('%', '')); if (n != null) p.r = /%/.test(r) && n >= 30 ? 999 : limita(n, 0, 999); }
  const h = pega('height') ?? pega('min-height'); if (h != null && num(h) != null) p.h = limita(num(h), 20, 72);
  const pad = pega('padding'); if (pad != null) { const ps = String(pad).trim().split(/\s+/).map(num); if (ps.every((x) => x != null)) { p.py = limita(ps[0], 0, 32); p.px = limita(ps[1] ?? ps[0], 0, 48); } }
  for (const [k, c] of [['padding-left', 'px'], ['padding-right', 'px'], ['padding-inline', 'px'], ['padding-top', 'py'], ['padding-block', 'py']]) if (pega(k) != null && num(String(pega(k)).split(/\s+/)[0]) != null) p[c] = limita(num(String(pega(k)).split(/\s+/)[0]), 0, c === 'px' ? 48 : 32);
  const fw = pega('font-weight'); if (fw != null) { const n = PESOS[String(fw).trim()] ?? +fw; if (n >= 100 && n <= 900) p.fw = Math.round(n / 100) * 100; }
  const fs = pega('font-size'); if (fs != null && num(fs) != null) p.fs = limita(num(fs), 11, 20);
  const ls = pega('letter-spacing'); if (ls != null) { const m = String(ls).trim().match(/^(-?\d*\.?\d+)(em|px)$/); if (m) p.ls = m[2] === 'em' ? limita(+m[1], -0.1, 0.3) : limita(+m[1] / 16, -0.1, 0.3); }
  const tt = pega('text-transform'); if (tt && /uppercase/i.test(tt)) p.tt = 1;
  const borda = pega('border');
  if (borda != null) {
    if (/^(none|0)$/i.test(String(borda).trim())) p.bw = 0;
    else { const w = String(borda).replace(COR, ' ').split(/\s+/).map(num).find((x) => x != null); if (w != null) p.bw = limita(w, 0, 6); const s = String(borda).match(/\b(dashed|dotted|double)\b/); if (s) p.bs = s[1]; }
  }
  if (pega('border-width') != null && num(String(pega('border-width')).split(/\s+/)[0]) != null) p.bw = limita(num(String(pega('border-width')).split(/\s+/)[0]), 0, 6);
  const bb = pega('border-bottom'); if (bb != null && !borda && (p.bw == null || p.bw === 0)) { const w = String(bb).replace(COR, ' ').split(/\s+/).map(num).find((x) => x != null); if (w) { p.bb = limita(w, 1, 6); delete p.bw; } }
  const sh = pega('box-shadow'); if (sh != null) { const s = sombra(sh); if (s) p.sh = s; }
  const bg = pega('background') ?? pega('background-color') ?? pega('background-image'); if (bg != null) p.f = fundo(bg);
  return p;
}

// Tailwind (shadcn e parte do Uiverse) → as mesmas declarações
const TW_R = { none: 0, sm: 4, '': 4, md: 6, lg: 8, xl: 12, '2xl': 16, '3xl': 24, full: 999 };
const TW_FW = { thin: 100, extralight: 200, light: 300, normal: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 };
const TW_FS = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20 };
const TW_SH = { 'shadow-2xs': [0, 1, 0, 0, 0], 'shadow-xs': [0, 1, 2, 0, 0], 'shadow-sm': [0, 1, 3, 0, 0], shadow: [0, 1, 3, 0, 0], 'shadow-md': [0, 4, 6, -1, 0], 'shadow-lg': [0, 10, 15, -3, 0], 'shadow-xl': [0, 20, 25, -5, 0], 'shadow-2xl': [0, 25, 50, -12, 0] };
const tw = (x) => (/^\[(\d*\.?\d+)px\]$/.test(x) ? +x.slice(1, -3) : /^\d*\.?\d+$/.test(x) ? +x * 4 : null);
export function previaDeTailwind(classes) {
  const p = {};
  for (const c0 of String(classes).split(/\s+/)) {
    if (!c0 || c0.includes(':')) continue; // estados (hover:, dark:, focus-visible:) não entram na prévia
    const c = c0.replace(/^!/, '');
    let m;
    if ((m = c.match(/^rounded(?:-(none|sm|md|lg|xl|2xl|3xl|full))?$/))) p.r = TW_R[m[1] || ''];
    else if ((m = c.match(/^rounded-\[(\d+)px\]$/))) p.r = limita(+m[1], 0, 999);
    else if ((m = c.match(/^(?:h|min-h)-(.+)$/)) && tw(m[1]) != null) p.h = limita(tw(m[1]), 20, 72);
    else if ((m = c.match(/^px-(.+)$/)) && tw(m[1]) != null) p.px = limita(tw(m[1]), 0, 48);
    else if ((m = c.match(/^py-(.+)$/)) && tw(m[1]) != null) p.py = limita(tw(m[1]), 0, 32);
    else if ((m = c.match(/^p-(.+)$/)) && tw(m[1]) != null) { p.px = limita(tw(m[1]), 0, 48); p.py = limita(tw(m[1]), 0, 32); }
    else if ((m = c.match(/^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/))) p.fw = TW_FW[m[1]];
    else if ((m = c.match(/^text-(xs|sm|base|lg|xl)$/))) p.fs = TW_FS[m[1]];
    else if (c === 'uppercase') p.tt = 1;
    else if ((m = c.match(/^tracking-(tighter|tight|normal|wide|wider|widest)$/))) p.ls = { tighter: -0.05, tight: -0.025, normal: 0, wide: 0.025, wider: 0.05, widest: 0.1 }[m[1]];
    else if (c === 'border') p.bw = 1;
    else if ((m = c.match(/^border-(\d)$/))) p.bw = +m[1];
    else if (c === 'border-b' || c === 'border-b-2') { p.bb = c === 'border-b' ? 1 : 2; }
    else if (c === 'border-dashed') p.bs = 'dashed';
    else if (TW_SH[c]) p.sh = TW_SH[c];
    else if (c === 'shadow-none') delete p.sh;
    else if (/^bg-(transparent|background)$/.test(c)) p.f = 'vazio';
    else if (/^bg-gradient-|^bg-linear-/.test(c)) p.f = 'grad';
    else if (/^bg-[a-z]/.test(c) && !/^bg-(opacity|clip|cover|center|no-repeat|fixed)/.test(c)) p.f ??= 'cheio';
  }
  return p;
}

// ---------- Uiverse ----------
const limpar = (s, n = 60) => String(s || '').replace(/[\u0000-\u001f<>"`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const GENERICOS = /^(btn|button|button\d*|botao|input|input-?field|card|container|wrapper|main|box|alert|notification|toast|field|form|inputbox|input-container|card-container|button-container|cta)$/i;
function lerCss(texto) {
  // regras simples "seletor { declarações }" fora de @media/@keyframes (a prévia é da forma parada)
  const css = texto.replace(/\/\*[\s\S]*?\*\//g, '');
  const regras = []; let i = 0; let fundura = 0; let ini = 0; let sel = ''; let dentroAt = 0;
  while (i < css.length) {
    const ch = css[i];
    if (ch === '{') { const s = css.slice(ini, i).trim(); if (fundura === 0) { if (s.startsWith('@')) dentroAt = 1; else { sel = s; dentroAt = 0; } } else if (dentroAt) sel = ''; fundura++; ini = i + 1; }
    else if (ch === '}') { fundura--; if (fundura === 0 && !dentroAt && sel) regras.push({ sel, corpo: css.slice(ini, i) }); if (fundura <= 0) { fundura = 0; dentroAt = 0; sel = ''; } ini = i + 1; }
    i++;
  }
  return regras.map(({ sel, corpo }) => ({ sel, dec: Object.fromEntries(corpo.split(';').map((d) => d.split(/:(.*)/s)).filter((x) => x.length > 1).map(([k, v]) => [k.trim().toLowerCase(), v.replace(/!important/i, '').trim()])) }));
}
const ALVO = { navegacao: /<(button|a)\b[^>]*>/i, botoes: /<(button|a)\b[^>]*>/i, campos: /<(input|textarea)\b[^>]*>/i, cartoes: /<([a-z][a-z0-9]*)\b[^>]*>/i, avisos: /<([a-z][a-z0-9]*)\b[^>]*>/i };
export function itemUiverse(peca, pasta, arquivo, texto) {
  const m = arquivo.match(/^(.+)_([a-z]+-[a-z]+-\d+)\.html$/i);
  if (!m) return null;
  const [, autor, apelido] = m;
  // só o que o trazer acha pelo id e o pedido-estilo aceita: autor curto e sem caractere que o limpar mudaria
  if (autor.length > 40 || !/^[A-Za-z0-9_.-]+$/.test(autor)) return null;
  const tags = ((texto.match(/Tags:\s*([^\n*]*?)\s*(?:\*\/|-->|\n)/) || [, ''])[1]).split(',').map((t) => limpar(t, 24).toLowerCase()).filter(Boolean).slice(0, 8);
  const html = texto.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  const tag = html.match(ALVO[peca]) || html.match(/<([a-z][a-z0-9]*)\b[^>]*>/i);
  if (!tag) return null;
  const classes = ((tag[0].match(/\bclass\s*=\s*"([^"]*)"/i) || [, ''])[1]).trim();
  const lista = classes.split(/\s+/).filter(Boolean);
  const estilos = (texto.match(/<style[^>]*>([\s\S]*?)<\/style>/i) || [, ''])[1];
  let previa;
  if (estilos.trim()) {
    const regras = lerCss(estilos);
    const dele = (sel) => sel.split(',').map((s) => s.trim()).some((s) => lista.some((c) => s === `.${c}` || s === `${tag[1].toLowerCase()}.${c}`) || s === tag[1].toLowerCase());
    const dec = Object.assign({}, ...regras.filter((r) => dele(r.sel)).map((r) => r.dec));
    previa = previaDeCss(dec);
  } else previa = previaDeTailwind(classes);
  if (Object.keys(previa).length < 2) return null; // sem forma que se leia: fora do catálogo
  const principal = lista.find((c) => /^[a-z][a-z-]{2,30}$/i.test(c) && !GENERICOS.test(c) && !/^(flex|grid|relative|absolute|group|text-|bg-|p-|px-|py-|rounded|border|shadow|font-|h-|w-)/.test(c));
  const nome = limpar((principal || apelido).replace(/[-_]+/g, ' ').replace(/\d+$/, '').trim(), 40);
  return { id: `uiverse:${pasta}/${limpar(autor, 40)}_${apelido}`, fonte: 'uiverse', peca, nome: nome.charAt(0).toUpperCase() + nome.slice(1), autor: limpar(autor, 40), tags,
    licenca: 'MIT', link: `https://uiverse.io/${encodeURIComponent(autor)}/${encodeURIComponent(apelido)}`, previa };
}

// ---------- shadcn ----------
export function itensShadcn(peca, item, json) {
  const arq = (json.files || []).find((f) => typeof f.content === 'string');
  if (!arq) return [];
  const t = arq.content;
  const base = { fonte: 'shadcn', peca, autor: 'shadcn', licenca: 'MIT', link: `https://ui.shadcn.com/docs/components/${item}` };
  const nomeItem = { button: 'Botão', input: 'Campo', textarea: 'Área de texto', card: 'Cartão', alert: 'Alerta', tabs: 'Abas' }[item] || item;
  const cva = t.match(/cva\(\s*"([^"]*)"\s*,\s*\{([\s\S]*?)\n\s*defaultVariants/);
  if (cva) {
    const [, raiz, corpo] = cva;
    const bloco = (nome) => { const m = corpo.match(new RegExp(`${nome}:\\s*\\{([\\s\\S]*?)\\n\\s{6}\\}`)); return m ? m[1] : ''; };
    const pares = (b) => [...b.matchAll(/(?:"([\w-]+)"|([\w-]+)):\s*\n?\s*"([^"]*)"/g)].map((x) => [x[1] || x[2], x[3]]);
    const tam = Object.fromEntries(pares(bloco('size')));
    const VAR = { default: 'Padrão', secondary: 'Secundário', outline: 'Contorno', ghost: 'Fantasma', line: 'Linha' };
    return pares(bloco('variant')).filter(([v]) => !['link', 'destructive'].includes(v)).map(([v, cls]) => ({ ...base, id: `shadcn:${item}/${v}`, nome: `${nomeItem} ${VAR[v] || v}`, tags: [item, v],
      previa: previaDeTailwind(`${raiz} ${tam.default || ''} ${cls}`) })).filter((x) => Object.keys(x.previa).length >= 2);
  }
  // sem variantes: a classe do primeiro className do arquivo (a peça de fora: Card, Input, TabsList)
  const alvo = item === 'tabs' ? (t.match(/function TabsList[\s\S]*?className=\{cn\(\s*"([^"]*)"/) || [])[1] : (t.match(/className=\{cn\(\s*"([^"]*)"/) || [])[1];
  if (!alvo) return [];
  const previa = previaDeTailwind(alvo);
  return Object.keys(previa).length >= 2 ? [{ ...base, id: `shadcn:${item}`, nome: nomeItem, tags: [item], previa }] : [];
}

// ---------- HyperUI ----------
const palavrasTag = (s) => String(s).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
export function itemHyperui(peca, pasta, arquivo, texto) {
  const m = arquivo.match(/^(\d{1,3})\.html$/);
  if (!m) return null;
  const titulo = limpar((texto.match(/<title>([^<]*)<\/title>/i) || [, ''])[1].split(' - ')[0], 40);
  const corpo = (texto.match(/<body[^>]*>([\s\S]*)<\/body>/i) || [, texto])[1].replace(/<!--[\s\S]*?-->/g, '');
  const tag = corpo.match(ALVO[peca] || /<([a-z][a-z0-9]*)\b[^>]*>/i) || corpo.match(/<([a-z][a-z0-9]*)\b[^>]*>/i);
  if (!tag) return null;
  const classes = ((tag[0].match(/\bclass\s*=\s*"([^"]*)"/i) || [, ''])[1]).replace(/\s+/g, ' ').trim();
  const previa = previaDeTailwind(classes);
  if (Object.keys(previa).length < 2) return null;
  const nome = titulo || `${pasta.split('/')[1]} ${m[1]}`;
  return { id: `hyperui:${pasta}/${m[1]}`, fonte: 'hyperui', peca, nome: nome.charAt(0).toUpperCase() + nome.slice(1), autor: 'Mark Mead',
    tags: [...new Set([...palavrasTag(`${pasta.split('/')[1]} ${titulo}`), ...(previa.r >= 999 ? ['pill', 'rounded'] : []), ...(previa.sh ? ['shadow'] : []), ...(previa.bw ? ['border'] : [])])].slice(0, 8), licenca: 'MIT', link: `https://www.hyperui.dev/components/${pasta}`, previa };
}

// ---------- baixar e montar o catálogo ----------
async function baixar(url, destino) {
  const r = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { 'user-agent': 'dn-design-system' } });
  if (!r.ok) throw new Error(`${url} respondeu ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > 40 * 1048576) throw new Error(`${url} veio grande demais`);
  writeFileSync(destino, buf);
}
async function baixarUiverse() {
  mkdirSync(CACHE, { recursive: true });
  const tgz = join(CACHE, 'uiverse.tar.gz');
  await baixar(URL_UIV, tgz);
  const tmp = join(CACHE, 'uiverse-novo');
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  const pastas = [...new Set(Object.values(PASTAS_UIV).flat())].map((p) => `galaxy-main/${p}`);
  // caminhos relativos (cwd = cache): o tar do Git Bash lê "C:" como máquina remota
  const r = spawnSync('tar', ['-xzf', 'uiverse.tar.gz', '-C', 'uiverse-novo', ...pastas, 'galaxy-main/LICENSE'], { encoding: 'utf8', cwd: CACHE });
  if (r.status !== 0) throw new Error(`não abri o pacote do Uiverse (tar): ${(r.stderr || r.error?.message || '').slice(0, 200)}`);
  // copia para -pronto e só então troca: uma cópia que falha no meio não apaga o cache que funcionava
  const pronto = `${UIV}-pronto`;
  rmSync(pronto, { recursive: true, force: true }); mkdirSync(pronto, { recursive: true });
  for (const p of [...new Set(Object.values(PASTAS_UIV).flat()), 'LICENSE']) {
    const de = join(tmp, 'galaxy-main', p);
    if (!existsSync(de)) continue;
    if (statSync(de).isDirectory()) { mkdirSync(join(pronto, p)); for (const f of readdirSync(de)) if (f.endsWith('.html')) copyFileSync(join(de, f), join(pronto, p, f)); }
    else copyFileSync(de, join(pronto, p));
  }
  rmSync(UIV, { recursive: true, force: true }); renameSync(pronto, UIV);
  rmSync(tmp, { recursive: true, force: true }); rmSync(tgz, { force: true });
}
async function baixarHyperui() {
  mkdirSync(CACHE, { recursive: true });
  const tgz = join(CACHE, 'hyperui.tar.gz');
  await baixar(URL_HYP, tgz);
  const tmp = join(CACHE, 'hyperui-novo');
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  const pastas = [...new Set(Object.values(PASTAS_HYP).flat())].map((p) => `hyperui-main/public/examples/${p}`);
  // caminhos relativos (cwd = cache): o tar do Git Bash lê "C:" como máquina remota
  const r = spawnSync('tar', ['-xzf', 'hyperui.tar.gz', '-C', 'hyperui-novo', ...pastas, 'hyperui-main/LICENSE'], { encoding: 'utf8', cwd: CACHE });
  if (r.status !== 0) throw new Error(`não abri o pacote do HyperUI (tar): ${(r.stderr || r.error?.message || '').slice(0, 200)}`);
  if (!existsSync(join(tmp, 'hyperui-main', 'LICENSE'))) throw new Error('o pacote do HyperUI veio sem LICENSE');
  const pronto = `${HYP}-pronto`;
  rmSync(pronto, { recursive: true, force: true }); mkdirSync(pronto, { recursive: true });
  copyFileSync(join(tmp, 'hyperui-main', 'LICENSE'), join(pronto, 'LICENSE'));
  for (const p of [...new Set(Object.values(PASTAS_HYP).flat())]) {
    const de = join(tmp, 'hyperui-main', 'public', 'examples', p);
    if (!existsSync(de)) continue;
    mkdirSync(join(pronto, p), { recursive: true });
    for (const f of readdirSync(de)) if (/^\d{1,3}\.html$/.test(f)) copyFileSync(join(de, f), join(pronto, p, f));
  }
  rmSync(HYP, { recursive: true, force: true }); renameSync(pronto, HYP);
  rmSync(tmp, { recursive: true, force: true }); rmSync(tgz, { force: true });
}
async function baixarShadcn() {
  mkdirSync(SHD, { recursive: true });
  await baixar(URL_LIC_SHD, join(SHD, 'LICENSE.md')); // a licença primeiro: sem ela, nada do shadcn entra
  for (const item of [...new Set(Object.values(ITENS_SHD).flat())]) await baixar(URL_SHD(item), join(SHD, `${item}.json`));
}
function montarCatalogo({ baixadoEm = new Date().toISOString(), falhas = [] } = {}) {
  const pecas = {};
  for (const peca of new Set([...Object.keys(PASTAS_UIV), ...Object.keys(ITENS_SHD), ...Object.keys(PASTAS_HYP)])) {
    const itens = [];
    for (const item of ITENS_SHD[peca] || []) {
      const arq = join(SHD, `${item}.json`);
      if (existsSync(arq)) try { itens.push(...itensShadcn(peca, item, JSON.parse(readFileSync(arq, 'utf8')))); } catch { /* item com defeito fica de fora */ }
    }
    for (const pasta of PASTAS_HYP[peca] || []) {
      const dir = join(HYP, pasta);
      if (!existsSync(dir)) continue;
      for (const f of readdirSync(dir).sort((a, b) => parseInt(a, 10) - parseInt(b, 10))) {
        try { const it = itemHyperui(peca, pasta, f, readFileSync(join(dir, f), 'utf8')); if (it) itens.push(it); } catch { /* idem */ }
      }
    }
    const uiv = [];
    for (const pasta of PASTAS_UIV[peca] || []) {
      const dir = join(UIV, pasta);
      if (!existsSync(dir)) continue;
      for (const f of readdirSync(dir).sort()) {
        try { const it = itemUiverse(peca, pasta, f, readFileSync(join(dir, f), 'utf8')); if (it) uiv.push(it); } catch { /* idem */ }
      }
    }
    // os mais descritos (mais etiquetas e mais forma lida) primeiro, até o teto
    uiv.sort((a, b) => (b.tags.length + Object.keys(b.previa).length) - (a.tags.length + Object.keys(a.previa).length) || a.id.localeCompare(b.id));
    pecas[peca] = [...itens, ...uiv.slice(0, MAX_POR_PECA)];
  }
  const cat = { versao: VERSAO_CATALOGO, baixadoEm, fontes: FONTES, pecas, ...(falhas.length ? { falhas } : {}) };
  writeFileSync(ARQ_CATALOGO, JSON.stringify(cat));
  return cat;
}
export function lerCatalogo() {
  try { const c = JSON.parse(readFileSync(ARQ_CATALOGO, 'utf8')); return c.versao === VERSAO_CATALOGO ? c : null; } catch { return null; }
}
export async function garantirCatalogo({ atualizar = false } = {}) {
  const atual = lerCatalogo();
  if (atual && !atualizar && Date.now() - Date.parse(atual.baixadoEm) < VALIDADE) return atual;
  garantirPessoal();
  const falhas = [];
  try { await baixarUiverse(); } catch (e) { falhas.push(`Uiverse: ${e.message}`); }
  try { await baixarShadcn(); } catch (e) { falhas.push(`shadcn: ${e.message}`); }
  try { await baixarHyperui(); } catch (e) { falhas.push(`HyperUI: ${e.message}`); }
  // sem rede: fica o catálogo velho (se houver), refeito com o que estiver no cache e com a data ANTIGA (ou a época 0,
  // sem catálogo anterior), para a próxima montagem com rede tentar de novo em vez de esperar 7 dias
  const baixadoEm = falhas.length ? (atual?.baixadoEm || new Date(0).toISOString()) : new Date().toISOString();
  const cat = existsSync(UIV) || existsSync(SHD) || existsSync(HYP) ? montarCatalogo({ baixadoEm, falhas }) : null;
  if (!cat && falhas.length) throw new Error(falhas.join('; '));
  return cat;
}
// Para a vitrine: o catálogo do cache (baixa se faltar; sem rede, null e a aba Internet diz por quê)
export async function catalogoDaVitrine() {
  try { return await garantirCatalogo(); } catch { return lerCatalogo(); }
}

// ---------- busca (a mesma régua da vitrine) ----------
export const SINONIMOS = { arredondado: 'rounded round pill', pilula: 'pill rounded', brilho: 'glow shine shiny', sombra: 'shadow', contorno: 'outline border', gradiente: 'gradient',
  vidro: 'glass glassmorphism', animado: 'animated animation hover', simples: 'simple minimal clean', escuro: 'dark', claro: 'light', brutal: 'brutalist brutalism neubrutalism',
  neon: 'neon glow', '3d': '3d', borda: 'border outline', quadrado: 'square', moderno: 'modern', fofo: 'cute', colorido: 'colorful gradient', sublinhado: 'underline', busca: 'search' };
const normal = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function buscar(itens, texto, fontes) {
  const palavras = normal(texto).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !['de', 'do', 'da', 'com', 'e', 'o', 'a', 'um', 'uma', 'botao', 'campo', 'cartao'].includes(w));
  const filtrados = itens.filter((x) => !fontes || fontes.includes(x.fonte));
  if (!palavras.length) return filtrados;
  const nota = (x) => palavras.reduce((s, w) => {
    const alvo = [w, ...(SINONIMOS[w] || '').split(' ').filter(Boolean)];
    const em = (t) => alvo.some((a) => normal(t).includes(a));
    return s + (x.tags.some(em) ? 3 : 0) + (em(x.nome) ? 2 : 0) + (em(x.autor) ? 1 : 0);
  }, 0);
  return filtrados.map((x) => [x, nota(x)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([x]) => x);
}

// ---------- trazer uma peça para a pasta pessoal ----------
export function trazer(id, peca, nome) {
  const cat = lerCatalogo();
  if (!cat) throw new Error('Não há catálogo no cache: rode node buscar.mjs --catalogo.');
  if (!NOME_VARIANTE.test(nome) || nome.length > 40) throw new Error(`Nome inválido: "${nome}" (minúsculas, números e hífen).`);
  const item = (cat.pecas[peca] || []).find((x) => x.id === id);
  if (!item) throw new Error(`"${id}" não está no catálogo de ${peca}.`);
  let fonte; let licenca;
  if (item.fonte === 'uiverse') {
    const rel = id.slice('uiverse:'.length); const [pasta, arq] = rel.split('/');
    if (!PASTAS_UIV[peca]?.includes(pasta) || !arq || basename(arq) !== arq || arq.includes('..')) throw new Error(`Id inválido: ${id}`);
    fonte = join(UIV, pasta, `${arq}.html`); licenca = join(UIV, 'LICENSE');
  } else if (item.fonte === 'hyperui') {
    const rel = id.slice('hyperui:'.length); const i = rel.lastIndexOf('/'); const pasta = rel.slice(0, i); const arq = rel.slice(i + 1);
    if (!PASTAS_HYP[peca]?.includes(pasta) || !/^\d{1,3}$/.test(arq)) throw new Error(`Id inválido: ${id}`);
    fonte = join(HYP, pasta, `${arq}.html`); licenca = join(HYP, 'LICENSE');
  } else {
    const item2 = id.slice('shadcn:'.length).split('/')[0];
    if (!ITENS_SHD[peca]?.includes(item2)) throw new Error(`Id inválido: ${id}`);
    fonte = join(SHD, `${item2}.json`); licenca = join(SHD, 'LICENSE.md');
  }
  if (!existsSync(fonte)) throw new Error(`A fonte de "${id}" não está no cache: rode node buscar.mjs --catalogo --atualizar.`);
  // a MIT pede o aviso de copyright e o texto da licença junto: sem o arquivo de licença, a peça não vem
  const textoLicenca = existsSync(licenca) ? readFileSync(licenca, 'utf8') : '';
  if (!/copyright/i.test(textoLicenca)) throw new Error(`A licença de ${FONTES[item.fonte].nome} não está no cache: rode node buscar.mjs --catalogo --atualizar.`);
  const dir = join(BIB_PESSOAL, 'origens', peca, nome);
  const novo = !existsSync(dir);
  mkdirSync(dir, { recursive: true });
  const credito = item.fonte === 'uiverse' ? `Uiverse.io · por ${item.autor} · licença MIT · ${item.link}` : item.fonte === 'hyperui' ? `HyperUI · por Mark Mead · licença MIT · ${item.link}` : `shadcn/ui · licença MIT · ${item.link}`;
  try {
    if (item.fonte !== 'shadcn') copyFileSync(fonte, join(dir, 'fonte.html'));
    else { const j = JSON.parse(readFileSync(fonte, 'utf8')); writeFileSync(join(dir, 'fonte.tsx'), (j.files || []).map((f) => `// ${f.path}\n${f.content}`).join('\n\n')); }
    writeFileSync(join(dir, 'LICENSE.txt'), `${credito}\n\n${textoLicenca}\n`);
  } catch (e) { if (novo) rmSync(dir, { recursive: true, force: true }); throw e; }
  const origem = { id, fonte: item.fonte, nome: item.nome, autor: item.autor, licenca: item.licenca, link: item.link, variante: item.fonte === 'shadcn' ? id.split('/')[1] || null : null, trazidoEm: new Date().toISOString() };
  writeFileSync(join(dir, 'origem.json'), JSON.stringify(origem, null, 2));
  return { pasta: dir, arquivo: join(dir, item.fonte === 'shadcn' ? 'fonte.tsx' : 'fonte.html'), licenca: join(dir, 'LICENSE.txt'), origem, linhaFicha: `Origem: ${credito}` };
}

// ---------- linha de comando ----------
if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const sair = (msg) => { console.error(msg); process.exit(1); };
  let args;
  try {
    ({ values: args } = parseArgs({ strict: true, allowPositionals: false, options: {
      catalogo: { type: 'boolean' }, atualizar: { type: 'boolean' }, peca: { type: 'string' }, texto: { type: 'string' }, max: { type: 'string' },
      trazer: { type: 'string' }, nome: { type: 'string' }, fontes: { type: 'string' } } }));
  } catch (e) { sair(`Argumento inválido: ${e.message}\nUso: --catalogo [--atualizar] | --peca P --texto "..." | --trazer ID --peca P --nome NOME`); }
  try {
    if (args.catalogo) {
      const c = await garantirCatalogo({ atualizar: !!args.atualizar });
      console.log(`Catálogo (${c.baixadoEm.slice(0, 10)}) em ${ARQ_CATALOGO}: ${Object.entries(c.pecas).map(([p, l]) => `${p} ${l.length}`).join(', ')}${c.falhas ? `\nAvisos: ${c.falhas.join('; ')}` : ''}`);
    } else if (args.trazer) {
      if (!args.peca || !args.nome) sair('--trazer precisa de --peca e --nome.');
      console.log(JSON.stringify(trazer(args.trazer, args.peca, args.nome), null, 2));
    } else if (args.peca) {
      const c = await garantirCatalogo();
      const r = buscar(c.pecas[args.peca] || [], args.texto || '', args.fontes ? args.fontes.split(',') : null).slice(0, +args.max || 8);
      console.log(JSON.stringify(r.map(({ id, nome, autor, tags, licenca, link }) => ({ id, nome, autor, tags, licenca, link })), null, 2));
    } else sair('Use --catalogo, --peca P --texto "..." ou --trazer ID --peca P --nome NOME.');
  } catch (e) { sair(e.message); }
}
