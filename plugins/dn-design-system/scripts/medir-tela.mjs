#!/usr/bin/env node
// Mede uma tela HTML contra o design system exportado: rolagem lateral, corte, contraste, proporção de cor,
// cor fixa, alvo de toque e classe de peça inventada, em 1440 e 375 px. Grava as capturas e um relatorio.json.
//
// Uso (na raiz do projeto):
//   node .claude/skills/ds-NOME/medir-tela.mjs --tela telas/x.html [--skill .claude/skills/ds-NOME] [--saida medidas] [--larguras 1440,375]
// Precisa do Playwright (npm i -D playwright; npx playwright install chromium). Se ele estiver em outra pasta: --pw PASTA.
import { readFileSync, existsSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve, join, dirname, basename, sep } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

let args;
try {
  ({ values: args } = parseArgs({ strict: true, options: {
    tela: { type: 'string' }, skill: { type: 'string' }, saida: { type: 'string' }, larguras: { type: 'string' }, pw: { type: 'string' } } }));
} catch (e) { sair(`Argumento inválido: ${e.message}`); }
if (!args.tela) sair('Diga a tela: --tela caminho/da/tela.html');
const tela = resolve(args.tela);
if (!existsSync(tela)) sair(`Tela não encontrada: ${tela}`);
const skill = resolve(args.skill || acharSkill());
const saida = resolve(args.saida || join(dirname(tela), 'medidas'));
const larguras = (args.larguras || '1440,375').split(',').map((s) => Number(s.trim()));
if (!larguras.length || larguras.some((n) => !Number.isInteger(n) || n <= 0)) sair(`Larguras inválidas: "${args.larguras}". Use números separados por vírgula, ex. 1440,375`);
mkdirSync(saida, { recursive: true });

function sair(msg) { console.error(msg); process.exit(1); }
function acharSkill() {
  const aqui = dirname(fileURLToPath(import.meta.url));
  if (existsSync(join(aqui, 'tokens.css'))) return aqui;
  const base = resolve('.claude', 'skills');
  const ds = existsSync(base) ? readdirSync(base).filter((d) => d.startsWith('ds-')) : [];
  if (ds.length !== 1) sair(`Diga qual skill usar: --skill .claude/skills/ds-NOME (achei ${ds.length})`);
  return join(base, ds[0]);
}
async function carregarPlaywright() {
  const lugares = [args.pw, process.cwd(), dirname(tela)].filter(Boolean);
  for (const l of lugares) {
    try { return createRequire(join(resolve(l), 'x.js'))('playwright'); } catch {}
  }
  try { return await import('playwright'); } catch {}
  sair('Playwright não encontrado. Instale: npm i -D playwright && npx playwright install chromium  (ou --pw PASTA)');
}

// ---------- tokens, proporção, aceitos e classes das peças ----------
const tokensCss = readFileSync(join(skill, 'tokens.css'), 'utf8');
const tokens = {};
for (const m of tokensCss.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/g)) tokens[m[1]] = m[2].toUpperCase();
const exp = existsSync(join(skill, 'exportacao.json')) ? JSON.parse(readFileSync(join(skill, 'exportacao.json'), 'utf8')) : {};
// proporção só se mede quando os tokens dos papéis estão no tokens.css (exportação parcial pode vir sem cores)
const proporcao = (exp.proporcao || []).every((p) => tokens[p.token]) ? (exp.proporcao || []) : [];
const hexAceitos = (exp.aceitos || []).map((a) => {
  const [f, b] = String(a.par).split('/').map((s) => s.trim());
  return [a.frente || tokens[f], a.fundo || tokens[b]].filter(Boolean).map((h) => h.toUpperCase());
}).filter((p) => p.length === 2);
const classesPecas = new Set();
const pastaPecas = join(skill, 'pecas');
if (existsSync(pastaPecas)) for (const f of readdirSync(pastaPecas)) {
  // tira os comentários: a ficha cita classes de exemplo que não são definições
  const css = readFileSync(join(pastaPecas, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/\.([a-zA-Z][a-zA-Z0-9_-]*)/g)) classesPecas.add(m[1]);
}
// prefixos das peças: classe que começa assim e não existe nas peças é peça inventada
const prefixos = [...new Set([...classesPecas].map((c) => c.split(/--|__/)[0]))].filter((p) => p.length > 1);

