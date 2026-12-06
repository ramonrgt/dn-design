// Fatia 14 · "Levar para o Claude": monta o design system como arquivos, sem ler nem gravar disco.
// Uma fonte só para os dois caminhos:
//   - /ds-exportar (exportar.mjs, Node): coleta o kit do disco (kit.mjs), monta a skill e grava no projeto;
//   - vitrine (navegador): recebe o mesmo kit embutido na página, monta o plugin do Claude Code e entrega o .zip.
// Nada aqui pode importar node:*: o montar.mjs embute este arquivo (e os que ele importa) na página.
import { CAMADAS, PECAS, DEPENDE, NOMES, NOME_VARIANTE, valorCamada, estilosUsados, cssDeTokens, secaoMd, problemasDaProporcao,
  regraDaProporcao, comoChegarNaProporcao, scriptIcones, TEXTURA_ONDE, cssDaTextura, texturaDoDs, menuDoDs, transicoesDoDs,
  cssDasTransicoes, motionSiteDoDs, comporPeca, acabamentoDoDs, cssDoAcabamento, cssDaForcaAcab } from './base.mjs';
import { papeisDaProporcao, textoDosPapeis, corDerivar } from './cores.mjs';
import { regrasLigadas, estiloDoDs, textoDasMedidas, mdSemDesligadas } from './regras-base.mjs';
import { imagensDoDs, textoDoEstiloImagem, REGRA_LUGARES } from './imagens.mjs';

// Arquivo binário do kit (base64) vira bytes; texto fica texto.
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

// O kit (ver kit.mjs) com a ordem de procura do design system: o exemplo do plugin lê só do plugin; o da pessoa, a pasta
// pessoal primeiro e depois o plugin (a mesma regra da lib.mjs).
export function leitorDoKit(kit, so, trocadas = null) {
  const daRaiz = (x) => (x ? (so === 'exemplo' ? x.exemplo : x.pessoal ?? x.exemplo) : undefined);
  return {
    lerTokens(camada, variante) {
      if (!NOME_VARIANTE.test(String(variante))) throw new Error(`Nome de variante inválido em ${camada}: "${variante}".`);
      const t = daRaiz(kit.tokens[camada]?.[variante]);
      if (!t) throw new Error(`A camada ${camada} não tem a variante "${variante}" (${so === 'exemplo' ? 'no plugin' : 'nem na sua pasta, nem no plugin'}).`);
      if (camada !== 'cores' || !trocadas) return t;
      // cores trocadas na vitrine que ainda não viraram paleta própria na pasta: a mesma conta da página e do sincronizar.mjs
      const { tokens, derivadas } = corDerivar(t.tokens, t.tema, trocadas);
      const mexidos = new Set([...Object.keys(trocadas), ...derivadas]);
      const aceitos = (Array.isArray(t.aceitos) ? t.aceitos : []).filter((x) => x && !String(x.par).split(' / ').some((k) => mexidos.has(k.trim())));
      return { ...t, tokens, aceitos };
    },
    lerPeca(peca, valor) {
      const k = kit.pecas[peca];
      return comporPeca(peca, valor, {
        base: () => k.base,
        exemplo: () => k.exemplo,
        estilo: (p, id) => {
          const e = daRaiz(k.estilos[id]);
          if (!e) throw new Error(`A camada ${p} não tem o estilo "${id}". Estilos: ${Object.keys(k.estilos).join(', ')}`);
          if (e.erro) throw new Error(e.erro);
          return e;
        },
      });
    },
    lerIcones(pacote) {
      const p = kit.icones[pacote];
      if (!p || (so === 'exemplo' && p.origem !== 'exemplo')) throw new Error(`O pacote de ícones "${pacote}" não está na biblioteca (${Object.keys(kit.icones).join(', ')}).`);
      return p;
    },
    fontesDaTipografia(t) {
      return (Array.isArray(t?.arquivos) ? t.arquivos : []).filter((id) => NOME_VARIANTE.test(String(id))).map((id) => {
        const f = kit.fontes[id];
        if (!f) throw new Error(`A fonte "${id}" não está na sua biblioteca. Traga com: node recursos.mjs fontes --trazer ${id}`);
        if (!f.arquivos.length) throw new Error(`A fonte "${id}" não tem arquivo .woff2.`);
        return f;
      });
    },
  };
}

// Fatia 11B: quem pinta o quê, pela regra da proporção (a mesma conta da vitrine, em cores.mjs)
function quemPintaOQue(proporcao) {
  const pp = papeisDaProporcao(proporcao); if (!pp) return '';
  return ['### Quem pinta o quê', 'A proporção decide o papel de cada cor na tela (a mesma regra da vitrine):',
    ...textoDosPapeis(pp, (t) => `\`--${t}\``).map((l) => `- ${l}`),
    '- O texto em cima de cada cor é o que se lê melhor nela (4,5:1); o botão precisa de 3:1 sobre o fundo. Contraste ruim: avise, não troque a cor.'].join('\n');
}

