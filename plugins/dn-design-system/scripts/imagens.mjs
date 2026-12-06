// Fatia 11I · imagens do design system (caderno 4.1 e 4.2).
// O estilo das imagens fica no ds.json: imagens: { estilo: { luz, fundo, angulo } }; vale para toda imagem criada para ele
// e vai na exportação. Os pedidos de imagem ficam no banco da vitrine (pedidos/imagem-*, tipo "imagem"); quem gera é o
// Claude que vigia a vitrine (Canva, padrão; Nano Banana, segunda opção). As imagens ficam na pasta pessoal, nunca no GitHub.

export const ESTILO_IMAGEM = {
  luz: { nome: 'Luz', opcoes: [['manha', 'Suave, de manhã'], ['tarde', 'Fim de tarde'], ['estudio', 'Estúdio, sem sombra']] },
  fundo: { nome: 'Fundo', opcoes: [['liso', 'Liso, tom sobre tom'], ['lugar', 'Lugar real, desfocado']] },
  angulo: { nome: 'Ângulo', opcoes: [['lado', 'De lado, na altura do olho'], ['cima', 'De cima'], ['perto', 'Bem de perto']] },
};
export const FORMATOS_IMAGEM = [['1:1', 'Quadrado'], ['4:5', 'Retrato 4:5'], ['16:9', 'Paisagem'], ['9:16', 'Celular 9:16']];
export const GERADORES_IMAGEM = [['canva', 'Canva', 'padrão'], ['nano-banana', 'Nano Banana', 'segunda opção']];
export const PASTA_IMAGENS = 'imagens'; // design-systems/NOME/imagens/ na pasta pessoal

// O estilo das imagens de um design system, sempre com as três escolhas (sem o campo, a primeira opção de cada).
export function imagensDoDs(ds) {
  const e = ds && ds.imagens && typeof ds.imagens === 'object' && ds.imagens.estilo && typeof ds.imagens.estilo === 'object' ? ds.imagens.estilo : {};
  return { estilo: Object.fromEntries(Object.entries(ESTILO_IMAGEM).map(([k, x]) => [k, x.opcoes.some(([id]) => id === e[k]) ? e[k] : x.opcoes[0][0]])) };
}

// Régua do "imagens" que veio de fora (documento do banco): só { estilo: { luz, fundo, angulo } } com opções da lista.
export function problemasDasImagens(v) {
  if (v == null) return [];
  if (typeof v !== 'object' || Array.isArray(v)) return ['as imagens têm de ser { estilo }'];
  const erros = [];
  for (const k of Object.keys(v)) if (k !== 'estilo') erros.push(`"${String(k).slice(0, 30)}" não é um campo das imagens (só estilo)`);
  const e = v.estilo;
  if (e == null || typeof e !== 'object' || Array.isArray(e)) { erros.push('falta o estilo das imagens'); return erros; }
  for (const [k, x] of Object.entries(e)) {
    if (!ESTILO_IMAGEM[k]) erros.push(`"${String(k).slice(0, 30)}" não é uma escolha do estilo (use ${Object.keys(ESTILO_IMAGEM).join(', ')})`);
    else if (!ESTILO_IMAGEM[k].opcoes.some(([id]) => id === x)) erros.push(`"${String(x).slice(0, 30)}" não é uma opção de ${k} (use ${ESTILO_IMAGEM[k].opcoes.map(([id]) => id).join(', ')})`);
  }
  return erros;
}

// O estilo em palavras, para o pedido ao gerador e para o SKILL.md.
export function textoDoEstiloImagem(estilo) {
  const v = imagensDoDs({ imagens: { estilo } }).estilo;
  return Object.entries(ESTILO_IMAGEM).map(([k, x]) => `${x.nome}: ${x.opcoes.find(([id]) => id === v[k])[1].toLowerCase()}`).join('; ');
}

// A regra dos lugares de imagem (vai no SKILL.md e está na biblioteca-base, 06-layout-e-respiro).
export const REGRA_LUGARES = 'Layout primeiro, imagem depois: a tela nasce com os lugares das imagens vazios, e cada lugar diz o que é a imagem, o papel dela na tela e o movimento (se tiver). A pessoa aprova o layout; só então as imagens são geradas, no tamanho do lugar e no estilo do design system, a partir desse texto.';
