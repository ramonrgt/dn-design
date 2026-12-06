// Fatia 14 · o que é só conta no DN Design System, sem ler nem gravar disco: a lib.mjs (Node) e a vitrine (navegador,
// para montar o plugin "Levar para o Claude") usam as mesmas funções. Nada aqui pode importar node:*.
import { PAPEIS, nomePapel, normalizarValor, gruposDosPapeis, estilosDoValor, cssDoPapel, problemasDoValor } from './papeis.mjs';
import { corLer, corSobre, corMistura, corRazao } from './cores.mjs';

// As 11 camadas que a pessoa vê. "forma" (raio dos cantos) anda junto com as peças.
export const CAMADAS = ['cores', 'tipografia', 'medidas', 'botoes', 'campos', 'cartoes', 'avisos', 'navegacao', 'icones', 'movimento', 'regras'];

export const PECAS = ['botoes', 'campos', 'cartoes', 'avisos', 'navegacao', 'icones'];

// Peças que usam classes de outras peças: a exportação leva essas junto (Avisos usa .btn e ícones; Navegação usa .entrada, .av e ícones).
export const DEPENDE = { avisos: ['botoes', 'icones'], navegacao: ['campos', 'cartoes', 'icones'] };

export const NOMES = { cores: 'Cores', tipografia: 'Tipografia', medidas: 'Medidas e respiro', botoes: 'Botões', campos: 'Campos', cartoes: 'Cartões', avisos: 'Avisos', navegacao: 'Navegação', icones: 'Ícones', movimento: 'Movimento', regras: 'Regras' };

export const NOME_VARIANTE = /^[a-z0-9][a-z0-9-]*$/;

// Valor de uma camada quando o design system não diz nada.
export const PADRAO = { movimento: 'estudio', pacote: 'lucide' };

// Peça com papéis pode valer um objeto ({primario: 'bloco', todos: 'contorno'}): volta na forma curta (objeto ou string).
export const valorCamada = (camadas, c) => {
  const v = camadas?.[c];
  if (v && typeof v === 'object' && !Array.isArray(v) && PAPEIS[c]) return normalizarValor(c, v);
  return String(v || PADRAO[c] || 'base');
};

// Estilos de uma camada de peça: "bloco" (um) ou "vidro+ponta-redonda" (mescla: base + vidro + ponta-redonda, nessa ordem;
// onde os dois mexem, o último ganha). A base está sempre por baixo e não entra na mescla.
export function estilosDaMescla(peca, valor) {
  const ids = String(valor ?? 'base').split('+');
  if (ids.some((v) => !NOME_VARIANTE.test(v))) throw new Error(`Nome de estilo inválido em ${peca}: "${valor}".`);
  if (ids.length === 1) return ids;
  if (ids.includes('base')) throw new Error(`Mescla em ${peca} sem "base": a base já vem sempre por baixo ("${valor}").`);
  if (new Set(ids).size !== ids.length) throw new Error(`Mescla em ${peca} com o mesmo estilo duas vezes ("${valor}").`);
  return ids;
}

// Os estilos que uma camada de peça usa (em todos os papéis e mesclas), sem a base.
export function estilosUsados(peca, valor) {
  return PAPEIS[peca] ? estilosDoValor(peca, valor) : estilosDaMescla(peca, String(valor ?? 'base')).filter((x) => x !== 'base');
}

export function cssDeTokens(tokens, seletor = ':root') {
  const linhas = Object.entries(tokens).map(([k, v]) => `  --${k}: ${v};`);
  return `${seletor} {\n${linhas.join('\n')}\n}\n`;
}

// Linha "Origem: FONTE · por AUTOR · licença LIC · LINK" da ficha (estilo trazido da internet, Fatia 8B): {fonte, autor, licenca, link}
export function deOndeDaFicha(ficha) {
  // a linha pode vir recuada (as fichas alinham as linhas de baixo com 3 espaços)
  const m = String(ficha || '').match(/^[ \t]*Origem:\s*(.+)$/im);
  if (!m) return null;
  const partes = m[1].split('·').map((x) => x.trim());
  const link = partes.find((x) => /^https:\/\/\S+$/.test(x)) || null;
  const autor = (partes.find((x) => /^por\s+/i.test(x)) || '').replace(/^por\s+/i, '') || null;
  const licenca = (partes.find((x) => /^licen[cç]a\s+/i.test(x)) || '').replace(/^licen[cç]a\s+/i, '') || null;
  return { fonte: partes[0].slice(0, 40), autor: autor?.slice(0, 40) || null, licenca: licenca?.slice(0, 30) || null, link };
}