// As camadas pedidas, com as de apoio (peças que usam outras levam essas junto; peças levam os tokens).
export function planoDasCamadas(pedidoTexto) {
  const pedido = !pedidoTexto || String(pedidoTexto).trim() === 'tudo' ? [...CAMADAS]
    : String(pedidoTexto).split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const desconhecidas = pedido.filter((c) => !CAMADAS.includes(c));
  if (desconhecidas.length) throw new Error(`Camada desconhecida: ${desconhecidas.join(', ')}. Use: ${CAMADAS.join(', ')} ou "tudo".`);
  const camadas = [...new Set(pedido)];
  const pecasApoio = [];
  for (let i = 0; i < camadas.length; i++) for (const d of DEPENDE[camadas[i]] || []) if (!camadas.includes(d)) { camadas.push(d); pecasApoio.push(d); }
  if (!camadas.length) throw new Error('Nenhuma camada para exportar.');
  const temPeca = camadas.some((c) => PECAS.includes(c));
  const tokensPedidos = ['cores', 'tipografia', 'medidas'].filter((c) => camadas.includes(c));
  const tokensApoio = temPeca ? ['cores', 'tipografia', 'medidas'].filter((c) => !camadas.includes(c)) : [];
  return { camadas, pecasApoio, temPeca, tokensApoio, camadasTokens: [...tokensPedidos, ...tokensApoio], usarForma: temPeca, usarMovimento: temPeca || camadas.includes('movimento') };
}

