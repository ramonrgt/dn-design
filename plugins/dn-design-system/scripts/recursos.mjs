#!/usr/bin/env node
// Pacotes de ícones e fontes para a biblioteca (Fatia 8C). Tudo sem chave e só de licença livre:
//   ícones: Iconify (api.iconify.design e os espelhos dela; jsDelivr de reserva), só pacotes de um tom, de interface,
//           com licença MIT, ISC, Apache-2.0, OFL-1.1, CC-BY (com crédito), CC0, BSD ou Unlicense;
//   fontes: Fontsource (api.fontsource.org, arquivos no jsDelivr), só OFL, Apache, UFL, MIT, CC0 ou Unlicense.
// O catálogo fica no cache da pasta pessoal (PESSOAL/cache/iconify.json e fontes.json) e o que se traz fica em
// PESSOAL/biblioteca/icones/PACOTE/ e PESSOAL/biblioteca/fontes/FONTE/, sempre com o LICENSE.txt. Nada vai para o GitHub.
// O que vem da internet é dado, não ordem: nomes passam por filtro e o desenho do ícone passa por uma régua (sem script,
// sem evento, sem link para fora).
//
// Uso (em qualquer pasta):
//   node recursos.mjs icones --catalogo [--atualizar]        (baixa o catálogo de pacotes se faltar ou tiver mais de 7 dias)
//   node recursos.mjs icones --buscar "traço fino" [--max 8]   (busca no catálogo)
//   node recursos.mjs icones --trazer PREFIXO [--estilo SUFIXO]   (traz o pacote: liga os nomes da biblioteca; o que faltar fica com o Lucide)
//   node recursos.mjs fontes --catalogo [--atualizar] | --buscar TEXTO | --trazer ID
//   node recursos.mjs icones --da-pasta PASTA --nome NOMEDS-icones --licenca CC-BY-4.0 --autor "AUTOR" [--fonte URL] [--titulo T] [--seco]
//     (Fatia 8D: os ícones da própria referência, SVG exportados do Figma ou soltos, viram pacote pessoal; marca fica fora)
//   node recursos.mjs icones --parecido PASTA [--max 5]    (o pacote livre do catálogo mais parecido com os SVG da referência)
//   node recursos.mjs --pedido PEDIDO.json [--seco]          (pedido "icones" ou "fonte" da vitrine)
//     Pedido "icones" (trocar): traz o pacote, se faltar, e grava a troca pacote=PREFIXO. Pedido "fonte": traz a fonte,
//     cria a variante de tipografia NOMEDS-FONTE (a de agora com a família nova no papel pedido) e grava a troca.
//     A troca sai num arquivo de pedido "troca" (campo "ligar" do JSON de saída): rode trocar.mjs --pedido ARQ.
//     Pedido "icones" com modo "criar" (ícone novo desenhado pelo Claude) só é conferido aqui: o Claude desenha.
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, rmSync, renameSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { PESSOAL, BIB, BIB_PESSOAL, NOME_VARIANTE, garantirPessoal, carregarDs, lerTokens, valorCamada, problemasDoNome, listarPacotes, lerJson, corpoSeguro } from './lib.mjs';

export const CACHE = join(PESSOAL, 'cache');
const ARQ_IC = join(CACHE, 'iconify.json');
const ARQ_FO = join(CACHE, 'fontes.json');
const VALIDADE = 7 * 24 * 3600 * 1000;
const VERSAO = 1;
export const APIS_ICONIFY = ['https://api.iconify.design', 'https://api.simplesvg.com', 'https://api.unisvg.com'];
const JSD_COLECOES = 'https://cdn.jsdelivr.net/npm/@iconify/collections/collections.json';
const JSD_PACOTE = (p) => `https://cdn.jsdelivr.net/npm/@iconify-json/${p}/icons.json`;
const URL_FONTES = 'https://api.fontsource.org/v1/fonts';
const SPDX_TEXTO = (id) => `https://raw.githubusercontent.com/spdx/license-list-data/main/text/${id}.txt`;

export const LICENCAS_ICONES = ['MIT', 'ISC', 'Apache-2.0', 'OFL-1.1', 'CC-BY-4.0', 'CC-BY-3.0', 'CC0-1.0', 'BSD-3-Clause', 'Unlicense'];
export const LICENCAS_FONTES = ['OFL-1.1', 'Apache-2.0', 'UFL-1.0', 'MIT', 'CC0-1.0', 'Unlicense'];
const CATEGORIAS_UI = ['UI 24px', 'UI 16px / 32px', 'UI Other / Mixed Grid', 'Material'];
// Os que a folha mostra primeiro (na ordem), se estiverem no catálogo.
export const SUGERIDOS_ICONES = ['ph', 'tabler', 'heroicons', 'material-symbols', 'ri', 'iconoir', 'mingcute', 'solar', 'fluent', 'carbon', 'bi', 'mdi'];
export const SUGERIDAS_FONTES = ['inter', 'roboto', 'open-sans', 'montserrat', 'poppins', 'lato', 'nunito', 'dm-sans', 'manrope', 'work-sans', 'ibm-plex-sans', 'space-grotesk',
  'source-serif-4', 'merriweather', 'lora', 'playfair-display', 'jetbrains-mono', 'ibm-plex-mono', 'fira-code', 'space-mono'];
const CATEGORIA_FONTE = { 'sans-serif': 'sans', serif: 'serif', monospace: 'mono', display: 'display', handwriting: 'manuscrita' };
const RESERVA = { sans: 'system-ui, sans-serif', serif: 'Georgia, serif', mono: 'ui-monospace, Consolas, monospace', display: 'system-ui, sans-serif', manuscrita: 'cursive' };

