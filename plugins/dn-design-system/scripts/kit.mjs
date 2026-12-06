// Fatia 14 · o kit da montagem (levar.mjs): tudo o que a skill e o plugin de um design system podem levar, lido do disco
// com as mesmas funções da lib.mjs. O /ds-exportar coleta e monta na hora; o montar.mjs embute o kit inteiro na vitrine,
// para a página montar o plugin de qualquer design system, com as escolhas feitas nela, sem chamar o Claude.
// Arquivo binário vai em base64 ({ b64 }); o resto é texto ou JSON.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { RAIZ, BIB, BIB_PESSOAL, RAIZES, PECAS, NOME_VARIANTE, PASTA_TOKENS, lerJson, lerUmEstilo, listarPacotes, lerIcones,
  lerTexturas, lerMenus, PASTA_MENUS, lerAcabamentos, lerTransicoes, lerMotionSite, PASTA_MOTION_SITE, listarDs } from './lib.mjs';
import { lerRegras } from './regras.mjs';
import { gostoDaPasta } from './gosto.mjs';

const b64 = (arq) => readFileSync(arq).toString('base64');
const texto = (arq) => (existsSync(arq) ? readFileSync(arq, 'utf8') : null);
const nomesEm = (pasta, ext) => (existsSync(pasta) ? readdirSync(pasta).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).filter((n) => NOME_VARIANTE.test(n)) : []);

