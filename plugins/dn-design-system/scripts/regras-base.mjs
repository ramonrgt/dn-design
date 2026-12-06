// Fatia 14 · a parte das regras que é só conta (sem disco): a regras.mjs (Node) e a vitrine (montar o plugin) usam a mesma.
export const RE_REGRA = /^\*\*([^*]+)\*\*\s*<!--\s*id:\s*([a-z0-9-]+)(\s+opcional(?:\s+(\d{4}-\d{2}-\d{2}))?)?\s*-->\s*$/; // regra opcional: <!-- id: X opcional --> (subida pelo dono: <!-- id: X opcional AAAA-MM-DD -->, Fatia 11J)
// ---- perguntas de estilo ----
export const PERGUNTAS = [
  { id: 'limpeza', q: 'Mais limpo ou mais cheio de informação?', r: [
    ['limpo', 'Limpo', 'Pouca coisa por tela, muito respiro.', { blocos: 5 }],
    ['equilibrado', 'Equilibrado', 'O suficiente para decidir sem rolar muito.', { blocos: 8 }],
    ['cheio', 'Cheio', 'Muita informação à vista, como um painel.', { blocos: 16 }]] },
  { id: 'enfeite', q: 'Minimalista ou com mais enfeite?', r: [
    ['minimalista', 'Minimalista', 'Sem enfeite: só texto, cor e espaço.', { destaques: 1, enfeite: 'nenhum' }],
    ['enfeite', 'Com enfeite', 'Faixas, formas e texturas que dão personalidade.', { destaques: 2, enfeite: 'faixas, formas e textura no fundo' }]] },
  { id: 'sistema', q: 'Sistema simples ou complexo?', r: [
    ['simples', 'Simples', 'Poucas telas, poucas escolhas.', { menu: 'topo', formulario: 'uma coluna' }],
    ['complexo', 'Complexo', 'Muita tabela, muito filtro.', { menu: 'lateral que recolhe', formulario: 'duas colunas no computador', filtros: 'sempre à vista' }]] },
  { id: 'troca', q: 'Como as telas trocam?', r: [
    ['seco', 'Seco', 'Na hora, sem movimento.', { transicoes: 'seco' }],
    ['suave', 'Suave', 'Leve e rápido.', { transicoes: 'suave' }],
    ['marcado', 'Marcado', 'Com movimento que se nota.', { transicoes: 'marcado' }]] },
  { id: 'espaco', q: 'Muito espaço em branco ou tudo mais junto?', r: [
    ['muito', 'Muito espaço', 'Cada coisa respira.', { respiro: 32 }],
    ['junto', 'Mais junto', 'Aproveita a tela.', { respiro: 12 }]] },
];
export const RESPOSTAS_PADRAO = { limpeza: 'equilibrado', enfeite: 'minimalista', sistema: 'simples', troca: 'suave', espaco: 'muito' };
export function estiloDoDs(ds) {
  const v = ds && ds.estilo && typeof ds.estilo === 'object' && ds.estilo.respostas && typeof ds.estilo.respostas === 'object' ? ds.estilo.respostas : {};
  const respostas = Object.fromEntries(PERGUNTAS.map((p) => [p.id, p.r.some((r) => r[0] === v[p.id]) ? v[p.id] : RESPOSTAS_PADRAO[p.id]]));
  return { respostas, medidas: medidasDoEstilo(respostas), respondido: !!(ds && ds.estilo) };
}
export function medidasDoEstilo(respostas) {
  return Object.assign({}, ...PERGUNTAS.map((p) => (p.r.find((r) => r[0] === respostas[p.id]) || p.r[0])[3]));
}
// as medidas em linguagem de quem cria a tela (vai no SKILL.md exportado)
export function textoDasMedidas(m) {
  return [`No máximo ${m.blocos} blocos por tela.`, `Espaço entre blocos: ${m.respiro} px (use o degrau de espaço mais perto).`,
    `Cores de destaque: até ${m.destaques}.`, `Enfeite: ${m.enfeite}.`, `Menu: ${m.menu}.`, `Formulário: ${m.formulario}.`, ...(m.filtros ? [`Filtros: ${m.filtros}.`] : []),
    `Transições: ${m.transicoes}.`];
}
// texto de um arquivo de regras sem as regras desligadas (o parágrafo inteiro sai)
export function mdSemDesligadas(texto, desligadas) {
  const fora = new Set(desligadas); if (!fora.size) return texto;
  const nl = texto.includes('\r\n') ? '\r\n' : '\n';
  const linhas = texto.split(/\r?\n/); const saida = []; let pular = false;
  for (const l of linhas) {
    const m = l.match(RE_REGRA);
    if (m) pular = fora.has(m[2]);
    else if (pular && (/^#/.test(l) || /^\*\*/.test(l))) pular = false;
    if (pular) { continue; }
    saida.push(l);
  }
  return saida.join(nl).replace(new RegExp(`(${nl}){3,}`, 'g'), `${nl}${nl}`);
}
// ids das regras ligadas num design system (sem o campo: todas as que não são opcionais)
export function regrasLigadas(ds, lista) {
  const v = ds && typeof ds.regras === 'object' && ds.regras ? ds.regras : {};
  const fora = new Set(Array.isArray(v.desligadas) ? v.desligadas : []); const dentro = new Set(Array.isArray(v.ligadas) ? v.ligadas : []);
  return lista.filter((r) => (r.opcional ? dentro.has(r.id) : !fora.has(r.id))).map((r) => r.id);
}