// ---------- cor fixa no CSS da tela (fora dos tokens e das peças) ----------
const html = readFileSync(tela, 'utf8');
const cssDaTela = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
// CSS próprio da tela: <link> local (aspas simples ou duplas, com ?v=) e @import, menos os arquivos da skill
const daSkill = (p) => p === skill || p.startsWith(skill + sep);
const lidos = new Set();
function lerCssLocal(caminho, base) {
  const p = resolve(base, caminho.split(/[?#]/)[0]);
  if (lidos.has(p) || daSkill(p) || !existsSync(p)) return;
  lidos.add(p);
  const css = readFileSync(p, 'utf8');
  cssDaTela.push(css);
  for (const m of css.matchAll(/@import\s+(?:url\()?\s*["']?([^"')\s]+\.css[^"')\s]*)/gi)) if (!/^https?:/i.test(m[1])) lerCssLocal(m[1], dirname(p));
}
for (const m of html.matchAll(/<link\b[^>]*\bhref\s*=\s*["']([^"']+\.css(?:[?#][^"']*)?)["']/gi)) if (!/^https?:/i.test(m[1])) lerCssLocal(m[1], dirname(tela));
// @import dentro de <style> resolve pela pasta da tela (os de arquivos .css já foram seguidos pela pasta do arquivo)
for (const css of [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1])) for (const m of css.matchAll(/@import\s+(?:url\()?\s*["']?([^"')\s]+\.css[^"')\s]*)/gi)) if (!/^https?:/i.test(m[1])) lerCssLocal(m[1], dirname(tela));
const estilosInline = [...html.matchAll(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/gi)].map((m) => m[2]);
// cor fixa: olha só o VALOR de cada declaração (seletor #id não conta); token local da tela com cor (--x: #f00) também é cor fixa
const NOMES_COR = 'aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen';
const reCor = new RegExp(`#[0-9a-fA-F]{3,8}\\b|\\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\\(|(?<![\\w-])(?:${NOMES_COR})(?![\\w-])`, 'i');
const PROPS_SEM_COR = /^(font|font-family|content|grid-area|grid-template-areas|animation|animation-name|transition|transition-property|will-change|counter-reset|counter-increment|list-style-type)$/i;
const corFixa = [];
// só o miolo das chaves { } é declaração: seletor (#id, :not(.red)) fica de fora
const declaracoes = [
  ...cssDaTela.flatMap((css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\{([^{}]*)\}/g)].map((m) => m[1])),
  ...estilosInline,
];
for (const bloco of declaracoes) {
  const semComent = bloco.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"[^"]*"|'[^']*'/g, '""');
  for (const m of semComent.matchAll(/([a-zA-Z-][\w-]*)\s*:\s*([^;{}]+)/g)) {
    const [, prop, valor] = m;
    if (PROPS_SEM_COR.test(prop)) continue;
    let v = valor.replace(/url\([^)]*\)/gi, ''); // nome de arquivo ou #id dentro de url() não é cor
    for (let i = 0; i < 4; i++) v = v.replace(/var\([^()]*(\([^()]*\))*[^()]*\)/g, ''); // reserva dentro de var() não conta
    if (reCor.test(v)) corFixa.push(`${prop}: ${valor.trim()}`.slice(0, 140));
  }
}

// ---------- medida no navegador ----------
const pw = await carregarPlaywright();
const browser = await pw.chromium.launch();
const relatorio = { tela, skill: basename(skill), data: new Date().toISOString().slice(0, 10), larguras: {}, corFixa, aceitos: exp.aceitos || [] };

