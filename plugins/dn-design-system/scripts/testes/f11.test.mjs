// Testes da Fatia 11 da vitrine (03/12/2026). Rode: node --test scripts/testes/
// Cada fatia (11A, 11B...) acrescenta os seus no fim. Gravação sempre numa pasta pessoal temporária (DN_DS_PASTA).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { corLeitura, corLer, corRazao, corContraste, COR_PARES, COR_ESTADOS, papeisDaProporcao, coresDosPapeis, textoDosPapeis } from '../cores.mjs';
import { lerPeca, listarVariantesPeca } from '../lib.mjs';

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
const BIB = join(SCRIPTS, '..', 'biblioteca');
const ler = (arq) => JSON.parse(readFileSync(arq, 'utf8'));
const SALVIA = ler(join(SCRIPTS, '..', 'design-systems', 'salvia', 'ds.json'));
const pasta = () => mkdtempSync(join(tmpdir(), 'dn-f11-'));
function dsNaPasta(p, nome, versao) {
  const arq = join(p, 'design-systems', nome, 'ds.json');
  mkdirSync(dirname(arq), { recursive: true });
  writeFileSync(arq, JSON.stringify({ ...SALVIA, nome, titulo: 'Teste 1', versao, historico: [{ versao: 1, data: '2026-12-01', mudou: 'criação' }] }, null, 2));
  return arq;
}
function sincronizar(p, doc) {
  const arq = join(p, `doc-${Math.random().toString(36).slice(2)}.json`);
  writeFileSync(arq, JSON.stringify(doc));
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'sincronizar.mjs'), arq], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: p } });
  const linhas = (r.stdout || '').trim().split('\n');
  let saida = null; try { saida = JSON.parse(linhas[linhas.length - 1]); } catch (e) { /* erro */ }
  return { codigo: r.status, saida, erro: r.stderr };
}
const cssSemComentario = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const corFixa = (css) => cssSemComentario(css).split('\n').map((l) => l.replace(/^[^{]*\{/, '{')).filter((l) => /:\s*[^;]*(#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch)\(|\b(white|black)\b)/i.test(l));

// ---------------- 11A · "+ Novo" no alto e avisos em três estados ----------------
test('11A corLeitura: escolhe o texto que se lê melhor em cima da cor', () => {
  assert.equal(corLeitura('#1F7A44', ['#FFFFFF', '#101317']), '#FFFFFF');
  assert.equal(corLeitura('#F5C451', ['#FFFFFF', '#101317']), '#101317');
  assert.equal(corLeitura('#F5C451'), '#0B0D12'); // sem candidatas: branco ou quase preto
  assert.equal(corLeitura('nada'), '');
  for (const c of ['#2E9E5B', '#E8892B', '#C2185B', '#9A9A9A']) assert.ok(corRazao(corLer(corLeitura(c)), corLer(c)) >= 4.5, c);
});

test('11A os três estados têm "texto sobre" na régua de contraste (opcional) e em todas as paletas do plugin, com leitura', () => {
  assert.deepEqual(COR_ESTADOS.map(([k]) => k), ['sucesso', 'aviso', 'perigo']);
  for (const k of ['sobre-sucesso', 'sobre-aviso']) assert.ok(COR_PARES.some(([a, b, min, , opc]) => a === k && b === k.slice(6) && min === 4.5 && opc), k);
  for (const f of readdirSync(join(BIB, 'cores')).filter((x) => x.endsWith('.json'))) {
    const t = ler(join(BIB, 'cores', f)).tokens;
    for (const [k, s] of COR_ESTADOS) { assert.ok(t[s], `${f} sem ${s}`); assert.ok(corRazao(corLer(t[s]), corLer(t[k])) >= 4.5, `${f}: ${s} em cima de ${k}`); }
    const linhas = corContraste(t).filter((l) => /^sobre-(sucesso|aviso)$/.test(l.a));
    assert.equal(linhas.length, 2, f); assert.ok(linhas.every((l) => l.ok), f);
  }
  // paleta sem os tokens novos (pasta pessoal antiga): o par some, sem erro
  const t = { ...ler(join(BIB, 'cores', 'salvia.json')).tokens }; delete t['sobre-sucesso']; delete t['sobre-aviso'];
  assert.equal(corContraste(t).filter((l) => /^sobre-(sucesso|aviso)$/.test(l.a)).length, 0);
});

test('11A biblioteca de avisos: faixa com borda, caixa cheia e pílula flutuante, só com tokens', () => {
  const v = listarVariantesPeca('avisos');
  for (const id of ['faixa', 'cheio', 'pilula']) {
    assert.ok(v.includes(id), id);
    const p = lerPeca('avisos', id);
    assert.match(p.ficha, /estende: base/);
    assert.match(p.extra, /\.alerta--sucesso/); assert.match(p.extra, /\.alerta--aviso/); assert.match(p.extra, /\.alerta--erro/);
    assert.deepEqual(corFixa(p.extra), [], id);
  }
  assert.equal(lerPeca('avisos', 'faixa').nome, 'Faixa com borda');
  assert.equal(lerPeca('avisos', 'cheio').nome, 'Caixa cheia');
  assert.equal(lerPeca('avisos', 'pilula').nome, 'Pílula flutuante');
  // papéis: o mesmo estilo no alerta e no recado é o estilo inteiro
  const pp = lerPeca('avisos', { alerta: 'cheio', recado: 'pilula' });
  assert.match(pp.nome, /Alerta: Caixa cheia/); assert.match(pp.nome, /Recado: Pílula flutuante/);
});

test('11A o tom de cada estado gravado pela vitrine chega à paleta própria, com o texto de cima', () => {
  const p = pasta(); const arq = dsNaPasta(p, 'teste-1', 1);
  const doc = { nome: 'teste-1', titulo: 'Teste 1', base: null, versao: 2, versaoNaPasta: 1, camadas: { ...SALVIA.camadas }, proporcao: SALVIA.proporcao,
    cores: { base: 'salvia', tokens: { sucesso: '#1F7A44', 'sobre-sucesso': '#FFFFFF', aviso: '#E8892B', 'sobre-aviso': '#0B0D12', perigo: '#C2185B' } },
    historico: [{ versao: 2, data: '2026-12-03', mudou: 'Sucesso → #1F7A44' }], pendentes: [] };
  const r = sincronizar(p, doc);
  assert.equal(r.codigo, 0, r.erro);
  const pal = ler(join(p, 'biblioteca', 'cores', 'teste-1.json'));
  assert.equal(pal.tokens.sucesso, '#1F7A44'); assert.equal(pal.tokens['sobre-sucesso'], '#FFFFFF'); assert.equal(pal.tokens['sobre-aviso'], '#0B0D12');
  assert.equal(pal.tokens.perigo, '#C2185B');
  assert.notEqual(pal.tokens['aviso-fundo'], ler(join(BIB, 'cores', 'salvia.json')).tokens['aviso-fundo']); // o fundo do aviso acompanha o tom
  assert.equal(ler(arq).camadas.cores, 'teste-1');
});

// ---------------- 11B · a proporção pinta a página ----------------
const F = (...p) => p.map(([token, pct]) => ({ token, pct }));
test('11B quem pinta o quê, de 2 a 6 cores, com e sem cor acima da metade', () => {
  // 2 cores: a maior no fundo, a 2ª é faixa e ação
  assert.deepEqual(papeisDaProporcao(F(['fundo', 80], ['primaria', 20])), { fundo: 'fundo', domina: true, faixa: 'primaria', bloco: null, detalhes: [], acao: 'primaria', ordem: ['fundo', 'primaria'] });
  // 3 cores (60/30/10): a 3ª é só o que se clica; o cartão fica na superfície da paleta (a cor de 10% nunca pinta cartão)
  const p3 = papeisDaProporcao(F(['primaria', 10], ['fundo', 60], ['secundaria', 30]));
  assert.equal(p3.fundo, 'fundo'); assert.equal(p3.faixa, 'secundaria'); assert.equal(p3.bloco, null); assert.equal(p3.acao, 'primaria');
  assert.deepEqual(textoDosPapeis(p3, (k) => `--${k}`), ['--fundo: o fundo da página (passa da metade)', '--secundaria: faixas e cabeçalho', '--primaria: só o que se clica (botão principal, item ativo)']);
  // sem cor acima da metade, 3 cores: faixa, bloco e ação continuam separados
  const p3n = papeisDaProporcao(F(['fundo', 40], ['secundaria', 35], ['primaria', 25]));
  assert.deepEqual([p3n.faixa, p3n.bloco, p3n.acao], ['fundo', 'secundaria', 'primaria']);
  // 4 cores: fundo, faixa, bloco, ação; sem detalhes
  const p4 = papeisDaProporcao(F(['fundo', 60], ['superficie', 20], ['secundaria', 14], ['primaria', 6]));
  assert.deepEqual([p4.fundo, p4.faixa, p4.bloco, p4.detalhes, p4.acao], ['fundo', 'superficie', 'secundaria', [], 'primaria']);
  // 5 e 6 cores: a 4ª (e a 5ª) pintam os detalhes, a menor só o que se clica
  const p5 = papeisDaProporcao(F(['fundo', 55], ['superficie', 20], ['secundaria', 12], ['texto', 8], ['primaria', 5]));
  assert.deepEqual(p5.detalhes, ['texto']); assert.equal(p5.acao, 'primaria');
  const p6 = papeisDaProporcao(F(['fundo', 52], ['superficie', 18], ['secundaria', 12], ['texto', 8], ['superficie-2', 6], ['primaria', 4]));
  assert.deepEqual(p6.detalhes, ['texto', 'superficie-2']); assert.equal(p6.acao, 'primaria'); assert.equal(p6.bloco, 'secundaria');
  // a 2ª cor com 80%: ela vira o fundo
  assert.equal(papeisDaProporcao(F(['fundo', 10], ['secundaria', 80], ['primaria', 10])).fundo, 'secundaria');
  // nenhuma acima da metade (50 não passa): o fundo fica como está e a maior pinta as faixas
  const pn = papeisDaProporcao(F(['fundo', 35], ['secundaria', 30], ['superficie', 25], ['primaria', 10]));
  assert.deepEqual([pn.fundo, pn.domina, pn.faixa, pn.bloco, pn.detalhes, pn.acao], [null, false, 'fundo', 'secundaria', ['superficie'], 'primaria']);
  assert.equal(papeisDaProporcao(F(['fundo', 50], ['primaria', 50])).fundo, null);
  assert.equal(papeisDaProporcao([]), null); assert.equal(papeisDaProporcao(null), null);
});

test('11B cores de cada papel: o texto se lê em cima de cada uma, e o contraste ruim só avisa', () => {
  const t = ler(join(BIB, 'cores', 'salvia.json')).tokens;
  const raz = (a, b) => corRazao(corLer(a), corLer(b));
  const c = coresDosPapeis(papeisDaProporcao(F(['fundo', 10], ['secundaria', 80], ['primaria', 10])), t);
  assert.equal(c.fundo, t.secundaria.toUpperCase());
  assert.ok(raz(c.texto, c.fundo) >= 4.5); assert.ok(raz(c.faixaTx, c.faixa) >= 4.5); assert.ok(raz(c.acaoTx, c.acao) >= 4.5);
  // ação quase igual ao fundo: aviso de botão (3:1), nada trocado
  const ruim = coresDosPapeis(papeisDaProporcao(F(['fundo', 70], ['superficie', 30])), { ...t, superficie: t.fundo });
  assert.ok(ruim.avisos.some((a) => a.onde === 'acao' && a.min === 3)); assert.equal(ruim.acao, ruim.fundo);
});

test('11B a exportação escreve quem pinta o quê no SKILL.md', () => {
  const l = textoDosPapeis(papeisDaProporcao(F(['fundo', 60], ['superficie', 20], ['secundaria', 14], ['primaria', 6])), (k) => `--${k}`);
  assert.deepEqual(l, ['--fundo: o fundo da página (passa da metade)', '--superficie: faixas e cabeçalho', '--secundaria: blocos e cartões', '--primaria: só o que se clica (botão principal, item ativo)']);
  const destino = mkdtempSync(join(tmpdir(), 'dn-f11-exp-'));
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'exportar.mjs'), '--ds', 'salvia', '--destino', destino], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const skill = readFileSync(join(destino, '.claude', 'skills', 'ds-salvia', 'SKILL.md'), 'utf8');
  assert.match(skill, /### Quem pinta o quê/); assert.match(skill, /`--fundo`: o fundo da página/);
});

// ---------------- 11C · cartões com cara própria ----------------
const KC_NOVOS = { 'com-imagem': 'Com imagem', 'borda-marcada': 'Borda marcada', profundidade: 'Profundidade', preco: 'De preço', depoimento: 'De depoimento', numero: 'Número grande', produto: 'De produto' };
test('11C biblioteca de cartões: sete estilos novos com origem, só com tokens, mais o vidro', () => {
  const v = listarVariantesPeca('cartoes');
  for (const [id, nome] of Object.entries(KC_NOVOS)) {
    assert.ok(v.includes(id), id);
    const p = lerPeca('cartoes', id);
    assert.equal(p.nome, nome);
    assert.match(p.ficha, /estende: base/); assert.match(p.ficha, /Origem: DN Design System · Fatia 11/);
    assert.match(p.extra, /\.cartao\b/);
    assert.deepEqual(corFixa(p.extra), [], id);
  }
  assert.ok(v.includes('vidro'));
});
test('11C cada estilo novo vale só no cartão simples quando o destaque tem outro', async () => {
  const { cssDoPapel } = await import('../papeis.mjs');
  for (const id of Object.keys(KC_NOVOS)) {
    const css = cssDoPapel('cartoes', lerPeca('cartoes', id).extra, ['simples']);
    // toda regra do cartão leva a condição do papel simples
    for (const l of css.split('\n').filter((x) => /^\s*\.cartao[^_]/.test(x))) assert.match(l, /:where\(:not\(\.cartao--destaque,\.cartao--bloco\)\)/, `${id}: ${l.slice(0, 80)}`);
  }
});
test('11C movimento dos cartões que se mexem para com prefers-reduced-motion', () => {
  for (const id of ['borda-marcada', 'profundidade']) {
    const css = lerPeca('cartoes', id).extra;
    assert.match(css, /translate/); assert.match(css, /prefers-reduced-motion:reduce/);
  }
});

// ---------------- 11D · menu e caminhos ----------------
test('11D os 10 tipos de menu, o padrão e a régua', async () => {
  const { lerMenus, menuDoDs, problemasDoMenu } = await import('../lib.mjs');
  const m = lerMenus();
  assert.deepEqual(m.menus.map((x) => x.id), ['topo', 'lateral', 'recolhe', 'gaveta-e', 'gaveta-d', 'baixo', 'abas', 'ilha', 'cheia', 'paleta']);
  assert.ok(m.menus.every((x) => x.nome && x.bom && x.celular && x.movimento));
  assert.equal(menuDoDs({}).tipo, 'topo'); assert.equal(menuDoDs({ menu: { tipo: 'ilha' } }).tipo, 'ilha'); assert.equal(menuDoDs({ menu: { tipo: 'xx' } }).tipo, 'topo');
  assert.deepEqual(problemasDoMenu(null), []); assert.deepEqual(problemasDoMenu({ tipo: 'paleta' }), []);
  assert.equal(problemasDoMenu({ tipo: 'nada' }).length, 1); assert.equal(problemasDoMenu({ tipo: 'topo', cor: 'x' }).length, 1); assert.equal(problemasDoMenu('topo').length, 1);
});
test('11D o CSS dos menus só lê tokens e para com movimento reduzido; o JS fecha com Esc', async () => {
  const { PASTA_MENUS } = await import('../lib.mjs');
  const css = readFileSync(join(PASTA_MENUS, 'menus.css'), 'utf8');
  assert.deepEqual(corFixa(css), []);
  for (const id of ['topo', 'lateral', 'recolhe', 'gaveta-e', 'gaveta-d', 'baixo', 'abas', 'ilha', 'cheia', 'paleta']) assert.match(css, new RegExp(`data-menu(\^)?="${id.replace('-e', '').replace('-d', '')}`), id);
  assert.match(css, /prefers-reduced-motion:reduce/);
  const js = readFileSync(join(PASTA_MENUS, 'menus.js'), 'utf8');
  assert.match(js, /Escape/); assert.match(js, /aria-expanded/); assert.match(js, /ctrlKey \|\| ev\.metaKey/);
});
test('11D o menu escolhido pela vitrine chega ao ds.json; menu inválido é recusado', () => {
  const p = pasta(); const arq = dsNaPasta(p, 'teste-1', 1);
  const base = { nome: 'teste-1', titulo: 'Teste 1', base: null, versao: 2, versaoNaPasta: 1, camadas: { ...SALVIA.camadas }, proporcao: SALVIA.proporcao, historico: [{ versao: 2, data: '2026-12-03', mudou: 'Menu → Ilha' }], pendentes: [] };
  const ruim = sincronizar(p, { ...base, menu: { tipo: 'voador' } });
  assert.notEqual(ruim.codigo, 0); assert.match(ruim.erro + JSON.stringify(ruim.saida), /Menu inválido/);
  const r = sincronizar(p, { ...base, menu: { tipo: 'ilha' } });
  assert.equal(r.codigo, 0, r.erro); assert.deepEqual(r.saida.menu, { tipo: 'ilha' });
  const ds = ler(arq); assert.deepEqual(ds.menu, { tipo: 'ilha' }); assert.equal(ds.versao, 2);
});
test('11D a exportação leva o menu do site: tipo, CSS, JS e esqueleto', () => {
  const destino = mkdtempSync(join(tmpdir(), 'dn-f11-exp-'));
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'exportar.mjs'), '--ds', 'salvia', '--destino', destino], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const pasta = join(destino, '.claude', 'skills', 'ds-salvia');
  const skill = readFileSync(join(pasta, 'SKILL.md'), 'utf8');
  assert.match(skill, /## Menu do site/); assert.match(skill, /data-menu="topo"/);
  for (const a of ['menus.css', 'menus.js', 'exemplo.html']) assert.ok(readdirSync(join(pasta, 'menu')).includes(a), a);
});
test('11D caminho, paginação e passos entram na navegação base, só com tokens e com aria-current', () => {
  const css = readFileSync(join(BIB, 'pecas', 'navegacao', 'base.css'), 'utf8');
  assert.deepEqual(corFixa(css), []);
  for (const c of ['.caminho', '.paginacao', '.passos', '.passos__feito']) assert.ok(css.includes(c), c);
  assert.match(css, /\.paginacao a\[aria-current\]\{background:var\(--primaria\)/);
  assert.match(css, /\.paginacao a\{[^}]*min-width:var\(--alvo-toque\)/);
  const ex = readFileSync(join(BIB, 'pecas', 'navegacao', 'exemplo.html'), 'utf8');
  assert.match(ex, /class="caminho"/); assert.match(ex, /class="paginacao"/); assert.match(ex, /aria-current="step"/);
});
test('11D a página de amostra segue o tipo de menu: regra para os 10 tipos e o botão Menu em todas as páginas', () => {
  const am = readFileSync(join(SCRIPTS, '..', 'vitrine', 'amostra.html'), 'utf8');
  for (const id of ['topo', 'lateral', 'recolhe', 'gaveta-e', 'gaveta-d', 'baixo', 'abas', 'ilha', 'cheia', 'paleta']) assert.ok(am.includes(`[data-menu="${id}"]`) || (id.startsWith('gaveta') && am.includes('[data-menu^="gaveta"]')), id);
  assert.equal((am.match(/class="am-abre"/g) || []).length, 4); assert.equal((am.match(/class="am-busca"/g) || []).length, 4);
  assert.match(am, /class="am-abre" aria-hidden="true"/);
});
test('11D a vitrine grava o menu junto com o resto da mesa e mostra a página Menu e caminhos', () => {
  const f = readFileSync(join(SCRIPTS, '..', 'vitrine', 'fonte.html'), 'utf8');
  assert.match(f, /id="menu-cam"/); assert.match(f, /'Menu e caminhos'/);
  assert.match(f, /const menu = forcar && 'menu' in forcar/); assert.match(f, /cores, textura, (patterns, )?menu, (acabamento, )?(transicoes, )?(motionSite, )?(imagens, )?(regras, estilo, )?historico/);
  assert.match(f, /menuEd = null; aplicarMenu\(\)/); assert.match(f, /Usar este menu/);
  assert.equal((f.match(/class="gx-usar" id="mc-usar"/g) || []).length, 1);
  const css = readFileSync(join(BIB, 'pecas', 'navegacao', 'menus', 'menus.css'), 'utf8');
  assert.match(css, /\[data-menu="paleta"\] \.menu-busca\{[^}]*min-width:var\(--alvo-toque,44px\)/);
});

test('11E os 4 momentos, os 3 jeitos, o padrão e a régua das transições', async () => {
  const { lerTransicoes, transicoesDoDs, problemasDasTransicoes } = await import('../lib.mjs');
  const t = lerTransicoes();
  assert.deepEqual(t.momentos.map((m) => m.id), ['abrir', 'trocar', 'dialogo', 'escolher']);
  assert.deepEqual(t.jeitos.map((j) => [j.id, j.dur]), [['seco', '0ms'], ['suave', '220ms'], ['marcado', '520ms']]);
  assert.ok(t.momentos.every((m) => m.nome && m.texto && m.receita)); assert.equal(t.padrao, 'suave');
  assert.deepEqual(transicoesDoDs({}), { abrir: 'suave', trocar: 'suave', dialogo: 'suave', escolher: 'suave' });
  assert.deepEqual(transicoesDoDs({ transicoes: { abrir: 'seco', trocar: 'voa' } }), { abrir: 'seco', trocar: 'suave', dialogo: 'suave', escolher: 'suave' });
  assert.deepEqual(problemasDasTransicoes(null), []); assert.deepEqual(problemasDasTransicoes({ abrir: 'marcado' }), []);
  assert.equal(problemasDasTransicoes({ abrir: 'rapido' }).length, 1); assert.equal(problemasDasTransicoes({ pular: 'seco' }).length, 1); assert.equal(problemasDasTransicoes(['seco']).length, 1);
});
test('11E o CSS das transições dá duração e curva por momento e zera com movimento reduzido', async () => {
  const { cssDasTransicoes } = await import('../lib.mjs');
  const css = cssDasTransicoes({ abrir: 'seco', dialogo: 'marcado' });
  assert.match(css, /--tr-abrir-dur: 0ms;/); assert.match(css, /--tr-trocar-dur: 220ms;/); assert.match(css, /--tr-dialogo-dur: 520ms;/);
  assert.match(css, /--tr-dialogo-curva: cubic-bezier\(\.2,1\.25,\.35,1\);/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{:root\{--tr-abrir-dur:0ms;--tr-trocar-dur:0ms;--tr-dialogo-dur:0ms;--tr-escolher-dur:0ms;\}\}/);
});
test('11E as transições escolhidas pela vitrine chegam ao ds.json; transição inválida é recusada', () => {
  const p = pasta(); const arq = dsNaPasta(p, 'teste-1', 1);
  const base = { nome: 'teste-1', titulo: 'Teste 1', base: null, versao: 2, versaoNaPasta: 1, camadas: { ...SALVIA.camadas }, proporcao: SALVIA.proporcao, historico: [{ versao: 2, data: '2026-12-03', mudou: 'Abrir uma tela → Seco' }], pendentes: [] };
  const ruim = sincronizar(p, { ...base, transicoes: { abrir: 'voando' } });
  assert.notEqual(ruim.codigo, 0); assert.match(ruim.erro + JSON.stringify(ruim.saida), /Transições inválidas/);
  const r = sincronizar(p, { ...base, transicoes: { abrir: 'seco', trocar: 'marcado', dialogo: 'suave', escolher: 'suave' } });
  assert.equal(r.codigo, 0, r.erro); assert.deepEqual(r.saida.transicoes, { abrir: 'seco', trocar: 'marcado', dialogo: 'suave', escolher: 'suave' });
  const ds = ler(arq); assert.deepEqual(ds.transicoes, { abrir: 'seco', trocar: 'marcado', dialogo: 'suave', escolher: 'suave' }); assert.equal(ds.versao, 2);
});
test('11E a exportação leva as transições (seção e transicoes.css) e o caminho do vídeo', () => {
  const destino = mkdtempSync(join(tmpdir(), 'dn-f11-exp-'));
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'exportar.mjs'), '--ds', 'salvia', '--destino', destino], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const pasta = join(destino, '.claude', 'skills', 'ds-salvia');
  const skill = readFileSync(join(pasta, 'SKILL.md'), 'utf8');
  assert.match(skill, /## Transições/); assert.match(skill, /\*\*Abrir um diálogo: Suave\*\*/); assert.match(skill, /estudio-motion:motion-designer/);
  assert.match(readFileSync(join(pasta, 'transicoes.css'), 'utf8'), /--tr-escolher-curva/);
});
test('11E a vitrine mostra Transições e Vídeo com a sua cara, grava transições e pede vídeo', () => {
  const f = readFileSync(join(SCRIPTS, '..', 'vitrine', 'fonte.html'), 'utf8');
  assert.match(f, /id="transicoes"/); assert.match(f, /id="video-cara"/); assert.match(f, /'Transições'/); assert.match(f, /'Vídeo com a sua cara'/);
  assert.match(f, /const transicoes = forcar && 'transicoes' in forcar/); assert.match(f, /trEd = \{\}; aplicarTransicoes\(\)/);
  assert.match(f, /tipo: 'video'/); assert.match(f, /prefers-reduced-motion:reduce\)\{#transicoes \*,#video-cara \*/);
  assert.equal((f.match(/class="gx-usar" id="ts-usar"/g) || []).length, 1); assert.equal((f.match(/class="gx-usar" id="vc-pedir"/g) || []).length, 1);
  const m = readFileSync(join(SCRIPTS, '..', 'vitrine', 'montar.mjs'), 'utf8'); assert.match(m, /transicoes: transicoesDoDs\(d, transicoes\)/);
  const c = readFileSync(join(SCRIPTS, '..', 'commands', 'ds-vitrine.md'), 'utf8'); assert.match(c, /tipo: "video"/); assert.match(c, /estudio-motion:motion-designer/);
});
test('11F as 178 regras da biblioteca-base têm id estável, título, frase e grupo', async () => {
  const { lerRegras, GRUPOS_REGRAS } = await import('../regras.mjs');
  const l = lerRegras();
  assert.equal(l.length, 178); assert.equal(new Set(l.map((r) => r.id)).size, l.length);
  assert.ok(l.every((r) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(r.id) && r.titulo && r.frase && Object.values(GRUPOS_REGRAS).includes(r.grupo)));
  assert.ok(l.some((r) => r.id === 'botao-botao-principal-area' && r.titulo === 'Um botão principal por área'));
});
test('11F regras ligadas, régua e o arquivo sem as desligadas', async () => {
  const { lerRegras, regrasLigadas, regrasDoDs, problemasDasRegras, mdSemDesligadas } = await import('../regras.mjs');
  const l = lerRegras();
  assert.equal(regrasLigadas({}, l).length, 178);
  assert.equal(regrasLigadas({ regras: { desligadas: ['botao-botao-principal-area'] } }, l).length, 177);
  assert.deepEqual(regrasDoDs({ regras: { desligadas: ['botao-botao-principal-area', 'xx'] } }, l), { desligadas: ['botao-botao-principal-area'], ligadas: [] });
  assert.deepEqual(problemasDasRegras(null, l), []); assert.deepEqual(problemasDasRegras({ desligadas: ['ux-seja-consistente'] }, l), []);
  assert.equal(problemasDasRegras({ desligadas: ['nao-existe'] }, l).length, 1); assert.equal(problemasDasRegras({ cor: [] }, l).length, 1); assert.equal(problemasDasRegras(['x'], l).length, 1);
  const md = readFileSync(join(SCRIPTS, '..', 'skills', 'biblioteca-base', 'regras', '03-botoes-e-acoes.md'), 'utf8');
  const sem = mdSemDesligadas(md, ['botao-botao-principal-area']);
  assert.ok(!sem.includes('Um botão principal por área')); assert.ok(sem.includes('O botão diz o efeito, com verbo')); assert.ok(sem.includes('## Tipos de botão'));
});
test('11F perguntas de estilo: 5 perguntas, padrão, medidas e régua', async () => {
  const { PERGUNTAS, estiloDoDs, problemasDoEstilo, textoDasMedidas } = await import('../regras.mjs');
  assert.deepEqual(PERGUNTAS.map((p) => p.id), ['limpeza', 'enfeite', 'sistema', 'troca', 'espaco']);
  const e = estiloDoDs({ estilo: { respostas: { limpeza: 'cheio', espaco: 'junto', troca: 'voa' } } });
  assert.equal(e.respostas.troca, 'suave'); assert.equal(e.medidas.blocos, 16); assert.equal(e.medidas.respiro, 12);
  assert.ok(textoDasMedidas(e.medidas).some((x) => /16 blocos/.test(x)));
  assert.deepEqual(problemasDoEstilo({ respostas: { limpeza: 'limpo' } }), []);
  assert.equal(problemasDoEstilo({ respostas: { limpeza: 'sujo' } }).length, 1); assert.equal(problemasDoEstilo({ outro: 1, respostas: {} }).length, 1);
});
test('11F regras e estilo da vitrine chegam ao ds.json; inválidos são recusados', () => {
  const p = pasta(); const arq = dsNaPasta(p, 'teste-1', 1);
  const base = { nome: 'teste-1', titulo: 'Teste 1', base: null, versao: 2, versaoNaPasta: 1, camadas: { ...SALVIA.camadas }, proporcao: SALVIA.proporcao, historico: [{ versao: 2, data: '2026-12-03', mudou: 'regras' }], pendentes: [] };
  const ruim = sincronizar(p, { ...base, regras: { desligadas: ['inventada'] } });
  assert.notEqual(ruim.codigo, 0); assert.match(ruim.erro + JSON.stringify(ruim.saida), /Regras inválidas/);
  const r = sincronizar(p, { ...base, regras: { desligadas: ['ux-seja-consistente'], ligadas: [] }, estilo: { respostas: { limpeza: 'limpo', enfeite: 'minimalista', sistema: 'simples', troca: 'seco', espaco: 'muito' } } });
  assert.equal(r.codigo, 0, r.erro);
  const ds = ler(arq); assert.deepEqual(ds.regras, { desligadas: ['ux-seja-consistente'], ligadas: [] }); assert.equal(ds.estilo.respostas.troca, 'seco');
});
test('11F a exportação leva só as regras ligadas, a lista das desligadas e o estilo da casa', () => {
  const p = pasta(); dsNaPasta(p, 'teste-1', 1);
  const arq = join(p, 'design-systems', 'teste-1', 'ds.json'); const ds = ler(arq);
  ds.regras = { desligadas: ['botao-botao-principal-area'], ligadas: [] }; ds.estilo = { respostas: { limpeza: 'cheio', enfeite: 'minimalista', sistema: 'complexo', troca: 'suave', espaco: 'junto' } };
  writeFileSync(arq, JSON.stringify(ds));
  const destino = mkdtempSync(join(tmpdir(), 'dn-f11-exp-'));
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'exportar.mjs'), '--ds', 'teste-1', '--destino', destino, '--camadas', 'tudo'], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: p } });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const pastaS = join(destino, '.claude', 'skills', 'ds-teste-1');
  const skill = readFileSync(join(pastaS, 'SKILL.md'), 'utf8');
  assert.match(skill, /## Estilo da casa/); assert.match(skill, /16 blocos/); assert.match(skill, /## Regras desligadas neste design system/); assert.match(skill, /Um botão principal por área/);
  if (readdirSync(pastaS).includes('regras')) assert.ok(!readFileSync(join(pastaS, 'regras', '03-botoes-e-acoes.md'), 'utf8').includes('**Um botão principal por área.**'));
  assert.match(readFileSync(join(destino, '.claude', 'agents', 'revisor-de-design.md'), 'utf8'), /Regras desligadas neste design system/);
});
test('11F a vitrine mostra Perguntas de estilo e Regras com e sem e grava regras e estilo com a mesa', async () => {
  const f = readFileSync(join(SCRIPTS, '..', 'vitrine', 'fonte.html'), 'utf8');
  assert.match(f, /id="perguntas-est"/); assert.match(f, /id="regras-cs"/); assert.match(f, /'Perguntas de estilo'/); assert.match(f, /'Regras com e sem'/);
  assert.match(f, /const regras = forcar && 'regras' in forcar/); assert.match(f, /const estilo = forcar && 'estilo' in forcar/); assert.match(f, /rgEd = null; estEd = null;/);
  assert.match(f, /role="switch"/); assert.match(f, /prefers-reduced-motion:reduce\)\{#perguntas-est \*,#regras-cs \*/);
  assert.equal((f.match(/class="gx-usar" id="pe-prox"/g) || []).length, 1);
  // os exemplos "com e sem" apontam para regras que existem
  const { lerRegras, PERGUNTAS, RESPOSTAS_PADRAO } = await import('../regras.mjs');
  const ids = new Set(lerRegras().map((r) => r.id));
  const bloco = f.slice(f.indexOf('const RC_EX = {'), f.indexOf('function desenharRegrasCs'));
  const ex = [...bloco.matchAll(/^  '([a-z0-9-]+)': \[/gm)].map((m) => m[1]);
  assert.ok(ex.length >= 10); for (const id of ex) assert.ok(ids.has(id), id);
  const liga = f.slice(f.indexOf('const PE_LIGA = {'), f.indexOf('const nomeResp'));
  for (const m of liga.matchAll(/'([a-z0-9]+(?:-[a-z0-9]+)+)'/g)) assert.ok(ids.has(m[1]), m[1]);
  const resp = new Set(PERGUNTAS.flatMap((p) => p.r.map((r) => r[0]))); assert.equal(resp.size, 12);
  for (const v of Object.values(RESPOSTAS_PADRAO)) assert.ok(resp.has(v));
  const m = readFileSync(join(SCRIPTS, '..', 'vitrine', 'montar.mjs'), 'utf8'); assert.match(m, /respostasPadrao: RESPOSTAS_PADRAO/);
});
test('11G régua do gosto: caixas, tipos de tela, link, imagem e leitura', async () => {
  const { problemasDoGosto, CAIXAS_GOSTO, TIPOS_TELA, MAX_EXEMPLOS } = await import('../gosto.mjs');
  assert.deepEqual(CAIXAS_GOSTO.map((c) => c[0]), ['mb', 'b', 'r']); assert.equal(TIPOS_TELA.length, 4); assert.equal(MAX_EXEMPLOS, 24);
  assert.deepEqual(problemasDoGosto(null), []);
  assert.deepEqual(problemasDoGosto({ exemplos: [{ caixa: 'mb', tipo: 'lista', url: 'https://areia.studio' }, { caixa: 'r', tipo: null, asset: 'abc-123', arquivo: 'x.png' }], leitura: { titulo: 'Você gosta de espaço.', gosta: ['Fundo claro.'], naoGosta: ['Sombra pesada.'] }, conferida: true }), []);
  assert.match(problemasDoGosto({ exemplos: [{ caixa: 'otimo', url: 'https://a.com' }] }).join(), /caixa/);
  assert.match(problemasDoGosto({ exemplos: [{ caixa: 'mb', url: 'javascript:alert(1)' }] }).join(), /link inválido/);
  assert.match(problemasDoGosto({ exemplos: [{ caixa: 'mb' }] }).join(), /falta a imagem/);
  assert.match(problemasDoGosto({ exemplos: [{ caixa: 'b', tipo: 'checkout', url: 'https://a.com' }] }).join(), /tipo de tela/);
  assert.match(problemasDoGosto({ leitura: { titulo: '' } }).join(), /título/);
  assert.match(problemasDoGosto({ exemplos: Array.from({ length: 25 }, () => ({ caixa: 'b', url: 'https://a.com' })) }).join(), /24/);
});
test('11G o gosto vira texto e a leitura volta do texto', async () => {
  const { textoDoGosto, leituraDoTexto } = await import('../gosto.mjs');
  const g = { exemplos: [{ caixa: 'mb', tipo: 'entrada', url: 'https://areia.studio' }, { caixa: 'r', tipo: null, asset: 'a1', arquivo: 'sombra.png' }], leitura: { titulo: 'Você gosta de muito espaço e uma cor só.', gosta: ['Fundo claro.', 'Um botão cheio por tela.'], naoGosta: ['sombra pesada', 'muitas cores fortes'] }, conferida: true, correcao: null };
  const t = textoDoGosto(g, 'Teste 1');
  assert.match(t, /^# Gosto do Teste 1/); assert.match(t, /## O que aprendi/); assert.match(t, /- Não gosta: sombra pesada; muitas cores fortes\./); assert.match(t, /Conferido pela pessoa/);
  assert.match(t, /### Muito bom\n\n- \(Tela de entrada\) https:\/\/areia\.studio/); assert.match(t, /### Ruim\n\n- imagem sombra\.png/);
  assert.deepEqual(leituraDoTexto(t), { titulo: g.leitura.titulo, gosta: g.leitura.gosta, naoGosta: g.leitura.naoGosta });
  assert.equal(leituraDoTexto(''), null);
});
test('11G gravar o gosto escreve gosto.md na pasta pessoal e a exportação leva o guia', async () => {
  const p = pasta(); dsNaPasta(p, 'teste-1', 1);
  const arqG = join(p, 'pedido.json');
  writeFileSync(arqG, JSON.stringify({ tipo: 'gosto', exemplos: [{ caixa: 'mb', url: 'https://areia.studio' }], leitura: { titulo: 'Você gosta de título grande.', gosta: ['Muito respiro.'], naoGosta: [] }, conferida: false }));
  const g = spawnSync(process.execPath, [join(SCRIPTS, 'gosto.mjs'), 'gravar', 'teste-1', arqG], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: p } });
  assert.equal(g.status, 0, g.stderr + g.stdout);
  const md = readFileSync(join(p, 'design-systems', 'teste-1', 'gosto.md'), 'utf8'); assert.match(md, /Você gosta de título grande/);
  writeFileSync(arqG, JSON.stringify({ exemplos: [{ caixa: 'mb', url: 'nada' }] }));
  assert.notEqual(spawnSync(process.execPath, [join(SCRIPTS, 'gosto.mjs'), 'gravar', 'teste-1', arqG], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: p } }).status, 0);
  const destino = mkdtempSync(join(tmpdir(), 'dn-f11-exp-'));
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'exportar.mjs'), '--ds', 'teste-1', '--destino', destino, '--camadas', 'tudo'], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: p } });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const skill = readFileSync(join(destino, '.claude', 'skills', 'ds-teste-1', 'SKILL.md'), 'utf8');
  assert.match(skill, /## O gosto de quem usa/); assert.match(skill, /Você gosta de título grande/); assert.ok(!/areia\.studio/.test(skill));
});
test('11G a vitrine mostra a página Gosto, guarda no pedido gosto-NOME e o pedido não entra na estante', () => {
  const f = readFileSync(join(SCRIPTS, '..', 'vitrine', 'fonte.html'), 'utf8');
  assert.match(f, /id="gosto-est"/); assert.match(f, /\['gosto', 'Regras', 'Gosto'/); assert.match(f, /tipo: 'gosto'/); assert.match(f, /`gosto-\$\{d\.nome\}`/);
  assert.match(f, /prefers-reduced-motion:reduce\)\{#gosto-est \*/); assert.match(f, /não saem dela/);
  const n = readFileSync(join(SCRIPTS, '..', 'vitrine', 'novo.js'), 'utf8'); assert.match(n, /'video', 'gosto', 'imagem'[\],]/); assert.match(n, /gostoRedesenhar/);
  const m = readFileSync(join(SCRIPTS, '..', 'vitrine', 'montar.mjs'), 'utf8'); assert.match(m, /gostoCaixas: CAIXAS_GOSTO/); assert.match(m, /leituraDoTexto\(gostoDaPasta/);
  const c = readFileSync(join(SCRIPTS, '..', 'commands', 'ds-vitrine.md'), 'utf8'); assert.match(c, /tipo: "gosto"/); assert.match(c, /gosto\.mjs gravar/);
});
test('11H os nove estilos de motion do site, o padrão e a régua', async () => {
  const { lerMotionSite, motionSiteDoDs, problemasDoMotionSite } = await import('../lib.mjs');
  const m = lerMotionSite();
  assert.deepEqual(m.estilos.map((e) => e.id), ['camera', 'angulo', 'camadas', 'revelar', 'prende', 'lado', 'texto', 'ponteiro', 'quase']);
  for (const e of m.estilos) { assert.ok([1, 2, 3].includes(e.peso), e.id); assert.ok(e.parado && e.receita && e.onde && e.uso, e.id); }
  assert.deepEqual(m.padrao, ['revelar', 'quase']);
  assert.deepEqual(motionSiteDoDs({}, m), ['revelar', 'quase']);
  assert.deepEqual(motionSiteDoDs({ motionSite: [] }, m), []);
  assert.deepEqual(motionSiteDoDs({ motionSite: ['quase', 'camera', 'voar'] }, m), ['camera', 'quase']);
  assert.deepEqual(problemasDoMotionSite(null, m), []);
  assert.deepEqual(problemasDoMotionSite(['camera', 'lado'], m), []);
  assert.match(problemasDoMotionSite('camera', m).join(), /lista/);
  assert.match(problemasDoMotionSite(['voar'], m).join(), /"voar" não existe/);
  assert.match(problemasDoMotionSite(['lado', 'lado'], m).join(), /repetido/);
});
test('11H a receita da biblioteca liga por atributo e para tudo com movimento reduzido', () => {
  const css = readFileSync(join(BIB, 'movimento', 'site', 'site.css'), 'utf8'); const js = readFileSync(join(BIB, 'movimento', 'site', 'site.js'), 'utf8');
  for (const id of ['revelar', 'prende', 'lado', 'angulo', 'camadas', 'texto', 'ponteiro', 'quase']) assert.match(css, new RegExp(`data-motion-site~="${id}"`), id);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\n  \[data-motion-site\] \*\{animation:none!important;transition:none!important\}/);
  assert.ok(!/#[0-9a-fA-F]{3,6}\b/.test(css), 'só tokens, sem cor fixa');
  assert.match(js, /prefers-reduced-motion: reduce/); assert.match(js, /window\.dsMotionSite = \{ camera \}/); assert.ok(!/import |require\(/.test(js));
});
test('11H os estilos de motion escolhidos pela vitrine chegam ao ds.json; estilo inválido é recusado', () => {
  const p = pasta(); const arq = dsNaPasta(p, 'teste-1', 1);
  const base = { nome: 'teste-1', titulo: 'Teste 1', base: null, versao: 2, versaoNaPasta: 1, camadas: { ...SALVIA.camadas }, proporcao: SALVIA.proporcao, historico: [{ versao: 2, data: '2026-12-03', mudou: 'motion do site → A câmera que nunca desliga' }], pendentes: [] };
  const ruim = sincronizar(p, { ...base, motionSite: ['voar'] });
  assert.notEqual(ruim.codigo, 0); assert.match(ruim.erro + JSON.stringify(ruim.saida), /Motion do site inválido/);
  const r = sincronizar(p, { ...base, motionSite: ['quase', 'camera'] });
  assert.equal(r.codigo, 0, r.erro); assert.deepEqual(r.saida.motionSite, ['camera', 'quase']);
  const ds = ler(arq); assert.deepEqual(ds.motionSite, ['camera', 'quase']); assert.equal(ds.versao, 2);
});
test('11H a exportação leva os estilos ligados, as receitas e o site.css/site.js', () => {
  const p = pasta(); const arq = dsNaPasta(p, 'teste-1', 1);
  writeFileSync(arq, JSON.stringify({ ...ler(arq), motionSite: ['camera', 'lado'] }, null, 2));
  const destino = mkdtempSync(join(tmpdir(), 'dn-f11-exp-'));
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'exportar.mjs'), '--ds', 'teste-1', '--destino', destino, '--camadas', 'tudo'], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: p } });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const pastaS = join(destino, '.claude', 'skills', 'ds-teste-1');
  const skill = readFileSync(join(pastaS, 'SKILL.md'), 'utf8');
  assert.match(skill, /## Motion do site/); assert.match(skill, /Estilos ligados: A câmera que nunca desliga, Rolagem de lado\./);
  assert.match(skill, /data-motion-site="camera lado"/); assert.ok(!/Revelar ao rolar/.test(skill));
  assert.deepEqual(readdirSync(join(pastaS, 'motion-site')).sort(), ['site.css', 'site.js']);
});
test('11H a vitrine mostra Motion do site, com interruptor em cada estilo, e grava motionSite com a mesa', () => {
  const f = readFileSync(join(SCRIPTS, '..', 'vitrine', 'fonte.html'), 'utf8');
  assert.match(f, /id="motion-site"/); assert.match(f, /\['motion', 'Movimento', 'Motion do site'/); assert.match(f, /role="switch" data-msc=/);
  assert.match(f, /const motionSite = forcar && 'motionSite' in forcar/); assert.match(f, /motionSite: a\.motionSite \?\? null/);
  assert.match(f, /prefers-reduced-motion:reduce\)\{#motion-site \*/); assert.match(f, /Usar estes estilos/);
  const m = readFileSync(join(SCRIPTS, '..', 'vitrine', 'montar.mjs'), 'utf8'); assert.match(m, /motionSite: motionSiteDoDs\(d, motionSite\)/);
});
test('11I estilo das imagens: padrão, régua e texto', async () => {
  const { ESTILO_IMAGEM, FORMATOS_IMAGEM, GERADORES_IMAGEM, imagensDoDs, problemasDasImagens, textoDoEstiloImagem, REGRA_LUGARES } = await import('../imagens.mjs');
  assert.deepEqual(Object.keys(ESTILO_IMAGEM), ['luz', 'fundo', 'angulo']); assert.equal(FORMATOS_IMAGEM.length, 4); assert.equal(GERADORES_IMAGEM[0][0], 'canva');
  assert.deepEqual(imagensDoDs({}), { estilo: { luz: 'manha', fundo: 'liso', angulo: 'lado' } });
  assert.deepEqual(imagensDoDs({ imagens: { estilo: { luz: 'tarde', angulo: 'voando' } } }), { estilo: { luz: 'tarde', fundo: 'liso', angulo: 'lado' } });
  assert.deepEqual(problemasDasImagens(null), []); assert.deepEqual(problemasDasImagens({ estilo: { luz: 'estudio', fundo: 'lugar', angulo: 'perto' } }), []);
  assert.match(problemasDasImagens({ estilo: { luz: 'noite' } }).join(), /"noite" não é uma opção de luz/);
  assert.match(problemasDasImagens({ estilo: { cor: 'x' } }).join(), /"cor" não é uma escolha/);
  assert.match(problemasDasImagens({ estilo: {}, fotos: [] }).join(), /"fotos" não é um campo/);
  assert.match(problemasDasImagens([]).join(), /\{ estilo \}/);
  assert.equal(textoDoEstiloImagem({ luz: 'tarde' }), 'Luz: fim de tarde; Fundo: liso, tom sobre tom; Ângulo: de lado, na altura do olho');
  assert.match(REGRA_LUGARES, /o que é a imagem, o papel dela na tela e o movimento/);
});
test('11I a regra dos lugares de imagem está na biblioteca-base, ligada', async () => {
  const { lerRegras, regrasLigadas } = await import('../regras.mjs');
  const r = lerRegras().find((x) => x.id === 'respiro-lugar-imagem-diz-o-que-e');
  assert.ok(r && !r.opcional); assert.ok(regrasLigadas({}).some((x) => (x.id || x) === r.id));
});
test('11I o estilo das imagens escolhido na vitrine chega ao ds.json; estilo inválido é recusado', () => {
  const p = pasta(); const arq = dsNaPasta(p, 'teste-1', 1);
  const base = { nome: 'teste-1', titulo: 'Teste 1', base: null, versao: 2, versaoNaPasta: 1, camadas: { ...SALVIA.camadas }, proporcao: SALVIA.proporcao, historico: [{ versao: 2, data: '2026-12-03', mudou: 'luz das imagens → Fim de tarde' }], pendentes: [] };
  const ruim = sincronizar(p, { ...base, imagens: { estilo: { luz: 'noite' } } });
  assert.notEqual(ruim.codigo, 0); assert.match(ruim.erro + JSON.stringify(ruim.saida), /Imagens inválidas/);
  const r = sincronizar(p, { ...base, imagens: { estilo: { luz: 'tarde', fundo: 'lugar', angulo: 'cima' } } });
  assert.equal(r.codigo, 0, r.erro); assert.deepEqual(r.saida.imagens, { estilo: { luz: 'tarde', fundo: 'lugar', angulo: 'cima' } });
  assert.deepEqual(ler(arq).imagens, { estilo: { luz: 'tarde', fundo: 'lugar', angulo: 'cima' } });
});
test('11I a exportação leva a regra dos lugares e o estilo das imagens', () => {
  const p = pasta(); const arq = dsNaPasta(p, 'teste-1', 1);
  writeFileSync(arq, JSON.stringify({ ...ler(arq), imagens: { estilo: { luz: 'estudio', fundo: 'liso', angulo: 'perto' } } }, null, 2));
  const destino = mkdtempSync(join(tmpdir(), 'dn-f11-exp-'));
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'exportar.mjs'), '--ds', 'teste-1', '--destino', destino, '--camadas', 'tudo'], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: p } });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const skill = readFileSync(join(destino, '.claude', 'skills', 'ds-teste-1', 'SKILL.md'), 'utf8');
  assert.match(skill, /## Imagens/); assert.match(skill, /Layout primeiro, imagem depois/); assert.match(skill, /Luz: estúdio, sem sombra; Fundo: liso, tom sobre tom; Ângulo: bem de perto/);
});
test('11I a vitrine mostra Criar imagens, pede ao Claude (tipo imagem) e grava o estilo com a mesa', () => {
  const f = readFileSync(join(SCRIPTS, '..', 'vitrine', 'fonte.html'), 'utf8');
  assert.match(f, /id="imagens-cria"/); assert.match(f, /\['imagens', 'Imagens', 'Criar imagens'/); assert.match(f, /tipo: 'imagem'/); assert.match(f, /NV\.pedidos\.get\('geradores'\)/);
  assert.match(f, /const imagens = forcar && 'imagens' in forcar/); assert.match(f, /imagens: a\.imagens \?\? null/); assert.match(f, /prefers-reduced-motion:reduce\)\{#imagens-cria \*/);
  assert.match(f, /Nenhum gerador de imagem está ligado/); assert.match(f, /\/_blob\//);
  const n = readFileSync(join(SCRIPTS, '..', 'vitrine', 'novo.js'), 'utf8'); assert.match(n, /imagensRedesenhar\(\)/);
  const c = readFileSync(join(SCRIPTS, '..', 'commands', 'ds-vitrine.md'), 'utf8'); assert.match(c, /\*\*Pedido de imagem\*\*/); assert.match(c, /pedidos\/geradores/); assert.match(c, /sem-gerador/);
});
// ---- 11J · agente pesquisador e Evoluções da IA ----
const EVO = () => import('../evolucao.mjs');
const REGRAS = () => import('../regras.mjs');
const propostaBoa = (id = 'celular-acao-no-polegar', extra = {}) => ({ id, origem: 'internet', grupo: 'Celular', titulo: 'O botão principal fica onde o polegar alcança no celular',
  porque: 'Alvo grande e perto é mais rápido de acertar. No celular, embaixo é mais fácil.', medida: 'Ação principal no terço de baixo, com 48 px de altura.',
  erroComum: 'Botão de comprar no alto da tela.', fonte: { nome: 'Nielsen Norman Group', link: 'https://www.nngroup.com/articles/fitts-law/' }, ajusta: null,
  antes: [{ t: 'primario', x: 'Comprar' }, { t: 'empurra' }, { t: 'linha', w: 60 }], depois: [{ t: 'linha' }, { t: 'empurra' }, { t: 'primario', x: 'Comprar', largo: true }], ...extra });
test('11J a régua da proposta cobra o formato das regras, a fonte e o desenho sem HTML', async () => {
  const { problemasDaProposta } = await EVO();
  assert.deepEqual(problemasDaProposta(propostaBoa()), []);
  assert.match(problemasDaProposta(propostaBoa('x', { fonte: { nome: 'Blog' } })).join(), /precisa de fonte\.link/);
  assert.match(problemasDaProposta(propostaBoa('botao-botao-principal-area')).join(), /já existe uma regra/);
  assert.match(problemasDaProposta(propostaBoa('x', { grupo: 'Outro' })).join(), /grupo é um destes/);
  assert.match(problemasDaProposta(propostaBoa('x', { antes: [{ t: 'div', x: '<b>' }] })).join(), /parte "div" não existe/);
  assert.match(problemasDaProposta(propostaBoa('x', { ajusta: 'nao-existe' })).join(), /ajusta aponta/);
  assert.deepEqual(problemasDaProposta(propostaBoa('x', { origem: 'dentro', fonte: { nome: 'Biblioteca de cartões, cartão de preço' } })), []);
});
test('11J a rodada guarda no máximo 5 e nunca repete as recusadas', async () => {
  const { gravarRodada, lerEvolucoes, MAX_PROPOSTAS } = await EVO();
  const p = pasta(); writeFileSync(join(p, 'recusadas.json'), JSON.stringify([{ id: 'serifa', titulo: 'Usar só fontes com serifa em títulos', em: '2026-11-26' }]));
  const lista = [propostaBoa('a-1'), propostaBoa('serifa-2', { titulo: 'Usar só fontes com SERIFA em títulos!' }), propostaBoa('a-1'), propostaBoa('ruim', { fonte: {} }),
    ...[2, 3, 4, 5, 6, 7].map((i) => propostaBoa(`a-${i}`, { titulo: `Proposta número ${i} da rodada` }))];
  const r = gravarRodada(lista, { fontes: 41, modelo: 'Opus 5.5', em: '2026-12-03T07:02:00Z' }, p);
  assert.equal(MAX_PROPOSTAS, 5); assert.deepEqual(r.aceitas.map((x) => x.id), ['a-1', 'a-2', 'a-3', 'a-4', 'a-5']);
  assert.deepEqual(r.fora.map((x) => x.motivo.slice(0, 18)), ['o dono já recusou', 'repetida nesta rod', 'fonte.nome é obrig', 'passou de 5 propos', 'passou de 5 propos']);
  const ev = lerEvolucoes(p); assert.equal(ev.propostas.length, 5); assert.deepEqual(ev.rodadas[0], { em: '2026-12-03T07:02:00Z', fontes: 41, propostas: 5, internet: 5, dentro: 0, modelo: 'Opus 5.5' });
});
test('11J subir escreve a regra opcional com a data; recusar guarda para não propor de novo', async () => {
  const { gravarRodada, decidir, lerEvolucoes, textoDaRegra, pedidoDaProposta } = await EVO(); const { lerRegras, PASTA_REGRAS, regrasLigadas, regrasDoDs } = await REGRAS();
  const p = pasta(); const pr = join(p, 'regras'); cpSync(PASTA_REGRAS, pr, { recursive: true });
  gravarRodada([propostaBoa('celular-acao-no-polegar'), propostaBoa('cor-sem-serifa', { titulo: 'Usar só fontes com serifa em títulos', grupo: 'Cor e leitura' })], {}, p, lerRegras(pr));
  assert.match(textoDaRegra(propostaBoa(), '2026-12-03'), /^\*\*O botão principal fica onde o polegar alcança no celular\.\*\* <!-- id: celular-acao-no-polegar opcional 2026-12-03 -->\nAlvo grande[\s\S]*\nMedida: [\s\S]*\nErro comum: [\s\S]*\nFonte: \[Nielsen Norman Group\]\(https:/);
  decidir('celular-acao-no-polegar', 'subir', { pasta: p, pastaRegras: pr, data: '2026-12-03' });
  const r = lerRegras(pr).find((x) => x.id === 'celular-acao-no-polegar');
  assert.deepEqual([r.opcional, r.novidade, r.grupo, r.arquivo], [true, '2026-12-03', 'Celular', '07-celular.md']);
  assert.match(r.frase, /Alvo grande e perto/);
  assert.ok(!regrasLigadas({}, lerRegras(pr)).includes(r.id), 'chega desligada');
  assert.ok(regrasLigadas({ regras: { ligadas: [r.id] } }, lerRegras(pr)).includes(r.id), 'cada pessoa liga');
  assert.deepEqual(regrasDoDs({ regras: { ligadas: [r.id] } }, lerRegras(pr)).ligadas, [r.id]);
  decidir('cor-sem-serifa', 'nao', { pasta: p, pastaRegras: pr, data: '2026-12-03' });
  const ev = lerEvolucoes(p); assert.equal(ev.propostas.length, 0); assert.deepEqual(ev.decididas.map((d) => d.decisao), ['subir', 'nao']); assert.equal(ev.recusadas[0].id, 'cor-sem-serifa');
  assert.throws(() => decidir('cor-sem-serifa', 'subir', { pasta: p, pastaRegras: pr }), /não há proposta/);
  const doc = pedidoDaProposta(propostaBoa(), 'x'); assert.deepEqual([doc.tipo, doc.nome, doc.estado, doc.decisao], ['evolucao', 'evolucao-celular-acao-no-polegar', 'proposta', null]);
});
test('11J a exportação não chama de "desligada pelo dono" a regra opcional que a pessoa não ligou', () => {
  const e = readFileSync(join(SCRIPTS, 'levar.mjs'), 'utf8'); assert.match(e, /listaRegras\.filter\(\(r\) => !r\.opcional && desligadas\.includes\(r\.id\)\)/);
});
test('11J a vitrine mostra Evoluções da IA: vista do dono só na fábrica e para quem edita; Novidades liga na mesa', () => {
  const f = readFileSync(join(SCRIPTS, '..', 'vitrine', 'fonte.html'), 'utf8');
  assert.match(f, /id="evolucoes-ia"/); assert.match(f, /\['evolucoes', 'Regras', 'Evoluções da IA'/); assert.match(f, /function evDono\(\) \{ return !!\(D\.evolucao && D\.evolucao\.dono\) && typeof NV !== 'undefined' && !!NV\.edita; \}/);
  assert.match(f, /p\?\.tipo === 'evolucao'/); assert.match(f, /estado: 'enviado', decididoEm/); assert.match(f, /rgPor\(l\.dataset\.evlig/); assert.match(f, /rel="noopener noreferrer"/);
  assert.match(f, /prefers-reduced-motion:reduce\)\{#evolucoes-ia \*/);
  const m = readFileSync(join(SCRIPTS, '..', 'vitrine', 'montar.mjs'), 'utf8'); assert.match(m, /evolucao: \{ dono: ehFabrica\(\)/); assert.match(m, /novidade \? \{ novidade \}/);
  const n = readFileSync(join(SCRIPTS, '..', 'vitrine', 'novo.js'), 'utf8'); assert.match(n, /evolucoesRedesenhar\(\)/); assert.match(n, /'evolucao', 'evolucoes'\]\.includes\(p\.tipo\)/);
  const c = readFileSync(join(SCRIPTS, '..', 'commands', 'ds-vitrine.md'), 'utf8'); assert.match(c, /\*\*Decisão do dono\*\*/);
  const a = readFileSync(join(SCRIPTS, '..', 'agents', 'pesquisador-ds.md'), 'utf8'); assert.match(a, /^---\nname: pesquisador-ds\n/); assert.match(a, /model: opus/); assert.match(a, /No máximo 5 propostas/); assert.match(a, /recusadas\.json/);
  const d = readFileSync(join(SCRIPTS, '..', 'commands', 'ds-evolucao.md'), 'utf8'); assert.match(d, /pesquisador-ds/); assert.match(d, /evolucao\.mjs subir ID/);
});
test('11J o script recusa rodar fora da fábrica', async () => {
  const { ehFabrica } = await EVO();
  assert.equal(ehFabrica(join(tmpdir(), 'plugins', 'cache', 'dn', 'dn-design-system')), false);
  assert.equal(ehFabrica(mkdtempSync(join(tmpdir(), 'dn-f11-nf-'))), false);
});
// ---- 11L · acabamento: o nome da lei fica só na fonte ----
test('11L a régua recusa o nome da lei no texto da proposta e aceita na fonte', async () => {
  const { problemasDaProposta } = await EVO();
  const semLei = { porque: 'Alvo grande e perto é mais rápido de acertar. No celular, embaixo é mais fácil.' };
  assert.deepEqual(problemasDaProposta(propostaBoa('x', { ...semLei, fonte: { nome: 'Nielsen Norman Group · Lei de Fitts', link: 'https://www.nngroup.com/articles/fitts-law/' } })), []);
  assert.match(problemasDaProposta(propostaBoa('x', { porque: 'A Lei de Fitts diz que alvo grande e perto é mais rápido de acertar.' })).join(), /nome da lei vai só em fonte\.nome, não em porque/);
  assert.match(problemasDaProposta(propostaBoa('x', { ...semLei, titulo: 'Efeito von Restorff no botão principal' })).join(), /não em titulo/);
  assert.match(problemasDaProposta(propostaBoa('x', { ...semLei, medida: 'Seguir a lei de Hick: até 7 itens.' })).join(), /não em medida/);
  const a = readFileSync(join(SCRIPTS, '..', 'agents', 'pesquisador-ds.md'), 'utf8'); assert.match(a, /O nome da lei fica só na fonte/); assert.doesNotMatch(a, /"porque": "A Lei/);
});
