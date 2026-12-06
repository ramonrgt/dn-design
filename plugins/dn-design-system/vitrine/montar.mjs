#!/usr/bin/env node
// Monta a vitrine: embute na fonte.html os design systems da pessoa (pasta pessoal) e os exemplos do plugin (tokens,
// peças, proporção, versões), a página de amostra com as imagens do produto, as regras e as animações reais, e grava
// PESSOAL/vitrine/index.html (a página que vai para o Artifact da pessoa). O exemplo aparece marcado "exemplo" na estante.
// Uso, em qualquer pasta: node "${CLAUDE_PLUGIN_ROOT}/vitrine/montar.mjs" [design-system-aberto-primeiro] [--copia ARQ.html] [--saida ARQ.html]
//   --copia grava também uma cópia (ex. no scratchpad, de onde a ferramenta de Artifact publica);
//   --saida grava só nesse arquivo, no lugar da pasta pessoal (testes).
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { ESTILO_IMAGEM, FORMATOS_IMAGEM, GERADORES_IMAGEM, imagensDoDs } from '../scripts/imagens.mjs';
import { RAIZ, BIB, NOMES, PECAS, RAIZES, VITRINE_PESSOAL, garantirPessoal, origemDe, carregarDs, listarDs, lerTokens, listarVariantes, listarVariantesPeca, lerPeca, estilosUsados, valorCamada, PAPEIS, papeisDe, cssDoPapel, fichaDoCss, lerIcones, cssDeTokens, secaoMd, problemasDaProporcao, regraDaProporcao, problemasDaReferencia, listarPacotes, fontesDaTipografia, cssFontFace, BIB_PESSOAL, lerJson, lerTexturas, texturaDoDs, lerMenus, menuDoDs, PASTA_MENUS, lerAcabamentos, acabamentoDoDs, lerTransicoes, transicoesDoDs, lerMotionSite, motionSiteDoDs } from '../scripts/lib.mjs';
import { lerRegras, regrasDoDs, estiloDoDs, PERGUNTAS, RESPOSTAS_PADRAO } from '../scripts/regras.mjs';
import { CAIXAS_GOSTO, TIPOS_TELA, gostoDaPasta, leituraDoTexto } from '../scripts/gosto.mjs';
import { ehFabrica, MAX_PROPOSTAS, ORIGENS } from '../scripts/evolucao.mjs';

import { catalogoDaVitrine, LISTA_FONTES } from '../scripts/buscar.mjs';
import { recursosDaVitrine, SUGERIDOS_ICONES, SUGERIDAS_FONTES } from '../scripts/recursos.mjs';
import { coletarKit, codigoLevar } from '../scripts/kit.mjs';
import { luzDoAcabamento } from '../scripts/base.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));

let args; let pos;
try {
  ({ values: args, positionals: pos } = parseArgs({ strict: true, allowPositionals: true, options: { copia: { type: 'string' }, saida: { type: 'string' } } }));
} catch (e) { console.error(`Argumento inválido: ${e.message}
Uso: node montar.mjs [NOME] [--copia ARQ.html] [--saida ARQ.html]`); process.exit(1); }
if (pos.length > 1) { console.error('Diga no máximo um design system para abrir primeiro.'); process.exit(1); }

