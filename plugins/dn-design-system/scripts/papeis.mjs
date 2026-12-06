// Papéis das peças (Fatia 8A): cada peça tem papéis (botões: primário e secundário) e cada papel pode usar
// um estilo da biblioteca. No ds.json, camadas.PECA aceita a string de sempre ("bloco", ou a mescla "a+b", vale para
// todos os papéis) ou um objeto de papéis: {"primario": "bloco", "todos": "contorno"}. Papel que falta usa o "todos",
// e se o "todos" também faltar, a base.
//
// Como um estilo vira de um papel só: as regras do estilo são reescritas pelo leitor de CSS abaixo.
// - Peça de modificador (botões, campos, cartões): a regra que fala de outro papel sai; as outras ganham, no primeiro
//   pedaço do seletor que é da peça (.btn, .btn--x, .entrada, .cartao...), a condição do papel em :where(), que não
//   soma especificidade (a briga com a base fica igual à do estilo inteiro). Ex.: .btn → .btn:where(.btn--primario).
// - Peça de família (avisos, navegação): cada papel é um grupo de classes próprio (.alerta / .recado e .dialogo);
//   a regra fica no papel das classes que ela cita.
// - Regra que não cita a peça (.giro, .porque, .estado, .lista) fica com o papel "resto" da peça; @keyframes e
//   @font-face vão para todos os papéis (repetidos iguais não mudam nada).
// As condições de cada peça cobrem todos os elementos dela, então os papéis juntos, com o mesmo estilo, dão
// exatamente o estilo inteiro (o teste testes/papeis.test.mjs e a medida testes/medir-papeis.mjs conferem).

export const PAPEIS = {
  botoes: {
    // Fatia 9B (02/12): só primário e secundário. O secundário leva todo botão que não é o primário (contorno,
    // fantasma, ícone e, até a tela de cores de alerta, o perigo). O papel antigo "outros" ficou em ANTIGOS.
    modo: 'modificador', ancora: /^btn(--[\w-]+)?$/, resto: 'secundario',
    papeis: {
      primario: { nome: 'Primário', classes: /^btn--primario$/, cond: '.btn--primario', resumo: 'a ação principal' },
      secundario: { nome: 'Secundário', classes: /^btn--(secundario|contorno|fantasma|perigo|icone)$/, cond: ':not(.btn--primario)', resumo: 'as ações de apoio: secundário, contorno, fantasma, ícone' },
    },
  },
  campos: {
    modo: 'modificador', ancora: /^(entrada|campo|ajuda)$/, resto: 'padrao',
    papeis: {
      padrao: { nome: 'Padrão', classes: /^$/, cond: ':not(.busca *)', resumo: 'texto, número, seleção, data, área; escolhas e chips' },
      busca: { nome: 'Busca', classes: /^busca$/, cond: '.busca *', resumo: 'o campo dentro de .busca' },
    },
  },
  cartoes: {
    modo: 'modificador', ancora: /^cartao(--[\w-]+)?$/, resto: 'simples',
    papeis: {
      simples: { nome: 'Simples', classes: /^$/, cond: ':not(.cartao--destaque,.cartao--bloco)', resumo: 'informação, número, lista, escolha, vazio' },
      destaque: { nome: 'Destaque', classes: /^cartao--(destaque|bloco)$/, cond: '.cartao--destaque,.cartao--bloco', resumo: 'destaque e bloco' },
    },
  },
  avisos: {
    modo: 'familia', resto: 'alerta',
    papeis: {
      alerta: { nome: 'Alerta', classes: /^alerta(--[\w-]+)?$/, resumo: 'alerta na página e estados de uma área' },
      recado: { nome: 'Recado', classes: /^(recados|recado(--|__)?[\w-]*|dialogo(__[\w-]+)?)$/, resumo: 'recado que some e diálogo' },
    },
  },
  navegacao: {
    modo: 'familia', resto: 'abas',
    papeis: {
      abas: { nome: 'Abas', classes: /^(abas|aba)$/, resumo: 'abas e lista com busca' },
      barra: { nome: 'Barra', classes: /^barra-acao(__[\w-]+)?$/, resumo: 'barra fixa de ação do celular' },
    },
  },
};
// Papéis que já existiram: o ds.json antigo ainda pode trazê-los. São aceitos e não valem mais nada
// (botoes.outros, até 02/12/2026: esses botões seguem o secundário); a próxima gravação os tira do arquivo.
export const ANTIGOS = { botoes: ['outros'] };
const antigo = (peca, k) => (ANTIGOS[peca] || []).includes(k);
export const PECAS_COM_PAPEIS = Object.keys(PAPEIS);
export const papeisDe = (peca) => (PAPEIS[peca] ? Object.keys(PAPEIS[peca].papeis) : null);
export const nomePapel = (peca, papel) => (papel === 'todos' ? 'Todos' : PAPEIS[peca]?.papeis[papel]?.nome || papel);

