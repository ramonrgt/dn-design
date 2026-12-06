#!/usr/bin/env node
// Sincroniza um design system gravado no banco da vitrine (documento dss/NOME, lido com ArtifactData e salvo em arquivo)
// com a pasta pessoal (ds.json), que continua sendo a fonte do plugin (montagem, exportação).
//
// Uso: node sincronizar.mjs ARQ.json [--seco]
//   ARQ.json = o documento dss/NOME: { nome, titulo, base, versao, camadas, proporcao, historico, versaoNaPasta, pendentes, atualizadoEm }
//   (também aceita o envelope do ArtifactData, { data: {...} }).
//
// Regras:
// - versao <= versaoNaPasta: nada a fazer.
// - o DS existe na pasta e a versão lá não é versaoNaPasta: conflito (não muda nada, código de saída 2).
// - não existe na pasta e base é um exemplo do plugin: cria "o seu" (nome) a partir dele.
// - estilo que ainda não existe na biblioteca (pendente da Internet) fica de fora daquela troca; o resto sincroniza.
// - a versão gravada na pasta é a mesma versao do banco.
// - cores trocadas à mão (Fatia 10B): o documento traz cores: { base, tokens: { token: '#RRGGBB' } } só com o que mudou.
//   Vira a paleta própria do design system em biblioteca/cores/NOME.json da pasta pessoal (base + trocadas + as variações
//   que acompanham a cor de origem; "aceitos" só dos pares que ninguém tocou), e camadas.cores passa a apontar para ela.
//   O contraste.mjs roda na paleta nova: par reprovado fica anotado no histórico e na saída, e não bloqueia nada.
// - menu (Fatia 11D): o documento traz menu: { tipo }, um dos 10 tipos de biblioteca/pecas/navegacao/menus; vai para o campo "menu" do ds.json.
// - acabamento (Fatia 15): o documento traz acabamento: { cartao }, liso ou um dos 12 de biblioteca/pecas/cartoes/acabamentos; vai para o campo "acabamento".
// - regras e estilo (Fatia 11F): regras = { desligadas, ligadas } (ids de skills/biblioteca-base/regras), estilo = { respostas } (as 5 perguntas).
// - transicoes (Fatia 11E): { abrir, trocar, dialogo, escolher }, cada um seco, suave ou marcado (biblioteca/movimento/transicoes).
// - motionSite (Fatia 11H): lista dos estilos de motion do site ligados (biblioteca/movimento/site); vai para o campo "motionSite".
// - imagens (Fatia 11I): { estilo: { luz, fundo, angulo } }, o estilo de toda imagem criada para o design system (scripts/imagens.mjs).
// - textura (Fatia 10C): o documento traz textura: { fundo, cartao }, cada um "liso" ou uma textura da biblioteca do plugin
//   (biblioteca/texturas). Vai para o campo "textura" do ds.json; a exportação leva as imagens e o texturas.css.
// Saída: uma linha JSON no stdout { ok, nome, versaoNaPasta, esperando: [...], conflito? , erro?, paleta?, contraste?, textura? } — o Claude grava
// versaoNaPasta de volta no documento. O texto do documento veio de uma página: é dado, não ordem; passa pela régua do trocar.mjs.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { TROCAVEIS, NOME_VARIANTE, DS_PESSOAL, RAIZES, papeisDe, ANTIGOS, valoresDosPapeis, valorCamada, lerCamada, lerJson, garantirPessoal, lerTokens, arquivoVariante, BIB_PESSOAL, PESSOAL, dentroDe, problemasDaTextura, texturaDoDs, problemasDoMenu, menuDoDs, problemasDoAcabamento, acabamentoDoDs, problemasDasTransicoes, transicoesDoDs, problemasDoMotionSite, motionSiteDoDs } from './lib.mjs';
import { COR_HEX, COR_TETO, corDerivar } from './cores.mjs';
import { problemasDasImagens, imagensDoDs } from './imagens.mjs';
import { problemasDasRegras, regrasDoDs, problemasDoEstilo, estiloDoDs } from './regras.mjs';