// Um design system com problema: o exemplo (do plugin) quebra a montagem; o da pessoa fica de fora com aviso,
// para a vitrine dela continuar abrindo.
// O exemplo é conferido só com as variantes do plugin (as da pessoa nunca o mudam).
function problemasDoDs(ds) {
  const so = ds._origem === 'exemplo' ? 'exemplo' : undefined;
  try {
    const erros = problemasDaProporcao(ds.proporcao, lerTokens('cores', ds.camadas.cores, so).tokens).map((e) => `proporção de cor: ${e}`);
    (ds.referencias || []).forEach((r, i) => { const e = problemasDaReferencia(r); if (e.length) erros.push(`referência ${i + 1}: ${e.join('; ')}`); });
    for (const p of PECAS) lerPeca(p, valorCamada(ds.camadas, p), so); // valor (string ou papéis) e cada estilo usado
    lerIcones(valorCamada(ds.camadas, 'pacote'), so); // o pacote de ícones tem de estar na biblioteca
    fontesDaTipografia(lerTokens('tipografia', valorCamada(ds.camadas, 'tipografia'), so)); // e os arquivos de fonte
    for (const c of ['cores', 'tipografia', 'medidas', 'forma', 'movimento']) {
      const t = lerTokens(c, valorCamada(ds.camadas, c), so).tokens;
      if (!t || typeof t !== 'object' || Array.isArray(t)) erros.push(`a variante ${c}/${valorCamada(ds.camadas, c)} não tem "tokens"`);
    }
    return erros;
  } catch (e) { return [e.message]; }
}
// Design systems: a biblioteca-base primeiro, depois os da pessoa e os exemplos, em ordem alfabética.
const avisos = [];
const exemploDe = (n) => join(RAIZES[1].ds, n, 'ds.json');
const dss = listarDs().map((n) => {
  const ds = carregarDs(n);
  const erros = problemasDoDs(ds);
  if (!erros.length) return ds;
  if (ds._origem === 'exemplo') throw new Error(`Exemplo "${ds.nome}" do plugin: ${erros.join(' ')}`);
  avisos.push(`"${ds.nome}" ficou fora da vitrine (${ds._arquivo}): ${erros.join(' ')}`);
  // o seu, quebrado, escondia um exemplo de mesmo nome: o exemplo volta para a estante
  if (existsSync(exemploDe(n))) { const ex = carregarDs(exemploDe(n)); if (!problemasDoDs(ex).length) return ex; }
  return null;
}).filter(Boolean).sort((a, b) => (a.nome === 'biblioteca-base' ? -1 : b.nome === 'biblioteca-base' ? 1 : a.titulo.localeCompare(b.titulo, 'pt-BR')));
if (!dss.length) throw new Error('Nenhum design system para mostrar (nem os exemplos do plugin).');
const pedido = pos[0];
if (pedido && !dss.some((d) => d.nome === pedido)) throw new Error(`Design system "${pedido}" não encontrado. Os da vitrine: ${dss.map((d) => d.nome).join(', ')}`);
// Abre no pedido; sem pedido, no primeiro da pessoa; sem nenhum dela, na Sálvia (exemplo).
const inicial = pedido || (dss.find((d) => d._origem === 'pessoal') || dss.find((d) => d.nome === 'salvia') || dss[0]).nome;

// A vitrine tem um nome por variante: se uma sua tem o nome de uma do plugin, vale a sua (e um exemplo que use
// esse nome aparece com a sua). Avisa para a pessoa renomear a dela.
for (const [camada, pasta] of [['cores', 'cores'], ['tipografia', 'tipografia'], ['medidas', 'medidas'], ['forma', 'formas'], ['movimento', 'movimento']])
  for (const v of listarVariantes(camada)) if (origemDe(camada, v) === 'pessoal' && existsSync(join(RAIZES[1].bib, pasta, `${v}.json`)))
    avisos.push(`a sua variante ${camada}/${v} tem o mesmo nome de uma do plugin: na vitrine vale a sua, inclusive nos exemplos que usam "${v}". Dê outro nome à sua.`);
for (const p of PECAS) for (const v of listarVariantesPeca(p)) if (v !== 'base' && origemDe(p, v) === 'pessoal' && existsSync(join(RAIZES[1].bib, 'pecas', p, `${v}.css`)))
  avisos.push(`o seu estilo ${p}/${v} tem o mesmo nome de um do plugin: na vitrine vale o seu, inclusive nos exemplos. Dê outro nome ao seu.`);

// Lê as variantes de uma camada; a da pessoa que não abre (ou não tem "tokens") fica de fora com aviso, a do plugin quebra.
function lerSas(camada, ids) {
  return ids.flatMap((id) => {
    let v; try { v = lerTokens(camada, id); } catch (e) { v = { erro: e.message }; }
    if (v.tokens && typeof v.tokens === 'object' && !Array.isArray(v.tokens)) return [{ id, ...v }];
    const motivo = v.erro || 'sem "tokens"';
    if (origemDe(camada, id) !== 'pessoal') throw new Error(`Variante ${camada}/${id} do plugin: ${motivo}.`);
    avisos.push(`a sua variante ${camada}/${id} ficou fora da vitrine: ${motivo}.`);
    return [];
  });
}
const paletas = lerSas('cores', listarVariantes('cores'));
const ordemFormas = ['reta', 'arredondada', 'pilula'];
const formas = lerSas('forma', listarVariantes('forma'))
  .sort((a, b) => ordemFormas.indexOf(a.id) - ordemFormas.indexOf(b.id));