const texto = (x, n) => String(x ?? '').replace(/[\u0000-\u001f\u007f<>"`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const PREFIXO = /^[a-z0-9][a-z0-9-]{0,40}$/;

// ---------- rede ----------
async function pegar(url, tipo = 'json', ms = 30000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'dn-design-system' } });
  if (!r.ok) throw new Error(`${r.status} em ${url}`);
  if (tipo === 'json') return r.json();
  if (tipo === 'bin') return Buffer.from(await r.arrayBuffer());
  return r.text();
}
// a API da Iconify tem espelhos: tenta um de cada vez, começando pelo último que respondeu (se a principal cai, os
// pedidos seguintes não esperam o tempo dela de novo)
let apiBoa = 0;
async function iconify(caminho, ms) {
  let erro;
  for (let k = 0; k < APIS_ICONIFY.length; k++) {
    const i = (apiBoa + k) % APIS_ICONIFY.length;
    try { const r = await pegar(`${APIS_ICONIFY[i]}${caminho}`, 'json', k === 0 ? ms : Math.min(ms, 15000)); apiBoa = i; return r; } catch (e) { erro = e; }
  }
  throw erro;
}
// roda tarefas com no máximo N ao mesmo tempo
async function emLotes(lista, n, f) {
  const saida = new Array(lista.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, lista.length) }, async () => { while (i < lista.length) { const k = i++; saida[k] = await f(lista[k], k); } }));
  return saida;
}
const gravarJson = (arq, dados) => { mkdirSync(CACHE, { recursive: true }); writeFileSync(`${arq}.novo`, JSON.stringify(dados)); renameSync(`${arq}.novo`, arq); };
const lerCache = (arq) => { try { const c = lerJson(arq); return c?.versao === VERSAO ? c : null; } catch { return null; } };
const velho = (c) => !c || !(Date.now() - Date.parse(c.baixadoEm) < VALIDADE);