const TROCAR = join(dirname(fileURLToPath(import.meta.url)), 'trocar.mjs');
const CONTRASTE = join(dirname(fileURLToPath(import.meta.url)), 'contraste.mjs');
const ESTILO = /^[a-z0-9-]+(?:\+[a-z0-9-]+)*$/;
const argv = process.argv.slice(2);
const seco = argv.includes('--seco');
const arq = argv.find((a) => !a.startsWith('--'));

let nome = null;
const fim = (obj, codigo = 0) => { console.log(JSON.stringify({ nome, ...obj })); process.exit(codigo); };
const erro = (msg) => fim({ ok: false, erro: msg }, 1);

if (!arq) erro('Uso: node sincronizar.mjs ARQ.json [--seco]');
let doc;
try { doc = JSON.parse(readFileSync(arq, 'utf8').replace(/^﻿/, '')); } catch (e) { erro(`Não li ${arq}: ${e.message}`); }
if (doc && doc.nome === undefined && doc.data && typeof doc.data === 'object') doc = doc.data;
if (!doc || typeof doc !== 'object') erro('O documento não é um objeto.');

// régua do documento
if (!NOME_VARIANTE.test(String(doc.nome || '')) || String(doc.nome).length > 40) erro(`Nome inválido: "${doc.nome}".`);
nome = String(doc.nome);
if (doc.base != null && !NOME_VARIANTE.test(String(doc.base))) erro(`Base inválida: "${doc.base}".`);
if (!Number.isInteger(doc.versao) || doc.versao < 1) erro(`Versão inválida: "${doc.versao}".`);
if (doc.versaoNaPasta != null && !Number.isInteger(doc.versaoNaPasta)) erro(`versaoNaPasta inválida: "${doc.versaoNaPasta}".`);
if (!doc.camadas || typeof doc.camadas !== 'object' || Array.isArray(doc.camadas)) erro('O documento não tem camadas.');
const versao = doc.versao;
const titulo = String(doc.titulo || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 60);

