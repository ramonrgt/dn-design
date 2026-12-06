// Testes sem internet dos ícones e das fontes (Fatia 8C). Rode: node --test scripts/testes/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { corpoSeguro, pacotesLivres, fontesLivres, sufixoDoPacote, ligarNomes, lerPedido, SINONIMOS_ICONES, lerSvg, ligarArquivos, kebab, jeitoDoSvg, pacotesParecidos, pacoteDaPasta, umTom } from '../recursos.mjs';
import { cssFontFace } from '../lib.mjs';

test('corpoSeguro recusa script, evento e link para fora, e troca o preto pela cor do texto', () => {
  assert.equal(corpoSeguro('<script>x</script>'), null);
  assert.equal(corpoSeguro('<path onclick="x" d="M0 0"/>'), null);
  assert.equal(corpoSeguro('<image href="https://a.b/c.png"/>'), null);
  assert.equal(corpoSeguro('<path style="fill:url(https://a.b)"/>'), null);
  assert.equal(corpoSeguro(''), null);
  assert.equal(corpoSeguro('<animate/onbegin=alert(1) attributeName=x dur=1s/>'), null);
  assert.equal(corpoSeguro('<path d="M0"onclick="alert(1)"/>'), null);
  assert.equal(corpoSeguro('<x:script xmlns:x="http://www.w3.org/2000/svg">a</x:script>'), null);
  assert.equal(corpoSeguro('<path d="M0" fill="&#x75;rl(x)"/>'), null);
  assert.equal(corpoSeguro('<g><path d="M1 2" stroke-width="2"/><circle cx="1" cy="1" r="1"/></g>'), '<g><path d="M1 2" stroke-width="2"/><circle cx="1" cy="1" r="1"/></g>');
  assert.equal(corpoSeguro('<path fill="#000" d="M0 0h24"/>'), '<path fill="currentColor" d="M0 0h24"/>');
  assert.equal(corpoSeguro('<path fill="url(#g)" d="M0"/>'), '<path fill="url(#g)" d="M0"/>');
});

test('pacotesLivres fica só com licença livre, monocromático, de interface e com 50 ícones ou mais', () => {
  const c = { license: { spdx: 'MIT' }, category: 'UI 24px', total: 100 };
  const lista = pacotesLivres({ ok: c, cor: { ...c, palette: true }, pago: { ...c, license: { spdx: 'GPL-3.0' } },
    marca: { ...c, category: 'Brands / Social' }, pouco: { ...c, total: 10 }, escondido: { ...c, hidden: true } });
  assert.deepEqual(lista.map(([id]) => id), ['ok']);
});

test('fontesLivres pede latim, estilo normal e licença livre', () => {
  const f = { id: 'manrope', license: 'OFL-1.1', subsets: ['latin'], styles: ['normal'], category: 'sans-serif' };
  const ids = fontesLivres([f, { ...f, id: 'paga', license: 'proprietary' }, { ...f, id: 'grega', subsets: ['greek'] }, { ...f, id: 'Mal Nome' }]).map((x) => x.id);
  assert.deepEqual(ids, ['manrope']);
});

test('sufixoDoPacote acha o estilo de traço e ligarNomes liga os nomes da biblioteca', () => {
  const nomes = ['home-line', 'home-fill', 'search-line', 'search-fill', 'close-line', 'close-fill'];
  assert.equal(sufixoDoPacote(nomes), '-line');
  assert.equal(sufixoDoPacote(['house', 'x', 'magnifying-glass']), '');
  const mapa = ligarNomes(new Set(nomes));
  for (const v of Object.values(mapa)) assert.ok(nomes.includes(v));
  assert.ok(Object.keys(mapa).every((k) => k in SINONIMOS_ICONES));
  assert.ok(Object.values(mapa).every((v) => v.endsWith('-line')));
});

test('lerPedido confere tipo, nomes e papel', () => {
  const ic = lerPedido({ tipo: 'icones', modo: 'trocar', nome: 'icones-salvia-1', ds: 'salvia', como: 'salvia-meu', pacote: 'tabler', versaoDe: 1 });
  assert.equal(ic.pacote, 'tabler');
  assert.equal(ic.modo, 'trocar');
  const fo = lerPedido({ data: { tipo: 'fonte', nome: 'fonte-salvia-1', ds: 'salvia', fonte: 'manrope', papel: 'titulo' } });
  assert.equal(fo.papel, 'titulo');
  const cr = lerPedido({ tipo: 'icones', modo: 'criar', nome: 'icones-x-1', ds: 'x', nomeIcone: 'cafe', descricao: 'xícara de café', pacote: 'ph' });
  assert.equal(cr.nomeIcone, 'cafe');
  assert.throws(() => lerPedido({ tipo: 'troca', nome: 'troca-x', ds: 'x' }), /não é do tipo/);
  assert.throws(() => lerPedido({ tipo: 'icones', nome: 'icones-x', ds: 'x', pacote: '../etc' }), /Pacote inválido/);
  assert.throws(() => lerPedido({ tipo: 'fonte', nome: 'fonte-x', ds: 'x', fonte: 'inter', papel: 'rodape' }), /Papel/);
  assert.throws(() => lerPedido({ tipo: 'icones', modo: 'criar', nome: 'icones-x', ds: 'x', nomeIcone: 'A B', descricao: 'algo' }), /ícone novo/);
});