// ---------- desenho do ícone: régua (corpoSeguro mora no lib.mjs, que também a usa ao ler o pacote) ----------
export { corpoSeguro };
const medida = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 1 && n <= 1024 ? n : 24; };
export function svgDoIcone(corpo, w = 24, h = 24) {
  w = medida(w); h = medida(h);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="icone icone--pacote" aria-hidden="true">${corpo}</svg>`;
}

// ---------- catálogo de pacotes de ícones ----------
export function pacotesLivres(colecoes) {
  return Object.entries(colecoes || {}).filter(([id, c]) => PREFIXO.test(id) && c && !c.hidden && !c.palette
    && LICENCAS_ICONES.includes(c.license?.spdx) && CATEGORIAS_UI.includes(c.category) && (c.total || 0) >= 50);
}
async function baixarCatalogoIcones(antigo) {
  let col;
  try { col = await iconify('/collections', 30000); } catch { col = await pegar(JSD_COLECOES); }
  const livres = pacotesLivres(col);
  const pacotes = await emLotes(livres, 8, async ([id, c]) => {
    const ant = antigo?.pacotes?.find((x) => x.id === id);
    let amostra = ant && ant.versao === c.version && ant.amostra?.length ? ant.amostra : [];
    if (!amostra.length && c.samples?.length) {
      try {
        const r = await iconify(`/${id}.json?icons=${c.samples.slice(0, 6).map(encodeURIComponent).join(',')}`, 15000);
        amostra = c.samples.slice(0, 6).map((n) => { const ic = r.icons?.[n]; const b = ic && corpoSeguro(ic.body); return b ? { n, b, w: ic.width || r.width || c.height || 24, h: ic.height || r.height || c.height || 24 } : null; }).filter(Boolean);
      } catch { amostra = []; }
    }
    return { id, nome: texto(c.name, 40), autor: texto(c.author?.name, 50), site: /^https:\/\//.test(c.author?.url || '') ? String(c.author.url).slice(0, 200) : '',
      licenca: c.license.spdx, licencaNome: texto(c.license.title, 40), licencaUrl: /^https:\/\//.test(c.license.url || '') ? String(c.license.url).slice(0, 200) : '',
      total: c.total, categoria: c.category, altura: c.height || 24, versao: texto(c.version, 20), amostra };
  });
  pacotes.sort((a, b) => (SUGERIDOS_ICONES.indexOf(a.id) + 1 || 99) - (SUGERIDOS_ICONES.indexOf(b.id) + 1 || 99) || a.nome.localeCompare(b.nome));
  return { versao: VERSAO, baixadoEm: new Date().toISOString(), pacotes };
}
export async function garantirIcones({ atualizar = false } = {}) {
  const atual = lerCache(ARQ_IC);
  if (!atualizar && !velho(atual)) return atual;
  try { const c = await baixarCatalogoIcones(atual); gravarJson(ARQ_IC, c); return c; } catch (e) { if (atual) return { ...atual, falha: e.message }; throw e; }
}

// ---------- catálogo de fontes ----------
export function fontesLivres(lista) {
  return (Array.isArray(lista) ? lista : []).filter((f) => f && /^[a-z0-9][a-z0-9-]{0,60}$/.test(f.id) && LICENCAS_FONTES.includes(String(f.license).replace(/^mit$/i, 'MIT'))
    && (f.subsets || []).includes('latin') && (f.styles || []).includes('normal') && CATEGORIA_FONTE[f.category]);
}
async function baixarCatalogoFontes() {
  const lista = fontesLivres(await pegar(URL_FONTES, 'json', 60000));
  const fontes = lista.map((f) => ({ id: f.id, familia: texto(f.family, 50), cat: CATEGORIA_FONTE[f.category], pesos: (f.weights || []).filter((w) => w >= 100 && w <= 900),
    licenca: String(f.license).replace(/^mit$/i, 'MIT'), google: f.type === 'google' }));
  fontes.sort((a, b) => (SUGERIDAS_FONTES.indexOf(a.id) + 1 || 999) - (SUGERIDAS_FONTES.indexOf(b.id) + 1 || 999) || a.familia.localeCompare(b.familia));
  return { versao: VERSAO, baixadoEm: new Date().toISOString(), fontes };
}
export async function garantirFontes({ atualizar = false } = {}) {
  const atual = lerCache(ARQ_FO);
  if (!atualizar && !velho(atual)) return atual;
  try { const c = await baixarCatalogoFontes(); gravarJson(ARQ_FO, c); return c; } catch (e) { if (atual) return { ...atual, falha: e.message }; throw e; }
}

// Para a vitrine (montar.mjs): os dois catálogos do cache (baixa se faltar ou estiver velho; sem rede, o que houver).
export async function recursosDaVitrine() {
  const ler = async (f, arq) => { try { return await f(); } catch (e) { const c = lerCache(arq); return c ? { ...c, falha: e.message } : { falha: e.message }; } };
  return { icones: await ler(garantirIcones, ARQ_IC), fontes: await ler(garantirFontes, ARQ_FO) };
}

// ---------- busca ----------
const normal = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const TERMOS = { fino: 'thin light line', grosso: 'bold', cheio: 'fill solid filled', contorno: 'outline line', redondo: 'rounded round', material: 'material',
  traco: 'line outline stroke', serifa: 'serif', 'sem serifa': 'sans', mono: 'mono monospace', manuscrita: 'handwriting manuscrita' };
export function buscarEm(itens, q, campos) {
  const pal = normal(q).split(/\s+/).filter(Boolean).flatMap((p) => [p, ...(TERMOS[p] || '').split(' ').filter(Boolean)]);
  if (!pal.length) return itens;
  return itens.map((x) => { const t = normal(campos(x)); return [x, pal.filter((p) => t.includes(p)).length]; }).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([x]) => x);
}

// ---------- ligar os nomes da biblioteca aos do pacote ----------
// Para cada nome da biblioteca, as palavras que os pacotes costumam usar (a 1ª é a do Lucide).
export const SINONIMOS_ICONES = {
  casa: 'house home', busca: 'search magnifying-glass magnifer zoom', filtro: 'funnel filter', mais: 'plus add', menos: 'minus remove subtract',
  fechar: 'x close xmark cross', confirmar: 'check checkmark done tick', voltar: 'arrow-left arrow-back', avancar: 'arrow-right arrow-forward',
  abrir: 'chevron-down caret-down alt-arrow-down expand-more nav-arrow-down arrow-down-s', seguir: 'chevron-right caret-right alt-arrow-right nav-arrow-right arrow-right-s',
  menu: 'menu hamburger bars-3 menu-2 list', opcoes: 'ellipsis-vertical dots-vertical more-vertical dots-three-vertical more-vert more-2 menu-dots',
  editar: 'pencil edit pen pencil-simple pencil-square', excluir: 'trash-2 trash delete trash-bin trash-can', copiar: 'copy content-copy duplicate clipboard',
  baixar: 'download', subir: 'upload', compartilhar: 'share-2 share share-network', 'link-externo': 'external-link arrow-up-right open-in-new arrow-square-out external',
  pessoa: 'user person account user-circle', pessoas: 'users people group users-group user-group team', ajustes: 'settings gear cog setting',
  sino: 'bell notification notifications', email: 'mail envelope email letter', telefone: 'phone call telephone', mensagem: 'message-circle message chat chat-circle chat-bubble comment',
  calendario: 'calendar calendar-blank event calendar-today', relogio: 'clock time schedule alarm', local: 'map-pin location pin map-marker location-on place',
  carrinho: 'shopping-cart cart shopping-cart-simple', sacola: 'shopping-bag bag handbag bag-2', pacote: 'package box archive cube', entrega: 'truck delivery local-shipping shipping',
  cartao: 'credit-card card payment', dinheiro: 'banknote money cash currency-dollar payments bill wallet', coracao: 'heart favorite like', estrela: 'star',
  ver: 'eye visibility view show', esconder: 'eye-off eye-closed eye-slash visibility-off hide', cadeado: 'lock lock-closed padlock lock-simple',
  sair: 'log-out logout sign-out exit', info: 'info information info-circle circle-info information-circle', atencao: 'triangle-alert alert-triangle warning exclamation-triangle danger-triangle',
  erro: 'circle-alert alert-circle error exclamation-circle warning-circle danger-circle', sucesso: 'circle-check check-circle checkmark-circle success check-circle-2',
  carregando: 'loader-circle loader spinner loading circle-notch progress', atualizar: 'refresh-cw refresh arrows-clockwise rotate-cw sync reload',
  imagem: 'image photo picture gallery', documento: 'file-text document file description note', pata: 'paw-print paw pets', grafico: 'chart-column bar-chart chart-bar chart graph analytics',
  'sem-resultado': 'search-x search-off zoom-cancel file-search magnifying-glass-minus zoom-out', caixa: 'inbox tray mailbox',
};
const SUFIXOS = ['-outline', '-outlined', '-line', '-linear', '-regular', '-24-regular', '-outline-rounded', '-rounded', '-light', '-bold', '-fill', '-filled', '-solid', '-duotone', '-thin', '-sharp', '-broken', '-bulk', '-twotone'];
const PREFERIDOS = ['-outline', '-outlined', '-line', '-linear', '-regular', '-24-regular', '-outline-rounded'];
// O sufixo de estilo do pacote ("-line" no Remix, "-linear" no Solar; "" no Phosphor e no Tabler): o de traço mais usado.
export function sufixoDoPacote(nomes) {
  const n = nomes.length || 1;
  const usados = SUFIXOS.filter((s) => nomes.filter((x) => x.endsWith(s)).length / n > 0.08);
  return PREFERIDOS.find((s) => usados.includes(s)) ?? '';
}
// {nome da biblioteca: nome no pacote}; o que não achar fica fora (vai com o Lucide).
export function ligarNomes(nomesPacote, sufixo = sufixoDoPacote([...nomesPacote])) {
  const tem = nomesPacote instanceof Set ? nomesPacote : new Set(nomesPacote);
  const mapa = {};
  for (const [nome, pal] of Object.entries(SINONIMOS_ICONES)) {
    for (const w of pal.split(' ')) {
      const achado = [`${w}${sufixo}`, w, `${w}-1${sufixo}`, `${w}-2${sufixo}`, `${w}-24${sufixo}`].find((c) => tem.has(c));
      if (achado) { mapa[nome] = achado; break; }
    }
  }
  return mapa;
}

// ---------- licença ----------
// O texto da licença: o do próprio projeto (link do GitHub vira o arquivo cru) ou o texto oficial do SPDX.
async function textoDaLicenca(spdx, url, autor) {
  const cru = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/(.+)$/.exec(url || '');
  for (const u of [cru ? `https://raw.githubusercontent.com/${cru[1]}/${cru[2]}` : null, SPDX_TEXTO(spdx)].filter(Boolean)) {
    try {
      const t = await pegar(u, 'text', 20000);
      if (t.length > 200 && !/<html|<!doctype/i.test(t.slice(0, 300))) return t.replace(/<year>|\[year\]|\[yyyy\]/gi, new Date().getFullYear()).replace(/<copyright holders>|\[fullname\]|\[name of copyright owner\]/gi, autor);
    } catch { /* tenta a próxima */ }
  }
  return null;
}