// régua das cores trocadas à mão: a paleta de base existe, cada token existe nela, HEX estrito de 6 dígitos, teto de quantidade
let coresDoc = null; // { base, paleta, trocadas }
if (doc.cores != null) {
  const c = doc.cores;
  if (typeof c !== 'object' || Array.isArray(c)) erro('As cores do documento têm de ser { base, tokens }.');
  if (!NOME_VARIANTE.test(String(c.base || ''))) erro(`Paleta de base inválida: "${c.base}".`);
  if (!c.tokens || typeof c.tokens !== 'object' || Array.isArray(c.tokens)) erro('As cores trocadas têm de ser um objeto { token: "#RRGGBB" }.');
  const pares = Object.entries(c.tokens);
  if (pares.length > COR_TETO) erro(`Cores trocadas demais: ${pares.length} (o teto é ${COR_TETO}).`);
  let nomeBase = String(c.base); let paleta;
  try { paleta = lerTokens('cores', nomeBase); } catch (e) { erro(`A paleta de base "${nomeBase}" não existe na biblioteca.`); }
  let trocadas = {};
  // a base é a paleta própria de um design system: vale a paleta de onde ela saiu, com o que ela já trocava
  if (paleta.propriaDe) {
    if (!NOME_VARIANTE.test(String(paleta.base || ''))) erro(`A paleta "${nomeBase}" não diz de qual paleta saiu.`);
    trocadas = { ...(paleta.trocadas || {}) }; nomeBase = String(paleta.base);
    try { paleta = lerTokens('cores', nomeBase); } catch (e) { erro(`A paleta de base "${nomeBase}" não existe na biblioteca.`); }
  }
  if (!paleta.tokens || typeof paleta.tokens !== 'object') erro(`A paleta "${nomeBase}" não tem tokens.`);
  for (const [k, v] of pares) {
    if (!Object.hasOwn(paleta.tokens, k)) erro(`A paleta ${nomeBase} não tem a cor "${String(k).slice(0, 40)}".`);
    if (typeof v !== 'string' || !COR_HEX.test(v)) erro(`Cor inválida em ${k}: "${String(v).slice(0, 40)}" (use #RRGGBB, com os 6 dígitos).`);
    trocadas[k] = v.toUpperCase();
  }
  for (const k of Object.keys(trocadas)) if (!Object.hasOwn(paleta.tokens, k) || !COR_HEX.test(String(trocadas[k]))) delete trocadas[k];
  if (Object.keys(trocadas).length) coresDoc = { base: nomeBase, paleta, trocadas };
}
// régua da textura: só fundo e cartao, cada um "liso" ou uma textura que existe na biblioteca
if (doc.textura != null) { const e = problemasDaTextura(doc.textura); if (e.length) erro(`Textura inválida: ${e.join('; ')}.`); }
// régua do menu (Fatia 11D): { tipo } com um tipo da biblioteca
if (doc.menu != null) { const e = problemasDoMenu(doc.menu); if (e.length) erro(`Menu inválido: ${e.join('; ')}.`); }
// régua do acabamento (Fatia 15): { cartao } com liso ou um acabamento da biblioteca
if (doc.acabamento != null) { const e = problemasDoAcabamento(doc.acabamento); if (e.length) erro(`Acabamento inválido: ${e.join('; ')}.`); }
// régua das transições (Fatia 11E): só momentos e jeitos da biblioteca
if (doc.transicoes != null) { const e = problemasDasTransicoes(doc.transicoes); if (e.length) erro(`Transições inválidas: ${e.join('; ')}.`); }
// régua das regras e do estilo (Fatia 11F)
if (doc.regras != null) { const e = problemasDasRegras(doc.regras); if (e.length) erro(`Regras inválidas: ${e.join('; ')}.`); }
if (doc.estilo != null) { const e = problemasDoEstilo(doc.estilo); if (e.length) erro(`Estilo inválido: ${e.join('; ')}.`); }
// régua do motion do site (Fatia 11H): ids da biblioteca, sem repetir
if (doc.motionSite != null) { const e = problemasDoMotionSite(doc.motionSite); if (e.length) erro(`Motion do site inválido: ${e.join('; ')}.`); }
// régua do estilo das imagens (Fatia 11I)
if (doc.imagens != null) { const e = problemasDasImagens(doc.imagens); if (e.length) erro(`Imagens inválidas: ${e.join('; ')}.`); }
let naPasta = doc.versaoNaPasta ?? null;

if (naPasta != null && versao <= naPasta) fim({ ok: true, versaoNaPasta: naPasta, esperando: [], nada: true });

const arqPasta = join(DS_PESSOAL, nome, 'ds.json');
const existe = existsSync(arqPasta);
let atual; // o que está na pasta (ou o exemplo de onde "o seu" vai sair)
let exemplo = false;
if (existe) {
  try { atual = lerJson(arqPasta); } catch (e) { erro(`Não li ${arqPasta}: ${e.message}`); }
} else {
  const arqExemplo = doc.base ? join(RAIZES.find((r) => r.origem === 'exemplo').ds, String(doc.base), 'ds.json') : null;
  if (!arqExemplo || !existsSync(arqExemplo)) erro(`${nome} não existe na pasta pessoal${doc.base ? ` e "${doc.base}" não é um exemplo do plugin` : ''}.`);
  atual = lerJson(arqExemplo);
  exemplo = true;
  if (versao < 2) erro(`"O seu" feito de um exemplo começa na v2 (a v1 é a cópia do exemplo); o banco diz v${versao}.`);
}

