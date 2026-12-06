// Fatia 11J · Evoluções da IA: o agente pesquisador (agents/pesquisador-ds.md) propõe regras novas, o dono do plugin decide.
// Tudo fica na fábrica, em evolucoes/ (versionado junto do plugin):
//   propostas.json  — as propostas da última rodada que ainda esperam o dono (no máximo 5 por rodada)
//   decididas.json  — [{ id, titulo, decisao: 'subir' | 'nao', em }] — o histórico do que o dono decidiu
//   recusadas.json  — [{ id, titulo, em }] — o agente nunca propõe de novo (nem com outro id e o mesmo título)
//   rodadas.json    — [{ em, fontes, propostas, internet, dentro, modelo }] — uma linha por varredura
// "Subir para todos" escreve a regra na biblioteca-base como opcional (<!-- id: X opcional AAAA-MM-DD -->): ela chega
// desligada na próxima versão do plugin, e cada pessoa liga no design system dela (Novidades do dono, na vitrine).
// Só o dono mexe aqui: a fábrica aberta (pasta com .git e plugins/dn-design-system/, fora do cache do plugin).
//
// Uso (na fábrica):
//   node scripts/evolucao.mjs rodada ARQ.json   valida a rodada do agente, tira recusadas e repetidas e grava propostas.json
//   node scripts/evolucao.mjs pedidos           imprime os documentos pedidos/evolucao-* para o banco da vitrine (JSON)
//   node scripts/evolucao.mjs subir ID          escreve a regra na biblioteca-base (opcional) e tira das propostas
//   node scripts/evolucao.mjs recusar ID        guarda em recusadas.json e tira das propostas
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lerRegras, PASTA_REGRAS, GRUPOS_REGRAS } from './regras.mjs';

const PLUGIN = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PASTA_EVOLUCOES = join(PLUGIN, 'evolucoes');
export const MAX_PROPOSTAS = 5;
export const ORIGENS = { internet: 'Internet', dentro: 'Olhou para dentro' };
// as partes do desenho de antes e depois (a vitrine pinta com as cores do design system aberto; nada de HTML do agente)
export const PARTES = ['titulo', 'texto', 'linha', 'primario', 'secundario', 'empurra'];
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LEI = /\b(lei|leis|efeito|princípio|heurística) (de|do|da|dos|das|von) [A-ZÀ-Ý]/i;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const ARQS = ['propostas', 'decididas', 'recusadas', 'rodadas'];

// a fábrica: o plugin está dentro de uma pasta com .git e não no cache do plugin instalado
export function ehFabrica(plugin = PLUGIN) {
  const fab = resolve(plugin, '..', '..');
  return !/[\\/]plugins[\\/]cache[\\/]/i.test(plugin) && existsSync(join(fab, '.git')) && existsSync(join(plugin, '.claude-plugin', 'plugin.json'));
}
export function lerEvolucoes(pasta = PASTA_EVOLUCOES) {
  const ler = (n) => { const f = join(pasta, `${n}.json`); if (!existsSync(f)) return []; const v = JSON.parse(readFileSync(f, 'utf8')); return Array.isArray(v) ? v : []; };
  return Object.fromEntries(ARQS.map((n) => [n, ler(n)]));
}
function gravar(pasta, n, v) { mkdirSync(pasta, { recursive: true }); writeFileSync(join(pasta, `${n}.json`), `${JSON.stringify(v, null, 2)}\n`); }
export const normalizar = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const jaRecusada = (p, recusadas) => recusadas.some((r) => r.id === p.id || normalizar(r.titulo) === normalizar(p.titulo));