// ---------- trazer um pacote de ícones ----------
// Grava PESSOAL/biblioteca/icones/PREFIXO/ (NOME.svg, lista.json, LICENSE.txt). Recusa licença que não é livre e sai
// sem deixar pasta pela metade.
export async function trazerPacote(prefixo, { estilo } = {}) {
  if (!PREFIXO.test(String(prefixo))) throw new Error(`Prefixo de pacote inválido: "${String(prefixo).slice(0, 30)}".`);
  if (prefixo === 'lucide') throw new Error('O Lucide já vem com o plugin: não precisa trazer.');
  if (estilo != null && !/^(-[a-z0-9]+){0,3}$/.test(estilo)) throw new Error(`Estilo inválido: "${String(estilo).slice(0, 20)}" (ex. -bold, -fill, -outline, ou "" para o básico).`);
  let info; let nomes; let corpos = null;
  try {
    const c = await iconify(`/collection?prefix=${prefixo}&info=true`, 30000);
    info = c.info; nomes = new Set([...(c.uncategorized || []), ...Object.values(c.categories || {}).flat(), ...Object.keys(c.aliases || {}), ...(c.hidden || [])]);
  } catch {
    const j = await pegar(JSD_PACOTE(prefixo), 'json', 120000); // reserva: o pacote inteiro (alguns MB)
    info = j.info || (await pegar(JSD_COLECOES))[prefixo]; corpos = j; nomes = new Set([...Object.keys(j.icons || {}), ...Object.keys(j.aliases || {})]);
  }
  if (!info) throw new Error(`O pacote "${prefixo}" não existe na Iconify.`);
  const spdx = info.license?.spdx;
  if (!LICENCAS_ICONES.includes(spdx)) throw new Error(`O pacote ${info.name} tem a licença ${spdx || 'desconhecida'}, que não está entre as livres (${LICENCAS_ICONES.join(', ')}).`);
  if (info.palette) throw new Error(`O pacote ${info.name} é colorido: a biblioteca usa só pacotes de um tom (a cor vem do texto).`);
  const sufixo = estilo ?? sufixoDoPacote([...nomes]);
  const mapa = ligarNomes(nomes, sufixo);
  const pedidos = [...new Set(Object.values(mapa))];
  if (!corpos) corpos = await iconify(`/${prefixo}.json?icons=${pedidos.map(encodeURIComponent).join(',')}`, 30000);
  const corpo = (n, k = 0) => {
    if (k > 5) return null;
    const ic = corpos.icons?.[n];
    if (ic) return ic.hFlip || ic.vFlip || ic.rotate || ic.left || ic.top ? null : { ...ic, width: medida(ic.width || corpos.width || info.height || 24), height: medida(ic.height || corpos.height || info.height || 24) };
    // apelido que vira, gira ou muda o tamanho do desenho fica com o Lucide: o corpo do pai sairia errado
    const al = corpos.aliases?.[n]; return al && !al.hFlip && !al.vFlip && !al.rotate && !al.width && !al.height ? corpo(al.parent, k + 1) : null;
  };
  const autor = texto(info.author?.name, 60) || info.name;
  const licenca = await textoDaLicenca(spdx, info.license?.url, autor);
  if (!licenca) throw new Error(`Não consegui o texto da licença ${spdx} do pacote ${info.name}: sem ele o pacote não entra (a licença tem de ir junto).`);
  const final = join(BIB_PESSOAL, 'icones', prefixo);
  const tmp = `${final}.novo`;
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  try {
    const icones = []; const faltam = [];
    for (const nome of Object.keys(SINONIMOS_ICONES)) {
      const c = mapa[nome] && corpo(mapa[nome]);
      const b = c && corpoSeguro(c.body);
      if (!b) { faltam.push(nome); continue; }
      writeFileSync(join(tmp, `${nome}.svg`), `${svgDoIcone(b, c.width, c.height)}\n`);
      icones.push({ nome, origem: mapa[nome], vb: `0 0 ${c.width} ${c.height}` });
    }
    if (icones.length < 10) throw new Error(`Só ${icones.length} dos ${Object.keys(SINONIMOS_ICONES).length} nomes da biblioteca têm desenho no ${info.name}: o pacote não serve para a interface.`);
    const site = `https://icon-sets.iconify.design/${prefixo}/`;
    writeFileSync(join(tmp, 'LICENSE.txt'), `Pacote ${info.name} ${texto(info.version, 20)} (prefixo ${prefixo}), de ${autor}${info.author?.url ? ` (${info.author.url})` : ''}.
Licença: ${texto(info.license?.title, 60)} (${spdx})${info.license?.url ? ` · ${info.license.url}` : ''}.
Trazido pela Iconify (${site}) em ${new Date().toISOString().slice(0, 10)} pelo DN Design System. ${/^CC-BY/.test(spdx) ? `Crédito obrigatório: "Ícones ${info.name}, de ${autor}, licença ${spdx}".` : ''}
Os nomes da biblioteca que este pacote não tem usam o Lucide (licença ISC, em LICENSE-lucide.txt quando exportado).

${licenca.trim()}
`);
    const lista = { nome: texto(info.name, 40), versao: texto(info.version, 20) || '-', licenca: spdx, licencaNome: texto(info.license?.title, 60), autor, fonte: site, prefixo,
      estilo: sufixo, trazidoEm: new Date().toISOString().slice(0, 10), credito: /^CC-BY/.test(spdx), icones, faltam };
    writeFileSync(join(tmp, 'lista.json'), `${JSON.stringify(lista, null, 1)}\n`);
    trocarPasta(tmp, final);
    return { pacote: prefixo, nome: lista.nome, licenca: spdx, pasta: final, ligados: icones.length, faltam };
  } catch (e) { rmSync(tmp, { recursive: true, force: true }); throw e; }
}

// Põe a pasta nova no lugar sem perder a antiga se o Windows (OneDrive, antivírus) segurar um arquivo.
function trocarPasta(tmp, final) {
  const velho = `${final}.velho`;
  rmSync(velho, { recursive: true, force: true });
  if (existsSync(final)) renameSync(final, velho);
  try { renameSync(tmp, final); } catch (e) { if (existsSync(velho) && !existsSync(final)) renameSync(velho, final); throw e; }
  rmSync(velho, { recursive: true, force: true });
}