// O que muda: camada a camada (e papel a papel nas peças com papéis); estilo que ainda não existe fica esperando.
const esperando = [];
const espera = (peca, papel, estilo, motivo) => { if (!esperando.some((e) => e.peca === peca && e.papel === papel && e.estilo === estilo)) esperando.push({ peca, papel, estilo, motivo }); };
const existeEstilo = (c, v) => { try { lerCamada(c, v); return true; } catch { return false; } };
const trocas = [];
for (const c of TROCAVEIS) {
  if (doc.camadas[c] == null) continue;
  if (c === 'cores' && coresDoc) continue; // com cores trocadas, quem manda é a paleta própria (logo abaixo)
  const bruto = doc.camadas[c];
  if (typeof bruto === 'object') {
    if (!papeisDe(c) || Array.isArray(bruto)) erro(`${c} não aceita estilo por papel.`);
    for (const [p, v] of Object.entries(bruto)) if (![...papeisDe(c), 'todos', ...(ANTIGOS[c] || [])].includes(p) || !ESTILO.test(String(v))) erro(`${c}.${p}="${v}" inválido.`);
  } else if (!ESTILO.test(String(bruto))) erro(`${c}="${bruto}" inválido.`);
  const de = valorCamada(atual.camadas, c);
  const para = valorCamada(doc.camadas, c);
  if (JSON.stringify(de) === JSON.stringify(para)) continue;
  if (papeisDe(c) && (typeof de === 'object' || typeof para === 'object')) {
    const a = valoresDosPapeis(c, de); const b = valoresDosPapeis(c, para);
    for (const p of papeisDe(c)) {
      if (a[p] === b[p]) continue;
      if (existeEstilo(c, b[p])) trocas.push(`${c}.${p}=${b[p]}`);
      else espera(c, p, b[p], 'o estilo ainda não está na biblioteca');
    }
  } else if (existeEstilo(c, para)) trocas.push(`${c}=${para}`);
  else espera(c, 'todos', para, 'o estilo ainda não está na biblioteca');
}
// pendentes da Internet que ainda não viraram estilo
for (const pe of Array.isArray(doc.pendentes) ? doc.pendentes : []) {
  if (!pe || !TROCAVEIS.includes(pe.peca) || !ESTILO.test(String(pe.estilo || ''))) continue;
  if (!existeEstilo(pe.peca, pe.estilo)) espera(pe.peca, String(pe.papel || 'todos').slice(0, 20), pe.estilo, 'sendo convertido da Internet');
}

