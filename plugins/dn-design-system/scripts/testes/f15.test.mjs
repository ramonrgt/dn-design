// Fatia 15 · acabamentos de cartão: a biblioteca (só tokens, presa ao atributo), a régua do banco, a força que deixa o texto em AA,
// a exportação pelo levar.mjs (acabamento.css com a luz do tema e a força) e o sincronizar (acabamento vai para o ds.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lerAcabamentos, acabamentoDoDs, problemasDoAcabamento, listarVariantes, arquivoVariante, PASTA_ACABAMENTOS, listarVariantesPeca } from '../lib.mjs';
import { forcaDoAcabamento, cssDoAcabamento, cssDaForcaAcab, luzDoAcabamento } from '../base.mjs';
import { corLer, corSobre, corMistura, corRazao } from '../cores.mjs';
import { coletarKit } from '../kit.mjs';
import { montarSkill } from '../levar.mjs';

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
const A = lerAcabamentos();
const SALVIA = JSON.parse(readFileSync(join(SCRIPTS, '..', 'design-systems', 'salvia', 'ds.json'), 'utf8'));
const semComentario = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

test('biblioteca: 12 acabamentos em 4 grupos, um CSS por acabamento, só tokens e só sob data-acab-cartao', () => {
  assert.equal(A.acabamentos.length, 12);
  assert.deepEqual(A.grupos.map((g) => g.id), ['luz', 'transparencia', 'material', 'cor']);
  for (const g of A.grupos) assert.ok(A.acabamentos.some((a) => a.grupo === g.id), `grupo ${g.id} vazio`);
  const arquivos = readdirSync(PASTA_ACABAMENTOS).filter((f) => f.endsWith('.css')).map((f) => f.slice(0, -4)).sort();
  assert.deepEqual(arquivos, ['comum', ...A.acabamentos.map((a) => a.id)].sort());
  for (const css of [A.comum, ...A.acabamentos.map((a) => a.css)]) {
    const c = semComentario(css);
    // cor fixa nenhuma (o hook barra white e black; o ruído em data-URI não tem cor)
    assert.doesNotMatch(c.replace(/url\("data:[^"]*"\)/g, ''), /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch)\(|\b(white|black)\b/i);
    // toda regra presa ao atributo (fora @property e os blocos @media/@supports, que só abrem)
    for (const sel of c.match(/[^{}]+(?=\{)/g).map((s) => s.trim()).filter((s) => s && !s.startsWith('@'))) assert.match(sel, /\[data-acab-cartao/, `regra solta: ${sel}`);
  }
  // a pasta acabamentos/ não vira estilo de cartão
  assert.ok(!listarVariantesPeca('cartoes').includes('acabamentos'));
});

test('régua do banco e o que vale para o design system', () => {
  assert.deepEqual(acabamentoDoDs({}), { cartao: 'liso' });
  assert.deepEqual(acabamentoDoDs({ acabamento: { cartao: 'metal' } }), { cartao: 'metal' });
  assert.deepEqual(acabamentoDoDs({ acabamento: { cartao: 'ouro' } }), { cartao: 'liso' });
  assert.deepEqual(problemasDoAcabamento({ cartao: 'liso' }), []);
  assert.deepEqual(problemasDoAcabamento({ cartao: 'vidro-fosco' }), []);
  assert.equal(problemasDoAcabamento({ cartao: 'ouro' }).length, 1);
  assert.equal(problemasDoAcabamento({ cartao: 'metal', botao: 'metal' }).length, 1);
  assert.equal(problemasDoAcabamento(['metal']).length, 1);
});

test('força: em toda paleta, o texto de cada papel fica em AA (ou não piora o que já estava abaixo) com cada acabamento', () => {
  const PAP = { s: ['superficie', ['texto', 'texto-2', 'texto-3'], 'primaria'], b: ['secundaria', ['sobre-secundaria'], 'luz'], d: ['primaria', ['sobre-primaria'], 'luz'] };
  for (const id of listarVariantes('cores')) {
    const pal = JSON.parse(readFileSync(arquivoVariante('cores', id), 'utf8')); const tk = pal.tokens; const escuro = pal.tema === 'escuro';
    const f = corLer(tk.fundo); const cor = (k) => corSobre(corLer(tk[k]), f);
    const luz = cor(escuro ? 'texto' : 'superficie'); const sombra = cor(escuro ? 'fundo' : 'texto');
    for (const ac of A.acabamentos) {
      const k = forcaDoAcabamento(ac, tk, pal.tema);
      for (const [p, [alvo, textos, cn]] of Object.entries(PAP)) {
        assert.ok(k[p] >= 0 && k[p] <= 1);
        const B = cor(alvo); const nom = { luz, sombra, cor: cn === 'luz' ? luz : cor(cn) };
        for (const h of ac.sobTexto || []) for (const atras of h.transparencia ? ['fundo', 'primaria', 'secundaria'] : [null]) {
          let x = atras ? corMistura(cor(atras), B, 1 - h.transparencia * k[p]) : B;
          for (const [c, q] of h.camadas || []) x = corMistura(x, nom[c] || cor(c), q * k[p]);
          for (const t of textos.map((n) => (ac.reforcaTexto || {})[n] || n)) assert.ok(corRazao(cor(t), x) >= Math.min(4.5, corRazao(cor(t), B)) - 1e-9, `${id} · ${ac.id} · ${p}: ${t}`);
        }
      }
    }
  }
  // borda em gradiente e relevo não tocam no texto: força cheia
  const pal = JSON.parse(readFileSync(arquivoVariante('cores', 'estudio'), 'utf8'));
  for (const id of ['borda-gradiente', 'relevo']) assert.deepEqual(forcaDoAcabamento(A.acabamentos.find((a) => a.id === id), pal.tokens, pal.tema), { s: 1, b: 1, d: 1 });
});

test('CSS para o projeto: luz do tema, parte comum, o do acabamento e a força; liso não dá nada', () => {
  const pal = JSON.parse(readFileSync(arquivoVariante('cores', 'estudio'), 'utf8'));
  const css = cssDoAcabamento('vidro', A, 'escuro', pal.tokens);
  assert.match(css, /:root\{--acab-luz-tema:var\(--texto\);--acab-sombra-tema:var\(--fundo\)\}/);
  assert.match(css, /\[data-acab-cartao="vidro"\] \.cartao\{/);
  assert.match(css, /\[data-acab-cartao="vidro"\]\{--acab-k-s:[\d.]+;--acab-k-b:[\d.]+;--acab-k-d:[\d.]+\}/);
  assert.ok(css.includes(A.comum.trim()));
  assert.equal(cssDoAcabamento('liso', A, 'claro', pal.tokens), '');
  assert.equal(luzDoAcabamento('claro'), '--acab-luz-tema:var(--superficie);--acab-sombra-tema:var(--texto)');
  assert.equal(cssDaForcaAcab(A.acabamentos, pal.tokens, pal.tema).trim().split('\n').length, 12);
});

test('exportar (levar.mjs): o acabamento vai em acabamento.css com a seção na SKILL.md; liso ou sem Cartões, nada', () => {
  const kit = coletarKit(); const ds = { ...SALVIA, _origem: 'exemplo' };
  let r = montarSkill({ ...ds, acabamento: { cartao: 'metal' } }, kit, { hoje: '2026-12-05' });
  const css = r.arquivos['acabamento.css'];
  assert.ok(css && css.includes('[data-acab-cartao="metal"] .cartao{'));
  assert.match(css, /--acab-k-s:/);
  const md = r.arquivos['SKILL.md'];
  assert.match(md, /## Acabamento dos cartões\n- \*\*Metal\*\*/);
  assert.match(md, /data-acab-cartao="metal"/);
  assert.match(md, /acabamento\.css"> <!-- com <body data-acab-cartao="metal"> -->/);
  r = montarSkill(ds, kit, { hoje: '2026-12-05' });
  assert.equal(r.arquivos['acabamento.css'], undefined); assert.doesNotMatch(r.arquivos['SKILL.md'], /Acabamento dos cartões/);
  r = montarSkill({ ...ds, acabamento: { cartao: 'metal' } }, kit, { hoje: '2026-12-05', camadas: 'botoes' });
  assert.equal(r.arquivos['acabamento.css'], undefined);
});

function sincronizar(p, doc) {
  const arq = join(p, `doc-${Math.random().toString(36).slice(2)}.json`); writeFileSync(arq, JSON.stringify(doc));
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'sincronizar.mjs'), arq], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: p } });
  const l = (r.stdout || '').trim().split('\n'); return { codigo: r.status, saida: JSON.parse(l[l.length - 1]), erro: r.stderr };
}
const docAcab = (acabamento, extra = {}) => ({ nome: 'teste-1', titulo: 'Teste 1', base: null, versao: 2, versaoNaPasta: 1, camadas: { ...SALVIA.camadas }, proporcao: SALVIA.proporcao,
  acabamento, historico: [{ versao: 2, data: '2026-12-05', mudou: 'Acabamento dos cartões → Metal' }], pendentes: [], ...extra });

test('sincronizar: o acabamento vai para o ds.json na versão do banco; adulterado recusa e nada é gravado', () => {
  const p = mkdtempSync(join(tmpdir(), 'dn-f15-'));
  const arq = join(p, 'design-systems', 'teste-1', 'ds.json'); mkdirSync(dirname(arq), { recursive: true });
  writeFileSync(arq, JSON.stringify({ ...SALVIA, nome: 'teste-1', titulo: 'Teste 1', versao: 1, historico: [{ versao: 1, data: '2026-12-01', mudou: 'criação' }] }, null, 2));
  let r = sincronizar(p, docAcab({ cartao: 'metal' }));
  assert.equal(r.codigo, 0, r.erro); assert.deepEqual(r.saida.acabamento, { cartao: 'metal' });
  let ds = JSON.parse(readFileSync(arq, 'utf8'));
  assert.equal(ds.versao, 2); assert.deepEqual(ds.acabamento, { cartao: 'metal' }); assert.deepEqual(ds.historico.at(-1).acabamento, { cartao: 'metal' });
  // junto com uma troca de estilo de cartão (quem grava é o trocar.mjs; o acabamento entra no mesmo ds.json)
  r = sincronizar(p, docAcab({ cartao: 'vidro' }, { versao: 3, versaoNaPasta: 2, camadas: { ...SALVIA.camadas, cartoes: 'cheio' } }));
  assert.equal(r.codigo, 0, r.erro); ds = JSON.parse(readFileSync(arq, 'utf8'));
  assert.equal(ds.versao, 3); assert.equal(ds.camadas.cartoes, 'cheio'); assert.deepEqual(ds.acabamento, { cartao: 'vidro' });
  // adulterado
  r = sincronizar(p, docAcab({ cartao: 'ouro' }, { versao: 4, versaoNaPasta: 3 }));
  assert.notEqual(r.codigo, 0); assert.match(r.erro + JSON.stringify(r.saida), /Acabamento inválido/);
  assert.equal(JSON.parse(readFileSync(arq, 'utf8')).versao, 3);
  rmSync(p, { recursive: true, force: true });
});