export function coletarKit() {
  const kit = { tokens: {}, pecas: {}, icones: {}, fontes: {}, licencasOrigem: {}, gostos: {} };
  // variantes de tokens, por raiz (o exemplo do plugin lê só a do plugin)
  for (const [camada, pasta] of Object.entries(PASTA_TOKENS)) {
    kit.tokens[camada] = {};
    for (const r of RAIZES) for (const n of nomesEm(join(r.bib, pasta), '.json')) {
      try { (kit.tokens[camada][n] ||= {})[r.origem] = lerJson(join(r.bib, pasta, `${n}.json`)); } catch { /* json quebrado: a montagem diz que não tem */ }
    }
  }
  // peças: a base e o exemplo do plugin, e cada estilo como a lib lê (com a ficha e o nome); estilo com problema guarda o erro
  for (const p of PECAS) {
    const estilos = {};
    for (const r of RAIZES) for (const n of nomesEm(join(r.bib, 'pecas', p), '.css')) {
      if (n === 'base') continue;
      const so = r.origem === 'exemplo' ? 'exemplo' : undefined;
      try { (estilos[n] ||= {})[r.origem] = lerUmEstilo(p, n, so); } catch (e) { (estilos[n] ||= {})[r.origem] = { erro: e.message }; }
    }
    const ex = join(BIB, 'pecas', p, 'exemplo.html');
    kit.pecas[p] = { base: readFileSync(join(BIB, 'pecas', p, 'base.css'), 'utf8'), exemplo: existsSync(ex) ? readFileSync(ex, 'utf8').trim() : '', estilos };
  }
  // pacotes de ícones já resolvidos (o pacote trazido leva os nomes que faltam do Lucide); a licença vai junto
  for (const n of listarPacotes()) {
    let c; try { c = lerIcones(n); } catch { continue; }
    const origem = existsSync(join(BIB, 'icones', n, 'lista.json')) ? 'exemplo' : 'pessoal';
    const { pasta, pastaLucide, ...resto } = c;
    kit.icones[n] = { ...resto, origem, icones: c.icones.map(({ nome, svg, miolo, vb, de }) => ({ nome, svg, miolo, vb, de })),
      licencaTxt: texto(join(pasta, 'LICENSE.txt')), licencaLucideTxt: pastaLucide ? texto(join(pastaLucide, 'LICENSE.txt')) : null };
  }
  // fontes em arquivo da pasta pessoal
  const pastaFontes = join(BIB_PESSOAL, 'fontes');
  for (const id of existsSync(pastaFontes) ? readdirSync(pastaFontes).filter((d) => NOME_VARIANTE.test(d)) : []) {
    const pasta = join(pastaFontes, id);
    if (!existsSync(join(pasta, 'fonte.json'))) continue;
    let f; try { f = lerJson(join(pasta, 'fonte.json')); } catch { continue; }
    const arquivos = (f.arquivos || []).filter((a) => /^[a-z0-9-]+\.woff2$/.test(String(a.arquivo)) && existsSync(join(pasta, a.arquivo)))
      .map((a) => ({ peso: Number(a.peso) || 400, estilo: a.estilo === 'italic' ? 'italic' : 'normal', arquivo: a.arquivo, b64: b64(join(pasta, a.arquivo)) }));
    kit.fontes[id] = { id, familia: String(f.familia || id).replace(/["\\<>]/g, ''), licenca: f.licenca, licencaTxt: texto(join(pasta, 'LICENSE.txt')), arquivos };
  }
  kit.texturas = lerTexturas().map(({ caminho, ...t }) => ({ ...t, b64: b64(caminho) }));
  kit.menus = { def: lerMenus(), arquivos: Object.fromEntries(['menus.css', 'menus.js', 'exemplo.html'].map((a) => [a, readFileSync(join(PASTA_MENUS, a), 'utf8')])) };
  kit.acabamentos = lerAcabamentos();
  kit.transicoes = lerTransicoes();
  kit.motionSite = { def: lerMotionSite(), arquivos: Object.fromEntries(['site.css', 'site.js'].map((a) => [a, readFileSync(join(PASTA_MOTION_SITE, a), 'utf8')])) };
  // regras: a lista, os arquivos .md e a SKILL.md da biblioteca-base (as regras-mestras)
  const skillBase = join(RAIZ, 'skills', 'biblioteca-base');
  const pastaRegras = join(skillBase, 'regras');
  kit.regras = { lista: existsSync(pastaRegras) ? lerRegras(pastaRegras) : [], mdBase: texto(join(skillBase, 'SKILL.md')) || '',
    arquivos: existsSync(pastaRegras) ? Object.fromEntries(readdirSync(pastaRegras).filter((f) => f.endsWith('.md')).map((f) => [f, readFileSync(join(pastaRegras, f), 'utf8')])) : {} };
  // licença e crédito de estilo trazido da internet (Fatia 8B)
  const origens = join(BIB_PESSOAL, 'origens');
  for (const p of existsSync(origens) ? readdirSync(origens) : []) for (const id of existsSync(join(origens, p)) ? readdirSync(join(origens, p)) : []) {
    const lic = texto(join(origens, p, id, 'LICENSE.txt'));
    if (lic != null) kit.licencasOrigem[`${p}/${id}`] = lic;
  }
  // o gosto de cada design system (gosto.md ao lado do ds.json)
  for (const r of RAIZES) for (const n of listarDs(r.origem)) {
    const g = gostoDaPasta(join(r.ds, n, 'ds.json'));
    if (g) kit.gostos[`${r.origem}/${n}`] = g;
  }
  // as 61 animações do Estúdio (só se a biblioteca tiver o animacoes.js)
  const pastaVideo = join(BIB, 'movimento', 'video');
  kit.video = existsSync(join(pastaVideo, 'animacoes.js'))
    ? Object.fromEntries(['animacoes.js', 'catalogo.md', 'LEIA-ME.md'].filter((f) => existsSync(join(pastaVideo, f))).map((f) => [f, readFileSync(join(pastaVideo, f), 'utf8')])) : null;
  kit.medirTela = readFileSync(join(RAIZ, 'scripts', 'medir-tela.mjs'), 'utf8');
  // os agentes que vão com o design system: o revisor (o mesmo do plugin) e os dois de modelos/agentes
  kit.agentes = {
    'revisor-de-design': readFileSync(join(RAIZ, 'agents', 'revisor-de-design.md'), 'utf8'),
    'construtor-de-tela': readFileSync(join(RAIZ, 'modelos', 'agentes', 'construtor-de-tela.md'), 'utf8'),
    'motion-da-tela': readFileSync(join(RAIZ, 'modelos', 'agentes', 'motion-da-tela.md'), 'utf8'),
  };
  return kit;
}

// O código da montagem para a página: os módulos puros, na ordem em que um usa o outro, sem import/export, dentro de
// uma função (nada vaza para a página). Devolve o texto de uma expressão que vale { montarPlugin, zipar, nomeDoZip, ... }.
export const MODULOS_LEVAR = ['papeis.mjs', 'cores.mjs', 'base.mjs', 'regras-base.mjs', 'imagens.mjs', 'levar.mjs'];
export function codigoLevar() {
  const corpo = MODULOS_LEVAR.map((m) => {
    const t = readFileSync(join(RAIZ, 'scripts', m), 'utf8')
      .replace(/^import\s[\s\S]*?from\s*['"][^'"]+['"];?[ \t]*\r?$/gm, '')
      .replace(/^export\s*(\*|\{[^}]*\})(\s*from\s*['"][^'"]+['"])?;?[ \t]*\r?$/gm, '')
      .replace(/^export (?=(const|let|function|async function|class) )/gm, '');
    if (/^\s*(import|export)\s/m.test(t)) throw new Error(`Sobrou import/export em ${m}: o montar.mjs não sabe embutir.`);
    return `// ---- ${m} ----\n${t}`;
  }).join('\n');
  return `(() => {\n${corpo}\nreturn { montarPlugin, montarSkill, zipar, nomeDoZip, AGENTES, planoDasCamadas, dsDaVitrine, cssDaForcaAcab };\n})()`;
}
