// Fatia 11F · as regras de UX da biblioteca-base como lista, e as escolhas do design system sobre elas.
// Cada regra dos arquivos skills/biblioteca-base/regras/NN-*.md é um parágrafo que começa com **Título.** <!-- id: ID -->
// (o id é estável: não muda quando o texto da regra muda). No ds.json:
//   regras: { desligadas: [ids], ligadas: [ids] }  — toda regra vale ligada; "desligadas" tira; "ligadas" só serve para as
//            opcionais (as que o dono sobe para todos chegam desligadas, Fatia 11J).
//   estilo: { respostas: { limpeza, enfeite, sistema, troca, espaco } } — as cinco perguntas de estilo; as medidas saem daqui.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RE_REGRA, PERGUNTAS, RESPOSTAS_PADRAO, estiloDoDs, medidasDoEstilo, textoDasMedidas, mdSemDesligadas } from './regras-base.mjs';
import * as RB from './regras-base.mjs';
export { PERGUNTAS, RESPOSTAS_PADRAO, estiloDoDs, medidasDoEstilo, textoDasMedidas, mdSemDesligadas } from './regras-base.mjs';

export const PASTA_REGRAS = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'biblioteca-base', 'regras');
export const GRUPOS_REGRAS = { '01': 'Hierarquia', '02': 'Carregamento', '03': 'Botões e ações', '04': 'Formulários e erros', '05': 'Texto',
  '06': 'Respiro', '07': 'Celular', '08': 'Cor e leitura', '09': 'Movimento', '10': 'Gráficos e desempenho' };
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const limpar = (s) => s.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();
// a frase curta: a primeira linha depois do título (o porquê); sem ela, a medida
function fraseDe(linhas) {
  const corpo = []; for (const l of linhas) { if (!l.trim()) break; corpo.push(l.trim()); }
  const porque = corpo.find((l) => !/^(Medida|Erro comum):/i.test(l));
  const f = limpar(porque || (corpo[0] || '').replace(/^Medida:\s*/i, ''));
  return f.length > 160 ? `${f.slice(0, 157).replace(/\s+\S*$/, '')}…` : f;
}
export function lerRegras(pasta = PASTA_REGRAS) {
  const lista = [];
  for (const arq of readdirSync(pasta).filter((f) => /^\d\d-.*\.md$/.test(f)).sort()) {
    const g = arq.slice(0, 2); const linhas = readFileSync(join(pasta, arq), 'utf8').replace(/\r/g, '').split('\n');
    linhas.forEach((l, i) => {
      const m = l.match(RE_REGRA); if (!m) return;
      lista.push({ id: m[2], titulo: limpar(m[1]).replace(/^\d+\.\s*/, '').replace(/\.$/, ''), frase: fraseDe(linhas.slice(i + 1)), grupo: GRUPOS_REGRAS[g] || g, arquivo: arq, opcional: !!m[3], novidade: m[4] || null });
    });
  }
  const ids = new Set(); for (const r of lista) { if (ids.has(r.id)) throw new Error(`Regra com id repetido: ${r.id}`); ids.add(r.id); }
  return lista;
}
// régua do campo "regras" que veio da vitrine
export function problemasDasRegras(rg, lista = lerRegras()) {
  if (rg == null) return [];
  if (typeof rg !== 'object' || Array.isArray(rg)) return ['as regras têm de ser { desligadas: [...], ligadas: [...] }'];
  const erros = []; const ids = new Set(lista.map((r) => r.id));
  for (const k of Object.keys(rg)) {
    if (!['desligadas', 'ligadas'].includes(k)) { erros.push(`"${String(k).slice(0, 30)}" não é um campo das regras`); continue; }
    if (!Array.isArray(rg[k])) { erros.push(`${k} tem de ser uma lista`); continue; }
    if (rg[k].length > lista.length) erros.push(`${k} tem itens demais`);
    for (const id of rg[k].slice(0, 400)) if (!ID.test(String(id)) || !ids.has(id)) erros.push(`a regra "${String(id).slice(0, 40)}" não existe`);
  }
  return erros.slice(0, 5);
}
// só o que a pessoa mudou do padrão, ordenado (para o ds.json ficar estável)
export function regrasDoDs(ds, lista = lerRegras()) {
  const lig = new Set(regrasLigadas(ds, lista));
  return { desligadas: lista.filter((r) => !r.opcional && !lig.has(r.id)).map((r) => r.id), ligadas: lista.filter((r) => r.opcional && lig.has(r.id)).map((r) => r.id) };
}

export function problemasDoEstilo(es) {
  if (es == null) return [];
  if (typeof es !== 'object' || Array.isArray(es) || !es.respostas || typeof es.respostas !== 'object') return ['o estilo tem de ser { respostas: { limpeza, enfeite, sistema, troca, espaco } }'];
  const erros = [];
  for (const k of Object.keys(es)) if (k !== 'respostas') erros.push(`"${String(k).slice(0, 30)}" não é um campo do estilo`);
  for (const [k, v] of Object.entries(es.respostas)) {
    const p = PERGUNTAS.find((x) => x.id === k);
    if (!p) erros.push(`"${String(k).slice(0, 30)}" não é uma pergunta`); else if (!p.r.some((r) => r[0] === v)) erros.push(`"${String(v).slice(0, 30)}" não é resposta de ${k}`);
  }
  return erros;
}
export const existeRegras = () => existsSync(PASTA_REGRAS);
// ids das regras ligadas num design system (o corpo está na regras-base.mjs; aqui, o padrão lido da biblioteca)
export const regrasLigadas = (ds, lista = lerRegras()) => RB.regrasLigadas(ds, lista);