// ---------- leitor de CSS (pequeno: regras, @media/@supports/@container/@layer com regras dentro, comentários) ----------
const COM_REGRAS = /^@(media|supports|container|layer|scope|document)\b/i;

// Acha o fim de um bloco { ... } que abre em i (posição do "{"), pulando comentários e textos entre aspas.
function fimDoBloco(css, i) {
  let n = 0;
  for (let j = i; j < css.length; j++) {
    const c = css[j];
    if (c === '/' && css[j + 1] === '*') { const f = css.indexOf('*/', j + 2); if (f < 0) throw new Error('Comentário sem fim no CSS.'); j = f + 1; continue; }
    if (c === '"' || c === "'") { j = fimDoTexto(css, j); continue; }
    if (c === '{') n++;
    else if (c === '}') { n--; if (n === 0) return j; }
  }
  throw new Error('Chave "{" sem fechar no CSS.');
}
function fimDoTexto(s, i) {
  const q = s[i];
  for (let j = i + 1; j < s.length; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === q) return j; }
  throw new Error('Texto entre aspas sem fim no CSS.');
}

// Lê o CSS em nós: {tipo:'comentario', texto} | {tipo:'regra', seletor, corpo} | {tipo:'bloco', prelude, filhos}
// (at-rule com regras dentro) | {tipo:'at', prelude, corpo} (@keyframes, @font-face: o corpo fica como veio) |
// {tipo:'instrucao', texto} (@import ...;).
export function lerCss(css) {
  const nos = [];
  let i = 0;
  while (i < css.length) {
    if (/\s/.test(css[i])) { i++; continue; }
    if (css.startsWith('/*', i)) { const f = css.indexOf('*/', i + 2); if (f < 0) throw new Error('Comentário sem fim no CSS.'); nos.push({ tipo: 'comentario', texto: css.slice(i, f + 2) }); i = f + 2; continue; }
    if (css[i] === '}') throw new Error('Chave "}" sobrando no CSS.');
    // prelúdio até "{" ou ";" (fora de aspas, parênteses e comentários)
    let j = i; let par = 0;
    for (; j < css.length; j++) {
      const c = css[j];
      if (c === '"' || c === "'") { j = fimDoTexto(css, j); continue; }
      if (c === '/' && css[j + 1] === '*') { const f = css.indexOf('*/', j + 2); j = f < 0 ? css.length : f + 1; continue; }
      if (c === '(' || c === '[') par++;
      else if (c === ')' || c === ']') par--;
      else if (par === 0 && (c === '{' || c === ';')) break;
    }
    const prelude = css.slice(i, j).replace(/\/\*[\s\S]*?\*\//g, '').trim();
    if (j >= css.length) { if (prelude) throw new Error(`CSS sem "{" depois de "${prelude.slice(0, 40)}".`); break; }
    if (css[j] === ';') { nos.push({ tipo: 'instrucao', texto: `${prelude};` }); i = j + 1; continue; }
    const f = fimDoBloco(css, j);
    const corpo = css.slice(j + 1, f);
    if (prelude.startsWith('@')) nos.push(COM_REGRAS.test(prelude) ? { tipo: 'bloco', prelude, filhos: lerCss(corpo) } : { tipo: 'at', prelude, corpo: corpo.trim() });
    else nos.push({ tipo: 'regra', seletor: prelude, corpo: corpo.trim() });
    i = f + 1;
  }
  return nos;
}
export function escreverCss(nos, recuo = '') {
  return nos.map((n) => {
    if (n.tipo === 'comentario' || n.tipo === 'instrucao') return recuo + n.texto;
    if (n.tipo === 'regra') return `${recuo}${n.seletor}{${n.corpo}}`;
    if (n.tipo === 'at') return `${recuo}${n.prelude}{${n.corpo}}`;
    return `${recuo}${n.prelude}{\n${escreverCss(n.filhos, `${recuo}  `)}\n${recuo}}`;
  }).join('\n');
}

// Divide no separador de topo (vírgula da lista de seletores), fora de parênteses, colchetes e aspas.
export function dividirTopo(s, sep = ',') {
  const partes = []; let par = 0; let ini = 0;
  for (let j = 0; j < s.length; j++) {
    const c = s[j];
    if (c === '"' || c === "'") { j = fimDoTexto(s, j); continue; }
    if (c === '(' || c === '[') par++;
    else if (c === ')' || c === ']') par--;
    else if (par === 0 && c === sep) { partes.push(s.slice(ini, j).trim()); ini = j + 1; }
  }
  partes.push(s.slice(ini).trim());
  return partes.filter(Boolean);
}
// Classes citadas num pedaço de seletor (também dentro de :is(), :not(), :has()); o conteúdo de [atributo] e de aspas não conta.
export function classesDe(s) {
  const limpo = s.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""').replace(/\[[^\]]*\]/g, '[]');
  return [...limpo.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);
}
// Pedaços (compostos) de um seletor, separados pelos combinadores de topo (espaço, >, +, ~): [{ini, fim}].
export function compostos(sel) {
  const lista = []; let par = 0; let ini = null;
  for (let j = 0; j <= sel.length; j++) {
    const c = sel[j];
    if (j < sel.length && (c === '"' || c === "'")) { if (ini === null) ini = j; j = fimDoTexto(sel, j); continue; }
    const separa = j === sel.length || (par === 0 && /[\s>+~]/.test(c));
    if (!separa) { if (ini === null) ini = j; if (c === '(' || c === '[') par++; else if (c === ')' || c === ']') par--; continue; }
    if (ini !== null) { lista.push({ ini, fim: j }); ini = null; }
  }
  return lista;
}
// Onde pôr a condição num composto: no fim, mas antes do pseudo-elemento (::after, ::placeholder, :before...).
function pontoDeInsercao(sel, { ini, fim }) {
  let par = 0;
  for (let j = ini; j < fim; j++) {
    const c = sel[j];
    if (c === '(' || c === '[') par++;
    else if (c === ')' || c === ']') par--;
    else if (par === 0 && c === ':' && (sel[j + 1] === ':' || /^:(before|after|first-line|first-letter)\b/i.test(sel.slice(j)))) return j;
  }
  return fim;
}

// Papéis que um seletor cita (pelas classes de cada papel).
function papeisCitados(def, classes) {
  return Object.entries(def.papeis).filter(([, p]) => classes.some((c) => p.classes.test(c))).map(([k]) => k);
}
// Um seletor reescrito para os papéis alvo, ou null quando ele é só de outros papéis.
export function seletorDoPapel(peca, sel, alvo) {
  const def = PAPEIS[peca];
  const classes = classesDe(sel);
  const citados = papeisCitados(def, classes);
  if (citados.length && !citados.some((p) => alvo.includes(p))) return null;
  if (def.modo === 'familia') {
    if (!citados.length) return alvo.includes(def.resto) ? sel : null;
    return sel; // cita ao menos um papel alvo (ex. .alerta + .recados): fica em cada papel que ela cita
  }
  // A condição entra no pedaço da peça (a âncora: .btn, .entrada, .cartao...); só sem âncora vai no pedaço do papel.
  // Ex.: .busca .entrada → .busca .entrada:where(.busca *), não .busca:where(.busca *) .entrada.
  // Sem âncora mas citando o papel (ex. .busca sozinho): a regra já é desse papel e fica como veio.
  const comp = compostos(sel).find((k) => classesDe(sel.slice(k.ini, k.fim)).some((c) => def.ancora.test(c)));
  if (!comp) return citados.length ? sel : (alvo.includes(def.resto) ? sel : null);
  const cond = alvo.map((p) => def.papeis[p].cond).join(',');
  const pos = pontoDeInsercao(sel, comp);
  return `${sel.slice(0, pos)}:where(${cond})${sel.slice(pos)}`;
}
function nosDoPapel(peca, nos, alvo) {
  const def = PAPEIS[peca];
  const saida = [];
  for (const n of nos) {
    if (n.tipo === 'comentario' || n.tipo === 'instrucao') { saida.push(n); continue; }
    // @keyframes e @font-face vão para todos os papéis: o estilo dado só ao primário ainda precisa da animação dele.
    if (n.tipo === 'at') { saida.push(n); continue; }
    if (n.tipo === 'bloco') {
      const filhos = nosDoPapel(peca, n.filhos, alvo);
      if (filhos.some((f) => f.tipo !== 'comentario')) saida.push({ ...n, filhos });
      continue;
    }
    const sels = dividirTopo(n.seletor).map((s) => seletorDoPapel(peca, s, alvo)).filter(Boolean);
    if (sels.length) saida.push({ ...n, seletor: sels.join(',') });
  }
  return saida;
}
// O CSS de um estilo (o "extra", só o que muda sobre a base) reescrito para valer só nos papéis alvo.
// Com todos os papéis, devolve o CSS como veio.
export function cssDoPapel(peca, css, alvo) {
  const todos = papeisDe(peca);
  if (!todos) throw new Error(`A peça ${peca} não tem papéis.`);
  const lista = [].concat(alvo);
  for (const p of lista) if (!todos.includes(p)) throw new Error(`"${p}" não é papel de ${peca} (${todos.join(', ')}).`);
  if (todos.every((p) => lista.includes(p))) return css;
  return escreverCss(nosDoPapel(peca, lerCss(css), lista));
}

// ---------- valor da camada: string ou objeto de papéis ----------
const NOME = /^[a-z0-9][a-z0-9-]*$/;
const VALOR = /^[a-z0-9][a-z0-9-]*(\+[a-z0-9][a-z0-9-]*)*$/;
// Problemas do valor de uma camada de peça (vazio se está certo).
export function problemasDoValor(peca, valor) {
  if (valor === undefined || valor === null) return [];
  if (typeof valor === 'string') return VALOR.test(valor) ? [] : [`${peca}: estilo inválido "${valor}"`];
  if (typeof valor !== 'object' || Array.isArray(valor)) return [`${peca}: use um estilo ("bloco") ou um objeto de papéis`];
  const todos = papeisDe(peca);
  if (!todos) return [`${peca} não tem papéis: use um estilo só ("base")`];
  const erros = [];
  const chaves = Object.keys(valor).filter((k) => !antigo(peca, k));
  if (!Object.keys(valor).length) erros.push(`${peca}: objeto de papéis vazio (use "base")`);
  for (const k of chaves) {
    if (k !== 'todos' && !todos.includes(k)) erros.push(`${peca}: "${k}" não é papel (${[...todos, 'todos'].join(', ')})`);
    else if (typeof valor[k] !== 'string' || !VALOR.test(valor[k])) erros.push(`${peca}.${k}: estilo inválido "${valor[k]}"`);
  }
  return erros;
}
// Estilo efetivo de cada papel: {primario: 'bloco', secundario: 'base'}. Peça sem papéis: {todos: valor}.
export function valoresDosPapeis(peca, valor) {
  const erros = problemasDoValor(peca, valor);
  if (erros.length) throw new Error(erros.join('; '));
  const todos = papeisDe(peca);
  const v = valor ?? 'base';
  if (!todos) return { todos: String(v) };
  if (typeof v === 'string') return Object.fromEntries(todos.map((p) => [p, v]));
  return Object.fromEntries(todos.map((p) => [p, v[p] ?? v.todos ?? 'base']));
}
// Forma mais curta do valor: tudo igual vira string; papel igual ao "todos" (ou à base) sai do objeto.
export function normalizarValor(peca, valor) {
  if (valor === undefined || valor === null) return 'base';
  if (typeof valor === 'string') return valor;
  const ef = valoresDosPapeis(peca, valor);
  const vs = Object.values(ef);
  if (vs.every((x) => x === vs[0])) return vs[0];
  const fundo = valor.todos ?? 'base';
  const obj = fundo !== 'base' ? { todos: fundo } : {};
  for (const p of papeisDe(peca)) if (ef[p] !== fundo) obj[p] = ef[p];
  return obj;
}
// Troca o estilo de um papel (ou de "todos") e devolve o valor novo, já na forma curta.
export function comPapel(peca, valor, papel, estilo) {
  if (!papeisDe(peca)) throw new Error(`${peca} não tem papéis: troque a camada inteira (${peca}=ESTILO).`);
  if (papel !== 'todos' && !papeisDe(peca).includes(papel)) throw new Error(`"${papel}" não é papel de ${peca} (${[...papeisDe(peca), 'todos'].join(', ')}).`);
  const atual = valor ?? 'base';
  const obj = typeof atual === 'string' ? (atual === 'base' ? {} : { todos: atual }) : { ...atual };
  obj[papel] = estilo;
  return normalizarValor(peca, obj);
}
// Os estilos que um valor usa (todos os papéis, sem repetir; sem a base).
export function estilosDoValor(peca, valor) {
  return [...new Set(Object.values(valoresDosPapeis(peca, valor)).flatMap((v) => v.split('+')))].filter((x) => x !== 'base');
}
// Grupos de papéis com o mesmo estilo: [{estilo, papeis: [...]}], na ordem dos papéis.
export function gruposDosPapeis(peca, valor) {
  const ef = valoresDosPapeis(peca, valor);
  const grupos = [];
  for (const [p, v] of Object.entries(ef)) { const g = grupos.find((x) => x.estilo === v); if (g) g.papeis.push(p); else grupos.push({ estilo: v, papeis: [p] }); }
  return grupos;
}
export const valorIgual = (a, b) => JSON.stringify(a ?? 'base') === JSON.stringify(b ?? 'base');
export { NOME as NOME_ESTILO };
