#!/usr/bin/env node
// Mede, no navegador, todos os estilos do plugin (e os da pasta pessoal) em todos os papéis (Fatia 8A).
// Para cada peça com papéis, cada estilo e cada papel, abre três páginas com os exemplos de todas as peças:
//   A = o estilo inteiro, B = só a base, C = o estilo só naquele papel.
// Em C, todo elemento do papel tem de ficar igual a A, e todo elemento dos outros papéis igual a B
// (estilo calculado completo, com ::before e ::after). Assim a base continua por baixo, o estilo não vaza
// para outro papel e as variações (bloco, destaque, perigo) mantêm a cor. Mede em 1440 e 375 px.
// Uso: node scripts/testes/medir-papeis.mjs PASTA_COM_PLAYWRIGHT [--ds salvia]
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PECAS, BIB, PAPEIS, papeisDe, listarVariantesPeca, lerPeca, lerTokens, cssDeTokens, carregarDs, valorCamada } from '../lib.mjs';

const pasta = process.argv[2];
if (!pasta) { console.error('Uso: node medir-papeis.mjs PASTA_COM_PLAYWRIGHT [--ds NOME]'); process.exit(1); }
const { chromium } = createRequire(join(resolve(pasta), 'x.js'))('playwright');
const iDs = process.argv.indexOf('--ds');
const ds = carregarDs(iDs > 0 ? process.argv[iDs + 1] : 'salvia');

let tokens = '';
for (const c of ['cores', 'tipografia', 'medidas', 'forma', 'movimento']) tokens += cssDeTokens(lerTokens(c, valorCamada(ds.camadas, c)).tokens);
const exemplos = PECAS.map((p) => { const a = join(BIB, 'pecas', p, 'exemplo.html'); return existsSync(a) ? `<section data-peca="${p}">${readFileSync(a, 'utf8')}</section>` : ''; }).join('\n');
// estados parados que a vitrine usa (is-hover, is-foco...) para medir também passar o mouse, foco e desativado
const estados = '<section>' + ['primario', 'secundario', 'contorno', 'fantasma', 'perigo', 'icone'].map((t) => ['', 'is-hover', 'is-foco', 'is-press'].map((c) => `<button class="btn btn--${t} ${c}">X</button>`).join('') + `<button class="btn btn--${t}" disabled>X</button>`).join('')
  + '<div class="cartao cartao--destaque"><button class="btn btn--primario">X</button><button class="btn btn--secundario is-hover">X</button></div><div class="cartao cartao--bloco"><span class="tag">X</span></div>'
  + '<div class="busca"><div class="entrada is-foco"><input value="x"></div></div><div class="campo"><label>X</label><div class="entrada is-erro"><input></div></div></section>';

const pagina = (pecas) => `<!doctype html><html><head><meta charset="utf-8"><style>${tokens}\n${PECAS.map((p) => pecas[p] || lerPeca(p, 'base').css).join('\n')}</style></head><body>${exemplos}${estados}</body></html>`;

// No navegador: estilo calculado de cada elemento (e dos pseudos) e o papel de cada um na peça medida.
function ler([peca, def]) {
  // tamanho usado de caixa depende dos filhos (um botão mais alto estica a seção): fica fora; o resto é o estilo
  const TAMANHO = new Set(['width', 'height', 'inline-size', 'block-size', 'transform-origin', 'perspective-origin']);
  const props = (cs) => { const o = []; for (let i = 0; i < cs.length; i++) { const k = cs[i]; if (k.startsWith('transition') || k.startsWith('animation') || TAMANHO.has(k)) continue; o.push(`${k}:${cs.getPropertyValue(k)}`); } return o.join(';'); };
  const papelDe = (el) => {
    if (def.modo === 'modificador') {
      const anc = (e) => [...e.classList].some((c) => new RegExp(def.ancora).test(c));
      let a = el; while (a && a.nodeType === 1 && !anc(a)) a = a.parentElement;
      if (!a || a.nodeType !== 1) return def.resto;
      return Object.entries(def.papeis).find(([, p]) => a.matches(p.cond))?.[0] || def.resto;
    }
    for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
      const achou = Object.entries(def.papeis).find(([, p]) => [...a.classList].some((c) => new RegExp(p.classes).test(c)));
      if (achou) return achou[0];
    }
    return def.resto;
  };
  return [...document.body.querySelectorAll('*')].map((el, i) => ({ i, papel: papelDe(el), tag: `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`,
    s: [props(getComputedStyle(el)), props(getComputedStyle(el, '::before')), props(getComputedStyle(el, '::after'))].join('|') }));
}

const navegador = await chromium.launch();
const falhas = []; let medidas = 0;
for (const largura of [1440, 375]) {
  const pg = await navegador.newPage({ viewport: { width: largura, height: 900 } });
  // animações paradas: o giro do carregando e a entrada do recado mudavam a medida conforme o instante (diferença falsa)
  const medir = async (pecas) => { await pg.setContent(pagina(pecas)); await pg.addStyleTag({ content: '*,*::before,*::after{animation-play-state:paused!important;animation-delay:0s!important;animation-duration:0s!important;transition:none!important}' }); return pg.evaluate(ler, [peca, defJs]); };
  var peca, defJs; // eslint-disable-line no-var
  for (peca of PECAS.filter((p) => papeisDe(p))) {
    const def = PAPEIS[peca];
    defJs = { modo: def.modo, resto: def.resto, ancora: def.ancora?.source, papeis: Object.fromEntries(Object.entries(def.papeis).map(([k, p]) => [k, { cond: p.cond, classes: p.classes.source }])) };
    const B = await medir({});
    for (const estilo of listarVariantesPeca(peca).filter((e) => e !== 'base')) {
      const A = await medir({ [peca]: lerPeca(peca, estilo).css });
      for (const papel of papeisDe(peca)) {
        const C = await medir({ [peca]: lerPeca(peca, { [papel]: estilo }).css });
        medidas++;
        for (const el of C) {
          const esperado = el.papel === papel ? A[el.i].s : B[el.i].s;
          if (el.s !== esperado) falhas.push(`${largura}px · ${peca}.${papel}=${estilo} · <${el.tag}> (papel ${el.papel}) ficou diferente ${el.papel === papel ? 'do estilo inteiro' : 'da base'}`);
        }
        // o estilo tem de mudar alguma coisa no papel dele (senão o papel não tem como usar o estilo)
        if (!C.some((el, k) => el.papel === papel && el.s !== B[k].s) && A.some((el, k) => el.papel === papel && el.s !== B[k].s)) falhas.push(`${largura}px · ${peca}.${papel}=${estilo}: o estilo não chegou ao papel`);
      }
    }
  }
  await pg.close();
}
await navegador.close();
if (falhas.length) { console.error(`${falhas.length} diferenças em ${medidas} medidas:\n- ${[...new Set(falhas)].slice(0, 40).join('\n- ')}`); process.exit(1); }
console.log(`OK: ${medidas} medidas (peça × estilo × papel × 1440/375), com as cores de ${ds.titulo}. Cada papel igual ao estilo inteiro; os outros papéis iguais à base.`);
