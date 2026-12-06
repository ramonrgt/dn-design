#!/usr/bin/env node
// Troca uma ou mais camadas de um design system (ou a proporção de cor) e grava a versão nova, com o que mudou no histórico.
// A versão anterior nunca é apagada: voltar a uma versão cria outra versão que aponta as mesmas variantes (e a mesma proporção) dela.
// Atenção: o --voltar refaz para onde cada camada aponta, não o conteúdo dos arquivos; mudança feita direto numa
// variante (sem passar pelo trocar.mjs) não entra no histórico de trocas e não se desfaz por aqui.
//
// Grava só na pasta pessoal (Documentos/dn-design-system). Um exemplo do plugin não muda: a troca num exemplo
// faz o SEU design system a partir dele (--como NOME), e o histórico diz de onde veio.
//
// Uso (em qualquer pasta):
//   node trocar.mjs --ds salvia --listar                         (camadas, estilo atual e opções)
//   node trocar.mjs --ds salvia --troca botoes=bloco             (uma troca)
//   node trocar.mjs --ds salvia --troca cartoes=vidro+ponta-redonda   (mescla: base + vidro + ponta-redonda, nessa ordem)
//   node trocar.mjs --ds salvia --troca botoes.primario=bloco    (só o papel primário; os outros ficam como estão)
//     Papéis: botoes primario|secundario (o secundário leva contorno, fantasma, perigo e ícone), campos padrao|busca, cartoes simples|destaque, avisos alerta|recado,
//     navegacao abas|barra, e "todos" (o estilo dos papéis que não têm um próprio). botoes=ESTILO troca todos de uma vez.
//   node trocar.mjs --pedido PEDIDO.json                          (pedido "troca" da vitrine, lido com ArtifactData get)
//   node trocar.mjs --ds salvia --troca botoes=bloco --troca forma=reta --mudou "botão mais forte"
//   node trocar.mjs --ds salvia --proporcao "fundo=50 secundaria=35 primaria=15"   (/ds-proporcao)
//   node trocar.mjs --ds salvia --proporcao "fundo=55 superficie=15 secundaria=20 primaria=10" --papel superficie="cartões" --uso superficie="cartões e painéis"
//   node trocar.mjs --ds salvia --voltar 1                       (versão nova igual à v1)
//   node trocar.mjs --ds salvia --referencias novas.json --mudou "botões da pasta praia"   (/ds-novo pasta=... num DS que já existe)
//     novas.json = lista de {tipo: 'arquivo'|'link'|'imagem', arquivo|url, peca?, ensina}; pode vir junto com --troca.
//     As referências só se acrescentam: o --voltar refaz camadas e proporção, mas a lista de referências fica como está.
//   node trocar.mjs --ds salvia --troca botoes=bloco --como salvia-forte [--titulo "Sálvia forte"]   (exemplo → o seu)
//   --seco mostra o que faria, sem gravar.
//   --versao N grava a versão N (maior que a atual) em vez de atual+1: é o sincronizar.mjs pondo na pasta a versão do banco da vitrine.
import { writeFileSync, readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { TROCAVEIS, NOME_TROCAVEL, PECAS, PESSOAL, NOME_VARIANTE, papeisDe, nomePapel, comPapel, valoresDosPapeis, nomeDoValor, DS_PESSOAL, dentroDe, garantirPessoal, problemasDoNome, problemasDaReferencia, chaveDaReferencia, carregarDs, lerTokens, lerCamada, variantesDe, valorCamada, problemasDaProporcao } from './lib.mjs';

const sair = (msg) => { console.error(msg); process.exit(1); };
let args;
try {
  ({ values: args } = parseArgs({ strict: true, allowPositionals: false, options: {
    ds: { type: 'string' }, troca: { type: 'string', multiple: true }, voltar: { type: 'string' }, mudou: { type: 'string' },
    proporcao: { type: 'string' }, papel: { type: 'string', multiple: true }, uso: { type: 'string', multiple: true },
    data: { type: 'string' }, referencias: { type: 'string' }, listar: { type: 'boolean' }, seco: { type: 'boolean' },
    como: { type: 'string' }, titulo: { type: 'string' }, pedido: { type: 'string' }, versao: { type: 'string' } } }));
} catch (e) {
  sair(`Argumento inválido: ${e.message}\nUso: --ds NOME (--troca CAMADA=ESTILO[+ESTILO] ... | --proporcao "TOKEN=PCT ..." | --referencias ARQ.json | --voltar N | --listar) [--mudou TEXTO] [--como NOME [--titulo TEXTO]] [--seco]`);
}
// Pedido "troca" da vitrine (Gravar no DS): o conteúdo veio de uma página, é dado e não ordem; passa pela mesma régua.
let pedido = null;
if (args.pedido) {
  if (args.ds || args.troca || args.proporcao || args.voltar || args.referencias || args.como || args.listar) sair('Use --pedido sozinho (o pedido já diz o design system e as trocas).');
  let bruto;
  try { bruto = JSON.parse(readFileSync(args.pedido, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { sair(`Não li o pedido ${args.pedido}: ${e.message}`); }
  pedido = bruto && bruto.tipo === undefined && bruto.data && typeof bruto.data === 'object' ? bruto.data : bruto;
  if (!pedido || pedido.tipo !== 'troca') sair('O pedido não é do tipo "troca".');
  if (!NOME_VARIANTE.test(String(pedido.ds || ''))) sair(`Design system inválido no pedido: "${pedido.ds}".`);
  const trocas = pedido.trocas ?? [];
  if (!Array.isArray(trocas) || trocas.length > 30 || trocas.some((t) => typeof t !== 'string' || t.length > 120)) sair('As trocas do pedido têm de ser uma lista curta de textos CAMADA[.PAPEL]=ESTILO.');
  if (pedido.proporcao != null && (typeof pedido.proporcao !== 'string' || pedido.proporcao.length > 200)) sair('A proporção do pedido tem de ser um texto "TOKEN=PCT ...".');
  if (!trocas.length && !pedido.proporcao) sair('O pedido não muda nada.');
  args.ds = pedido.ds;
  if (trocas.length) args.troca = trocas;
  if (pedido.proporcao) args.proporcao = pedido.proporcao;
  if (pedido.como != null) { if (!NOME_VARIANTE.test(String(pedido.como)) || String(pedido.como).length > 40) sair(`Nome novo inválido no pedido: "${pedido.como}".`); args.como = String(pedido.como); }
  if (pedido.titulo != null) args.titulo = String(pedido.titulo).slice(0, 60);
}
if (!args.ds) sair('Diga qual design system: --ds NOME.');

let ds;
try { ds = carregarDs(args.ds); } catch (e) { sair(e.message); }
const arquivo = ds._arquivo;
const exemplo = ds._origem === 'exemplo';
delete ds._arquivo; delete ds._origem;
const nomeVar = (camada, v) => lerCamada(camada, v).nome;
// mesmo valor? (objeto de papéis comparado já na forma curta)
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const resumoProp = (pr) => (pr ? [...pr].sort((a, b) => b.pct - a.pct).map((p) => `${p.token} ${p.pct}`).join('/') : 'sem proporção');

if (args.listar) {
  console.log(`${ds.titulo} · v${ds.versao}${exemplo ? ' · exemplo do plugin (a troca faz o seu a partir dele: --como NOME)' : ''}`);
  for (const c of TROCAVEIS) {
    const atual = valorCamada(ds.camadas, c);
    if (papeisDe(c)) {
      const ef = valoresDosPapeis(c, atual);
      const usados = Object.values(ef).flatMap((v) => v.split('+'));
      console.log(`- ${c} (${NOME_TROCAVEL[c]}) · opções: ${variantesDe(c).map((v) => (usados.includes(v) ? `[${v}]` : v)).join(', ')}`);
      for (const [p, v] of Object.entries(ef)) console.log(`    ${c}.${p} (${nomePapel(c, p)}): ${v}`);
      continue;
    }
    const partes = atual.split('+');
    console.log(`- ${c} (${NOME_TROCAVEL[c]}): ${atual} · opções: ${variantesDe(c).map((v) => (partes.includes(v) ? `[${v}]` : v)).join(', ')}`);
  }
  console.log(`- proporção: ${resumoProp(ds.proporcao)}`);
  console.log(`Histórico: ${(ds.historico || []).map((h) => `v${h.versao} ${h.mudou}`).join(' | ')}`);
  process.exit(0);
}

// Só a pasta pessoal se grava: o plugin (exemplos) é apagado a cada atualização.
let destino = arquivo;
if (exemplo) {
  if (args.voltar !== undefined) sair(`${ds.titulo} é um exemplo do plugin: o --voltar vale para os seus design systems. Faça o seu a partir dele (--como NOME) e volte versões nele.`);
  if (!args.como) sair(`${ds.titulo} é um exemplo do plugin e não muda. Para trocar, faça o seu a partir dele: repita o comando com --como NOME (ex. --como ${ds.nome}-meu) e, se quiser, --titulo "Nome que aparece".`);
  // pedido da vitrine com o nome já usado: tenta NOME-2, NOME-3 ...
  if (pedido) for (let n = 2; n < 10 && problemasDoNome('ds', args.como).length; n++) args.como = `${String(pedido.como).slice(0, 36)}-${n}`;
  const p = problemasDoNome('ds', args.como);
  if (p.length) sair(p.join(' '));
  destino = join(DS_PESSOAL, args.como, 'ds.json');
} else {
  if (pedido) { delete args.como; delete args.titulo; } // pedido num design system seu: o nome novo não se usa
  if (pedido && pedido.versaoDe != null && Number(pedido.versaoDe) !== ds.versao) sair(`O pedido foi montado sobre a v${pedido.versaoDe} de ${ds.titulo}, mas a gravada agora é a v${ds.versao}. Reabra a vitrine (ela mostra a v${ds.versao}) e faça as trocas de novo.`);
  if (args.como) sair(`--como serve para fazer o seu a partir de um exemplo do plugin; ${ds.titulo} já é seu.`);
  if (!dentroDe(PESSOAL, arquivo)) sair(`Só se grava na sua pasta pessoal (${PESSOAL}); este ds.json está fora dela: ${arquivo}.`);
}
if (args.titulo && !args.como) sair('--titulo só vale junto com --como (o nome que aparece do seu design system novo).');

const historico = Array.isArray(ds.historico) ? ds.historico : [];
const camadasAntes = { ...ds.camadas };
const propAntes = ds.proporcao ?? null;
let novas = { ...ds.camadas };
let propNova = propAntes;
let mudou;

if (args.voltar !== undefined) {
  if (args.troca || args.proporcao || args.referencias) sair('Use --voltar sozinho, sem --troca, --proporcao nem --referencias.');
  if (!/^\d+$/.test(args.voltar)) sair(`--voltar precisa de um número de versão, como --voltar 1 (veio "${args.voltar}").`);
  const alvo = Number(args.voltar);
  if (ds.versao <= 1) sair(`${ds.titulo} está na v1: não há versão anterior para voltar.`);
  if (!Number.isInteger(alvo) || alvo < 1 || alvo >= ds.versao) sair(`--voltar precisa de uma versão anterior à atual (1 a ${ds.versao - 1}).`);
  if (!historico.some((h) => h.versao === alvo)) sair(`A v${alvo} não está no histórico.`);
  // Refaz a versão pedida desfazendo, da mais nova para a mais velha, as trocas (e as mudanças de proporção) gravadas depois dela.
  for (const h of [...historico].filter((x) => x.versao > alvo).sort((a, b) => b.versao - a.versao)) {
    if (!Array.isArray(h.trocas)) sair(`A v${h.versao} não guardou o que trocou: não dá para voltar além dela.`);
    for (const t of [...h.trocas].reverse()) {
      if (t.papel && !papeisDe(t.camada)?.includes(t.papel)) continue; // papel antigo (botoes.outros, até a 9B): não vale mais
      novas[t.camada] = t.papel ? comPapel(t.camada, novas[t.camada], t.papel, t.de) : t.de;
    }
    if (h.proporcao) propNova = h.proporcao.de;
  }
  mudou = args.mudou || `volta à v${alvo}`;
} else {
  if (!args.troca?.length && !args.proporcao && !args.referencias) sair('Diga o que mudar: --troca CAMADA=ESTILO (pode repetir), --proporcao "TOKEN=PCT ...", --referencias ARQ.json, --voltar N ou --listar.');
  for (const t of args.troca || []) {
    const m = String(t).match(/^([a-z]+)(?:\.([a-z]+))?=([a-z0-9-]+(?:\+[a-z0-9-]+)*)$/);
    if (!m) sair(`Troca inválida: "${t}". Use CAMADA=ESTILO (botoes=bloco), CAMADA.PAPEL=ESTILO (botoes.primario=bloco) ou A+B para mesclar (cartoes=vidro+ponta-redonda).`);
    const [, camada, papel, para] = m;
    const alvo = papel ? `${camada}.${papel}` : camada;
    if (args.troca.filter((x) => String(x).startsWith(`${alvo}=`)).length > 1) sair(`${alvo} aparece em mais de uma troca: escolha um estilo só (ou uma mescla A+B).`);
    if (papel && args.troca.some((x) => String(x).startsWith(`${camada}=`))) sair(`${camada} aparece inteira e por papel no mesmo pedido: troque a camada inteira ou os papéis, não os dois.`);
    if (!TROCAVEIS.includes(camada)) sair(`A camada "${camada}" não se troca por aqui. Trocáveis: ${TROCAVEIS.join(', ')}.`);
    if (para.includes('+') && !PECAS.includes(camada)) sair(`Só as peças mesclam estilos; ${camada} escolhe uma variante só.`);
    if (papel && !papeisDe(camada)) sair(`${camada} não tem papéis: use ${camada}=ESTILO.`);
    if (papel && papel !== 'todos' && !papeisDe(camada).includes(papel)) sair(`"${papel}" não é papel de ${camada}. Papéis: ${[...papeisDe(camada), 'todos'].join(', ')}.`);
    try { lerCamada(camada, para); } catch (e) { sair(e.message); }
    novas[camada] = papel ? comPapel(camada, novas[camada], papel, para) : para;
  }
  if (args.proporcao) propNova = proporcaoPedida(args.proporcao);
}

// Referências novas (lista JSON): cada uma passa pela mesma régua do ds.json; arquivo tem de existir na pasta pessoal; a que já está citada fica de fora.
function referenciasPedidas(caminho) {
  let lista;
  try { lista = JSON.parse(readFileSync(caminho, 'utf8').replace(/^﻿/, '')); } catch (e) { sair(`Não deu para ler ${caminho}: ${e.message}`); }
  if (!Array.isArray(lista) || !lista.length) sair(`${caminho} tem de ser uma lista com ao menos uma referência.`);
  const citadas = new Set((ds.referencias || []).map(chaveDaReferencia));
  const novas = [];
  lista.forEach((r, i) => {
    const erros = problemasDaReferencia(r);
    if (r?.tipo === 'arquivo' && !erros.length) { const p = join(PESSOAL, r.arquivo); if (!existsSync(p) || !statSync(p).isFile()) erros.push(`arquivo ${r.arquivo} não existe na sua pasta ${PESSOAL} (ou é uma pasta)`); }
    if (erros.length) sair(`Referência ${i + 1} de ${caminho}: ${erros.join('; ')}.`);
    const chaveRef = chaveDaReferencia(r);
    if (citadas.has(chaveRef) || novas.some((n) => chaveDaReferencia(n) === chaveRef)) { console.log(`Já citada, fica de fora: ${r.arquivo || r.url || String(r.ensina).trim()}`); return; }
    const { tipo, arquivo, url, peca, ensina } = r;
    novas.push({ tipo, ...(arquivo ? { arquivo } : {}), ...(url ? { url } : {}), ...(peca ? { peca } : {}), ensina: String(ensina).trim() });
  });
  return novas;
}

// "fundo=60 secundaria=30 primaria=10": o papel e o uso de um token que já estava na proporção ficam; token novo pede --papel.
function proporcaoPedida(texto) {
  const pares = String(texto).trim().split(/[\s,]+/).filter(Boolean);
  const mapa = (lista, nome) => Object.fromEntries((lista || []).map((x) => {
    const m = String(x).match(/^([a-z0-9-]+)=(.+)$/s);
    if (!m) sair(`--${nome} inválido: "${x}". Use --${nome} TOKEN="texto".`);
    return [m[1], m[2].trim()];
  }));
  const papeis = mapa(args.papel, 'papel');
  const usos = mapa(args.uso, 'uso');
  const nomesCores = lerTokens('cores', novas.cores).nomesCores || {};
  const lista = pares.map((par) => {
    const m = par.match(/^([a-z0-9-]+)=(\d+)$/);
    if (!m) sair(`Faixa inválida: "${par}". Use TOKEN=PORCENTAGEM inteira, por exemplo fundo=60.`);
    const [, token, pct] = m;
    const antes = (propAntes || []).find((p) => p.token === token);
    const papel = papeis[token] || antes?.papel || nomesCores[token];
    if (!papel) sair(`A faixa --${token} é nova: diga o papel dela com --papel ${token}="nome do papel" (ex. "cartões").`);
    const uso = usos[token] ?? antes?.uso;
    return { papel, token, pct: Number(pct), ...(uso ? { uso } : {}) };
  });
  for (const k of [...Object.keys(papeis), ...Object.keys(usos)]) if (!lista.some((p) => p.token === k)) sair(`--papel/--uso fala de --${k}, que não está na proporção pedida.`);
  if (lista.length < 2 || lista.length > 6) sair(`A proporção tem de ter de 2 a 6 faixas (veio ${lista.length}).`);
  return lista.sort((a, b) => b.pct - a.pct);
}

// O que mudou: camada inteira {camada, de, para}; peça com papéis que estava ou ficou dividida, um registro por papel
// que mudou {camada, papel, de, para} (de e para são o estilo daquele papel). O --voltar desfaz pelos dois jeitos.
const trocas = TROCAVEIS.flatMap((c) => {
  const de = valorCamada(camadasAntes, c); const para = valorCamada(novas, c);
  if (igual(de, para)) return [];
  if (!papeisDe(c) || (typeof de === 'string' && typeof para === 'string')) return [{ camada: c, de, para }];
  const a = valoresDosPapeis(c, de); const b = valoresDosPapeis(c, para);
  return papeisDe(c).filter((p) => a[p] !== b[p]).map((p) => ({ camada: c, papel: p, de: a[p], para: b[p] }));
});
// peça com papéis fica gravada na forma curta (tudo igual vira string)
for (const c of PECAS) if (papeisDe(c) && novas[c] && typeof novas[c] === 'object') novas[c] = valorCamada(novas, c);
const chave = (pr) => JSON.stringify((pr || []).map(({ papel, token, pct, uso }) => ({ papel, token, pct, uso })).sort((a, b) => a.token.localeCompare(b.token)));
const propMudou = chave(propNova) !== chave(propAntes);
const refsNovas = args.referencias ? referenciasPedidas(args.referencias) : [];
if (!trocas.length && !propMudou && !refsNovas.length) sair(args.voltar !== undefined
  ? `As versões depois da v${args.voltar} não mudaram camadas nem proporção (só acrescentaram referências, que o --voltar não tira): nada a voltar.`
  : 'Nada muda: o pedido já é o que está gravado.');

// Toda variante nova tem de existir (e ter nome válido, mesmo vinda do histórico) e a proporção de cor tem de caber na paleta.
try { for (const c of new Set(trocas.map((t) => t.camada))) lerCamada(c, valorCamada(novas, c)); } catch (e) { sair(e.message); }
const nomeDe = (c, v) => { try { return nomeVar(c, v); } catch { return v; } }; // o estilo de saída pode já ter saído da biblioteca
const erros = problemasDaProporcao(propNova ?? undefined, lerTokens('cores', valorCamada(novas, 'cores')).tokens);
if (erros.length) sair(`A proporção de cor não cabe na paleta "${valorCamada(novas, 'cores')}":\n- ${erros.join('\n- ')}`);

const nomeDeValor = (c, v) => (v && typeof v === 'object' ? nomeDoValor(c, v) : nomeDe(c, v));
const textos = trocas.map((t) => `${NOME_TROCAVEL[t.camada]}${t.papel ? ` · ${nomePapel(t.camada, t.papel)}` : ''}: ${nomeDeValor(t.camada, t.de)} → ${nomeDeValor(t.camada, t.para)}`);
if (propMudou) textos.push(`Proporção: ${resumoProp(propAntes)} → ${resumoProp(propNova)}`);
if (refsNovas.length) textos.push(`Referências: +${refsNovas.length}`);
const texto = textos.join('; ');
mudou ??= args.mudou || texto;
const data = args.data || new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) sair(`Data inválida: "${data}" (use AAAA-MM-DD).`);
let versao = exemplo ? 2 : (Number.isInteger(ds.versao) ? ds.versao : Math.max(0, ...historico.map((h) => h.versao || 0))) + 1;
if (args.versao !== undefined) {
  if (args.voltar !== undefined) sair('--versao não vale junto com --voltar.');
  if (!/^\d+$/.test(args.versao) || Number(args.versao) < versao) sair(`--versao tem de ser um número a partir de ${versao} (veio "${args.versao}").`);
  versao = Number(args.versao);
}
// Do exemplo: a v1 do seu é o exemplo como está (o histórico diz de onde veio) e a troca vira a v2.
const origemExemplo = exemplo ? { versao: 1, data, mudou: `feito a partir do exemplo ${ds.titulo} v${ds.versao}`, trocas: [], deExemplo: { nome: ds.nome, versao: ds.versao } } : null;

const registro = { versao, data, mudou, trocas, ...(pedido ? { pedido: String(pedido.nome || '').slice(0, 60) } : {}), ...(propMudou ? { proporcao: { de: propAntes, para: propNova } } : {}),
  ...(refsNovas.length ? { referencias: refsNovas.map((r) => r.arquivo || r.url || r.ensina.slice(0, 60)) } : {}) };
const novo = { ...ds, versao, camadas: novas, ...(propNova ? { proporcao: propNova } : {}),
  ...(refsNovas.length ? { referencias: [...(ds.referencias || []), ...refsNovas] } : {}), historico: exemplo ? [origemExemplo, registro] : [...historico, registro] };
if (!propNova) delete novo.proporcao;
if (exemplo) Object.assign(novo, { nome: args.como, titulo: args.titulo?.trim() || `${ds.titulo} (meu)` });
if (args.seco) {
  console.log(exemplo ? `(seco) ${ds.titulo} (exemplo) → o seu "${novo.nome}": v1 = cópia, v2 = ${texto}` : `(seco) ${ds.titulo} v${ds.versao} → v${versao}: ${texto}`);
  process.exit(0);
}
if (exemplo) { garantirPessoal(); mkdirSync(dirname(destino), { recursive: true }); }
writeFileSync(destino, `${JSON.stringify(novo, null, 2)}\n`);
console.log(exemplo
  ? `${novo.titulo} criado na sua pasta (${destino}): v1 = cópia do exemplo ${ds.titulo} v${ds.versao}; v2 = ${texto}. O exemplo continua igual.`
  : `${ds.titulo} v${ds.versao} → v${versao}: ${texto}. A v${ds.versao} continua no histórico (voltar: --voltar ${ds.versao}).`);