// Primeiro comentário /* ... */ de um arquivo CSS: é a ficha da peça.
export function fichaDoCss(css) {
  const m = css.match(/\/\*([\s\S]*?)\*\//);
  return m ? m[1].split('\n').map((l) => l.trim()).filter(Boolean).join('\n') : '';
}

// Trecho de um Markdown entre um título "## X" e o próximo "## ".
export function secaoMd(md, regexTitulo) {
  const linhas = md.split(/\r?\n/);
  const i = linhas.findIndex((l) => regexTitulo.test(l));
  if (i < 0) return '';
  const fim = linhas.findIndex((l, j) => j > i && /^##\s/.test(l));
  return linhas.slice(i + 1, fim < 0 ? undefined : fim).join('\n').trim();
}

// Proporção de cor do design system (ex. 60/30/10): cada papel aponta um token de cor e uma porcentagem.
// Com os tokens da paleta do design system, recusa também token que a paleta não tem.
// Devolve a lista de problemas (vazia se estiver certa).
export function problemasDaProporcao(proporcao, tokensDaPaleta) {
  if (proporcao === undefined) return [];
  if (!Array.isArray(proporcao) || !proporcao.length) return ['"proporcao" tem de ser uma lista de papéis.'];
  const erros = [];
  const vistos = new Set();
  for (const p of proporcao) {
    if (!p || typeof p.papel !== 'string' || !p.papel.trim()) erros.push(`Papel sem nome (campo "papel") no token "${p?.token ?? '?'}".`);
    if (!p || typeof p.token !== 'string' || !/^[a-z0-9-]+$/.test(p.token)) erros.push(`Papel "${p?.papel ?? '?'}" sem token de cor válido.`);
    else {
      if (tokensDaPaleta && !Object.hasOwn(tokensDaPaleta, p.token)) erros.push(`Papel "${p.papel}": a paleta não tem o token --${p.token}.`);
      if (vistos.has(p.token)) erros.push(`O token --${p.token} aparece em mais de um papel.`);
      vistos.add(p.token);
    }
    if (!Number.isFinite(p?.pct) || p.pct <= 0 || p.pct > 100) erros.push(`Papel "${p?.papel ?? '?'}" com porcentagem inválida (${p?.pct}).`);
  }
  const soma = proporcao.reduce((s, p) => s + (Number.isFinite(p?.pct) ? p.pct : 0), 0);
  if (Math.abs(soma - 100) > 1e-9) erros.push(`As porcentagens somam ${soma}, e não 100.`);
  return erros;
}

// Texto da regra de proporção, para a skill exportada e para a vitrine.
export function regraDaProporcao(proporcao) {
  const ordem = [...proporcao].sort((a, b) => b.pct - a.pct);
  const linhas = ordem.map((p) => `- **${p.pct}% · ${p.papel}** (\`--${p.token}\`)${p.uso ? `: ${p.uso}` : ''}`);
  return `Distribua a cor de cada tela nesta proporção (${ordem.map((p) => p.pct).join('/')}), medida pela área visível:\n${linhas.join('\n')}\n- A cor menor é a que chama o clique: não a use em fundo grande, texto corrido ou enfeite. Se tudo é destaque, nada é.`;
}

// Como uma tela chega à proporção: vai só na skill exportada (a vitrine mostra só a regra).
export function comoChegarNaProporcao(proporcao) {
  // a maior é o fundo; a menor é a da ação; as do meio (zero ou mais) pedem áreas grandes
  const ordem = [...proporcao].sort((a, b) => b.pct - a.pct);
  const menor = ordem.length > 1 ? ordem[ordem.length - 1] : null;
  const meios = ordem.slice(1, -1);
  const faixas = ordem.map((p) => `${p.papel} entre ${Math.max(0, p.pct - 10)}% e ${Math.min(100, p.pct + 10)}%`).join(', ');
  return [
    '### Como chegar lá',
    `A conta é pela área da página inteira, com folga de 10 pontos para cada lado: **reprova** quando qualquer papel sai dessa faixa (${faixas}). Na prática, reprova quando a maior passa do alvo + 10 ou uma das outras cai abaixo do alvo − 10.`,
    ...meios.map((meio) => `- \`--${meio.token}\` só chega aos ${meio.pct}% com **áreas grandes**: faixa ou cabeçalho no topo, painel de resumo ou coluna lateral inteira, uma seção em faixa, rodapé. Etiqueta, borda e texto quase não somam.`),
    menor ? `- \`--${menor.token}\` soma **tudo o que é ação ou escolha feita**: botão principal (em largura total no celular), chip e opção escolhidos, o valor que a ação confirma. Se ficar abaixo, aumente o que já é ação; nunca pinte enfeite para bater a conta.` : '',
    meios.length ? `- No celular as áreas grandes encolhem: aumentar o respiro (padding) das áreas de \`--${meios[0].token}\` com a escala de espaço (\`--e5\`, \`--e6\`) para voltar à faixa é aceito; trocar a cor de fundo de outra área para pintar, não.` : '',
    '- Confira com o script de medida (seção Medir antes de entregar), em 1440 e 375 px.',
  ].filter(Boolean).join('\n');
}

export const mioloDe = (svg) => (svg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/) || [, ''])[1].trim();

// icones.js: troca <i data-ic="busca" class="icone--p"></i> pelo SVG inline (funciona abrindo o arquivo direto, sem servidor).
// As classes do <i> passam para o SVG; aria-label no <i> vira role="img" com nome, senão o ícone fica escondido do leitor de tela.
export function scriptIcones(conj) {
  // nome → [miolo, viewBox, 1 se for desenho do pacote (cheio/traço próprio)]
  const mapa = Object.fromEntries(conj.icones.map((i) => [i.nome, [i.miolo, i.vb || '0 0 24 24', i.de && i.de !== 'lucide' ? 1 : 0]]));
  return `/* Ícones ${conj.nome} ${conj.versao} (${conj.licenca}; ver LICENSE.txt). Gerado pelo DN Design System: não edite à mão.
   Uso: <i data-ic="busca"></i> e este script no fim da página. Nomes: ${conj.icones.map((i) => i.nome).join(', ')}. */
(function () {
  var ICONES = ${JSON.stringify(mapa)};
  function trocar(raiz) {
    (raiz || document).querySelectorAll('i[data-ic]').forEach(function (i) {
      var m = ICONES[i.getAttribute('data-ic')];
      if (!m) { console.warn('Ícone sem desenho: ' + i.getAttribute('data-ic')); return; }
      var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', m[1]);
      // os atributos do <i> (id, style, title, data-*) passam para o SVG; a classe soma com "icone"
      for (var k = 0; k < i.attributes.length; k++) { var a = i.attributes[k]; if (a.name !== 'data-ic' && a.name !== 'class' && a.name !== 'aria-label') s.setAttribute(a.name, a.value); }
      s.setAttribute('class', ('icone ' + (m[2] ? 'icone--pacote ' : '') + (i.getAttribute('class') || '')).trim());
      var nome = i.getAttribute('aria-label');
      if (nome) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', nome); } else s.setAttribute('aria-hidden', 'true');
      s.innerHTML = m[0];
      i.replaceWith(s);
    });
  }
  window.dsIcones = { trocar: trocar, nomes: Object.keys(ICONES) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { trocar(); }); else trocar();
})();
`;
}

// Texturas (Fatia 10C): relevos 3D feitos no Blender (biblioteca/texturas/texturas.py) e passados para só luz e sombra
// (normalizar.py): branco e preto translúcidos, nada onde é plano. Por cima da cor do design system, é sempre tom sobre tom.
// O design system guarda "textura": { fundo, cartao } (id da biblioteca ou "liso"); sem o campo, tudo liso.
export const TEXTURA_ONDE = { fundo: 'Textura do fundo', cartao: 'Textura dos cartões' };

// O que vale para o design system: sempre { fundo, cartao }, com "liso" no que ele não diz (ou diz errado).
export function texturaDoDs(ds, lista) {
  const t = ds && typeof ds.textura === 'object' && ds.textura && !Array.isArray(ds.textura) ? ds.textura : {};
  return Object.fromEntries(Object.keys(TEXTURA_ONDE).map((k) => [k, lista.some((x) => x.id === t[k]) ? t[k] : 'liso']));
}

// O que vale para o design system: sempre { tipo }, com o padrão quando ele não diz (ou diz um tipo que não existe).
export function menuDoDs(ds, m) {
  const t = ds && typeof ds.menu === 'object' && ds.menu && !Array.isArray(ds.menu) ? ds.menu.tipo : null;
  return { tipo: m.menus.some((x) => x.id === t) ? t : m.padrao };
}

// As transições de um design system, sempre com os quatro momentos.
export function transicoesDoDs(ds, t) {
  const v = ds && typeof ds.transicoes === 'object' && ds.transicoes && !Array.isArray(ds.transicoes) ? ds.transicoes : {};
  return Object.fromEntries(t.momentos.map((m) => [m.id, t.jeitos.some((x) => x.id === v[m.id]) ? v[m.id] : t.padrao]));
}

// CSS das transições para a tela do projeto: duração e curva de cada momento; com movimento reduzido, tudo seco.
export function cssDasTransicoes(tr, t) {
  const v = transicoesDoDs({ transicoes: tr }, t);
  const linhas = t.momentos.map((m) => { const j = t.jeitos.find((x) => x.id === v[m.id]); return `  --tr-${m.id}-dur: ${j.dur};\n  --tr-${m.id}-curva: ${j.curva};`; });
  return `/* Transições do design system (Fatia 11E). Use var(--tr-MOMENTO-dur) e var(--tr-MOMENTO-curva), com MOMENTO = ${t.momentos.map((m) => m.id).join(', ')}. */\n:root{\n${linhas.join('\n')}\n}\n@media (prefers-reduced-motion:reduce){:root{${t.momentos.map((m) => `--tr-${m.id}-dur:0ms;`).join('')}}}\n`;
}

// Os estilos ligados de um design system, na ordem da biblioteca.
export function motionSiteDoDs(ds, m) {
  const v = ds && Array.isArray(ds.motionSite) ? ds.motionSite : null;
  return v ? m.estilos.filter((e) => v.includes(e.id)).map((e) => e.id) : [...m.padrao];
}

// CSS que aplica a textura numa tela de projeto (a exportação grava em texturas.css, com as imagens ao lado).
export function cssDaTextura(tx, lista, prefixo = 'texturas/') {
  const de = (id) => lista.find((x) => x.id === id);
  const regra = (sel, cor, t) => `${sel}{${cor ? `background-color:var(--${cor});` : ''}background-image:url("${prefixo}${t.arquivo}");background-size:${t.lado}px auto}\n`;
  let css = '';
  if (de(tx.fundo)) css += `/* ${TEXTURA_ONDE.fundo}: ${de(tx.fundo).nome} */\n${regra('body', 'fundo', de(tx.fundo))}`;
  if (de(tx.cartao)) css += `/* ${TEXTURA_ONDE.cartao}: ${de(tx.cartao).nome} (por cima da cor de cada cartão) */\n${regra('.cartao', '', de(tx.cartao))}`;
  return css;
}

// Fatia 15 · acabamento de cartão (de que material ele parece feito): eixo próprio, combina com qualquer estilo de cartão.
// O design system guarda "acabamento": { cartao: ID }; sem o campo, ou um ID que não existe, "liso" (nenhum).
// a = { padrao, grupos, acabamentos: [{ id, nome, grupo, descricao, css }], comum } (lerAcabamentos na lib.mjs; o kit leva o mesmo).
export function acabamentoDoDs(ds, a) {
  const v = ds && typeof ds.acabamento === 'object' && ds.acabamento && !Array.isArray(ds.acabamento) ? ds.acabamento.cartao : null;
  return { cartao: a.acabamentos.some((x) => x.id === v) ? v : 'liso' };
}
// Luz e sombra do acabamento pelo tema da paleta: escuro = texto e fundo; claro = superfície e texto (cor nova nenhuma).
export const luzDoAcabamento = (tema) => (tema === 'escuro' ? '--acab-luz-tema:var(--texto);--acab-sombra-tema:var(--fundo)' : '--acab-luz-tema:var(--superficie);--acab-sombra-tema:var(--texto)');
// CSS do acabamento para a tela do projeto (a exportação grava em acabamento.css): a luz do tema, a parte comum e o do ID.
// Vale onde houver data-acab-cartao="ID" (o <body> do projeto). Liso: nada.
// tokens = os da paleta (já com as cores trocadas): a força entra junto, para o texto do cartão ficar em AA nessa paleta.
export function cssDoAcabamento(id, a, tema, tokens) {
  const x = a.acabamentos.find((y) => y.id === id);
  if (!x) return '';
  return `/* Acabamento dos cartões: ${x.nome}. Ponha data-acab-cartao="${x.id}" no <body>. */\n:root{${luzDoAcabamento(tema)}}\n${a.comum.trim()}\n${x.css.trim()}\n${tokens ? cssDaForcaAcab([x], tokens, tema) : ''}`;
}

// Força de um acabamento em cada papel (s = simples, b = bloco, d = destaque): de 0 a 1, a maior (de 0,1 em 0,1) que deixa todo
// texto do papel com o contraste da paleta, até 4,5:1 (o que já estava abaixo disso não pode piorar). O modelo do pior ponto sob o
// texto está em acabamentos.json (sobTexto); o CSS do acabamento multiplica por --acab-k o que fica sob o texto. Sem modelo, 1.
// reforcaTexto ({ 'texto-3': 'texto-2' }): o acabamento troca esse tom de texto dentro do cartão (o CSS faz a mesma troca), e a conta usa o novo.
const PAPEIS_ACAB = { s: { bases: ['superficie'], textos: ['texto', 'texto-2', 'texto-3'], cor: 'primaria' },
  b: { bases: ['secundaria'], textos: ['sobre-secundaria'], cor: 'luz' }, d: { bases: ['primaria'], textos: ['sobre-primaria'], cor: 'luz' } };
export function forcaDoAcabamento(ac, tokens, tema) {
  const fundo = corLer(tokens.fundo) || { r: 255, g: 255, b: 255, a: 1 };
  const cor = (k) => { const c = corLer(tokens[k]); return c ? corSobre(c, fundo) : null; };
  const escuro = tema === 'escuro';
  const luz = cor(escuro ? 'texto' : 'superficie'); const sombra = cor(escuro ? 'fundo' : 'texto');
  const hip = Array.isArray(ac.sobTexto) ? ac.sobTexto : [];
  const res = {};
  for (const [p, def] of Object.entries(PAPEIS_ACAB)) {
    const nomeada = { luz, sombra, cor: def.cor === 'luz' ? luz : cor(def.cor) };
    const pega = (n) => nomeada[n] || cor(n);
    const bom = (k) => def.bases.every((bn) => {
      const B = cor(bn); if (!B) return true;
      return def.textos.every((tn) => {
        const T = cor((ac.reforcaTexto || {})[tn] || tn); if (!T) return true;
        const alvo = Math.min(4.51, corRazao(T, B)); // 4,51: o contraste.mjs arredonda em duas casas
        return hip.every((h) => (h.transparencia ? ['fundo', 'primaria', 'secundaria'].map(cor).filter(Boolean) : [null]).every((atras) => {
          let x = atras ? corMistura(atras, B, 1 - h.transparencia * k) : B;
          for (const [n, q] of h.camadas || []) { const c = pega(n); if (c) x = corMistura(x, c, q * k); }
          return corRazao(T, x) >= alvo;
        }));
      });
    });
    let k = 1; while (k > 0 && !bom(k)) k = Math.round((k - 0.1) * 10) / 10;
    res[p] = Math.max(0, k);
  }
  return res;
}
// As forças de uma lista de acabamentos numa paleta, em CSS: [data-acab-cartao="ID"]{--acab-k-s;--acab-k-b;--acab-k-d}.
export const cssDaForcaAcab = (lista, tokens, tema) => `${lista.map((x) => { const f = forcaDoAcabamento(x, tokens, tema);
  return `[data-acab-cartao="${x.id}"]{--acab-k-s:${f.s};--acab-k-b:${f.b};--acab-k-d:${f.d}}`; }).join('\n')}\n`;

// Peça pronta de um valor (string: um estilo ou a mescla "a+b"; objeto: papéis). ler = { base(peca), exemplo(peca), estilo(peca, id) }.
// Com papéis diferentes, cada estilo é reescrito para valer só nos papéis dele (ver papeis.mjs).
export function comporPeca(peca, valor, ler) {
  if (!PECAS.includes(peca)) throw new Error(`"${peca}" não é uma camada de peça (${PECAS.join(', ')}).`);
  const erros = problemasDoValor(peca, valor);
  if (erros.length) throw new Error(erros.join('; '));
  const v = valor && typeof valor === 'object' ? normalizarValor(peca, valor) : String(valor || 'base');
  if (typeof v === 'string') return comporPecaUnica(peca, v, ler);
  const grupos = gruposDosPapeis(peca, v).map((g) => ({ ...g, peca: comporPecaUnica(peca, g.estilo, ler) }));
  const base = ler.base(peca);
  const nomesDe = (g) => g.papeis.map((p) => nomePapel(peca, p)).join(', ');
  const nome = grupos.map((g) => `${nomesDe(g)}: ${g.peca.nome}`).join(' · ');
  const comEstilo = grupos.filter((g) => g.estilo !== 'base');
  const extra = comEstilo.map((g) => `/* ===== ${nomesDe(g)}: estilo ${g.peca.nome} (só nesses papéis) ===== */\n${cssDoPapel(peca, g.peca.extra, g.papeis)}`).join('\n');
  const ficha = [`Papéis: ${nome}. Cada estilo vale só nos papéis dele: as regras foram reescritas com :where(papel), que não muda a especificidade.`,
    ...comEstilo.map((g) => `${nomesDe(g)}: ${g.peca.ficha.split('\n')[0]}`), fichaDoCss(base)].join('\n');
  return { id: v, nome, exemplo: grupos[0].peca.exemplo, ficha, extra, css: `${base}\n${extra}`, papeis: Object.fromEntries(grupos.flatMap((g) => g.papeis.map((p) => [p, g.estilo]))) };
}
function comporPecaUnica(peca, variante, ler) {
  const ids = estilosDaMescla(peca, variante);
  const base = ler.base(peca);
  // exemplo.html da camada: marcação curta de cada peça, vale para todos os estilos (eles só mudam o CSS)
  const exemplo = ler.exemplo(peca);
  if (ids[0] === 'base') return { id: 'base', nome: 'Base', ficha: fichaDoCss(base), exemplo, extra: '', css: base };
  const partes = ids.map((v) => ler.estilo(peca, v));
  const mesclado = partes.length > 1;
  const nome = partes.map((e) => e.nome).join(' + ');
  const extra = partes.map((e) => (mesclado ? `/* --- ${e.nome} --- */\n${e.extra}` : e.extra)).join('\n');
  const ficha = [...partes.map((e) => e.ficha), ...(mesclado ? [`Mescla: base + ${nome}, nessa ordem (onde dois estilos mexem, o último ganha).`] : []), fichaDoCss(base)].join('\n');
  const css = `${base}\n${partes.map((e) => `/* ===== Estilo ${e.nome}: por cima ${mesclado ? 'do que vem antes' : 'da base'} ===== */\n${e.extra}`).join('\n')}`;
  return { id: ids.join('+'), nome, exemplo, ficha, extra, css, mescla: mesclado ? ids : null, deOnde: mesclado ? null : partes[0].deOnde };
}