// A skill do design system: { arquivos: { 'caminho/relativo': texto ou bytes }, avisos, plano, estilos }.
// ds: o ds.json (com _origem 'exemplo' ou 'pessoal'); kit: ver kit.mjs; caminho: onde a skill fica no projeto.
export function montarSkill(ds, kit, { camadas: pedidoTexto = 'tudo', caminho, hoje }) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(String(ds.nome))) throw new Error(`Nome de design system inválido no ds.json: "${ds.nome}". Use só letras minúsculas, números e hífen.`);
  const so = ds._origem === 'exemplo' ? 'exemplo' : undefined;
  const trocadas = ds._trocadas && Object.keys(ds._trocadas).length ? ds._trocadas : null;
  const L = leitorDoKit(kit, so, trocadas);
  const errosProporcao = problemasDaProporcao(ds.proporcao, L.lerTokens('cores', ds.camadas.cores).tokens);
  if (errosProporcao.length) throw new Error(`Proporção de cor inválida no ds.json:\n- ${errosProporcao.join('\n- ')}`);
  const plano = planoDasCamadas(pedidoTexto);
  const { camadas, pecasApoio, temPeca, tokensApoio, camadasTokens, usarForma, usarMovimento } = plano;
  const avisos = [];
  const arq = {};
  const nomeSkill = `ds-${ds.nome}`;
  const caminhoSkill = caminho || `.claude/skills/${nomeSkill}`;

  // 1. tokens.css
  let tokensCss = `/* Tokens do design system "${ds.titulo}" v${ds.versao}. Gerado pelo DN Design System: não edite à mão, reexporte. */\n`;
  let fontes = '';
  const resumoTokens = [];
  for (const c of camadasTokens) {
    const t = L.lerTokens(c, ds.camadas[c]);
    if (t.fontes) fontes = t.fontes;
    tokensCss += `\n/* ${NOMES[c]}: ${t.nome}${tokensApoio.includes(c) ? ' (apoio das peças)' : ''} */\n` + cssDeTokens(t.tokens);
    resumoTokens.push(`- **${NOMES[c]}** (${t.nome}): ${Object.keys(t.tokens).map((k) => `\`--${k}\``).join(', ')}`);
  }
  if (usarForma) {
    const f = L.lerTokens('forma', ds.camadas.forma);
    tokensCss += `\n/* Forma: ${f.nome} */\n` + cssDeTokens(f.tokens);
    resumoTokens.push(`- **Forma** (${f.nome}): ${Object.keys(f.tokens).map((k) => `\`--${k}\``).join(', ')}`);
  }
  if (usarMovimento) {
    const m = L.lerTokens('movimento', ds.camadas.movimento || 'estudio');
    tokensCss += `\n/* Movimento de interface: ${m.nome} */\n` + cssDeTokens(m.tokens);
    resumoTokens.push(`- **Movimento de interface** (${m.nome}): ${Object.keys(m.tokens).map((k) => `\`--${k}\``).join(', ')}`);
  }
  // Apoio das peças: o atributo hidden sempre esconde (peça com display próprio não o desfaz) e .so-leitor guarda texto só para leitor de tela.
  if (temPeca) tokensCss += `\n/* Apoio das peças (não são tokens; valem para toda tela) */\n[hidden]{display:none!important}\n.so-leitor{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}\n`;
  // Fontes com arquivo (Fatia 8C): os .woff2 e a licença vão para fontes/ID/ e o @font-face entra no topo do tokens.css.
  let fontesArq = [];
  if (camadasTokens.includes('tipografia')) {
    fontesArq = L.fontesDaTipografia(L.lerTokens('tipografia', ds.camadas.tipografia));
    // a licença de todas antes de copiar qualquer arquivo: sem ela nada vai
    for (const f of fontesArq) if (f.licencaTxt == null) throw new Error(`A fonte ${f.familia} está sem LICENSE.txt: traga de novo (node recursos.mjs fontes --trazer ${f.id}).`);
    for (const f of fontesArq) {
      for (const a of f.arquivos) arq[`fontes/${f.id}/${a.arquivo}`] = bytes(a.b64);
      arq[`fontes/${f.id}/LICENSE.txt`] = f.licencaTxt;
    }
    if (fontesArq.length) tokensCss = `/* Fontes em arquivo (licença em fontes/ID/LICENSE.txt, que vai junto) */\n${fontesArq.flatMap((f) => f.arquivos.map((a) => `@font-face{font-family:"${f.familia}";font-style:${a.estilo};font-weight:${a.peso};font-display:swap;src:url("fontes/${f.id}/${a.arquivo}") format("woff2")}`)).join('\n')}\n${tokensCss}`;
  }
  if (fontes) tokensCss = `@import url("${fontes}");\n` + tokensCss;
  if (camadasTokens.length || usarForma || usarMovimento) arq['tokens.css'] = tokensCss;

  // 1b. texturas (Fatia 10C): a do fundo vai com as Cores; a dos cartões, com os Cartões.
  const listaTx = kit.texturas;
  const txDs = texturaDoDs(ds, listaTx);
  const txUsar = { fundo: camadasTokens.includes('cores') ? txDs.fundo : 'liso', cartao: camadas.includes('cartoes') ? txDs.cartao : 'liso' };
  const cssTx = cssDaTextura(txUsar, listaTx, 'texturas/');
  let secaoTextura = '';
  if (cssTx) {
    const usadas = [...new Set(Object.values(txUsar))].map((id) => listaTx.find((t) => t.id === id)).filter(Boolean);
    for (const t of usadas) arq[`texturas/${t.arquivo}`] = bytes(t.b64);
    arq['texturas.css'] = `/* Texturas do design system "${ds.titulo}" v${ds.versao}: relevo tom sobre tom, por cima da cor (nenhuma cor nova). Gerado pelo DN Design System: não edite à mão, reexporte. */\n${cssTx}`;
    const meus = usadas.filter((t) => t.meu).map((t) => t.nome);
    secaoTextura = `## Textura\n${Object.keys(TEXTURA_ONDE).filter((k) => txUsar[k] !== 'liso').map((k) => `- **${TEXTURA_ONDE[k]}**: ${listaTx.find((t) => t.id === txUsar[k]).nome}`).join('\n')}\n- Vem pronta em \`texturas.css\` (carregue depois das peças). É um relevo feito só de luz e sombra translúcidas por cima da cor: tom sobre tom e muito discreta. **Não aumente o contraste, não troque a imagem e não use como cor**; área sem textura fica lisa.\n${meus.length ? `- ${meus.join(' e ')}: pattern da própria pessoa, que vai do jeito que ela mandou (não é relevo tom sobre tom). Use só onde ele foi escolhido.\n` : ''}`;
  }

  // 1b'. acabamento dos cartões (Fatia 15): vai com os Cartões, com a luz e a sombra pelo tema da paleta.
  let secaoAcabamento = ''; let cssAc = ''; let idAc = 'liso';
  if (camadas.includes('cartoes') && kit.acabamentos) {
    const acs = kit.acabamentos; idAc = acabamentoDoDs(ds, acs).cartao; const info = acs.acabamentos.find((x) => x.id === idAc);
    const pal = L.lerTokens('cores', ds.camadas.cores);
    cssAc = info ? cssDoAcabamento(idAc, acs, pal.tema, pal.tokens) : '';
    if (cssAc) {
      arq['acabamento.css'] = `/* Acabamento dos cartões do design system "${ds.titulo}" v${ds.versao}. Gerado pelo DN Design System: não edite à mão, reexporte. */\n${cssAc}`;
      secaoAcabamento = `## Acabamento dos cartões\n- **${info.nome}**: ${info.descricao} Vale para todo cartão (simples, bloco e destaque), por cima do estilo e sempre com as cores do sistema.\n- Carregue \`acabamento.css\` depois das peças e ponha \`data-acab-cartao="${info.id}"\` no \`<body>\`. Não troque de acabamento tela a tela nem misture dois.\n- Cartão novo que pinta o fundo com outra cor declara \`--cartao-fundo\` com essa cor: o acabamento parte dela.${info.movimento ? `\n- Movimento: ${info.movimento}; com \`prefers-reduced-motion\` fica parado.` : ''}${info.custo ? `\n- Custo: ${info.custo}. Com \`prefers-reduced-transparency\` o cartão fica cheio.` : ''}\n`;
    }
  }

  // 1c. menu do site (Fatia 11D): vai com a Navegação.
  let secaoMenu = '';
  if (camadas.includes('navegacao')) {
    const mns = kit.menus.def; const mn = menuDoDs(ds, mns); const info = mns.menus.find((x) => x.id === mn.tipo);
    for (const a of ['menus.css', 'menus.js', 'exemplo.html']) arq[`menu/${a}`] = kit.menus.arquivos[a];
    secaoMenu = `## Menu do site\n- **Tipo: ${info.nome}** (\`data-menu=\"${info.id}\"\`). Bom para: ${info.bom} No celular: ${info.celular} Movimento: ${info.movimento}\n- Use o esqueleto de \`menu/exemplo.html\` com \`data-menu=\"${info.id}\"\` e carregue \`menu/menus.css\` (depois das peças) e \`menu/menus.js\` (com defer): o JS abre e fecha, fecha com Esc, devolve o foco e liga Ctrl+K na paleta. Item ativo com \`aria-current=\"page\"\`.\n- Não troque de tipo tela a tela: o menu é o mesmo em todo o sistema. Movimento reduzido já está tratado no CSS.\n`;
  }

  // 1d. transições (Fatia 11E): vão com o Movimento.
  let secaoTransicoes = '';
  if (camadas.includes('movimento')) {
    const trs = kit.transicoes; const v = transicoesDoDs(ds, trs);
    arq['transicoes.css'] = `/* Transições do design system "${ds.titulo}" v${ds.versao}. Gerado pelo DN Design System: não edite à mão, reexporte. */\n${cssDasTransicoes(v, trs)}`;
    secaoTransicoes = `## Transições\n${trs.momentos.map((m) => { const j = trs.jeitos.find((x) => x.id === v[m.id]); return `- **${m.nome}: ${j.nome}** (${j.dur}, \`var(--tr-${m.id}-dur)\` e \`var(--tr-${m.id}-curva)\`). ${m.receita}`; }).join('\n')}\n- Carregue \`transicoes.css\` (depois das peças) e use só essas variáveis nesses quatro momentos. Seco é troca na hora, sem animação. Saída com 2/3 do tempo da entrada. Com \`prefers-reduced-motion\` o próprio CSS zera as durações.\n`;
  }

  // 1e. motion do site (Fatia 11H): vai com o Movimento.
  let secaoMotionSite = '';
  if (camadas.includes('movimento')) {
    const ms = kit.motionSite.def; const lig = motionSiteDoDs(ds, ms); const es = ms.estilos.filter((e) => lig.includes(e.id));
    if (es.length) for (const a of ['site.css', 'site.js']) arq[`motion-site/${a}`] = kit.motionSite.arquivos[a];
    const peso = ['', 'leve', 'médio', 'pesado'];
    secaoMotionSite = `## Motion do site\n${es.length ? `Estilos ligados: ${es.map((e) => e.nome).join(', ')}. Só estes; os outros não entram nos sites deste design system.\n${es.map((e) => `- **${e.nome}** (${e.id}, peso ${peso[e.peso]}; combina com ${e.onde.toLowerCase()}). ${e.receita} Com movimento reduzido: ${e.parado}`).join('\n')}\n- Carregue \`motion-site/site.css\` e \`motion-site/site.js\` e ponha \`<html data-motion-site="${lig.join(' ')}">\`. Os atributos de cada estilo estão no começo do site.css. Com \`prefers-reduced-motion\` tudo fica parado, no lugar.\n` : '- Nenhum estilo ligado: o site não se move sozinho. Só o retorno do clique (tokens de Movimento).\n'}`;
  }

  // 1f. imagens (Fatia 11I)
  const secaoImagens = `## Imagens\n- ${REGRA_LUGARES}\n- **Estilo das imagens:** ${textoDoEstiloImagem(imagensDoDs(ds).estilo)}. Vale para toda imagem gerada para este design system (descreva isso no pedido ao gerador), com as cores dele. As imagens ficam na pasta do projeto, nunca num repositório público sem licença.\n`;

  // 2. peças
  const fichas = [];
  const estilos = {};
  for (const p of PECAS.filter((c) => camadas.includes(c))) {
    const peca = L.lerPeca(p, ds.camadas[p] || 'base');
    arq[`pecas/${p}.css`] = peca.css;
    estilos[p] = peca.id;
    const exemplo = peca.exemplo.replace(/ds-NOME/g, nomeSkill);
    fichas.push(`### ${NOMES[p]} · estilo ${peca.nome} · \`pecas/${p}.css\`\n${peca.ficha}${exemplo ? `\n\n\`\`\`html\n${exemplo}\n\`\`\`` : ''}`);
    // estilo convertido de uma peça da internet (Fatia 8B): a licença e o crédito do autor vão junto (a MIT pede o aviso)
    for (const id of estilosUsados(p, ds.camadas[p] || 'base')) {
      const lic = kit.licencasOrigem[`${p}/${id}`];
      if (lic != null) arq[`licencas/${p}-${id}.txt`] = lic;
    }
  }

  // Pares de cor da referência abaixo do contraste AA que o dono do design system aceitou.
  const paleta = camadasTokens.includes('cores') ? L.lerTokens('cores', ds.camadas.cores) : null;
  const aceitos = (paleta?.aceitos || []).map((a) => {
    const [frente, fundo] = String(a.par).split('/').map((s) => s.trim());
    const hex = (t) => (/^#[0-9a-f]{6}$/i.test(paleta.tokens[t] || '') ? paleta.tokens[t].toUpperCase() : null);
    if (!hex(frente) || !hex(fundo)) throw new Error(`Par aceito inválido na paleta ${ds.camadas.cores}: "${a.par}". Os dois lados têm de ser tokens da paleta com cor #RRGGBB.`);
    return { par: a.par, frente: hex(frente), fundo: hex(fundo), motivo: a.motivo || '' };
  });

  // 3. movimento (as 61 animações do Estúdio + regras de movimento de interface)
  if (camadas.includes('movimento')) {
    if (kit.video) { for (const [f, t] of Object.entries(kit.video)) arq[`movimento/${f}`] = t; }
    else avisos.push('As animações do Estúdio não foram achadas na biblioteca: movimento exportado só com as regras.');
  }

  // 3b. ícones: os SVG, o icones.js e a licença do conjunto (a licença tem de ir junto)
  let secaoIcones = '';
  if (camadas.includes('icones')) {
    const conj = L.lerIcones(valorCamada(ds.camadas, 'pacote'));
    for (const i of conj.icones) arq[`icones/${i.nome}.svg`] = `${i.svg}\n`;
    arq['icones/icones.js'] = scriptIcones(conj);
    if (conj.licencaTxt == null) throw new Error(`O pacote ${conj.nome} está sem LICENSE.txt: traga de novo.`);
    arq['icones/LICENSE.txt'] = conj.licencaTxt;
    if (conj.deLucide?.length) arq['icones/LICENSE-lucide.txt'] = conj.licencaLucideTxt;
    const nomes = conj.icones.map((i) => `\`${i.nome}\``).join(', ');
    const lucide = conj.deLucide?.length ? ` ${conj.deLucide.length} nomes que o ${conj.nome} não tem usam o desenho do Lucide (ISC, em \`icones/LICENSE-lucide.txt\`): ${conj.deLucide.map((n) => `\`${n}\``).join(', ')}.` : '';
    const credito = conj.credito ? ` **Crédito obrigatório** (licença ${conj.licenca}): "Ícones ${conj.nome}, de ${conj.autor}" na tela de créditos ou no rodapé do produto.` : '';
    secaoIcones = `## Ícones
