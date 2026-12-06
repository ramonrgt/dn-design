// Contas de cor partilhadas (Fatia 10B): a vitrine recebe este arquivo embutido pelo montar.mjs (sem os "export"),
// e o sincronizar.mjs e o contraste.mjs importam daqui. Assim a cor que a pessoa vê na tela é a mesma que vai para a pasta.
// Sem dependência e sem DOM: só funções puras.

// HEX estrito de 6 dígitos: é o único formato que a paleta própria aceita.
export const COR_HEX = /^#[0-9A-Fa-f]{6}$/;
// Quantas cores uma paleta própria pode trocar (a paleta inteira tem perto de 25 tokens).
export const COR_TETO = 40;

// Variação → [cor de origem, como sai dela]. A variação acompanha a origem até a pessoa trocar a variação à mão.
// "Texto sobre a principal" (sobre-primaria) fica de fora de propósito: não muda sozinho, só ganha aviso de contraste.
export const COR_DERIVA = {
  'primaria-forte': ['primaria', 'forte'], 'primaria-suave': ['primaria', 'suave'], 'texto-primaria': ['primaria', 'texto'],
  'secundaria-suave': ['secundaria', 'suave'], 'aviso-fundo': ['aviso', 'suave'], 'perigo-fundo': ['perigo', 'suave'], 'info-fundo': ['info', 'suave'],
};

// Pares conferidos: [texto, fundo, mínimo, para que serve, opcional]. Par opcional só se mede quando a paleta tem os dois tokens.
export const COR_PARES = [
  ...['texto', 'texto-2', 'texto-3'].flatMap((t) => ['fundo', 'superficie', 'superficie-2'].map((f) => [t, f, 4.5, 'texto'])),
  ['sobre-primaria', 'primaria', 4.5, 'botão principal'],
  ['sobre-secundaria', 'secundaria', 4.5, 'bloco secundário'],
  ['sobre-perigo', 'perigo', 4.5, 'botão de perigo'],
  ['sobre-sucesso', 'sucesso', 4.5, 'aviso cheio de sucesso', true],
  ['sobre-aviso', 'aviso', 4.5, 'aviso cheio de alerta', true],
  ['aviso', 'aviso-fundo', 4.5, 'aviso (porquê do desativado)'],
  ['texto-primaria', 'primaria-suave', 4.5, 'botão secundário e fantasma (sem texto-primaria, vale primaria-forte)'],
  ['perigo', 'superficie', 4.5, 'texto de erro'],
  ['sucesso', 'superficie', 4.5, 'texto de sucesso'],
  ['info', 'info-fundo', 4.5, 'aviso de informação', true],
  ['primaria', 'fundo', 3, 'indicador (borda, foco, ponto)'],
];