// ---------- trazer uma fonte ----------
const PESOS_QUERIDOS = [400, 500, 600, 700, 800];
export async function trazerFonte(id) {
  if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(String(id))) throw new Error(`Nome de fonte inválido: "${String(id).slice(0, 30)}".`);
  const f = await pegar(`${URL_FONTES}/${id}`, 'json', 30000);
  const lic = String(f.license || '').replace(/^mit$/i, 'MIT');
  if (!LICENCAS_FONTES.includes(lic)) throw new Error(`A fonte ${f.family} tem a licença ${lic || 'desconhecida'}, que não está entre as livres (${LICENCAS_FONTES.join(', ')}).`);
  if (!(f.subsets || []).includes('latin')) throw new Error(`A fonte ${f.family} não tem os acentos do português (sem o subconjunto latin).`);
  const disp = (f.weights || []).filter((w) => f.variants?.[w]?.normal?.latin?.url?.woff2);
  let pesos = PESOS_QUERIDOS.filter((w) => disp.includes(w));
  if (!pesos.length) pesos = disp.slice(0, 4);
  if (!pesos.length) throw new Error(`A fonte ${f.family} não tem arquivo .woff2 no Fontsource.`);
  const familia = texto(f.family, 50);
  let licenca = null;
  for (const u of [`https://cdn.jsdelivr.net/npm/@fontsource/${id}/LICENSE`, `https://cdn.jsdelivr.net/npm/@fontsource-variable/${id}/LICENSE`]) {
    try { const t = await pegar(u, 'text', 20000); if (t.length > 200 && !/<html|<!doctype/i.test(t.slice(0, 300))) { licenca = t; break; } } catch { /* próxima */ }
  }
  licenca ??= await textoDaLicenca(lic === 'UFL-1.0' ? 'Ubuntu-font-1.0' : lic, null, `The ${familia} Project Authors`);
  if (!licenca) throw new Error(`Não consegui o texto da licença ${lic} da fonte ${familia}: sem ele a fonte não entra.`);
  const final = join(BIB_PESSOAL, 'fontes', id);
  const tmp = `${final}.novo`;
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  try {
    const arquivos = [];
    for (const w of pesos) {
      const bin = await pegar(f.variants[w].normal.latin.url.woff2, 'bin', 60000);
      if (bin.length < 1000 || bin.subarray(0, 4).toString('latin1') !== 'wOF2') throw new Error(`O arquivo do peso ${w} não veio como .woff2.`);
      const arq = `${id}-${w}.woff2`; writeFileSync(join(tmp, arq), bin); arquivos.push({ peso: w, estilo: 'normal', arquivo: arq });
    }
    const cat = CATEGORIA_FONTE[f.category] || 'sans';
    writeFileSync(join(tmp, 'LICENSE.txt'), `Fonte ${familia} (${f.version || ''}), licença ${lic}. Fonte original: ${String(f.source || '').slice(0, 200) || 'Fontsource'}.
Trazida pelo Fontsource (https://fontsource.org/fonts/${id}) em ${new Date().toISOString().slice(0, 10)} pelo DN Design System. Só o subconjunto latin (português).

${licenca.trim()}
`);
    const ficha = { id, familia, categoria: cat, reserva: RESERVA[cat], licenca: lic, versao: texto(f.version, 20), fonte: `https://fontsource.org/fonts/${id}`, trazidaEm: new Date().toISOString().slice(0, 10), arquivos };
    writeFileSync(join(tmp, 'fonte.json'), `${JSON.stringify(ficha, null, 1)}\n`);
    trocarPasta(tmp, final);
    return { fonte: id, familia, licenca: lic, pasta: final, pesos };
  } catch (e) { rmSync(tmp, { recursive: true, force: true }); throw e; }
}