Pacote **${conj.nome} ${conj.versao}** (${conj.licenca}${conj.autor ? `, de ${conj.autor}` : ''}; a licença está em \`icones/LICENSE.txt\` e fica junto com os ícones). ${conj.icones.length} ícones em \`icones/NOME.svg\`, na cor do texto em volta.${lucide}${credito}
- **Colar na tela:** copie o conteúdo de \`icones/NOME.svg\` (já vem com \`class="icone"\` e \`aria-hidden\`). Nos exemplos das peças, \`…nome…\` dentro de um \`<svg>\` é o miolo desse arquivo.
- **Sem colar:** \`<i data-ic="busca" class="icone--p"></i>\` e \`<script src="../${caminhoSkill}/icones/icones.js"></script>\` no fim da página (funciona abrindo o arquivo direto).
- Tamanho: \`.icone\` 20 px, \`.icone--p\` 16 px (botão, campo, lista), \`.icone--g\` 24 px. Ícone sozinho num botão: \`aria-label\` no botão.
- **Não invente ícone nem baixe de outro lugar:** se faltar um, use texto e avise quem cuida do design system (ele traz pelo /ds-trocar ou pela vitrine, de pacote de licença livre, com o crédito gravado). Logo e marca de terceiros nunca entram como ícone.
- Nomes: ${nomes}
`;
  }

  // 4. regras (a pasta inteira só se a camada Regras foi pedida; as regras-mestras vão sempre)
  const mestras = secaoMd(kit.regras.mdBase, /^##\s+Regras[- ]mestras/i);
  let indiceRegras = '';
  const listaRegras = kit.regras.lista;
  const ligadasRg = new Set(regrasLigadas(ds, listaRegras));
  const desligadas = listaRegras.filter((r) => !ligadasRg.has(r.id)).map((r) => r.id);
  const estiloDs = estiloDoDs(ds);
  // Fatia 11G: o gosto da pessoa (gosto.md ao lado do ds.json) vai como guia de criação
  const gostoMd = (kit.gostos[`${ds._origem === 'exemplo' ? 'exemplo' : 'pessoal'}/${ds.nome}`] || '').replace(/\r/g, '').replace(/^# .*\n+/, '').replace(/^## Exemplos[\s\S]*$/m, '').replace(/^##/gm, '###').trim();
  const secaoGosto = gostoMd ? `## O gosto de quem usa\nLeitura feita a partir dos exemplos que a pessoa marcou como Muito bom, Bom e Ruim: crie as telas perto do que ela gosta e longe do que ela não gosta.\n\n${gostoMd}\n` : '';
  const secaoEstilo = ds.estilo ? `## Estilo da casa\nRespostas das perguntas de estilo do design system: crie as telas dentro destas medidas.\n${textoDasMedidas(estiloDs.medidas).map((x) => `- ${x}`).join('\n')}\n` : '';
  const secaoDesligadas = desligadas.length ? `## Regras desligadas neste design system\nQuem é dono deste design system desligou estas regras: elas não valem aqui e o revisor de design não cobra.\n${listaRegras.filter((r) => !r.opcional && desligadas.includes(r.id)).map((r) => `- ${r.titulo} (\`${r.id}\`)`).join('\n')}\n` : '';
  const arqsRegras = Object.keys(kit.regras.arquivos).sort();
  if (camadas.includes('regras') && arqsRegras.length) {
    for (const f of arqsRegras) arq[`regras/${f}`] = mdSemDesligadas(kit.regras.arquivos[f], desligadas);
    indiceRegras = arqsRegras.map((f) => `- \`regras/${f}\``).join('\n');
  } else if (camadas.includes('movimento') && kit.regras.arquivos['09-movimento.md'] != null) {
    arq['regras/09-movimento.md'] = mdSemDesligadas(kit.regras.arquivos['09-movimento.md'], desligadas);
    indiceRegras = '- `regras/09-movimento.md`';
  }

  // 5. script de medida (vai com os tokens: mede a tela contra este design system)
  const temTokens = 'tokens.css' in arq;
  if (temTokens) arq['medir-tela.mjs'] = kit.medirTela;
  const pecasExportadas = PECAS.filter((c) => camadas.includes(c));

  // 6. SKILL.md
  const listaCamadas = camadas.map((c) => NOMES[c]).join(', ');
  const skill = `---
name: ${nomeSkill}
description: Design system "${ds.titulo}" (v${ds.versao}) deste projeto, com ${listaCamadas}. Use SEMPRE antes de criar, mudar ou revisar qualquer tela, componente, CSS ou animação deste projeto, e chame o agente revisor-de-design antes de entregar.
---

# Design system ${ds.titulo} · v${ds.versao}

Exportado do DN Design System em ${hoje}. Camadas: ${listaCamadas}.${tokensApoio.length ? ` Tokens de apoio incluídos para as peças funcionarem: ${tokensApoio.map((c) => NOMES[c]).join(', ')}.` : ''}${pecasApoio.length ? ` Peças de apoio incluídas porque as pedidas as usam: ${pecasApoio.map((c) => NOMES[c]).join(', ')}.` : ''}

## Como usar
${temTokens ? `1. Carregue \`tokens.css\` antes das peças. **Nunca use cor fixa**: sempre \`var(--token)\`. Forma e cor são separadas: as peças só leem tokens.\n` : ''}${fichas.length ? `2. Use as peças de \`pecas/\` com as classes abaixo, com todos os estados (passar o mouse, foco, pressionado, carregando, desativado com o porquê).\n` : ''}3. Siga as regras essenciais abaixo${indiceRegras ? ' e as regras detalhadas da pasta `regras/`' : ''}.
4. Antes de entregar qualquer tela, chame o agente \`revisor-de-design\`: ele confere a tela contra este design system e ajusta o que estiver fora.

${temTokens ? `## Como ligar na tela
- **HTML sem build:** ligue os arquivos direto daqui, nesta ordem, com o caminho relativo a partir da tela (ex. de \`telas/x.html\`: \`../${caminhoSkill}/tokens.css\`):
\`\`\`html
<link rel="stylesheet" href="../${caminhoSkill}/tokens.css">
${pecasExportadas.map((p) => `<link rel="stylesheet" href="../${caminhoSkill}/pecas/${p}.css">`).join('\n')}${cssTx ? `\n<link rel="stylesheet" href="../${caminhoSkill}/texturas.css">` : ''}${cssAc ? `\n<link rel="stylesheet" href="../${caminhoSkill}/acabamento.css"> <!-- com <body data-acab-cartao="${idAc}"> -->` : ''}
<link rel="stylesheet" href="x.css"> <!-- o CSS da tela por último, só com var(--token) -->
\`\`\`
- **App com build** (Vite, Next e afins): importe \`tokens.css\`${pecasExportadas.length ? ' e as peças' : ''} desta pasta no CSS global, na mesma ordem. Não copie para outro lugar: reexportar atualiza tudo de uma vez.
- \`tokens.css\` carrega as fontes${fontesArq.length ? ` em arquivo (\`fontes/ID/\`, com a licença de cada uma: ${fontesArq.map((f) => f.familia).join(', ')})` : ''}${fontes ? `${fontesArq.length ? ' e' : ''} do Google Fonts (\`@import\`; sem internet a tela usa as fontes de reserva do token)` : ''}. Mantenha a pasta \`fontes/\` junto do \`tokens.css\`.
- Medidas de layout que não têm token (largura de coluna, de diálogo) seguem as regras e a escala de espaço; alvo de toque é \`var(--alvo-toque)\` quando existir.
` : ''}
${resumoTokens.length ? `## Tokens\n${resumoTokens.join('\n')}\n` : ''}
${secaoTextura}
${secaoAcabamento}
${secaoMenu}
${secaoTransicoes}
${secaoMotionSite}
${secaoImagens}
${fichas.length ? `## Peças\n${fichas.join('\n\n')}\n` : ''}
${secaoIcones}
${camadas.includes('movimento') ? `## Movimento\n- Interface: um movimento suave por área, só com os tokens \`--dur-rapida\` (clique, hover), \`--dur-media\` (menu, aba, recado) e \`--dur-lenta\` (diálogo, folha), curva \`--curva-chega\` (entrada e resposta) ou \`--curva-viaja\` (de um ponto a outro); saída com 2/3 da entrada (\`calc(var(--dur-lenta) * .66)\`); sempre parado com \`prefers-reduced-motion\`.\n- Estados animados (carregando, sucesso, vazio, erro) já vêm prontos na camada Avisos (\`.estado--*\`): use esses, não faça outro.\n- Vídeo e destaque: \`movimento/animacoes.js\` traz as 61 animações do Estúdio de Motion (lista em \`movimento/catalogo.md\`, uso em \`movimento/LEIA-ME.md\`). Para um vídeo com a cara deste design system, peça ao agente \`estudio-motion:motion-designer\` (comando \`/motion\`) as animações pelo número, com as cores, a fonte e as transições daqui.\n` : ''}
${ds.proporcao && camadasTokens.includes('cores') ? `## Proporção de cor
${regraDaProporcao(ds.proporcao)}

${comoChegarNaProporcao(ds.proporcao)}

${quemPintaOQue(ds.proporcao)}
` : ''}
${aceitos.length ? `## Pares de cor aceitos (cor exata: não altere)
As cores deste design system vêm exatas da referência. Estes pares ficam abaixo do contraste AA por decisão de quem é dono do design system: **não troque a cor, não escureça, não mude o par** para passar no contraste, nem na revisão. A regra 11 (contraste) vale para todos os outros pares. Onde der, reforce com peso de fonte e tamanho.
${aceitos.map((a) => `- \`--${a.par.replace(/\s*\/\s*/, '` sobre `--')}\`${a.frente && a.fundo ? ` (${a.frente} sobre ${a.fundo})` : ''}${a.motivo ? `: ${a.motivo}` : ''}`).join('\n')}
` : ''}
${temTokens ? `## Medir antes de entregar
Rode na raiz do projeto (precisa do Playwright: \`npm i -D playwright\` e \`npx playwright install chromium\`):
\`\`\`
node ${caminhoSkill}/medir-tela.mjs --tela telas/x.html
\`\`\`
Ele mede em 1440 e 375 px: rolagem lateral e corte, contraste de todo texto (os pares aceitos passam), proporção de cor por área, cor fixa no CSS da tela, alvo de toque e classe de peça inventada. Grava as capturas e \`relatorio.json\` em \`medidas/\` ao lado da tela. Sai com 0 quando está tudo dentro. Versionar \`medidas/\` é opcional: se o projeto a põe no \`.gitignore\`, rode de novo quando precisar.
${temPeca ? `- Texto só para leitor de tela (rótulo de ícone sozinho, título de área sem título visível): use a classe \`.so-leitor\` de \`tokens.css\`; o medidor não conta esse texto como cortado. Para esconder uma parte da tela, use o atributo \`hidden\`: as peças o respeitam.\n` : ''}
` : ''}
## Regras essenciais
${mestras || '- Uma ação principal por área; o botão desativado diz por quê.\n- Rótulo acima do campo; o erro diz o que fazer.\n- Nada cortado, sobreposto ou encostado; nada rola de lado no celular.\n- Carregamento: até 1 s nada, até 10 s indicador, acima de 10 s barra com tempo restante e Cancelar.'}
${indiceRegras ? `\n## Regras detalhadas\n${indiceRegras}\n` : ''}
${secaoEstilo}
${secaoGosto}
${secaoDesligadas}`;
  arq['SKILL.md'] = skill.replace(/\n{3,}/g, '\n\n');

  // 8. registro da exportação (o medir-tela.mjs lê a proporção e os aceitos daqui)
  arq['exportacao.json'] = JSON.stringify({ ds: ds.nome, versao: ds.versao, camadas, estilos, apoio: [...tokensApoio, ...pecasApoio], proporcao: camadasTokens.includes('cores') ? (ds.proporcao ?? null) : null, aceitos, data: hoje }, null, 2);
  return { arquivos: arq, avisos, plano, listaCamadas, nomeSkill };
}

// O design system como a vitrine o tem na tela (D.dss + o que veio do banco) no formato do ds.json que a montagem lê.
// estilo: a vitrine guarda só as respostas; cores: as trocadas à mão que ainda não viraram paleta própria na pasta.
export function dsDaVitrine(d) {
  const { exemplo, estilo, cores, regraProporcao, gosto, historico, referencias, descricao, ...resto } = d;
  return { ...resto, ...(estilo ? { estilo: { respostas: estilo } } : {}), _origem: exemplo ? 'exemplo' : 'pessoal',
    _trocadas: cores && cores.tokens && Object.keys(cores.tokens).length ? cores.tokens : null };
}

// Os agentes que vão junto (revisor, construtor de tela e motion da tela): { 'NOME.md': texto }.
export const AGENTES = ['construtor-de-tela', 'motion-da-tela', 'revisor-de-design'];
export const agentesDoKit = (kit) => Object.fromEntries(AGENTES.map((a) => {
  if (kit.agentes[a] == null) throw new Error(`Falta o agente ${a} no plugin.`);
  return [`${a}.md`, kit.agentes[a]];
}));

// Nome do arquivo que a vitrine baixa: a versão vai no nome.
export const nomeDoZip = (ds) => `ds-${ds.nome}-v${ds.versao}.zip`;

// O plugin do Claude Code, dentro de uma pasta ds-NOME que já é um marketplace local (o Claude Code só instala plugin
// por marketplace): .claude-plugin/marketplace.json aponta para ./plugin, que tem o plugin.json, a skill que liga o
// design system no projeto, o kit (a mesma skill do /ds-exportar) e os três agentes.
export function montarPlugin(ds, kit, { hoje }) {
  const nome = `ds-${ds.nome}`;
  const s = montarSkill(ds, kit, { camadas: 'tudo', caminho: `.claude/skills/${nome}`, hoje });
  const desc = `Design system "${ds.titulo}" v${ds.versao} (DN Design System): cores, fonte, peças, movimento e regras, com os agentes que constroem, animam e revisam as telas.`;
  const raiz = `${nome}/`;
  const pl = `${raiz}plugin/`;
  const arq = {};
  arq[`${raiz}.claude-plugin/marketplace.json`] = JSON.stringify({ name: nome, owner: { name: 'DN Design System' }, metadata: { description: desc },
    plugins: [{ name: nome, source: './plugin', description: desc, version: `${ds.versao}.0.0` }] }, null, 2) + '\n';
  arq[`${pl}.claude-plugin/plugin.json`] = JSON.stringify({ name: nome, version: `${ds.versao}.0.0`, description: desc,
    author: { name: 'DN Design System' }, keywords: ['design-system', 'ux'] }, null, 2) + '\n';
  arq[`${pl}README.md`] = `# ${ds.titulo} · v${ds.versao}