// "#rrggbb", "#rgb" ou "rgb()/rgba()" → {r, g, b, a}; o que não entende devolve null.
export function corLer(v) {
  const s = String(v ?? '').trim();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 };
  }
  m = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i);
  return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null;
}
const corPar2 = (n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0').toUpperCase();
export const corHex = ({ r, g, b }) => `#${corPar2(r)}${corPar2(g)}${corPar2(b)}`;
// Alfa sobre a cor de baixo (que já é opaca).
export const corSobre = (c, base) => (c.a >= 1 ? c : { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a), a: 1 });
export const corMistura = (c, d, q) => ({ r: c.r + (d.r - c.r) * q, g: c.g + (d.g - c.g) * q, b: c.b + (d.b - c.b) * q, a: 1 });
export function corLum({ r, g, b }) {
  const lin = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
export const corRazao = (a, b) => { const [l1, l2] = [corLum(a), corLum(b)].sort((x, y) => y - x); return (l1 + 0.05) / (l2 + 0.05); };
// cor de um token já opaca, em HEX (rgba resolvido sobre o fundo da paleta)
export function corOpaca(tokens, k) {
  const fundo = corLer(tokens.fundo) || { r: 255, g: 255, b: 255, a: 1 };
  const c = corLer(tokens[k]);
  return c ? corHex(corSobre(c, fundo)) : '';
}
// Fatia 11A: a cor de texto que melhor se lê em cima de uma cor, entre as candidatas (as da paleta primeiro, depois
// branco e quase preto). Serve ao "texto sobre" dos estados (sobre-sucesso, sobre-aviso, sobre-perigo) e à proporção.
export function corLeitura(cor, candidatas = []) {
  const c = corLer(cor); if (!c) return '';
  const lista = [...candidatas, '#FFFFFF', '#0B0D12'].map((x) => ({ x, l: corLer(x) })).filter((y) => y.l && y.l.a >= 1);
  const r = (y) => corRazao(y.l, corSobre(c, y.l));
  // a primeira candidata que já dá leitura (4,5:1) ganha, para ficar nas cores da paleta; senão, a de maior contraste
  const boa = lista.find((y) => r(y) >= 4.5);
  if (boa) return corHex(boa.l);
  let melhor = lista[0]; for (const y of lista) if (r(y) > r(melhor) + 0.01) melhor = y;
  return corHex(melhor.l);
}
// Fatia 11A: os três estados do aviso e o token do texto que vai em cima de cada um.
export const COR_ESTADOS = [['sucesso', 'sobre-sucesso'], ['aviso', 'sobre-aviso'], ['perigo', 'sobre-perigo']];
export const corTemaClaro =(tokens, tema) => (tema === 'claro' || tema === 'escuro' ? tema === 'claro' : corLum(corLer(tokens.fundo) || { r: 255, g: 255, b: 255 }) > 0.4);

// Paleta inteira a partir da base e do que a pessoa trocou: base + trocadas + variações que acompanham a origem trocada.
// trocadas = { token: '#RRGGBB' }. Devolve { tokens, derivadas: [tokens que mudaram por acompanhar a origem] }.
export function corDerivar(tokensBase, tema, trocadas) {
  const t = { ...tokensBase, ...trocadas };
  const claro = corTemaClaro(t, tema);
  const preto = { r: 0, g: 0, b: 0, a: 1 }; const branco = { r: 255, g: 255, b: 255, a: 1 };
  const derivadas = [];
  const segue = (k, origem) => tokensBase[k] !== undefined && trocadas[k] === undefined && trocadas[origem] !== undefined;
  for (const [k, [origem, como]] of Object.entries(COR_DERIVA)) {
    if (como === 'texto' || !segue(k, origem)) continue;
    const c = corLer(trocadas[origem]); const fundo = corLer(t.fundo); if (!c || !fundo) continue;
    t[k] = como === 'suave' ? corHex(corMistura(fundo, c, claro ? 0.22 : 0.16)) : corHex(corMistura(c, claro ? preto : branco, claro ? 0.14 : 0.2));
    derivadas.push(k);
  }
  // a variação de texto escurece (ou clareia) a cor nova até dar leitura em cima da suave
  for (const [k, [origem, como]] of Object.entries(COR_DERIVA)) {
    if (como !== 'texto' || !segue(k, origem)) continue;
    const c = corLer(trocadas[origem]); const fundo = corLer(t.fundo); if (!c || !fundo) continue;
    const alvo = claro ? preto : branco;
    const chao = corSobre(corLer(t[`${origem}-suave`]) || fundo, fundo);
    let q = claro ? 0.3 : 0.15; let cor = corMistura(c, alvo, q);
    while (corRazao(cor, chao) < 4.5 && q < 0.9) { q += 0.05; cor = corMistura(c, alvo, q); }
    t[k] = corHex(cor);
    derivadas.push(k);
  }
  return { tokens: t, derivadas };
}

// Contraste de uma paleta: uma linha por par { par, a, b, r, min, uso, ok, falta }.
export function corContraste(tokens) {
  const t = { ...tokens };
  const fundo = corLer(t.fundo);
  if (!fundo || fundo.a < 1) throw new Error('o fundo precisa ser uma cor opaca');
  if (t['texto-primaria'] === undefined && t['primaria-forte'] !== undefined) t['texto-primaria'] = t['primaria-forte'];
  const linhas = [];
  for (const [a, b, min, uso, opcional] of COR_PARES) {
    if (t[a] === undefined || t[b] === undefined) { if (!opcional) linhas.push({ par: `${a} / ${b}`, a, b, r: NaN, min, uso, ok: false, falta: true }); continue; }
    const ca = corLer(t[a]); const cb = corLer(t[b]);
    if (!ca || !cb) throw new Error(`Cor que o script não entende: "${ca ? t[b] : t[a]}" (use #rrggbb, #rgb ou rgba()).`);
    const r = corRazao(corSobre(ca, fundo), corSobre(cb, fundo));
    linhas.push({ par: `${a} / ${b}`, a, b, r, min, uso, ok: r >= min });
  }
  return linhas;
}

// ---------- Fatia 11B: a proporção pinta a página ----------
// O número de cada faixa é o tanto da página que a cor preenche. Quem pinta o quê (decisão de 03/12/2026):
// - a maior fica no fundo se passar de 50%; senão o fundo fica como está e ela pinta as faixas;
// - depois, em ordem: a 1ª que sobra pinta faixas e cabeçalho, a 2ª blocos e cartões, as do meio os detalhes
//   (selos, ícones, bordas) e a menor só o que se clica. Com 2 cores, a 2ª é faixa e ação; com 3, a 3ª é bloco e ação.
// faixas = [{ token, pct }]. Devolve tokens: { fundo (null = continua o da paleta), domina, faixa, bloco, detalhes, acao, ordem }.
export function papeisDaProporcao(faixas) {
  const ord = (Array.isArray(faixas) ? faixas : []).filter((x) => x && x.token).map((x) => ({ token: String(x.token), pct: +x.pct || 0 }))
    .sort((a, b) => b.pct - a.pct);
  if (!ord.length) return null;
  const domina = ord[0].pct > 50;
  const lista = domina ? ord.slice(1) : ord;
  const n = lista.length;
  return {
    fundo: domina ? ord[0].token : null, domina,
    faixa: n ? lista[0].token : null,
    // blocos e cartões ocupam boa parte da tela: a menor cor (só o que se clica) nunca pinta cartão.
    // Com 3 cores (60/30/10) o cartão fica na superfície da paleta; só com 4 ou mais há uma cor própria para ele.
    bloco: n >= 3 ? lista[1].token : null,
    detalhes: n >= 4 ? lista.slice(2, n - 1).map((x) => x.token) : [],
    acao: n ? lista[n - 1].token : null,
    ordem: ord.map((x) => x.token),
  };
}
// As cores de cada papel numa paleta, com o texto que se lê em cima de cada uma, e os avisos de contraste
// (o botão precisa de 3:1 sobre o fundo; o texto, 4,5:1). Nada é corrigido: só avisa.
export function coresDosPapeis(pp, tokens) {
  if (!pp) return null;
  const c = (k) => (k && tokens[k] !== undefined ? corOpaca(tokens, k) : '');
  const leitura = (hex, k) => corLeitura(hex, [tokens[`sobre-${k}`], k === 'fundo' ? tokens.texto : null, tokens.texto, tokens.fundo].filter((x) => x && COR_HEX.test(x)));
  const fundo = c(pp.fundo || 'fundo');
  const r = { fundo, texto: leitura(fundo, pp.fundo || 'fundo') };
  for (const papel of ['faixa', 'bloco', 'acao']) { const h = c(pp[papel]); r[papel] = h || null; r[`${papel}Tx`] = h ? leitura(h, pp[papel]) : null; }
  r.detalhes = pp.detalhes.map(c).filter(Boolean);
  const raz = (a, b) => corRazao(corLer(a), corLer(b));
  r.avisos = [];
  const t = raz(r.texto, fundo); if (t < 4.5) r.avisos.push({ onde: 'texto', r: t, min: 4.5 });
  // o botão precisa de 3:1 sobre o que fica atrás dele: o fundo e, quando a ação é a mesma cor da faixa ou do bloco, essa área
  if (r.acao && pp.acao !== pp.fundo) { const a = raz(r.acao, fundo); if (a < 3) r.avisos.push({ onde: 'acao', r: a, min: 3 }); }
  for (const p of ['faixa', 'bloco']) if (r.acao && r[p] && pp[p] === pp.acao) { const a = raz(r.acao, r[p]); if (a < 3) r.avisos.push({ onde: `acao-${p}`, r: a, min: 3 }); }
  for (const p of ['faixa', 'bloco', 'acao']) if (r[p]) { const x = raz(r[`${p}Tx`], r[p]); if (x < 4.5) r.avisos.push({ onde: `${p}-texto`, r: x, min: 4.5 }); }
  return r;
}
// Frase de quem pinta o quê (vitrine e SKILL.md exportado). nome(token) dá o nome da cor.
export function textoDosPapeis(pp, nome = (t) => t) {
  if (!pp) return [];
  const l = [];
  l.push(pp.fundo ? `${nome(pp.fundo)}: o fundo da página (passa da metade)` : 'Fundo: continua o da paleta (nenhuma cor passa da metade)');
  if (pp.faixa) l.push(`${nome(pp.faixa)}: faixas e cabeçalho${pp.faixa === pp.acao ? ', e também o que se clica' : ''}`);
  if (pp.bloco) l.push(`${nome(pp.bloco)}: blocos e cartões${pp.bloco === pp.acao ? ', e também o que se clica' : ''}`);
  for (const d of pp.detalhes) l.push(`${nome(d)}: detalhes (selos, ícones, bordas)`);
  if (pp.acao && pp.acao !== pp.faixa && pp.acao !== pp.bloco) l.push(`${nome(pp.acao)}: só o que se clica (botão principal, item ativo)`);
  return l;
}