// ---------- pacote da referência (Fatia 8D) ----------
// Os ícones que a própria referência traz (exportados do Figma em SVG, ou SVG soltos em referencias/NOME/icones/)
// viram um pacote pessoal em PESSOAL/biblioteca/icones/NOME/, como os da Iconify: NOME.svg + lista.json + LICENSE.txt.
// O arquivo pode ter o nome da biblioteca (busca.svg) ou o da referência (chevronDown.svg, search.svg): a ligação é a
// mesma dos pacotes da Iconify. Ícone de marca (logo de empresa, rede social, sistema) nunca entra.
export const MARCAS = /(^|-)(logo|logotipo|brand|marca|apple|android|google|drive|slack|twitter|x-twitter|windows|microsoft|facebook|instagram|github|gitlab|linkedin|youtube|whatsapp|tiktok|airtable|figma|dropbox|spotify|amazon|paypal|stripe|discord|telegram|pinterest|behance|dribbble)(-|$)/;
export const kebab = (s) => String(s).replace(/\.svg$/i, '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[\s_.]+/g, '-').toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
// Atributos de pintura da raiz do SVG (o Figma põe fill="none" na raiz; Lucide e Feather põem o traço lá):
// só valores da lista branca, levados para um <g> em volta do miolo.
const ATR_RAIZ = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'];
const valorRaiz = (k, v) => (k === 'stroke-width' ? /^\d{1,2}(\.\d+)?$/.test(v) : k.startsWith('stroke-line') ? /^(round|square|butt|miter|bevel)$/.test(v) : /^(none|currentColor|#[0-9a-f]{3,8})$/i.test(v));
// Pacote de um tom: toda cor de fill/stroke vira a cor do texto (menos "none" e o que está dentro de clipPath/mask).
export const umTom = (corpo) => String(corpo).split(/(<(?:clipPath|mask)\b[\s\S]*?<\/(?:clipPath|mask)>)/i)
  .map((p, i) => (i % 2 ? p : p.replace(/(^|[\s<])(fill|stroke)="(?!none"|transparent")[^"]*"/gi, '$1$2="currentColor"'))).join('');
// Um arquivo SVG de fora: tira o miolo, confere na régua e lê o tamanho do viewBox (só "0 0 L A").
export function lerSvg(svg) {
  const t = String(svg || '');
  if (t.length > 30000) return null;
  const m = /<svg\b([^>]*)>([\s\S]*?)<\/svg>/i.exec(t);
  if (!m) return null;
  const vb = /viewBox\s*=\s*["']\s*0[ ,]+0[ ,]+(\d{1,4}(?:\.\d+)?)[ ,]+(\d{1,4}(?:\.\d+)?)\s*["']/i.exec(m[1]);
  const wh = (k) => Number((new RegExp(`\\b${k}\\s*=\\s*["']?(\\d{1,4}(?:\\.\\d+)?)`, 'i').exec(m[1]) || [])[1]);
  const w = vb ? Number(vb[1]) : wh('width'); const h = vb ? Number(vb[2]) : wh('height');
  const miolo = corpoSeguro(m[2].trim());
  const raiz = ATR_RAIZ.map((k) => { const v = ((new RegExp(`(?:^|\\s)${k}\\s*=\\s*["']([^"']*)["']`, 'i').exec(m[1]) || [])[1] || '').trim(); return v && valorRaiz(k, v) ? `${k}="${v}"` : ''; }).filter(Boolean);
  const corpo = miolo && raiz.length ? `<g ${raiz.join(' ')}>${miolo}</g>` : miolo;
  return corpo && w && h ? { corpo, w: medida(w), h: medida(h) } : null;
}
// {nome da biblioteca: arquivo}: o nome igual ao da biblioteca vale primeiro; depois os sinônimos.
export function ligarArquivos(arquivos) {
  const porNome = new Map(arquivos.map((a) => [kebab(a), a]));
  const marcas = [...porNome.keys()].filter((k) => MARCAS.test(k));
  for (const k of marcas) porNome.delete(k);
  const mapa = {};
  for (const [k, a] of porNome) if (SINONIMOS_ICONES[k]) mapa[k] = a;
  const usados = new Set(Object.values(mapa));
  for (const [nome, k] of Object.entries(ligarNomes(new Set([...porNome.keys()].filter((k) => !usados.has(porNome.get(k)))), ''))) {
    if (!mapa[nome] && !usados.has(porNome.get(k))) { mapa[nome] = porNome.get(k); usados.add(porNome.get(k)); }
  }
  return { mapa, marcas: marcas.map((k) => arquivos.find((a) => kebab(a) === k)) };
}
export async function pacoteDaPasta(pasta, { nome, titulo, licenca, autor, fonte, seco = false } = {}) {
  if (!PREFIXO.test(String(nome)) || !NOME_VARIANTE.test(String(nome))) throw new Error(`Nome do pacote inválido: "${String(nome).slice(0, 30)}" (minúsculas, números e hífen).`);
  if (nome === 'lucide' || existsSync(join(BIB, 'icones', nome))) throw new Error(`"${nome}" é um pacote do plugin: escolha outro nome (ex. NOMEDS-icones).`);
  const quem = texto(autor, 80); if (!quem) throw new Error('Diga o autor dos ícones (--autor): a licença pede o crédito.');
  const jaTem = join(BIB_PESSOAL, 'icones', nome, 'lista.json');
  if (existsSync(jaTem)) { let l = {}; try { l = JSON.parse(readFileSync(jaTem, 'utf8')); } catch { /* ilegível: recusa abaixo */ }
    if (!l.daReferencia || l.autor !== quem) throw new Error(`Já existe um pacote "${nome}" na sua biblioteca que não é desta referência: escolha outro nome (ex. NOMEDS-icones), para não trocar os ícones de quem já usa esse.`); }
  if (!LICENCAS_ICONES.includes(licenca)) throw new Error(`Licença ${licenca || 'não dita'}: os ícones da referência só entram com licença livre (${LICENCAS_ICONES.join(', ')}). Confira a página da referência (arquivo Community do Figma é CC-BY-4.0, com crédito ao autor).`);
  const onde = /^https:\/\/[^\s"'<>]{4,300}$/.test(String(fonte || '')) ? String(fonte) : null;
  if (!existsSync(pasta) || !statSync(pasta).isDirectory()) throw new Error(`A pasta ${pasta} não existe.`);
  const arquivos = readdirSync(pasta).filter((a) => /\.svg$/i.test(a));
  const { mapa, marcas } = ligarArquivos(arquivos);
  const icones = []; const ruins = [];
  const corpos = {};
  for (const [n, a] of Object.entries(mapa)) {
    const s = lerSvg(readFileSync(join(pasta, a), 'utf8'));
    if (!s) { ruins.push(a); continue; }
    corpos[n] = { ...s, corpo: umTom(s.corpo) }; icones.push({ nome: n, origem: kebab(a), vb: `0 0 ${s.w} ${s.h}` });
  }
  const faltam = Object.keys(SINONIMOS_ICONES).filter((n) => !corpos[n]);
  if (icones.length < 10) throw new Error(`Só ${icones.length} dos ${Object.keys(SINONIMOS_ICONES).length} nomes da biblioteca têm desenho na pasta${ruins.length ? ` (${ruins.length} SVG recusados pela régua: ${ruins.slice(0, 5).join(', ')})` : ''}: poucos para a interface. Use o pacote livre mais parecido (recursos.mjs icones --parecido PASTA).`);
  const resumo = { pacote: nome, ligados: icones.length, faltam, marcas, recusados: ruins, licenca };
  if (seco) return { ...resumo, seco: true };
  const texto_ = await textoDaLicenca(licenca, null, quem);
  if (!texto_) throw new Error(`Não consegui o texto da licença ${licenca}: sem ele o pacote não entra (a licença tem de ir junto).`);
  const final = join(BIB_PESSOAL, 'icones', nome);
  const tmp = `${final}.novo`;
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  try {
    for (const i of icones) writeFileSync(join(tmp, `${i.nome}.svg`), `${svgDoIcone(corpos[i.nome].corpo, corpos[i.nome].w, corpos[i.nome].h)}\n`);
    const credito = /^CC-BY/.test(licenca);
    const nomeVisto = texto(titulo, 40) || nome;
    writeFileSync(join(tmp, 'LICENSE.txt'), `Ícones ${nomeVisto}, de ${quem}${onde ? ` (${onde})` : ''}, tirados da referência da pessoa em ${new Date().toISOString().slice(0, 10)} pelo DN Design System.
Licença: ${licenca}. ${credito ? `Crédito obrigatório: "Ícones ${nomeVisto}, de ${quem}, licença ${licenca}".` : ''}
Ícones de marca (logo de empresa, rede social, sistema) não entram. Os nomes da biblioteca que a referência não tem usam o Lucide (licença ISC).

${texto_.trim()}
`);
    const lista = { nome: nomeVisto, versao: '-', licenca, licencaNome: licenca, autor: quem, fonte: onde || 'referência da pessoa', prefixo: nome, estilo: '',
      trazidoEm: new Date().toISOString().slice(0, 10), credito, daReferencia: true, icones, faltam };
    writeFileSync(join(tmp, 'lista.json'), `${JSON.stringify(lista, null, 1)}\n`);
    trocarPasta(tmp, final);
    return { ...resumo, nome: nomeVisto, pasta: final };
  } catch (e) { rmSync(tmp, { recursive: true, force: true }); throw e; }
}

// ---------- o pacote livre mais parecido ----------
// Quando a referência não traz os ícones (ou a licença não deixa): compara o jeito do desenho (cheio ou de traço) e a
// grade (16, 20, 24 px) dos SVG da referência com as amostras de cada pacote do catálogo. Sugere o estilo do pacote
// (-fill, -bold...) quando a referência é cheia e o pacote tem esse estilo.
export const jeitoDoSvg = (corpo) => {
  const b = String(corpo || '');
  const traco = /stroke\s*=\s*["'](?!none)/i.test(b) || /stroke-width/i.test(b);
  const cheio = /fill\s*=\s*["'](?!none)/i.test(b) || !/fill\s*=/i.test(b);
  return traco && !/fill\s*=\s*["'](?!none)/i.test(b) ? 'traco' : cheio ? 'cheio' : 'traco';
};
const ESTILOS_CHEIOS = ['-fill', '-filled', '-solid', '-bold'];
export function pacotesParecidos(refs, pacotes, max = 5) {
  if (!refs.length) return [];
  const cheio = refs.filter((r) => jeitoDoSvg(r.corpo) === 'cheio').length / refs.length;
  const grade = refs.map((r) => r.h).sort((a, b) => a - b)[Math.floor(refs.length / 2)];
  return pacotes.filter((p) => p.amostra?.length).map((p) => {
    const am = p.amostra.filter((a) => !/-(duotone|twotone|bulk)$/.test(a.n));
    const cheioP = am.length ? am.filter((a) => jeitoDoSvg(a.b) === 'cheio').length / am.length : 0.5;
    const estilo = cheio > 0.5 ? ESTILOS_CHEIOS.find((s) => p.amostra.some((a) => a.n.endsWith(s))) : undefined;
    const grade_ = Math.abs((p.altura || 24) - grade) / 8;
    const dist = (estilo ? 0.1 : Math.abs(cheio - cheioP)) * 2 + Math.min(1, grade_) + (SUGERIDOS_ICONES.includes(p.id) ? 0 : 0.15);
    return { id: p.id, nome: p.nome, licenca: p.licenca, autor: p.autor, altura: p.altura, estilo: estilo ?? '', nota: +(1 - dist / 3.15).toFixed(2) };
  }).sort((a, b) => b.nota - a.nota).slice(0, max);
}

// ---------- pedido da vitrine ----------
const PAPEIS_FONTE = { titulo: ['fonte-titulo'], texto: ['fonte-texto'], mono: ['fonte-mono'], todos: ['fonte-titulo', 'fonte-texto'] };
export function lerPedido(bruto) {
  const p = bruto && bruto.tipo === undefined && bruto.data && typeof bruto.data === 'object' ? bruto.data : bruto;
  if (!p || !['icones', 'fonte'].includes(p.tipo)) throw new Error('O pedido não é do tipo "icones" nem "fonte".');
  if (!/^(icones|fonte)-[a-z0-9-]{1,60}$/.test(String(p.nome || ''))) throw new Error(`Nome do pedido inválido: "${String(p.nome).slice(0, 40)}".`);
  if (!NOME_VARIANTE.test(String(p.ds || '')) || String(p.ds).length > 60) throw new Error(`Design system inválido no pedido: "${String(p.ds).slice(0, 40)}".`);
  if (p.como != null && (!NOME_VARIANTE.test(String(p.como)) || String(p.como).length > 40)) throw new Error(`Nome novo inválido no pedido: "${String(p.como).slice(0, 40)}".`);
  const base = { tipo: p.tipo, nome: p.nome, ds: p.ds, como: p.como ?? null, titulo: p.titulo != null ? texto(p.titulo, 60) : null, versaoDe: Number.isInteger(p.versaoDe) ? p.versaoDe : null };
  if (p.tipo === 'icones') {
    if (p.modo === 'criar') {
      const nomeIcone = String(p.nomeIcone || '');
      if (!/^[a-z][a-z0-9-]{1,30}$/.test(nomeIcone)) throw new Error(`Nome do ícone novo inválido: "${nomeIcone.slice(0, 30)}" (letras minúsculas, números e hífen).`);
      const descricao = texto(p.descricao, 400);
      if (descricao.length < 4) throw new Error('O pedido de ícone novo não diz como ele é.');
      return { ...base, modo: 'criar', nomeIcone, descricao, pacote: PREFIXO.test(String(p.pacote || '')) ? p.pacote : 'lucide' };
    }
    if (!PREFIXO.test(String(p.pacote || ''))) throw new Error(`Pacote inválido no pedido: "${String(p.pacote).slice(0, 30)}".`);
    return { ...base, modo: 'trocar', pacote: p.pacote };
  }
  if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(String(p.fonte || ''))) throw new Error(`Fonte inválida no pedido: "${String(p.fonte).slice(0, 30)}".`);
  if (!PAPEIS_FONTE[p.papel]) throw new Error(`Papel da fonte inválido: "${String(p.papel).slice(0, 20)}" (${Object.keys(PAPEIS_FONTE).join(', ')}).`);
  return { ...base, fonte: p.fonte, papel: p.papel };
}
// Variante de tipografia nova: a de agora do design system, com a família nova no papel pedido. Devolve {nome, arquivo}.
export function criarTipografia(dsNome, tipoAtual, ficha, papel, { seco = false } = {}) {
  const t = lerTokens('tipografia', tipoAtual);
  const pilha = `"${ficha.familia}", ${ficha.reserva || RESERVA[ficha.categoria] || 'sans-serif'}`;
  const tokens = { ...t.tokens };
  for (const k of PAPEIS_FONTE[papel]) tokens[k] = pilha;
  let nome = `${dsNome.slice(0, 30)}-${ficha.id.slice(0, 24)}`.replace(/-+$/, '');
  for (let n = 2; problemasDoNome('tipografia', nome).length && n < 20; n++) nome = `${dsNome.slice(0, 30)}-${ficha.id.slice(0, 20)}-${n}`;
  const p = problemasDoNome('tipografia', nome); if (p.length) throw new Error(p.join(' '));
  const quem = { titulo: 'nos títulos', texto: 'no texto', mono: 'nos números e rótulos', todos: 'nos títulos e no texto' }[papel];
  const novo = { nome: `${t.nome} com ${ficha.familia}`.slice(0, 60), descricao: `${ficha.familia} ${quem} (${ficha.licenca}, arquivo embutido); o resto como em ${t.nome}`.slice(0, 200),
    ...(t.fontes ? { fontes: t.fontes } : {}), arquivos: [...new Set([...(Array.isArray(t.arquivos) ? t.arquivos : []), ficha.id])], tokens };
  const arquivo = join(BIB_PESSOAL, 'tipografia', `${nome}.json`);
  if (!seco) { mkdirSync(join(BIB_PESSOAL, 'tipografia'), { recursive: true }); writeFileSync(arquivo, `${JSON.stringify(novo, null, 2)}\n`); }
  return { nome, arquivo };
}
async function atenderPedido(arq, { seco }) {
  const p = lerPedido(JSON.parse(readFileSync(resolve(arq), 'utf8').replace(/^﻿/, '')));
  const ds = carregarDs(p.ds);
  if (ds._origem === 'pessoal' && p.versaoDe != null && p.versaoDe !== ds.versao) throw new Error(`O pedido foi montado sobre a v${p.versaoDe} de ${ds.titulo}, mas a gravada agora é a v${ds.versao}. Peça de novo pela vitrine.`);
  if (p.modo === 'criar') return { ...p, aviso: `Ícone novo "${p.nomeIcone}" no traço do pacote ${p.pacote}: o Claude desenha (ver /ds-trocar, seção Ícones).` };
  garantirPessoal();
  const saida = { nome: p.nome, tipo: p.tipo, ds: p.ds };
  const como = p.como || `${ds.nome.slice(0, 36)}-meu`; // num exemplo: o nome do seu (o mesmo na tipografia e na troca)
  let troca;
  if (p.tipo === 'icones') {
    const tem = listarPacotes().includes(p.pacote);
    saida.trazido = tem ? null : (seco ? { seco: true } : await trazerPacote(p.pacote));
    troca = `pacote=${p.pacote}`;
  } else {
    const ficha = existsSync(join(BIB_PESSOAL, 'fontes', p.fonte, 'fonte.json')) ? lerJson(join(BIB_PESSOAL, 'fontes', p.fonte, 'fonte.json')) : (seco ? null : (await trazerFonte(p.fonte), lerJson(join(BIB_PESSOAL, 'fontes', p.fonte, 'fonte.json'))));
    if (!ficha) return { ...saida, seco: true, aviso: `traria a fonte ${p.fonte} e criaria a tipografia` };
    const t = criarTipografia(ds._origem === 'exemplo' ? como : ds.nome, valorCamada(ds.camadas, 'tipografia'), ficha, p.papel, { seco });
    saida.tipografia = t.nome;
    troca = `tipografia=${t.nome}`;
  }
  const pedidoTroca = { tipo: 'troca', nome: p.nome, ds: p.ds, versaoDe: p.versaoDe, trocas: [troca], ...(ds._origem === 'exemplo' ? { como, titulo: p.titulo || `${ds.titulo} (meu)` } : {}) };
  const ligar = join(tmpdir(), `dn-ds-${p.nome}-troca.json`);
  if (!seco) writeFileSync(ligar, JSON.stringify(pedidoTroca, null, 1));
  return { ...saida, troca, ligar: seco ? null : ligar, comando: `node trocar.mjs --pedido "${ligar}"` };
}

// ---------- linha de comando ----------
const principal = resolve(process.argv[1] || '') === resolve(fileURLToPath(import.meta.url));
if (principal) {
  const sair = (m) => { console.error(m); process.exit(1); };
  let args; let pos;
  try {
    ({ values: args, positionals: pos } = parseArgs({ strict: true, allowPositionals: true, options: {
      catalogo: { type: 'boolean' }, atualizar: { type: 'boolean' }, buscar: { type: 'string' }, max: { type: 'string' }, trazer: { type: 'string' },
      estilo: { type: 'string' }, pedido: { type: 'string' }, seco: { type: 'boolean' },
      'da-pasta': { type: 'string' }, nome: { type: 'string' }, titulo: { type: 'string' }, licenca: { type: 'string' }, autor: { type: 'string' }, fonte: { type: 'string' }, parecido: { type: 'string' } } }));
  } catch (e) { sair(`Argumento inválido: ${e.message}\nUso: node recursos.mjs icones|fontes --catalogo | --buscar TEXTO | --trazer ID  ·  node recursos.mjs --pedido ARQ.json`); }
  try {
    if (args.pedido) { console.log(JSON.stringify(await atenderPedido(args.pedido, { seco: !!args.seco }), null, 1)); process.exit(0); }
    const qual = pos[0];
    if (!['icones', 'fontes'].includes(qual)) sair('Diga icones ou fontes: node recursos.mjs icones --catalogo');
    const max = Math.min(50, Number(args.max) || 8);
    if (qual === 'icones') {
      if (args.trazer) { console.log(JSON.stringify(await trazerPacote(args.trazer, { estilo: args.estilo }), null, 1)); process.exit(0); }
      if (args['da-pasta']) { console.log(JSON.stringify(await pacoteDaPasta(resolve(args['da-pasta']), { nome: args.nome, titulo: args.titulo, licenca: args.licenca, autor: args.autor, fonte: args.fonte, seco: !!args.seco }), null, 1)); process.exit(0); }
      if (args.parecido) {
        const pasta = resolve(args.parecido);
        const refs = readdirSync(pasta).filter((a) => /\.svg$/i.test(a) && !MARCAS.test(kebab(a))).map((a) => lerSvg(readFileSync(join(pasta, a), 'utf8'))).filter(Boolean);
        if (!refs.length) sair(`Nenhum SVG legível em ${pasta}.`);
        const c = await garantirIcones();
        for (const x of pacotesParecidos(refs, c.pacotes, max)) console.log(`${x.id}${x.estilo ? ` --estilo=${x.estilo}` : ''} · ${x.nome} · grade ${x.altura} · ${x.licenca} · nota ${x.nota}`);
        process.exit(0);
      }
      const c = await garantirIcones({ atualizar: !!args.atualizar });
      if (args.buscar !== undefined) { for (const x of buscarEm(c.pacotes, args.buscar, (x) => `${x.id} ${x.nome} ${x.autor} ${x.categoria} ${x.licenca}`).slice(0, max)) console.log(`${x.id} · ${x.nome} · ${x.total} ícones · ${x.licenca} · ${x.autor}`); process.exit(0); }
      console.log(`Catálogo de ícones (${String(c.baixadoEm).slice(0, 10)}${c.falha ? `, não renovou: ${c.falha}` : ''}): ${c.pacotes.length} pacotes livres. Na sua biblioteca: ${listarPacotes().join(', ')}.`);
    } else {
      if (args.trazer) { console.log(JSON.stringify(await trazerFonte(args.trazer), null, 1)); process.exit(0); }
      const c = await garantirFontes({ atualizar: !!args.atualizar });
      if (args.buscar !== undefined) { for (const x of buscarEm(c.fontes, args.buscar, (x) => `${x.id} ${x.familia} ${x.cat}`).slice(0, max)) console.log(`${x.id} · ${x.familia} · ${x.cat} · ${x.pesos.join('/')} · ${x.licenca}`); process.exit(0); }
      const minhas = existsSync(join(BIB_PESSOAL, 'fontes')) ? readdirSync(join(BIB_PESSOAL, 'fontes')).filter((d) => existsSync(join(BIB_PESSOAL, 'fontes', d, 'fonte.json'))) : [];
      console.log(`Catálogo de fontes (${String(c.baixadoEm).slice(0, 10)}${c.falha ? `, não renovou: ${c.falha}` : ''}): ${c.fontes.length} famílias livres. Na sua biblioteca: ${minhas.join(', ') || 'nenhuma'}.`);
    }
  } catch (e) { sair(e.message); }
}