// Só as variantes de tipografia e medidas que algum design system usa.
const usadas = (camada) => [...new Set(dss.map((d) => valorCamada(d.camadas, camada)))];
const tipos = lerSas('tipografia', usadas('tipografia'));
const medidas = lerSas('medidas', usadas('medidas'));

// CSS dos tokens: cada camada fica presa a um atributo da raiz, para a troca ao vivo de design system.
let tokens = '';
for (const t of tipos) tokens += cssDeTokens(t.tokens, `[data-tipo="${t.id}"]`);
for (const m of medidas) tokens += cssDeTokens(m.tokens, `[data-medidas="${m.id}"]`);
for (const p of paletas) tokens += cssDeTokens(p.tokens, `[data-paleta="${p.id}"]`);
// Fatia 15: a luz e a sombra do acabamento dos cartões seguem o tema de cada paleta (escuro: texto e fundo; claro: superfície e texto)
for (const p of paletas) tokens += `[data-paleta="${p.id}"]{${luzDoAcabamento(p.tema)}}\n`;
for (const f of formas) tokens += cssDeTokens(f.tokens, `[data-forma="${f.id}"]`);
// Movimento de interface: todas as variantes da biblioteca, cada uma presa a data-mov (como a forma); a "estudio" vale por padrão.
const movimentos = lerSas('movimento', listarVariantes('movimento'))
  .sort((a, b) => (a.id === 'estudio' ? -1 : b.id === 'estudio' ? 1 : a.nome.localeCompare(b.nome, 'pt-BR')));
for (const ds of dss) if (!movimentos.some((m) => m.id === valorCamada(ds.camadas, 'movimento'))) throw new Error(`O design system "${ds.nome}" usa o movimento "${ds.camadas.movimento}", que não existe na biblioteca.`);
tokens += cssDeTokens(movimentos[0].tokens, ':root');
for (const m of movimentos) tokens += cssDeTokens(m.tokens, `[data-mov="${m.id}"]`);
// Texturas (Fatia 10C): cada imagem entra uma vez (data URI numa variável) e os atributos data-tx-fundo e data-tx-cartao
// da raiz escolhem qual vale no fundo e nos cartões da página de amostra. Sem atributo (ou "liso"), nada.
const texturas = lerTexturas();
const MIME_TX = { png: 'png', jpg: 'jpeg', webp: 'webp', gif: 'gif' }; // os patterns da pessoa podem ser JPG, WEBP ou GIF
tokens += `:root{${texturas.map((t) => `--tx-${t.id}:url(data:image/${MIME_TX[t.arquivo.split('.').pop()] || 'png'};base64,${readFileSync(t.caminho).toString('base64')})`).join(';')}}\n`;
for (const t of texturas) tokens += `[data-tx-fundo="${t.id}"]{--txf-i:var(--tx-${t.id});--txf-s:${t.lado}px auto}\n[data-tx-cartao="${t.id}"] .pgam .cartao{background-image:var(--tx-${t.id});background-size:${t.lado}px auto}\n`; // a regra dos cartões só existe com textura escolhida: no liso, o fundo do estilo de cartão (um degradê, por exemplo) fica intacto
// Ícones (Fatia 8C): todos os pacotes da biblioteca (o Lucide do plugin e os trazidos da Iconify para a pasta pessoal),
// embutidos pelo miolo de cada SVG; cada design system escolhe o seu (camada "pacote"). O pacote pessoal que não abre
// fica de fora com aviso (um design system que o usa também fica de fora, pelo problemasDoDs).
const pacotes = listarPacotes().flatMap((id) => { try { return [lerIcones(id)]; } catch (e) { avisos.push(`o pacote de ícones ${id} ficou fora da vitrine: ${e.message}`); return []; } });
// Fontes com arquivo (trazidas pelo recursos.mjs): o @font-face entra embutido, de todas as tipografias usadas.
const fontesLocais = new Map();
for (const t of tipos) for (const f of fontesDaTipografia(t)) fontesLocais.set(f.id, f);
// Peças: a base vale para todos; cada estilo fica preso a um atributo (data-botoes="bloco") por @scope, que não soma
// especificidade (o estilo se comporta igual ao arquivo exportado: base + estilo, na mesma ordem) e para no primeiro
// elemento de dentro que pede outro estilo: assim cada cartão da galeria mostra o seu estilo, seja qual for o da página.
// A mescla (dois ou mais estilos) é montada na página, na ordem escolhida, com o "extra" de cada estilo.
// Peça com papéis (Fatia 8A): cada estilo vira um bloco por papel, preso a data-PECA-PAPEL ("data-botoes-primario"),
// com o CSS reescrito para valer só naquele papel. Todos os papéis com o mesmo estilo dão o estilo inteiro.
const estilos = Object.fromEntries(PECAS.map((p) => [p, listarVariantesPeca(p).map((v) => lerPeca(p, v))]));
const prender = (attr, id, css) => `@scope ([${attr}="${id}"]) to ([${attr}]:not([${attr}="${id}"])) {\n${css}\n}\n`;
let pecas = '';
for (const p of PECAS) {
  pecas += `${estilos[p].find((e) => e.id === 'base').css}\n`;
  for (const e of estilos[p].filter((x) => x.id !== 'base')) {
    if (!papeisDe(p)) { pecas += `/* ${p} · estilo ${e.nome} */\n${prender(`data-${p}`, e.id, e.extra)}`; continue; }
    e.papeis = Object.fromEntries(papeisDe(p).map((r) => [r, cssDoPapel(p, e.extra, [r])]));
    for (const r of papeisDe(p)) pecas += `/* ${p} · ${r} · estilo ${e.nome} */\n${prender(`data-${p}-${r}`, e.id, e.papeis[r])}`;
  }
}
// Cada estilo apontado (ou cada um de uma mescla "a+b") tem de existir na biblioteca.
for (const ds of dss) for (const p of PECAS) {
  const v = valorCamada(ds.camadas, p);
  for (const id of estilosUsados(p, v)) if (!estilos[p].some((e) => e.id === id)) throw new Error(`O design system "${ds.nome}" usa o estilo "${id}" em ${p} (${JSON.stringify(v)}), que não existe na biblioteca.`);
}