// paleta própria: o arquivo leva o nome do design system; se esse nome já é de outra paleta (a de onde ele nasceu, por
// exemplo), vale NOME-2, NOME-3... O arquivo só é gravado mais abaixo, depois de saber que não há conflito.
let propria = null; // { id, arq, texto, antes, reprovados }
if (coresDoc) {
  let id = null;
  for (const cand of [nome, ...Array.from({ length: 8 }, (_, i) => `${nome}-${i + 2}`)]) {
    const a = arquivoVariante('cores', cand);
    if (!a) { id = cand; break; }
    let p = null; try { p = lerJson(a); } catch { /* arquivo ilegível: não é o nosso */ }
    if (p && p.propriaDe === nome && dentroDe(PESSOAL, a)) { id = cand; break; }
  }
  if (!id) erro(`Não achei um nome livre para a paleta própria de ${nome}.`);
  const { base, paleta, trocadas } = coresDoc;
  const { tokens, derivadas } = corDerivar(paleta.tokens, paleta.tema, trocadas);
  const mexidos = new Set([...Object.keys(trocadas), ...derivadas]);
  const aceitos = (Array.isArray(paleta.aceitos) ? paleta.aceitos : []).filter((x) => x && !String(x.par).split(' / ').some((t) => mexidos.has(t.trim())));
  const nomesCores = Object.fromEntries(Object.entries(paleta.nomesCores || {}).filter(([k]) => !mexidos.has(k)));
  const n = Object.keys(trocadas).length;
  const conteudo = { nome: `${titulo || nome} · cores próprias`, descricao: `${paleta.nome || base} com ${n} ${n === 1 ? 'cor trocada' : 'cores trocadas'} pela vitrine`,
    propriaDe: nome, base, trocadas, ...(Object.keys(nomesCores).length ? { nomesCores } : {}), tema: paleta.tema,
    ...(aceitos.length ? { aceitos } : {}), tokens };
  if (conteudo.tema === undefined) delete conteudo.tema;
  const arqPal = join(BIB_PESSOAL, 'cores', `${id}.json`);
  const texto = `${JSON.stringify(conteudo, null, 2)}\n`;
  const antes = existsSync(arqPal) ? readFileSync(arqPal, 'utf8') : null;
  // contraste da paleta nova, numa cópia temporária (nada na pasta pessoal ainda)
  const reprovados = [];
  const tmp = mkdtempSync(join(tmpdir(), 'dn-cores-'));
  try {
    const arqTmp = join(tmp, `${id}.json`); writeFileSync(arqTmp, texto);
    const r = spawnSync(process.execPath, [CONTRASTE, arqTmp], { encoding: 'utf8' });
    for (const l of String(r.stdout || '').split('\n')) { const m = l.match(/^\s+(\S+ \/ \S+)\s+([\d,]+) : 1\s+\(mín [\d,]+\)\s+REPROVA/); if (m) reprovados.push(`${m[1]} ${m[2]}`); }
    if (r.status !== 0 && r.status !== 1) reprovados.push('não deu para medir o contraste');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  propria = { id, arq: arqPal, texto, antes, reprovados, mudou: antes !== texto, trocadas };
  if (valorCamada(atual.camadas, 'cores') !== id) trocas.push(`cores=${id}`);
}

// proporção: só quando o banco traz uma e ela é diferente da que está na pasta
const chave = (pr) => JSON.stringify((pr || []).map(({ papel, token, pct, uso }) => ({ papel, token, pct, uso })).sort((x, y) => String(x.token).localeCompare(String(y.token))));
const prop = Array.isArray(doc.proporcao) && doc.proporcao.length && chave(doc.proporcao) !== chave(atual.proporcao) ? doc.proporcao : null;
if (prop && prop.some((f) => !f || !/^[a-z0-9-]+$/.test(String(f.token)) || !Number.isInteger(f.pct) || typeof f.papel !== 'string')) erro('Proporção inválida no documento.');
// textura: só quando o banco traz uma e ela é diferente da que está na pasta
const txDoc = doc.textura != null ? texturaDoDs({ textura: doc.textura }) : null;
const tex = txDoc && JSON.stringify(txDoc) !== JSON.stringify(texturaDoDs(atual)) ? txDoc : null;
// menu (Fatia 11D): igual à textura, só quando muda
const mnDoc = doc.menu != null ? menuDoDs({ menu: doc.menu }) : null;
const mnu = mnDoc && JSON.stringify(mnDoc) !== JSON.stringify(menuDoDs(atual)) ? mnDoc : null;
// acabamento dos cartões (Fatia 15): igual, só quando muda
const acDoc = doc.acabamento != null ? acabamentoDoDs({ acabamento: doc.acabamento }) : null;
const acn = acDoc && JSON.stringify(acDoc) !== JSON.stringify(acabamentoDoDs(atual)) ? acDoc : null;
// transições (Fatia 11E): igual, só quando mudam
const trDoc = doc.transicoes != null ? transicoesDoDs({ transicoes: doc.transicoes }) : null;
const trn = trDoc && JSON.stringify(trDoc) !== JSON.stringify(transicoesDoDs(atual)) ? trDoc : null;
// regras e estilo (Fatia 11F): igual, só quando mudam
const rgDoc = doc.regras != null ? regrasDoDs({ regras: doc.regras }) : null;
const rgn = rgDoc && JSON.stringify(rgDoc) !== JSON.stringify(regrasDoDs(atual)) ? rgDoc : null;
const esDoc = doc.estilo != null ? { respostas: estiloDoDs({ estilo: doc.estilo }).respostas } : null;
const esn = esDoc && JSON.stringify(esDoc) !== JSON.stringify(atual?.estilo ?? null) ? esDoc : null;
// motion do site (Fatia 11H): igual, só quando muda
const msDoc = doc.motionSite != null ? motionSiteDoDs({ motionSite: doc.motionSite }) : null;
const msn = msDoc && JSON.stringify(msDoc) !== JSON.stringify(motionSiteDoDs(atual)) ? msDoc : null;
// estilo das imagens (Fatia 11I): igual, só quando muda
const imDoc = doc.imagens != null ? imagensDoDs({ imagens: doc.imagens }) : null;
const imn = imDoc && JSON.stringify(imDoc) !== JSON.stringify(imagensDoDs(atual)) ? imDoc : null;

// dois "Usar" seguidos: a pasta já recebeu uma versão intermediária do banco, mas o versaoNaPasta não chegou a ser
// gravado de volta (a página mudou o documento no meio). Não é conflito: segue dela.
const ultimoDaPasta = (Array.isArray(atual?.historico) ? atual.historico : []).at(-1);
if (existe && atual.versao !== naPasta && atual.versao > (naPasta ?? 0) && atual.versao < versao && /^pela vitrine/.test(String(ultimoDaPasta?.mudou || ''))) naPasta = atual.versao;
// conflito: a pasta mudou por fora depois da última sincronização
if (existe && atual.versao !== naPasta) {
  if (atual.versao === versao && !trocas.length && !prop && !propria?.mudou && !tex && !mnu && !acn && !trn && !rgn && !esn && !msn && !imn) fim({ ok: true, versaoNaPasta: versao, esperando, jaEstava: true });
  fim({ ok: false, versaoNaPasta: naPasta, esperando, conflito: { banco: versao, pasta: atual.versao, esperada: naPasta } }, 2);
}
if (existe && atual.versao >= versao) fim({ ok: false, versaoNaPasta: naPasta, esperando, conflito: { banco: versao, pasta: atual.versao, esperada: naPasta } }, 2);

// texto do histórico: o que o banco anotou depois da última sincronização
const notas = (Array.isArray(doc.historico) ? doc.historico : [])
  .filter((h) => h && Number.isInteger(h.versao) && h.versao > (naPasta ?? 0) && h.versao <= versao && typeof h.mudou === 'string')
  .map((h) => h.mudou.trim()).filter(Boolean);
let mudou = notas.length ? `pela vitrine: ${notas.join('; ')}` : 'pela vitrine';
if (propria?.reprovados.length) mudou += ` (contraste baixo, mantido como escolhido: ${propria.reprovados.join('; ')})`;
if (esperando.length) mudou += ` (esperando: ${esperando.map((e) => `${e.peca}${e.papel !== 'todos' ? `.${e.papel}` : ''}=${e.estilo}`).join(', ')})`;
mudou = mudou.replace(/[\r\n]+/g, ' ').slice(0, 400);
const extra = { ...(propria ? { paleta: propria.id, contraste: propria.reprovados } : {}), ...(tex ? { textura: tex } : {}), ...(mnu ? { menu: mnu } : {}), ...(acn ? { acabamento: acn } : {}), ...(trn ? { transicoes: trn } : {}), ...(rgn ? { regras: rgn } : {}), ...(esn ? { estilo: esn } : {}), ...(msn ? { motionSite: msn } : {}), ...(imn ? { imagens: imn } : {}) };
// a paleta própria entra na pasta antes da troca (o trocar.mjs confere que ela existe); se a troca falhar, volta ao que era
const gravarPaleta = () => { if (!propria || seco || !propria.mudou) return; garantirPessoal(); mkdirSync(dirname(propria.arq), { recursive: true }); writeFileSync(propria.arq, propria.texto); };
const desfazerPaleta = () => { if (!propria || seco || !propria.mudou) return; if (propria.antes === null) rmSync(propria.arq, { force: true }); else writeFileSync(propria.arq, propria.antes); };

// --seco com paleta própria que ainda não existe: o trocar.mjs não a acharia; a troca de cores fica só no relato
const trocasArg = seco && propria && propria.antes === null ? trocas.filter((t) => t !== `cores=${propria.id}`) : trocas;
if (seco && propria) console.error(`(seco) paleta própria ${propria.id}: ${Object.entries(propria.trocadas).map(([k, v]) => `${k}=${v}`).join(' ')}`);
if (trocasArg.length || prop) {
  gravarPaleta();
  const args = [TROCAR, '--ds', exemplo ? String(doc.base) : nome, '--versao', String(versao), '--mudou', mudou];
  for (const t of trocasArg) args.push('--troca', t);
  if (prop) {
    args.push('--proporcao', prop.map((f) => `${f.token}=${f.pct}`).join(' '));
    for (const f of prop) {
      args.push('--papel', `${f.token}=${String(f.papel).slice(0, 60)}`);
      if (typeof f.uso === 'string' && f.uso.trim()) args.push('--uso', `${f.token}=${f.uso.slice(0, 200)}`);
    }
  }
  if (exemplo) { args.push('--como', nome); if (titulo) args.push('--titulo', titulo); }
  if (seco) args.push('--seco');
  try {
    const saida = execFileSync(process.execPath, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    if (saida.trim()) console.error(saida.trim());
  } catch (e) { desfazerPaleta(); erro(String(e.stderr || e.message).trim()); }
  // a textura entra no ds.json que o trocar.mjs acabou de gravar, na mesma versão
  if ((tex || mnu || acn || trn || rgn || esn || msn || imn) && !seco) {
    const gravado = lerJson(arqPasta); if (tex) gravado.textura = tex; if (mnu) gravado.menu = mnu; if (acn) gravado.acabamento = acn; if (trn) gravado.transicoes = trn; if (rgn) gravado.regras = rgn; if (esn) gravado.estilo = esn; if (msn) gravado.motionSite = msn; if (imn) gravado.imagens = imn;
    const ult = Array.isArray(gravado.historico) ? gravado.historico.at(-1) : null; if (ult && ult.versao === versao) { if (tex) ult.textura = tex; if (mnu) ult.menu = mnu; if (acn) ult.acabamento = acn; if (trn) ult.transicoes = trn; if (rgn) ult.regras = rgn; if (esn) ult.estilo = esn; if (msn) ult.motionSite = msn; if (imn) ult.imagens = imn; }
    writeFileSync(arqPasta, `${JSON.stringify(gravado, null, 2)}\n`);
  }
} else {
  // nada para trocar (tudo esperando, por exemplo): a versão anda do mesmo jeito, para a pasta seguir o banco
  const data = new Date().toISOString().slice(0, 10);
  const registro = { versao, data, mudou, trocas: [], ...(propria?.mudou ? { cores: { paleta: propria.id, trocadas: propria.trocadas } } : {}), ...(tex ? { textura: tex } : {}), ...(mnu ? { menu: mnu } : {}), ...(acn ? { acabamento: acn } : {}), ...(trn ? { transicoes: trn } : {}), ...(rgn ? { regras: rgn } : {}), ...(esn ? { estilo: esn } : {}), ...(msn ? { motionSite: msn } : {}), ...(imn ? { imagens: imn } : {}) };
  const novo = exemplo
    ? { ...atual, nome, titulo: titulo || `${atual.titulo} (meu)`, versao, historico: [{ versao: 1, data, mudou: `feito a partir do exemplo ${atual.titulo} v${atual.versao}`, trocas: [], deExemplo: { nome: atual.nome, versao: atual.versao } }, registro] }
    : { ...atual, versao, historico: [...(Array.isArray(atual.historico) ? atual.historico : []), registro] };
  if (tex) novo.textura = tex;
  if (mnu) novo.menu = mnu;
  if (acn) novo.acabamento = acn;
  if (trn) novo.transicoes = trn;
  if (rgn) novo.regras = rgn;
  if (esn) novo.estilo = esn;
  if (msn) novo.motionSite = msn;
  if (imn) novo.imagens = imn;
  if (seco) console.error(`(seco) ${nome} → v${versao}: ${mudou}`);
  else {
    gravarPaleta();
    if (exemplo) { garantirPessoal(); mkdirSync(dirname(arqPasta), { recursive: true }); }
    writeFileSync(arqPasta, `${JSON.stringify(novo, null, 2)}\n`);
  }
}
fim({ ok: true, versaoNaPasta: seco ? naPasta : versao, esperando, ...extra, ...(seco ? { seco: true } : {}) });