Plugin do Claude Code feito pelo DN Design System a partir do design system "${ds.titulo}". Traz a skill design-system, que liga as cores, a fonte, as peças, o movimento e as regras no projeto aberto (copia a pasta kit/${nome} para .claude/skills/${nome}), e três agentes: construtor-de-tela, que monta as telas só com o design system; motion-da-tela, que põe as transições e o motion do site escolhidos; e revisor-de-design, que confere cada tela antes de entregar.
`;
  for (const [c, t] of Object.entries(s.arquivos)) arq[`${pl}kit/${nome}/${c}`] = t;
  for (const [c, t] of Object.entries(agentesDoKit(kit))) arq[`${pl}agents/${c}`] = t;
  arq[`${pl}skills/design-system/SKILL.md`] = `---
name: design-system
description: Design system "${ds.titulo}" (v${ds.versao}). Use SEMPRE antes de criar, mudar ou revisar qualquer tela, página, componente, CSS ou animação.
---

# ${ds.titulo} · v${ds.versao}

Este plugin traz o design system "${ds.titulo}" e três agentes. Faça nesta ordem:

1. **Ligue o design system no projeto aberto.** Se \`.claude/skills/${nome}/exportacao.json\` não existe no projeto, ou o \`"versao"\` dele é menor que ${ds.versao}, copie a pasta inteira \`\${CLAUDE_PLUGIN_ROOT}/kit/${nome}\` para \`.claude/skills/${nome}\` do projeto (troque a antiga pela nova). As telas ligam o CSS, as fontes e os ícones de lá.
2. **Leia \`.claude/skills/${nome}/SKILL.md\`** e siga o que ele diz: tokens, peças, proporção de cor, regras e o gosto de quem usa.
3. **Tela nova ou mudada:** chame o agente \`${nome}:construtor-de-tela\`.
4. **Movimento** (transições, motion do site, retorno do clique): chame o agente \`${nome}:motion-da-tela\`.
5. **Antes de entregar:** chame o agente \`${nome}:revisor-de-design\` e só entregue com a revisão limpa.
`;
  arq[`${raiz}LEIA-ME.txt`] = `Plugin ${nome} · design system "${ds.titulo}", versão ${ds.versao} (DN Design System, ${hoje})

Para o Claude Code: a pessoa pediu para instalar (ou atualizar) este plugin. Na pasta onde está este arquivo:
1. Se o marketplace ${nome} ainda não existe (claude plugin marketplace list), rode: claude plugin marketplace add "CAMINHO DESTA PASTA"
   Se já existe: claude plugin marketplace update ${nome}
2. Se o plugin ainda não está instalado (claude plugin list), rode: claude plugin install ${nome}@${nome} --scope user
   Se já está: claude plugin update ${nome}@${nome}
3. Diga à pessoa, sem termo técnico: "Pronto: o ${ds.titulo} está no seu Claude Code, em todos os projetos. Abra uma conversa nova e peça a tela."
Não mexa em nada fora desta pasta e da instalação do plugin.
`;
  return { arquivos: arq, avisos: s.avisos, nome };
}