// Fontes de todas as tipografias usadas (o endereço vem do arquivo da camada; só Google Fonts).
// A folha Fonte mostra na hora as famílias da biblioteca (todas as tipografias): os links delas entram também.
// catálogos da Iconify e do Fontsource (cache da pasta pessoal; baixa uma vez por semana)
const recursos = await recursosDaVitrine();
const todasTipos = listarVariantes('tipografia').flatMap((id) => { try { return [{ id, ...lerTokens('tipografia', id) }]; } catch { return []; } });
const fontes = [...new Set([...tipos, ...todasTipos].map((t) => t.fontes))].filter((u) => typeof u === 'string' && /^https:\/\/fonts\.googleapis\.com\//.test(u))
  .map((u) => `<link rel="stylesheet" href="${u.replace(/&/g, '&amp;').replace(/"/g, '%22')}">`).join('\n');
// os arquivos de fonte da pasta pessoal (de todas as tipografias, para a folha mostrar na hora) vão em @font-face embutido
for (const t of todasTipos) { try { for (const f of fontesDaTipografia(t)) fontesLocais.set(f.id, f); } catch { /* a variante que usa fonte faltando não é usada por ninguém */ } }
tokens = `${cssFontFace([...fontesLocais.values()])}\n${tokens}`;
// Famílias da biblioteca (para a aba Biblioteca da folha Fonte): de cada tipografia, as 3 famílias, sem repetir.
const slugFonte = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const familiaDe = (v) => String(v || '').split(',')[0].replace(/["']/g, '').trim();
const fontesBib = new Map();
for (const t of todasTipos) for (const k of ['fonte-titulo', 'fonte-texto', 'fonte-mono']) {
  const fam = familiaDe(t.tokens?.[k]); if (!fam || /^(system-ui|ui-monospace|sans-serif|serif|monospace|-apple-system|Segoe UI)$/i.test(fam)) continue;
  const id = slugFonte(fam); const local = fontesLocais.get(id);
  // só entra o que dá para trazer: a fonte da pasta ou uma do catálogo livre (SF Pro, Segoe e as do aparelho ficam de fora)
  const doCat = recursos.fontes.fontes?.find((f) => f.id === id);
  if (!local && !doCat) continue;
  if (!fontesBib.has(id)) fontesBib.set(id, { id, familia: fam, pilha: t.tokens[k], cat: k === 'fonte-mono' ? 'mono' : /serif/i.test(t.tokens[k]) && !/sans-serif/i.test(t.tokens[k]) ? 'serif' : 'sans',
    licenca: local?.licenca || doCat?.licenca || '?', pesos: local ? local.arquivos.map((a) => a.peso) : doCat.pesos });
}
for (const f of fontesLocais.values()) if (!fontesBib.has(f.id)) {
  const ficha = lerJson(join(f.pasta, 'fonte.json'));
  fontesBib.set(f.id, { id: f.id, familia: f.familia, pilha: `"${f.familia}", ${ficha.reserva || 'sans-serif'}`, cat: ficha.categoria || 'sans', licenca: f.licenca, pesos: f.arquivos.map((a) => a.peso) });
}
if (recursos.icones.falha) avisos.push(`o catálogo da Iconify não ${recursos.icones.pacotes ? 'renovou' : 'veio'} (${String(recursos.icones.falha).slice(0, 120)})`);
if (recursos.fontes.falha) avisos.push(`o catálogo de fontes (Fontsource) não ${recursos.fontes.fontes ? 'renovou' : 'veio'} (${String(recursos.fontes.falha).slice(0, 120)})`);
// quantos nomes da biblioteca cada pacote cobre só se sabe ao trazer: a vitrine diz o geral ("o que faltar fica com o Lucide")
const catIcones = recursos.icones.pacotes ? { baixadoEm: recursos.icones.baixadoEm, sugeridos: SUGERIDOS_ICONES,
  pacotes: recursos.icones.pacotes.map(({ id, nome, autor, licenca, total, categoria, altura, amostra, site }) => ({ id, nome, autor, licenca, total, categoria, altura, site, amostra })) } : null;
// fontes: [id, família, categoria, pesos, licença, 1 se está no Google Fonts (prévia ao vivo)] para caber pequeno
const catFontes = recursos.fontes.fontes ? { baixadoEm: recursos.fontes.baixadoEm, sugeridas: SUGERIDAS_FONTES,
  fontes: recursos.fontes.fontes.map((f) => [f.id, f.familia, f.cat, f.pesos.join(' '), f.licenca, f.google ? 1 : 0]) } : null;

// Regras
const skill = join(RAIZ, 'skills', 'biblioteca-base');
const mdSkill = readFileSync(join(skill, 'SKILL.md'), 'utf8');
const grupos = readdirSync(join(skill, 'regras')).filter((f) => f.endsWith('.md')).sort().map((f) => {
  const texto = readFileSync(join(skill, 'regras', f), 'utf8').replace(/ ?<!--[\s\S]*?-->/g, ''); // sem os ids das regras (Fatia 11F)
  const titulo = (texto.match(/^#\s+(.+)$/m) || [, f])[1].replace(/^\d+\s*[·.—-]\s*/, '');
  return { arquivo: f, titulo, texto };
});

// Código que o botão "Copiar" entrega. Cores, tipografia e medidas saem na página, da camada que estiver na tela.
const codigo = {
  pecas: Object.fromEntries(PECAS.map((p) => [p, Object.fromEntries(estilos[p].map((e) => [e.id, e.css]))])),
  regras: mdSkill,
  movimento: Object.fromEntries(movimentos.map((m) => [m.id, cssDeTokens(m.tokens)])),
};

const regraCurta = {
  cores: 'Cor só por token, nunca fixa. Cada cor ocupa a área que a proporção do design system manda. Destaque marca o que se clica e nunca vira fundo de área grande.',
  medidas: 'Espaço sempre em múltiplos de 4. Botão principal com 168 px, mínimo de 96 px. Peça com 40 px de altura; no celular, alvo de toque de 44 px.',
  botoes: 'Um só primário por área. O desativado sempre diz por quê e o que fazer. Principal com 168 px, mínimo de 96 px, sem esticar.',
  campos: 'Rótulo sempre acima. Largura pelo dado (72 a 280 px). Unidade colada ao número. O erro diz o que fazer.',
  cartoes: 'Cartões da mesma fileira têm a mesma altura. Pouco cartão e muito respiro. Estado vazio sempre traz a ação que resolve.',
  avisos: 'Erro que impede o trabalho fica na página; recado só confirma o que acabou de acontecer. Diálogo só para o que não tem volta, com o botão dizendo a ação.',
  navegacao: 'Até 5 abas, a ativa marcada na cor de destaque. A busca diz quantos achou e o que fazer quando não acha. Barra fixa só no celular, só com a ação principal.',
  icones: 'Só os ícones do pacote do design system (o que faltar vem do Lucide), de licença livre e com o crédito gravado, na cor do texto. Logo e marca nunca. Ícone sem texto leva nome no botão para o leitor de tela.',
  movimento: 'Interface: só pelos tokens --dur-* e --curva-*, um movimento por área, parado com redução de movimento. Vídeo: as 61 animações do Estúdio, com a cor de destaque do design system.',
  regras: 'Sem exceção escrita no design system do projeto, vale a regra da biblioteca-base.',
};

const catalogo = await catalogoDaVitrine();
if (!catalogo) avisos.push('o catálogo da internet (Uiverse, shadcn e HyperUI) não baixou: a aba Internet da vitrine fica vazia até montar de novo com rede');
else if (catalogo.falhas?.length) avisos.push(`o catálogo da internet não renovou (${catalogo.falhas.join('; ').slice(0, 200)})${Date.parse(catalogo.baixadoEm) > 0 ? `: a vitrine usa o de ${String(catalogo.baixadoEm).slice(0, 10)}` : ': parte do catálogo não veio e a aba Internet mostra só o que baixou'}`);
// Fatia 11D: o menu do site (os 10 tipos) entra nos dados, e o CSS e o JS dos menus entram na página
const menus = lerMenus();
// Fatia 15: os 12 acabamentos de cartão (o CSS vale sob data-acab-cartao, que a página põe só nos palcos e na amostra)
const acabamentos = lerAcabamentos();
// Fatia 11E: as transições (4 momentos × seco, suave, marcado)
const transicoes = lerTransicoes();
// Fatia 11H: os nove estilos de motion do site (o que cada um é, peso e a versão parada)
const motionSite = lerMotionSite();
// Fatia 11F: a lista das regras (id, título, frase, grupo) e as perguntas de estilo
const listaRegras = lerRegras();
pecas += `/* cartões · acabamentos (Fatia 15) */
${acabamentos.comum}
${acabamentos.acabamentos.map((a) => a.css).join('\n')}
`;
pecas += `/* navegação · menu do site */
${readFileSync(join(PASTA_MENUS, 'menus.css'), 'utf8')}
`;
const dados = {
  inicial,
  dss: dss.map((d) => ({ nome: d.nome, titulo: d.titulo, exemplo: d._origem === 'exemplo', descricao: d.descricao, versao: d.versao,
    camadas: { ...d.camadas, ...Object.fromEntries(PECAS.map((p) => [p, valorCamada(d.camadas, p)])), pacote: valorCamada(d.camadas, 'pacote') }, historico: d.historico || [], referencias: (d.referencias || []).map(({ tipo, arquivo, url, peca, ensina }) => ({ tipo, arquivo, url, peca, ensina })),
    textura: texturaDoDs(d, texturas), menu: menuDoDs(d, menus), acabamento: acabamentoDoDs(d, acabamentos), transicoes: transicoesDoDs(d, transicoes), motionSite: motionSiteDoDs(d, motionSite), imagens: imagensDoDs(d), regras: regrasDoDs(d, listaRegras), estilo: d.estilo ? estiloDoDs(d).respostas : null, gosto: d._origem === 'exemplo' ? null : leituraDoTexto(gostoDaPasta(d._arquivo)), proporcao: d.proporcao || null, regraProporcao: d.proporcao ? regraDaProporcao(d.proporcao) : '' })),
  nomes: NOMES,
  pecas: PECAS,
  menus,
  acabamentos: { padrao: acabamentos.padrao, grupos: acabamentos.grupos, lista: acabamentos.acabamentos.map(({ css, ...a }) => a) },
  transicoes,
  imagem: { estilo: ESTILO_IMAGEM, formatos: FORMATOS_IMAGEM, geradores: GERADORES_IMAGEM },
  motionSite: { padrao: motionSite.padrao, estilos: motionSite.estilos.map(({ receita, ...e }) => e) },
  regrasLista: listaRegras.map(({ id, titulo, frase, grupo, opcional, novidade }) => ({ id, titulo, frase, grupo, ...(opcional ? { opcional } : {}), ...(novidade ? { novidade } : {}) })),
  // Fatia 11J: a vista do dono (propostas do agente) só aparece na vitrine montada na fábrica e para quem edita a vitrine
  evolucao: { dono: ehFabrica(), max: MAX_PROPOSTAS, origens: ORIGENS },
  perguntas: PERGUNTAS, respostasPadrao: RESPOSTAS_PADRAO,
  gostoCaixas: CAIXAS_GOSTO, tiposTela: TIPOS_TELA,
  movimentos: movimentos.map(({ id, nome, descricao, tokens }) => ({ id, nome, descricao, tokens })),
  // pacotes de ícones da biblioteca: p = 1 no desenho do pacote (classe icone--pacote), 0 no do Lucide (traço)
  icones: { padrao: 'lucide', pacotes: Object.fromEntries(pacotes.map((c) => [c.conjunto, { id: c.conjunto, nome: c.nome, versao: c.versao, licenca: c.licenca,
    licencaCurta: String(c.licenca).split(' ')[0], autor: c.autor || (c.conjunto === 'lucide' ? 'Lucide Contributors' : ''), credito: !!c.credito, origem: c.conjunto === 'lucide' ? 'plugin' : 'pessoal',
    deLucide: c.deLucide || [], lista: c.icones.map(({ nome, origem, miolo, vb, de }) => ({ nome, origem, miolo, vb, p: de && de !== 'lucide' ? 1 : 0 })) }])) },
  catIcones, catFontes, fontesBib: [...fontesBib.values()],
  // cada estilo com a origem (sua biblioteca, plugin) e quem usa (para a folha Trocar dizer "exemplo Sálvia", "do Teste 1")
  estilos: Object.fromEntries(PECAS.map((p) => [p, estilos[p].map(({ id, nome, extra, ficha, papeis: pp, deOnde }) => ({ id, nome, extra, papeis: pp || null, deOnde: deOnde || null,
    origem: id === 'base' ? 'base' : origemDe(p, id), resumo: (ficha || '').split('\n').slice(1).join(' ').split('. ')[0].slice(0, 140),
    usadoPor: dss.filter((d) => estilosUsados(p, valorCamada(d.camadas, p)).includes(id)).map((d) => ({ nome: d.nome, titulo: d.titulo, exemplo: d._origem === 'exemplo' })) }))])),
  papeis: Object.fromEntries(Object.entries(PAPEIS).map(([p, def]) => [p, Object.entries(def.papeis).map(([id, x]) => ({ id, nome: x.nome, resumo: x.resumo }))])),
  // tema, base, trocadas e propriaDe: a paleta própria de um design system (Fatia 10B) diz de qual paleta saiu e o que trocou
  paletas: paletas.map(({ id, nome, descricao, nomesCores, tokens, tema, base, trocadas, propriaDe }) => ({ id, nome, descricao, nomesCores: nomesCores || {}, tokens, tema: tema || null,
    ...(propriaDe ? { propriaDe, base: base || null, trocadas: trocadas || {} } : {}) })),
  formas: formas.map(({ id, nome, tokens }) => ({ id, nome, tokens })),
  texturas: texturas.map(({ id, nome, lado }) => ({ id, nome, lado })),
  tipos: tipos.map(({ id, nome, descricao, fontes, tokens }) => ({ id, nome, descricao, fontes, tokens })),
  medidas: medidas.map(({ id, nome, descricao, tokens }) => ({ id, nome, descricao, tokens })),
  regras: { mestras: secaoMd(mdSkill, /^##\s+Regras[- ]mestras/i), grupos },
  codigo, regraCurta,
  // aba Internet da folha Trocar (Fatia 8B): o catálogo do cache da pasta pessoal (Uiverse e shadcn), só nome, autor,
  // etiquetas, licença e a prévia em números; sem rede na primeira vez, null (a aba diz por quê)
  internet: catalogo ? { baixadoEm: catalogo.baixadoEm, fontes: catalogo.fontes, pecas: catalogo.pecas } : null,
  // todas as fontes com o estado (ligada / conectar / chave), para a aba Internet mostrar a lista
  fontesNet: LISTA_FONTES,
};

// Página de amostra: as imagens do produto (render do Blender) entram em data URI no lugar de @PRODUTO@.
const RENDER = join(AQUI, 'produto', 'render');
const amostra = readFileSync(join(AQUI, 'amostra.html'), 'utf8').replace(/@PRODUTO@([a-z0-9-]+\.png)/g, (_, arq) => {
  const p = join(RENDER, arq);
  if (!existsSync(p)) throw new Error(`Falta a imagem do produto ${p}. Rode o garrafa.py no Blender (ver vitrine/produto/garrafa.py do plugin).`);
  return `data:image/png;base64,${readFileSync(p).toString('base64')}`;
});

const motionArq = join(BIB, 'movimento', 'video', 'animacoes.js');
const motion = existsSync(motionArq) ? readFileSync(motionArq, 'utf8') : '/* animações ainda não trazidas */';
const tocarArq = join(AQUI, 'tocar.js');
const tocar = existsSync(tocarArq) ? readFileSync(tocarArq, 'utf8') : '';
// "+ Novo design system": o formulário que manda o pedido ao Claude (capacidades assets, db e comments do Artifact)
const novo = readFileSync(join(AQUI, 'novo.js'), 'utf8');
// Fatia 8C: linhas Ícones e Fonte (pacote e fonte da biblioteca e da internet, pedidos "icones" e "fonte")
const recursosJs = readFileSync(join(AQUI, 'recursos.js'), 'utf8');
// Fatia 10B: as contas de cor (variações, contraste) são as mesmas do sincronizar.mjs; entram na página sem os "export"
const coresJs = readFileSync(join(AQUI, '..', 'scripts', 'cores.mjs'), 'utf8').replace(/^export /gm, '');

// Insere por função: o texto embutido pode ter "$" e não pode ser lido como padrão de substituição.
const seguro = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const estiloSeguro = (s) => s.replace(/<\/style/gi, '<\\/style');
const marcas = ['<!--@FONTES@-->', '/*@TOKENS@*/', '/*@PECAS@*/', '<!--@AMOSTRA@-->', '/*@MOTION@*/', '/*@TOCAR@*/', '/*@NOVO@*/', '/*@RECURSOS@*/', '/*@CORES@*/', '/*@DADOS@*/null', '/*@LEVAR@*/null', '@KIT-LEVAR@'];
// Fatia 14 · Levar para o Claude: o código da montagem (os mesmos módulos do /ds-exportar) e o kit da biblioteca, em JSON
const kitLevar = JSON.stringify(coletarKit()).replace(/</g, '\\u003c');
let html = readFileSync(join(AQUI, 'fonte.html'), 'utf8');
for (const m of marcas) if (!html.includes(m)) throw new Error(`A fonte.html perdeu a marca ${m}.`);
html = html
  .replace('<!--@FONTES@-->', () => fontes)
  .replace('/*@TOKENS@*/', () => estiloSeguro(tokens))
  .replace('/*@PECAS@*/', () => estiloSeguro(pecas))
  .replace('<!--@AMOSTRA@-->', () => amostra)
  .replace('/*@MOTION@*/', () => seguro(motion))
  .replace('/*@TOCAR@*/', () => seguro(tocar))
  .replace('/*@NOVO@*/', () => seguro(novo))
  .replace('/*@RECURSOS@*/', () => seguro(`${recursosJs}
${readFileSync(join(PASTA_MENUS, 'menus.js'), 'utf8')}`))
  .replace('/*@CORES@*/', () => seguro(coresJs))
  .replace('/*@DADOS@*/null', () => JSON.stringify(dados).replace(/</g, '\\u003c'))
  .replace('/*@LEVAR@*/null', () => seguro(codigoLevar()))
  .replace('@KIT-LEVAR@', () => kitLevar);

let saida;
if (args.saida) saida = resolve(args.saida);
else { garantirPessoal(); saida = join(VITRINE_PESSOAL, 'index.html'); }
const gravar = (arq) => { mkdirSync(dirname(arq), { recursive: true }); writeFileSync(arq, html); };
gravar(saida);
if (args.copia) gravar(resolve(args.copia));
for (const a of avisos) console.warn(`Aviso: ${a}`);
console.log(`Vitrine montada: ${saida}${args.copia ? ` (cópia: ${resolve(args.copia)})` : ''} (${Math.round(html.length / 1024)} KB) · ${dss.length} design systems (${dss.map((d) => `${d.titulo}${d._origem === 'exemplo' ? ' [exemplo]' : ''}`).join(', ')}; abre em ${inicial}), ${paletas.length} paletas, ${formas.length} formas, ${movimentos.length} movimentos, ${tipos.length} tipografias, ${grupos.length} grupos de regras, animações: ${existsSync(motionArq) ? 'sim' : 'não'}`);