test('cssFontFace aponta para a pasta da exportação', () => {
  const css = cssFontFace([{ id: 'manrope', familia: 'Manrope', arquivos: [{ peso: 400, estilo: 'normal', arquivo: 'manrope-400.woff2', caminho: 'x' }] }], { prefixo: 'fontes/' });
  assert.match(css, /@font-face\{?[^}]*font-family:\s*"Manrope"/);
  assert.match(css, /url\("fontes\/manrope\/manrope-400\.woff2"\)/);
  assert.match(css, /font-weight:\s*400/);
});

// ---------- Fatia 8D: pacote da referência e o mais parecido ----------
test('lerSvg tira o miolo e a grade, e recusa script e tamanho fora do viewBox 0 0', () => {
  const s = lerSvg('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><g transform="translate(2 1)"><path fill-rule="evenodd" d="M0 0L4 4Z"/></g></svg>');
  assert.equal(s.w, 16); assert.equal(s.h, 16); assert.match(s.corpo, /^<g transform/);
  assert.equal(lerSvg('<svg viewBox="0 0 16 16"><script>alert(1)</script></svg>'), null);
  assert.equal(lerSvg('<svg viewBox="0 0 16 16"><path d="M0" onload="x"/></svg>'), null);
  assert.equal(lerSvg('não é svg'), null);
  assert.equal(lerSvg('<svg width="20" height="20"><path d="M0 0"/></svg>').w, 20);
});

test('ligarArquivos liga pelo nome da biblioteca ou pelo do Figma e deixa a marca de fora', () => {
  assert.equal(kebab('chevronDown.svg'), 'chevron-down');
  const { mapa, marcas } = ligarArquivos(['busca.svg', 'chevronDown.svg', 'x.svg', 'trash.svg', 'apple.svg', 'logo-airtable.svg', 'cog.svg', 'envelope.svg']);
  assert.equal(mapa.busca, 'busca.svg');
  assert.equal(mapa.abrir, 'chevronDown.svg');
  assert.equal(mapa.fechar, 'x.svg');
  assert.equal(mapa.excluir, 'trash.svg');
  assert.equal(mapa.ajustes, 'cog.svg');
  assert.equal(mapa.email, 'envelope.svg');
  assert.deepEqual(marcas.sort(), ['apple.svg', 'logo-airtable.svg']);
  assert.ok(!Object.values(mapa).includes('apple.svg'));
});

test('pacoteDaPasta recusa licença fechada, falta de autor e nome de pacote do plugin', async () => {
  await assert.rejects(pacoteDaPasta('.', { nome: 'meu-icones', licenca: 'Proprietary', autor: 'X', seco: true }), /licença livre/);
  await assert.rejects(pacoteDaPasta('.', { nome: 'meu-icones', licenca: 'CC-BY-4.0', autor: '', seco: true }), /autor/);
  await assert.rejects(pacoteDaPasta('.', { nome: 'lucide', licenca: 'MIT', autor: 'X', seco: true }), /do plugin/);
  await assert.rejects(pacoteDaPasta('.', { nome: '../fora', licenca: 'MIT', autor: 'X', seco: true }), /inválido/);
});

test('pacotesParecidos prefere a grade e o jeito (cheio ou traço) da referência', () => {
  assert.equal(jeitoDoSvg('<path fill-rule="evenodd" d="M0 0"/>'), 'cheio');
  assert.equal(jeitoDoSvg('<path fill="none" stroke="currentColor" stroke-width="2" d="M0 0"/>'), 'traco');
  const refs = Array.from({ length: 6 }, () => ({ corpo: '<path d="M0 0"/>', w: 16, h: 16 }));
  const traco = '<path fill="none" stroke="currentColor" stroke-width="2" d="M0"/>'; const cheio = '<path fill="currentColor" d="M0"/>';
  const pacotes = [
    { id: 'tabler', nome: 'Tabler', altura: 24, licenca: 'MIT', amostra: [{ n: 'a', b: traco }, { n: 'b', b: traco }] },
    { id: 'bi', nome: 'Bootstrap', altura: 16, licenca: 'MIT', amostra: [{ n: 'a', b: traco }, { n: 'house-fill', b: cheio }] },
    { id: 'cheio16', nome: 'Cheio 16', altura: 16, licenca: 'MIT', amostra: [{ n: 'a', b: cheio }, { n: 'b', b: cheio }] },
  ];
  const r = pacotesParecidos(refs, pacotes, 3);
  assert.notEqual(r[0].id, 'tabler');
  assert.equal(r.find((x) => x.id === 'bi').estilo, '-fill');
  assert.equal(r[r.length - 1].id, 'tabler');
});

test('lerSvg leva fill/stroke da raiz (exportação do Figma, Lucide) para um <g>, e umTom pinta na cor do texto', () => {
  const fig = lerSvg('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="11" cy="11" r="7" stroke="#1E1E1E" stroke-width="1.5"/></svg>');
  assert.equal(fig.corpo, '<g fill="none"><circle cx="11" cy="11" r="7" stroke="#1E1E1E" stroke-width="1.5"/></g>');
  assert.equal(umTom(fig.corpo), '<g fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.5"/></g>');
  const luc = lerSvg('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" onload="x"><path d="M3 12h18"/></svg>');
  assert.equal(luc.corpo, '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h18"/></g>');
  assert.equal(lerSvg('<svg viewBox="0 0 16 16" fill="url(https://a.b)"><path d="M0"/></svg>').corpo, '<path d="M0"/>');
  assert.equal(umTom('<path fill="#333" fill-rule="evenodd" d="M0"/><mask id="m"><rect fill="white"/></mask>'), '<path fill="currentColor" fill-rule="evenodd" d="M0"/><mask id="m"><rect fill="white"/></mask>');
});