// Zip sem compressão (store), com CRC32: o Windows, o Mac e o Claude abrem; não precisa de biblioteca.
const TABELA_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABELA_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
export function zipar(arquivos, data = new Date()) {
  const enc = new TextEncoder();
  const dosHora = ((data.getHours() << 11) | (data.getMinutes() << 5) | (data.getSeconds() >> 1)) & 0xffff;
  const dosData = (((data.getFullYear() - 1980) << 9) | ((data.getMonth() + 1) << 5) | data.getDate()) & 0xffff;
  const partes = []; const central = []; let pos = 0;
  for (const [nome, conteudo] of Object.entries(arquivos).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    const n = enc.encode(nome); const d = typeof conteudo === 'string' ? enc.encode(conteudo) : conteudo;
    const crc = crc32(d);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true);
    loc.setUint16(10, dosHora, true); loc.setUint16(12, dosData, true); loc.setUint32(14, crc, true);
    loc.setUint32(18, d.length, true); loc.setUint32(22, d.length, true); loc.setUint16(26, n.length, true); loc.setUint16(28, 0, true);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
    cen.setUint16(12, dosHora, true); cen.setUint16(14, dosData, true); cen.setUint32(16, crc, true); cen.setUint32(20, d.length, true);
    cen.setUint32(24, d.length, true); cen.setUint16(28, n.length, true); cen.setUint32(42, pos, true);
    partes.push(new Uint8Array(loc.buffer), n, d); central.push(new Uint8Array(cen.buffer), n);
    pos += 30 + n.length + d.length;
  }
  const tamCentral = central.reduce((s, b) => s + b.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  const qtd = central.length / 2;
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, qtd, true); fim.setUint16(10, qtd, true); fim.setUint32(12, tamCentral, true); fim.setUint32(16, pos, true);
  const tudo = [...partes, ...central, new Uint8Array(fim.buffer)];
  const saida = new Uint8Array(tudo.reduce((s, b) => s + b.length, 0));
  let o = 0; for (const b of tudo) { saida.set(b, o); o += b.length; }
  return saida;
}