const txt = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.length <= max;
function problemasDasPartes(l, nome) {
  if (!Array.isArray(l) || !l.length || l.length > 12) return [`${nome} tem de ser uma lista de 1 a 12 partes`];
  const e = [];
  for (const x of l) {
    if (!x || typeof x !== 'object' || !PARTES.includes(x.t)) { e.push(`${nome}: parte "${String(x?.t).slice(0, 20)}" não existe (use ${PARTES.join(', ')})`); continue; }
    if (['titulo', 'texto', 'primario', 'secundario'].includes(x.t) && !txt(x.x, 1, 40)) e.push(`${nome}: a parte ${x.t} precisa de um texto curto (até 40 letras)`);
    if (x.t === 'linha' && x.w != null && !(Number.isInteger(x.w) && x.w >= 10 && x.w <= 100)) e.push(`${nome}: a largura da linha vai de 10 a 100`);
  }
  return e;
}
// régua de uma proposta do agente (no formato das regras do plugin: regra, porquê, medida, erro comum, fonte)
export function problemasDaProposta(p, regras = lerRegras()) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return ['a proposta tem de ser um objeto'];
  const e = [];
  if (!ID.test(String(p.id)) || String(p.id).length > 60) e.push('id em letras minúsculas, números e hífen (até 60)');
  else if (regras.some((r) => r.id === p.id)) e.push(`já existe uma regra com o id ${p.id}`);
  if (!Object.keys(ORIGENS).includes(p.origem)) e.push('origem é internet ou dentro');
  if (!Object.values(GRUPOS_REGRAS).includes(p.grupo)) e.push(`grupo é um destes: ${Object.values(GRUPOS_REGRAS).join(', ')}`);
  if (!txt(p.titulo, 8, 120)) e.push('título de 8 a 120 letras, em uma frase');
  if (!txt(p.porque, 20, 400)) e.push('o porquê de 20 a 400 letras');
  if (!txt(p.medida, 10, 400)) e.push('a medida de 10 a 400 letras');
  if (!txt(p.erroComum, 10, 300)) e.push('o erro comum de 10 a 300 letras');
  // o nome da lei ou do efeito (Lei de Fitts, efeito von Restorff) fica só na fonte; o texto diz o que acontece, com palavras simples
  const lei = ['titulo', 'porque', 'medida', 'erroComum'].find((k) => LEI.test(String(p[k] || '')));
  if (lei) e.push(`o nome da lei vai só em fonte.nome, não em ${lei}; no texto, diga o que acontece com palavras simples`);
  const f = p.fonte;
  if (!f || typeof f !== 'object' || !txt(f.nome, 3, 120)) e.push('fonte.nome é obrigatório');
  else if (p.origem === 'internet' && !/^https:\/\/[^\s]+\.[^\s]+$/.test(String(f.link || ''))) e.push('proposta da internet precisa de fonte.link (https)');
  else if (f.link != null && f.link !== '' && !/^https:\/\/[^\s]+\.[^\s]+$/.test(String(f.link))) e.push('fonte.link tem de começar com https://');
  if (p.ajusta != null && !regras.some((r) => r.id === p.ajusta)) e.push(`ajusta aponta para uma regra que não existe (${String(p.ajusta).slice(0, 40)})`);
  e.push(...problemasDasPartes(p.antes, 'antes'), ...problemasDasPartes(p.depois, 'depois'));
  return e;
}
// do que o agente trouxe, o que vira proposta: tira inválidas, recusadas, já decididas e repetidas; no máximo 5
export function filtrarRodada(lista, { recusadas = [], decididas = [], regras = lerRegras() } = {}) {
  const aceitas = []; const fora = [];
  for (const p of Array.isArray(lista) ? lista : []) {
    const id = String(p?.id || '?').slice(0, 60);
    const erros = problemasDaProposta(p, regras);
    if (erros.length) { fora.push({ id, motivo: erros.join('; ') }); continue; }
    if (jaRecusada(p, recusadas)) { fora.push({ id, motivo: 'o dono já recusou' }); continue; }
    if (decididas.some((d) => d.id === p.id || normalizar(d.titulo) === normalizar(p.titulo))) { fora.push({ id, motivo: 'já foi decidida' }); continue; }
    if (aceitas.some((a) => a.id === p.id || normalizar(a.titulo) === normalizar(p.titulo))) { fora.push({ id, motivo: 'repetida nesta rodada' }); continue; }
    if (aceitas.length >= MAX_PROPOSTAS) { fora.push({ id, motivo: `passou de ${MAX_PROPOSTAS} propostas` }); continue; }
    aceitas.push(p);
  }
  return { aceitas, fora };
}
// a regra no formato dos arquivos da biblioteca-base, marcada opcional com a data em que o dono subiu
export function textoDaRegra(p, data) {
  const fonte = p.fonte.link ? `[${p.fonte.nome}](${p.fonte.link})` : p.fonte.nome;
  const tit = p.titulo.trim().replace(/[.!]$/, '');
  return [`**${tit}.** <!-- id: ${p.id} opcional ${data} -->`, p.porque.trim(), `Medida: ${p.medida.trim()}`, `Erro comum: ${p.erroComum.trim()}`,
    `Fonte: ${fonte}${p.ajusta ? ` · ajusta \`${p.ajusta}\`` : ''} (Evoluções da IA, subida pelo dono em ${data}).`].join('\n');
}
export const arquivoDoGrupo = (grupo, pasta = PASTA_REGRAS) => {
  const k = Object.entries(GRUPOS_REGRAS).find(([, n]) => n === grupo)?.[0];
  return k ? readdirSync(pasta).find((f) => f.startsWith(`${k}-`) && f.endsWith('.md')) || null : null;
};
const hoje = () => new Date().toISOString().slice(0, 10);
// o documento do banco da vitrine (pedidos/evolucao-ID): só quem edita a vitrine lê (regra admin dos pedidos)
export function pedidoDaProposta(p, agora = new Date().toISOString()) {
  return { tipo: 'evolucao', nome: `evolucao-${p.id}`, id: p.id, origem: p.origem, grupo: p.grupo, titulo: p.titulo, porque: p.porque, medida: p.medida,
    erroComum: p.erroComum, fonte: { nome: p.fonte.nome, link: p.fonte.link || '' }, ajusta: p.ajusta || null, antes: p.antes, depois: p.depois,
    decisao: null, estado: 'proposta', resposta: null, criadoEm: agora, atualizadoEm: agora };
}
export function gravarRodada(lista, info = {}, pasta = PASTA_EVOLUCOES, regras = lerRegras()) {
  const ev = lerEvolucoes(pasta);
  const { aceitas, fora } = filtrarRodada(lista, { recusadas: ev.recusadas, decididas: ev.decididas, regras });
  gravar(pasta, 'propostas', aceitas);
  const rod = { em: info.em || new Date().toISOString(), fontes: Number.isInteger(info.fontes) ? info.fontes : 0, propostas: aceitas.length,
    internet: aceitas.filter((p) => p.origem === 'internet').length, dentro: aceitas.filter((p) => p.origem === 'dentro').length, modelo: String(info.modelo || '').slice(0, 40) };
  gravar(pasta, 'rodadas', [...ev.rodadas, rod].slice(-60));
  return { aceitas, fora, rodada: rod };
}
export function decidir(id, decisao, { pasta = PASTA_EVOLUCOES, pastaRegras = PASTA_REGRAS, data = hoje() } = {}) {
  if (!['subir', 'nao'].includes(decisao)) throw new Error('decisão é subir ou nao');
  if (!DATA.test(data)) throw new Error('data AAAA-MM-DD');
  const ev = lerEvolucoes(pasta); const p = ev.propostas.find((x) => x.id === id);
  if (!p) throw new Error(`não há proposta "${id}" esperando decisão`);
  if (decisao === 'subir') {
    const regras = lerRegras(pastaRegras); const erros = problemasDaProposta(p, regras);
    if (erros.length) throw new Error(`a proposta não passa na régua: ${erros.join('; ')}`);
    const arq = arquivoDoGrupo(p.grupo, pastaRegras); if (!arq) throw new Error(`não achei o arquivo do grupo ${p.grupo}`);
    const f = join(pastaRegras, arq); const t = readFileSync(f, 'utf8'); const nl = t.includes('\r\n') ? '\r\n' : '\n';
    writeFileSync(f, `${t.replace(/\s+$/, '')}${nl}${nl}${textoDaRegra(p, data).split('\n').join(nl)}${nl}`);
    lerRegras(pastaRegras); // confere que o arquivo ainda lê (id único)
  } else gravar(pasta, 'recusadas', [...ev.recusadas, { id: p.id, titulo: p.titulo, em: data }]);
  gravar(pasta, 'decididas', [...ev.decididas, { id: p.id, titulo: p.titulo, decisao, em: data }]);
  gravar(pasta, 'propostas', ev.propostas.filter((x) => x.id !== id));
  return p;
}

// ---- linha de comando ----
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, arg] = process.argv.slice(2);
  const sair = (m) => { console.error(m); process.exit(1); };
  if (!ehFabrica()) sair('As Evoluções da IA são do dono do plugin: rode da fábrica (a pasta com .git e plugins/dn-design-system/), nunca do plugin instalado.');
  try {
    if (cmd === 'rodada') {
      if (!arg || !existsSync(arg)) sair('Uso: node scripts/evolucao.mjs rodada ARQ.json  (ARQ = { "fontes": N, "modelo": "...", "propostas": [...] })');
      const r = JSON.parse(readFileSync(arg, 'utf8'));
      const { aceitas, fora, rodada } = gravarRodada(Array.isArray(r) ? r : r.propostas, Array.isArray(r) ? {} : r);
      console.log(JSON.stringify({ aceitas: aceitas.map((p) => p.id), fora, rodada }, null, 2));
    } else if (cmd === 'pedidos') {
      const ev = lerEvolucoes(); const ult = ev.rodadas[ev.rodadas.length - 1] || null;
      console.log(JSON.stringify({ agente: { tipo: 'evolucoes', nome: 'evolucoes', ultima: ult, decididas: ev.decididas.slice(-12) }, propostas: ev.propostas.map((p) => pedidoDaProposta(p)) }, null, 2));
    } else if (cmd === 'subir' || cmd === 'recusar') {
      if (!arg) sair(`Uso: node scripts/evolucao.mjs ${cmd} ID`);
      const p = decidir(arg, cmd === 'subir' ? 'subir' : 'nao');
      console.log(cmd === 'subir' ? `Regra "${p.titulo}" escrita em ${arquivoDoGrupo(p.grupo)} como opcional. Chega desligada a todos na próxima versão do plugin.` : `Recusada: "${p.titulo}". O agente não propõe de novo.`);
    } else sair('Comandos: rodada ARQ.json, pedidos, subir ID, recusar ID');
  } catch (e) { sair(e.message); }
}