for (const largura of larguras) {
  const page = await browser.newPage({ viewport: { width: largura, height: 900 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(tela).href, { waitUntil: 'networkidle' }).catch(() => page.goto(pathToFileURL(tela).href));
  await page.waitForTimeout(400);
  const m = await page.evaluate(({ prefixos, classesPecas, largura }) => {
    const vw = document.documentElement.clientWidth;
    const visivel = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0 && r.width > 0 && r.height > 0; };
    const nome = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList.length ? '.' + [...el.classList].join('.') : '');
    const rgb = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
    const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const hex = ({ r, g, b }) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
    const mistura = (cima, baixo) => ({ r: cima.r * cima.a + baixo.r * (1 - cima.a), g: cima.g * cima.a + baixo.g * (1 - cima.a), b: cima.b * cima.a + baixo.b * (1 - cima.a), a: 1 });
    const fundoDe = (el) => { const pilha = []; for (let e = el; e; e = e.parentElement) {
        const s = getComputedStyle(e); if (s.backgroundImage !== 'none' && !s.backgroundImage.startsWith('url(')) return null;
        const c = rgb(s.backgroundColor); if (c && c.a > 0) { pilha.push(c); if (c.a >= 1) break; } }
      let cor = { r: 255, g: 255, b: 255, a: 1 }; for (const c of pilha.reverse()) cor = mistura(c, cor); return cor; };

    // rolagem lateral e corte
    const rolagemLateral = document.documentElement.scrollWidth > vw + 1;
    const foraDaJanela = [];
    const todos = [...document.body.querySelectorAll('*')].filter(visivel);
    for (const el of todos) { const r = el.getBoundingClientRect();
      if (r.width <= 1 && r.height <= 1) continue; // input escondido para leitor de tela
      if (r.right > vw + 1 || r.left < -1) { let p = el.parentElement, cortadoPeloPai = false, escondidoNaPagina = false;
        for (; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o !== 'visible') {
          // overflow-x escondido no body/html não conserta: só esconde a rolagem e corta o conteúdo
          if (p === document.body || p === document.documentElement) escondidoNaPagina = true; else cortadoPeloPai = true; break; } }
        if (!cortadoPeloPai) foraDaJanela.push(`${nome(el)} (${Math.round(r.left)}..${Math.round(r.right)} px)${escondidoNaPagina ? ' escondido por overflow-x no body/html' : ''}`); } }
    // texto cortado (reticências ou overflow escondido com conteúdo maior)
    // .so-leitor (texto só para leitor de tela) é cortado de propósito: fica de fora, com tudo o que estiver dentro dele
    const textoCortado = todos.filter((el) => !el.closest('.so-leitor') && el.children.length === 0 && el.textContent.trim() &&
      (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible')).map(nome);

    // contraste de todo texto visível
    const contraste = [];
    for (const el of todos) {
      const temTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!temTexto) continue;
      const s = getComputedStyle(el); const cor = rgb(s.color); const fundo = fundoDe(el);
      if (!cor || !fundo) { contraste.push({ el: nome(el), razao: null, nota: 'fundo com gradiente: medir à mão' }); continue; }
      const c = cor.a < 1 ? mistura(cor, fundo) : cor;
      const l1 = lum(c), l2 = lum(fundo); const razao = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const px = parseFloat(s.fontSize), peso = +s.fontWeight;
      const grande = px >= 24 || (px >= 18.66 && peso >= 700);
      contraste.push({ el: nome(el), texto: el.textContent.trim().slice(0, 40), cor: hex(c), fundo: hex(fundo), razao: +razao.toFixed(2), minimo: grande ? 3 : 4.5 });
    }

    // alvo de toque (só faz sentido no celular)
    const toque = [];
    if (largura < 768) for (const el of document.querySelectorAll('a[href],button,select,textarea,input:not([type=hidden]),[role=button],[tabindex]:not([tabindex="-1"])')) {
      let alvo = el; let r = el.getBoundingClientRect();
      // o alvo de um campo é a caixa da peça (.entrada) ou o rótulo que envolve o input escondido; um botão dentro da caixa (limpar) é medido sozinho
      const caixa = (el.matches('input,select,textarea') && el.closest('.entrada')) || ((!visivel(el) || r.width < 2 || r.height < 2) ? el.closest('label') : null);
      if (caixa) { alvo = caixa; r = alvo.getBoundingClientRect(); }
      if (!visivel(alvo)) continue;
      // link dentro de uma frase não precisa de 44 px (WCAG 2.5.8, exceção do texto corrido)
      if (el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.parentElement && el.parentElement.textContent.trim().length > el.textContent.trim().length + 3) continue;
      // área de toque aumentada por ::before/::after posicionado (padrão comum) conta
      for (const pse of ['::before', '::after']) { const s = getComputedStyle(el, pse);
        if (s.content !== 'none' && s.position === 'absolute') { const t = parseFloat(s.top), b = parseFloat(s.bottom), le = parseFloat(s.left), ri = parseFloat(s.right);
          if ([t, b, le, ri].every(Number.isFinite)) r = { width: Math.max(r.width, r.width - le - ri), height: Math.max(r.height, r.height - t - b) }; } }
      if (r.height < 44 || r.width < 44) toque.push(`${nome(alvo)} ${Math.round(r.width)}×${Math.round(r.height)}`);
    }

    // classe de peça inventada
    const usadas = new Set(); for (const el of document.querySelectorAll('[class]')) for (const c of el.classList) usadas.add(c);
    const pecas = new Set(classesPecas);
    const inventadas = [...usadas].filter((c) => !pecas.has(c) && prefixos.some((p) => c === p || c.startsWith(p + '--') || c.startsWith(p + '__')));
    const daPeca = [...usadas].filter((c) => pecas.has(c));
    return { vw, altura: document.documentElement.scrollHeight, rolagemLateral, foraDaJanela: foraDaJanela.slice(0, 20), textoCortado: textoCortado.slice(0, 20), contraste, toque, inventadas, classesDasPecasUsadas: daPeca.length };
  }, { prefixos, classesPecas: [...classesPecas], largura });

  const arq = join(saida, `${basename(tela, '.html')}-${largura}.png`);
  const png = await page.screenshot({ path: arq, fullPage: true });

  // proporção de cor por área: cada pixel vai para o token mais próximo
  const prop = await page.evaluate(async ({ dataUrl, tokens }) => {
    const img = new Image(); img.src = dataUrl; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, cv.width, cv.height).data;
    const lista = Object.entries(tokens).map(([k, h]) => [k, parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
    const conta = {}; let total = 0;
    for (let i = 0; i < d.length; i += 16) { // 1 a cada 4 pixels basta
      let melhor = 'outros', dist = 40 * 40 * 3;
      for (const [k, r, g, b] of lista) { const x = (d[i] - r) ** 2 + (d[i + 1] - g) ** 2 + (d[i + 2] - b) ** 2; if (x < dist) { dist = x; melhor = k; } }
      conta[melhor] = (conta[melhor] || 0) + 1; total++;
    }
    for (const k in conta) conta[k] = +(100 * conta[k] / total).toFixed(1);
    return conta;
  }, { dataUrl: 'data:image/png;base64,' + png.toString('base64'), tokens: Object.fromEntries(Object.entries(tokens).filter(([, h]) => h.length === 7)) });

  // família de cada papel: o token do papel e os vizinhos de superfície (fundo) ou de tom (primaria).
  // A conta é por cor: dois tokens com o mesmo HEX (ex. texto = secundaria) são a mesma área.
  const familia = (t) => t === 'fundo' ? ['fundo', 'superficie', 'superficie-2', 'borda'] : t === 'primaria' ? ['primaria', 'primaria-forte'] : [t];
  const porCor = {};
  for (const [t, pct] of Object.entries(prop)) { const h = tokens[t] || t; porCor[h] = (porCor[h] || 0) + pct; }
  const usados = new Set();
  const papeis = proporcao.map((p) => { const cores = [...new Set(familia(p.token).map((t) => tokens[t]).filter(Boolean))].filter((h) => !usados.has(h));
    cores.forEach((h) => usados.add(h));
    return { papel: p.papel, token: p.token, alvo: p.pct, bruto: +cores.reduce((s, h) => s + (porCor[h] || 0), 0).toFixed(1) }; });
  const soma = papeis.reduce((s, p) => s + p.bruto, 0) || 1;
  for (const p of papeis) { p.medido = +(100 * p.bruto / soma).toFixed(1); p.ok = Math.abs(p.medido - p.alvo) <= 10; p.baixo = p.alvo <= 20 && p.medido < p.alvo / 2; }

  const ehAceito = (c) => hexAceitos.some(([a, b]) => a === c.cor && b === c.fundo); // só no sentido aceito (frente sobre fundo)
  const reprovados = m.contraste.filter((c) => c.razao !== null && c.razao < c.minimo);
  relatorio.larguras[largura] = {
    captura: arq, alturaDaPagina: m.altura,
    rolagemLateral: m.rolagemLateral, foraDaJanela: m.foraDaJanela, textoCortado: m.textoCortado,
    contraste: { textos: m.contraste.length, abaixo: reprovados.filter((c) => !ehAceito(c)), aceitos: reprovados.filter(ehAceito).length, semMedida: m.contraste.filter((c) => c.razao === null) },
    proporcao: { papeis, porToken: prop },
    toque: m.toque, pecaInventada: m.inventadas, classesDasPecasUsadas: m.classesDasPecasUsadas,
  };
  await page.close();
}
await browser.close();
writeFileSync(join(saida, 'relatorio.json'), JSON.stringify(relatorio, null, 2));

// ---------- resumo ----------
const ok = (b) => (b ? 'ok ' : 'FALHA');
let falhas = 0;
const linha = (cond, txt) => { if (!cond) falhas++; console.log(`  ${ok(cond)} ${txt}`); };
console.log(`Tela: ${tela}\nSkill: ${basename(skill)}`);
linha(!corFixa.length, `cor fixa no CSS da tela: ${corFixa.length}${corFixa.length ? '\n        ' + corFixa.slice(0, 8).join('\n        ') : ''}`);
for (const l of larguras) { const r = relatorio.larguras[l];
  console.log(`\n${l} px (página com ${r.alturaDaPagina} px de altura) · ${r.captura}`);
  linha(!r.rolagemLateral && !r.foraDaJanela.length, `rolagem lateral: ${r.rolagemLateral ? 'sim' : 'não'}; fora da janela: ${r.foraDaJanela.length ? r.foraDaJanela.join(', ') : 'nada'}`);
  linha(!r.textoCortado.length, `texto cortado: ${r.textoCortado.length ? r.textoCortado.join(', ') : 'nada'}`);
  linha(!r.contraste.abaixo.length, `contraste: ${r.contraste.textos} textos, ${r.contraste.abaixo.length} abaixo do mínimo, ${r.contraste.aceitos} em par aceito${r.contraste.abaixo.length ? '\n        ' + r.contraste.abaixo.slice(0, 8).map((c) => `${c.el} "${c.texto}" ${c.cor} sobre ${c.fundo} = ${c.razao} (mín. ${c.minimo})`).join('\n        ') : ''}`);
  if (r.contraste.semMedida.length) console.log(`  aviso ${r.contraste.semMedida.length} texto(s) sobre fundo com gradiente ficaram sem medida de contraste: confira à mão (${r.contraste.semMedida.slice(0, 6).map((c) => c.el).join(', ')})`);
  if (r.proporcao.papeis.length) linha(r.proporcao.papeis.every((p) => p.ok), `proporção: ${r.proporcao.papeis.map((p) => `${p.papel} ${p.medido}% (alvo ${p.alvo}%)`).join(' · ')}`);
  for (const p of r.proporcao.papeis.filter((x) => x.baixo)) console.log(`  aviso ${p.papel} em ${p.medido}%, abaixo da metade do alvo (${p.alvo}%): a tela quase não mostra essa cor; não reprova, mas confira se a ação principal está à vista`);
  if (+l < 768) linha(!r.toque.length, `alvo de toque abaixo de 44 px: ${r.toque.length ? r.toque.slice(0, 10).join(', ') : 'nenhum'}`);
  linha(!r.pecaInventada.length, `peça inventada: ${r.pecaInventada.length ? r.pecaInventada.join(', ') : 'nenhuma'} (classes das peças usadas: ${r.classesDasPecasUsadas})`);
}
console.log(`\n${falhas ? `${falhas} item(ns) a corrigir` : 'Tudo dentro do design system'} · relatório em ${join(saida, 'relatorio.json')}`);
process.exit(falhas ? 2 : 0);
