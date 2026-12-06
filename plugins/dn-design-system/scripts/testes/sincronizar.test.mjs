// Testes do sincronizar.mjs (banco da vitrine → pasta pessoal). Rode: node --test scripts/testes/
// Sempre numa pasta pessoal temporária (DN_DS_PASTA), nunca a real.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
const SALVIA = JSON.parse(readFileSync(join(SCRIPTS, '..', 'design-systems', 'salvia', 'ds.json'), 'utf8'));

function pasta() { return mkdtempSync(join(tmpdir(), 'dn-sinc-')); }
function dsNaPasta(p, nome, versao) {
  const arq = join(p, 'design-systems', nome, 'ds.json');
  mkdirSync(dirname(arq), { recursive: true });
  writeFileSync(arq, JSON.stringify({ ...SALVIA, nome, titulo: 'Teste 1', versao, historico: [{ versao: 1, data: '2026-12-01', mudou: 'criação' }] }, null, 2));
  return arq;
}
function sincronizar(p, doc, ...extra) {
  const arq = join(p, `doc-${Math.random().toString(36).slice(2)}.json`);
  writeFileSync(arq, JSON.stringify(doc));
  const r = spawnSync(process.execPath, [join(SCRIPTS, 'sincronizar.mjs'), arq, ...extra], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: p } });
  const linhas = (r.stdout || '').trim().split('\n');
  return { codigo: r.status, saida: JSON.parse(linhas[linhas.length - 1]), erro: r.stderr };
}
const ler = (arq) => JSON.parse(readFileSync(arq, 'utf8'));
const propNova = SALVIA.proporcao.map((f) => ({ ...f, pct: { fundo: 50, secundaria: 35, primaria: 15 }[f.token] }));
const docTeste = (extra = {}) => ({ nome: 'teste-1', titulo: 'Teste 1', base: null, versao: 3, versaoNaPasta: 1,
  camadas: { ...SALVIA.camadas, botoes: { primario: 'bloco', secundario: 'base', outros: 'contorno' } }, proporcao: propNova, // outros: papel antigo, ignorado
  historico: [{ versao: 2, data: '2026-12-02', mudou: 'botão primário em bloco' }, { versao: 3, data: '2026-12-02', mudou: 'proporção 50/35/15' }],
  pendentes: [], ...extra });

test('DS da pessoa v1 → banco v3: troca de papel e proporção, gravado como v3', () => {
  const p = pasta();
  const arq = dsNaPasta(p, 'teste-1', 1);
  const r = sincronizar(p, docTeste());
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(r.saida, { nome: 'teste-1', ok: true, versaoNaPasta: 3, esperando: [] });
  const ds = ler(arq);
  assert.equal(ds.versao, 3);
  assert.deepEqual(ds.camadas.botoes, { primario: 'bloco' });
  assert.deepEqual(ds.proporcao.map((f) => `${f.token}=${f.pct}`), ['fundo=50', 'secundaria=35', 'primaria=15']);
  assert.equal(ds.proporcao[0].uso, SALVIA.proporcao[0].uso);
  const ult = ds.historico.at(-1);
  assert.equal(ult.versao, 3);
  assert.match(ult.mudou, /botão primário em bloco; proporção 50\/35\/15/);
  assert.deepEqual(ult.trocas, [{ camada: 'botoes', papel: 'primario', de: 'base', para: 'bloco' }]);
  rmSync(p, { recursive: true, force: true });
});

test('repetido não faz nada (versaoNaPasta já em dia, ou pasta já igual ao banco)', () => {
  const p = pasta();
  const arq = dsNaPasta(p, 'teste-1', 1);
  sincronizar(p, docTeste());
  const antes = readFileSync(arq, 'utf8');
  const r = sincronizar(p, docTeste({ versaoNaPasta: 3 }));
  assert.equal(r.codigo, 0); assert.equal(r.saida.nada, true); assert.equal(r.saida.versaoNaPasta, 3);
  // o Claude não chegou a gravar versaoNaPasta: a pasta já está na v3 igual ao banco, não é conflito
  const r2 = sincronizar(p, docTeste());
  assert.equal(r2.codigo, 0); assert.equal(r2.saida.jaEstava, true); assert.equal(r2.saida.versaoNaPasta, 3);
  assert.equal(readFileSync(arq, 'utf8'), antes);
  rmSync(p, { recursive: true, force: true });
});

test('exemplo → "o seu": cria salvia-meu a partir do exemplo, na versão do banco', () => {
  const p = pasta();
  const r = sincronizar(p, { nome: 'salvia-meu', titulo: 'Sálvia (minha)', base: 'salvia', versao: 2, versaoNaPasta: null,
    camadas: { ...SALVIA.camadas, forma: 'reta' }, proporcao: SALVIA.proporcao, historico: [{ versao: 2, mudou: 'forma reta' }] });
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(r.saida.versaoNaPasta, 2);
  const ds = ler(join(p, 'design-systems', 'salvia-meu', 'ds.json'));
  assert.equal(ds.nome, 'salvia-meu'); assert.equal(ds.titulo, 'Sálvia (minha)'); assert.equal(ds.versao, 2);
  assert.equal(ds.camadas.forma, 'reta');
  assert.deepEqual(ds.historico[0].deExemplo, { nome: 'salvia', versao: SALVIA.versao });
  // o exemplo do plugin não mudou
  assert.deepEqual(JSON.parse(readFileSync(join(SCRIPTS, '..', 'design-systems', 'salvia', 'ds.json'), 'utf8')), SALVIA);
  rmSync(p, { recursive: true, force: true });
});

test('conflito: a pasta mudou por fora; nada muda e a saída diz as duas versões', () => {
  const p = pasta();
  const arq = dsNaPasta(p, 'teste-1', 2);
  const antes = readFileSync(arq, 'utf8');
  const r = sincronizar(p, docTeste());
  assert.equal(r.codigo, 2);
  assert.equal(r.saida.ok, false);
  assert.deepEqual(r.saida.conflito, { banco: 3, pasta: 2, esperada: 1 });
  assert.equal(r.saida.versaoNaPasta, 1);
  assert.equal(readFileSync(arq, 'utf8'), antes);
  rmSync(p, { recursive: true, force: true });
});

test('estilo pendente da Internet fica esperando; o resto sincroniza', () => {
  const p = pasta();
  const arq = dsNaPasta(p, 'teste-1', 1);
  const r = sincronizar(p, docTeste({ versao: 2, proporcao: SALVIA.proporcao, historico: [],
    camadas: { ...SALVIA.camadas, forma: 'reta', botoes: { primario: 'base', secundario: 'uiverse-ainda-nao' } },
    pendentes: [{ peca: 'botoes', papel: 'secundario', estilo: 'uiverse-ainda-nao', pedido: 'estilo-1' }] }));
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(r.saida.versaoNaPasta, 2);
  assert.deepEqual(r.saida.esperando.map((e) => `${e.peca}.${e.papel}=${e.estilo}`), ['botoes.secundario=uiverse-ainda-nao']);
  const ds = ler(arq);
  assert.equal(ds.versao, 2); assert.equal(ds.camadas.forma, 'reta'); assert.equal(ds.camadas.botoes, 'base');
  assert.match(ds.historico.at(-1).mudou, /esperando: botoes\.secundario=uiverse-ainda-nao/);
  // só o pendente (nada mais a trocar): a versão anda mesmo assim
  const r2 = sincronizar(p, docTeste({ versao: 3, versaoNaPasta: 2, proporcao: SALVIA.proporcao, historico: [],
    camadas: { ...SALVIA.camadas, forma: 'reta', botoes: { secundario: 'uiverse-ainda-nao' } } }));
  assert.equal(r2.codigo, 0, r2.erro); assert.equal(r2.saida.esperando.length, 1);
  assert.equal(ler(arq).versao, 3);
  rmSync(p, { recursive: true, force: true });
});

test('--seco não grava; documento adulterado recusa', () => {
  const p = pasta();
  const arq = dsNaPasta(p, 'teste-1', 1);
  const antes = readFileSync(arq, 'utf8');
  const r = sincronizar(p, docTeste(), '--seco');
  assert.equal(r.codigo, 0, r.erro); assert.equal(r.saida.seco, true); assert.equal(r.saida.versaoNaPasta, 1);
  assert.equal(readFileSync(arq, 'utf8'), antes);
  const r2 = sincronizar(p, docTeste({ nome: '../fora' }));
  assert.equal(r2.codigo, 1); assert.match(r2.saida.erro, /Nome inválido/);
  const r3 = sincronizar(p, docTeste({ camadas: { botoes: 'x; rm -rf' } }));
  assert.equal(r3.codigo, 1);
  assert.ok(!existsSync(join(p, 'design-systems', 'fora')));
  rmSync(p, { recursive: true, force: true });
});

// ---- Fatia 10B: cores trocadas à mão viram a paleta própria do design system ----
const PAL_SALVIA = JSON.parse(readFileSync(join(SCRIPTS, '..', 'biblioteca', 'cores', 'salvia.json'), 'utf8'));
const docCores = (tokens, extra = {}) => ({ nome: 'teste-1', titulo: 'Teste 1', base: null, versao: 2, versaoNaPasta: 1, camadas: { ...SALVIA.camadas },
  proporcao: SALVIA.proporcao, cores: tokens ? { base: 'salvia', tokens } : null, historico: [{ versao: 2, data: '2026-12-02', mudou: 'Principal → #1F47FF' }], pendentes: [], ...extra });
const paletaDe = (p, id) => ler(join(p, 'biblioteca', 'cores', `${id}.json`));

test('cores trocadas: cria a paleta própria (base + trocadas + variações) e aponta camadas.cores para ela', () => {
  const p = pasta();
  const arq = dsNaPasta(p, 'teste-1', 1);
  const r = sincronizar(p, docCores({ primaria: '#1f47ff', sucesso: '#0A4F22' }));
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(r.saida.versaoNaPasta, 2); assert.equal(r.saida.paleta, 'teste-1'); assert.deepEqual(r.saida.contraste, []);
  const pal = paletaDe(p, 'teste-1');
  assert.equal(pal.propriaDe, 'teste-1'); assert.equal(pal.base, 'salvia'); assert.equal(pal.tema, 'claro');
  assert.deepEqual(pal.trocadas, { primaria: '#1F47FF', sucesso: '#0A4F22' });
  assert.equal(pal.tokens.primaria, '#1F47FF'); assert.equal(pal.tokens.sucesso, '#0A4F22');
  // o que ninguém tocou fica igual à base; "texto sobre a principal" não muda sozinho
  assert.equal(pal.tokens.fundo, PAL_SALVIA.tokens.fundo); assert.equal(pal.tokens['sobre-primaria'], PAL_SALVIA.tokens['sobre-primaria']);
  assert.equal(pal.tokens.secundaria, PAL_SALVIA.tokens.secundaria); assert.equal(pal.tokens['secundaria-suave'], PAL_SALVIA.tokens['secundaria-suave']);
  // as variações da principal acompanham a cor nova
  for (const k of ['primaria-forte', 'primaria-suave', 'texto-primaria']) { assert.match(pal.tokens[k], /^#[0-9A-F]{6}$/); assert.notEqual(pal.tokens[k], PAL_SALVIA.tokens[k]); }
  assert.deepEqual(Object.keys(pal.tokens), Object.keys(PAL_SALVIA.tokens));
  // "aceitos" só dos pares intocados: os dois da Sálvia falam da principal, então saem; o nome de cor da principal também
  assert.equal(pal.aceitos, undefined); assert.equal(pal.nomesCores.primaria, undefined); assert.equal(pal.nomesCores.fundo, PAL_SALVIA.nomesCores.fundo);
  const ds = ler(arq);
  assert.equal(ds.versao, 2); assert.equal(ds.camadas.cores, 'teste-1');
  assert.deepEqual(ds.historico.at(-1).trocas, [{ camada: 'cores', de: 'salvia', para: 'teste-1' }]);
  assert.match(ds.historico.at(-1).mudou, /Principal → #1F47FF/);
  // a paleta do plugin não mudou
  assert.deepEqual(JSON.parse(readFileSync(join(SCRIPTS, '..', 'biblioteca', 'cores', 'salvia.json'), 'utf8')), PAL_SALVIA);
  rmSync(p, { recursive: true, force: true });
});

test('cores trocadas de novo: a mesma paleta própria é regravada, a versão anda e o contraste reprovado fica anotado sem bloquear', () => {
  const p = pasta();
  const arq = dsNaPasta(p, 'teste-1', 1);
  sincronizar(p, docCores({ primaria: '#1F47FF', sucesso: '#0A4F22' }));
  const r = sincronizar(p, docCores({ primaria: '#FFE600' }, { versao: 3, versaoNaPasta: 2, historico: [{ versao: 3, mudou: 'Principal → #FFE600' }] }));
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(r.saida.versaoNaPasta, 3); assert.equal(r.saida.paleta, 'teste-1');
  assert.ok(r.saida.contraste.some((x) => x.startsWith('sobre-primaria / primaria')), JSON.stringify(r.saida.contraste));
  const pal = paletaDe(p, 'teste-1');
  assert.deepEqual(pal.trocadas, { primaria: '#FFE600' });
  assert.equal(pal.tokens.primaria, '#FFE600'); assert.equal(pal.tokens['sobre-primaria'], '#FFFFFF'); // nada corrigido
  assert.equal(pal.tokens.sucesso, PAL_SALVIA.tokens.sucesso); // o que deixou de ser trocado volta à base
  const ds = ler(arq);
  assert.equal(ds.versao, 3); assert.equal(ds.camadas.cores, 'teste-1');
  assert.match(ds.historico.at(-1).mudou, /contraste baixo, mantido como escolhido: .*sobre-primaria \/ primaria/);
  assert.deepEqual(ds.historico.at(-1).cores, { paleta: 'teste-1', trocadas: { primaria: '#FFE600' } });
  // sem cores no documento e com a paleta de base nas camadas: volta para a paleta da biblioteca
  const r2 = sincronizar(p, docCores(null, { versao: 4, versaoNaPasta: 3, historico: [{ versao: 4, mudou: 'Principal volta à cor da paleta' }] }));
  assert.equal(r2.codigo, 0, r2.erro); assert.equal(r2.saida.paleta, undefined);
  assert.equal(ler(arq).camadas.cores, 'salvia'); assert.equal(ler(arq).versao, 4);
  rmSync(p, { recursive: true, force: true });
});

test('cores trocadas: o nome do design system já é de outra paleta, a própria vira NOME-2 e a outra fica intacta', () => {
  const p = pasta();
  const arqPal = join(p, 'biblioteca', 'cores', 'teste-1.json');
  mkdirSync(dirname(arqPal), { recursive: true });
  const original = JSON.stringify({ nome: 'Teste 1', tema: 'claro', tokens: PAL_SALVIA.tokens }, null, 2);
  writeFileSync(arqPal, original);
  const arq = join(p, 'design-systems', 'teste-1', 'ds.json');
  mkdirSync(dirname(arq), { recursive: true });
  writeFileSync(arq, JSON.stringify({ ...SALVIA, nome: 'teste-1', titulo: 'Teste 1', versao: 1, camadas: { ...SALVIA.camadas, cores: 'teste-1' }, historico: [{ versao: 1, data: '2026-12-01', mudou: 'criação' }] }, null, 2));
  const r = sincronizar(p, docCores({ fundo: '#FFFFFF' }, { camadas: { ...SALVIA.camadas, cores: 'teste-1' }, cores: { base: 'teste-1', tokens: { fundo: '#FFFFFF' } } }));
  assert.equal(r.codigo, 0, r.erro); assert.equal(r.saida.paleta, 'teste-1-2');
  assert.equal(readFileSync(arqPal, 'utf8'), original);
  const pal = paletaDe(p, 'teste-1-2');
  assert.equal(pal.base, 'teste-1'); assert.equal(pal.propriaDe, 'teste-1'); assert.equal(pal.tokens.fundo, '#FFFFFF');
  assert.equal(ler(arq).camadas.cores, 'teste-1-2');
  // a página voltou a mandar a paleta própria como base: vale a base dela, com o que já estava trocado
  const r2 = sincronizar(p, docCores({ texto: '#111111' }, { versao: 3, versaoNaPasta: 2, camadas: { ...SALVIA.camadas, cores: 'teste-1-2' }, cores: { base: 'teste-1-2', tokens: { texto: '#111111' } } }));
  assert.equal(r2.codigo, 0, r2.erro); assert.equal(r2.saida.paleta, 'teste-1-2');
  assert.deepEqual(paletaDe(p, 'teste-1-2').trocadas, { fundo: '#FFFFFF', texto: '#111111' });
  assert.equal(paletaDe(p, 'teste-1-2').base, 'teste-1');
  rmSync(p, { recursive: true, force: true });
});

test('exemplo → "o seu" com cores trocadas: nasce o design system e a paleta própria dele', () => {
  const p = pasta();
  const r = sincronizar(p, { nome: 'salvia-meu', titulo: 'Sálvia (meu)', base: 'salvia', versao: 2, versaoNaPasta: null, camadas: { ...SALVIA.camadas },
    proporcao: SALVIA.proporcao, cores: { base: 'salvia', tokens: { secundaria: '#123456' } }, historico: [{ versao: 2, mudou: 'Secundária (blocos) → #123456' }] });
  assert.equal(r.codigo, 0, r.erro); assert.equal(r.saida.paleta, 'salvia-meu');
  const ds = ler(join(p, 'design-systems', 'salvia-meu', 'ds.json'));
  assert.equal(ds.versao, 2); assert.equal(ds.camadas.cores, 'salvia-meu');
  const pal = paletaDe(p, 'salvia-meu');
  assert.equal(pal.tokens.secundaria, '#123456'); assert.match(pal.tokens['secundaria-suave'], /^#[0-9A-F]{6}$/);
  assert.equal(pal.nome, 'Sálvia (meu) · cores próprias');
  // os pares aceitos da Sálvia falam da principal, que ninguém tocou: continuam aceitos
  assert.deepEqual(pal.aceitos, PAL_SALVIA.aceitos);
  rmSync(p, { recursive: true, force: true });
});

test('cores adulteradas recusam e nada é gravado; --seco com cores também não grava', () => {
  const p = pasta();
  const arq = dsNaPasta(p, 'teste-1', 1);
  const antes = readFileSync(arq, 'utf8');
  const casos = [
    [docCores({ 'cor-que-nao-existe': '#112233' }), /não tem a cor/],
    [docCores({ primaria: '#FFF' }), /Cor inválida/],
    [docCores({ primaria: 'red; } body { display:none' }), /Cor inválida/],
    [docCores({ primaria: '#12345G' }), /Cor inválida/],
    [docCores(Object.fromEntries(Array.from({ length: 41 }, (_, i) => [`t${i}`, '#112233']))), /demais/],
    [docCores({ primaria: '#112233' }, { cores: { base: '../salvia', tokens: { primaria: '#112233' } } }), /base inválida/],
    [docCores({ primaria: '#112233' }, { cores: { base: 'nao-existe', tokens: { primaria: '#112233' } } }), /não existe/],
    [docCores({ primaria: '#112233' }, { cores: { base: 'salvia', tokens: ['#112233'] } }), /objeto/],
    [docCores({ primaria: '#112233' }, { cores: 'salvia' }), /base, tokens/],
  ];
  for (const [doc, padrao] of casos) {
    const r = sincronizar(p, doc);
    assert.equal(r.codigo, 1, JSON.stringify(doc.cores)); assert.match(r.saida.erro, padrao);
  }
  const r = sincronizar(p, docCores({ primaria: '#1F47FF' }), '--seco');
  assert.equal(r.codigo, 0, r.erro); assert.equal(r.saida.seco, true); assert.equal(r.saida.paleta, 'teste-1'); assert.equal(r.saida.versaoNaPasta, 1);
  assert.equal(readFileSync(arq, 'utf8'), antes);
  assert.ok(!existsSync(join(p, 'biblioteca', 'cores')));
  rmSync(p, { recursive: true, force: true });
});

// Fatia 10C: textura do fundo e dos cartões (relevos da biblioteca do plugin)
const docTextura = (textura, extra = {}) => ({ nome: 'teste-1', titulo: 'Teste 1', base: null, versao: 2, versaoNaPasta: 1, camadas: { ...SALVIA.camadas }, proporcao: SALVIA.proporcao,
  textura, historico: [{ versao: 2, data: '2026-12-03', mudou: 'Textura do fundo → Fibra de carbono' }], pendentes: [], ...extra });

test('textura: vai para o ds.json na versão do banco, sozinha ou junto com uma troca; repetir não faz nada', () => {
  const p = pasta();
  const arq = dsNaPasta(p, 'teste-1', 1);
  let r = sincronizar(p, docTextura({ fundo: 'carbono' }));
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(r.saida.textura, { fundo: 'carbono', cartao: 'liso' }); assert.equal(r.saida.versaoNaPasta, 2);
  let ds = ler(arq);
  assert.equal(ds.versao, 2); assert.deepEqual(ds.textura, { fundo: 'carbono', cartao: 'liso' });
  assert.deepEqual(ds.historico.at(-1).textura, { fundo: 'carbono', cartao: 'liso' }); assert.match(ds.historico.at(-1).mudou, /Fibra de carbono/);
  assert.deepEqual(ds.camadas, SALVIA.camadas);
  // junto com uma troca de estilo (quem grava a versão é o trocar.mjs; a textura entra no mesmo ds.json)
  r = sincronizar(p, docTextura({ fundo: 'carbono', cartao: 'ondas' }, { versao: 3, versaoNaPasta: 2, camadas: { ...SALVIA.camadas, cartoes: 'cheio' },
    historico: [{ versao: 3, data: '2026-12-03', mudou: 'Cartões → Cheio; Textura dos cartões → Ondas' }] }));
  assert.equal(r.codigo, 0, r.erro);
  ds = ler(arq);
  assert.equal(ds.versao, 3); assert.equal(ds.camadas.cartoes, 'cheio'); assert.deepEqual(ds.textura, { fundo: 'carbono', cartao: 'ondas' });
  assert.deepEqual(ds.historico.at(-1).textura, { fundo: 'carbono', cartao: 'ondas' });
  // a mesma textura de novo, numa versão nova sem mais nada: a versão anda e a textura fica
  r = sincronizar(p, docTextura({ fundo: 'carbono', cartao: 'ondas' }, { versao: 3, versaoNaPasta: 3, camadas: { ...SALVIA.camadas, cartoes: 'cheio' } }));
  assert.equal(r.codigo, 0, r.erro); assert.equal(r.saida.nada, true); assert.equal(r.saida.textura, undefined);
  // voltar ao liso também é uma mudança
  r = sincronizar(p, docTextura({ fundo: 'liso', cartao: 'liso' }, { versao: 4, versaoNaPasta: 3, camadas: { ...SALVIA.camadas, cartoes: 'cheio' } }));
  assert.equal(r.codigo, 0, r.erro); assert.deepEqual(ler(arq).textura, { fundo: 'liso', cartao: 'liso' }); assert.equal(ler(arq).versao, 4);
  rmSync(p, { recursive: true, force: true });
});

test('textura adulterada recusa e nada é gravado; --seco com textura também não grava', () => {
  const p = pasta();
  const arq = dsNaPasta(p, 'teste-1', 1);
  const antes = readFileSync(arq, 'utf8');
  for (const [tx, padrao] of [[{ fundo: '../carbono' }, /não existe/], [{ fundo: 'nao-existe' }, /não existe/], [{ teto: 'carbono' }, /lugar de textura/], ['carbono', /fundo, cartao/], [['carbono'], /fundo, cartao/],
    [{ fundo: 'url(x)' }, /não existe/]]) {
    const r = sincronizar(p, docTextura(tx));
    assert.equal(r.codigo, 1, JSON.stringify(tx)); assert.match(r.saida.erro, padrao);
  }
  const r = sincronizar(p, docTextura({ cartao: 'pontos' }), '--seco');
  assert.equal(r.codigo, 0, r.erro); assert.equal(r.saida.seco, true); assert.equal(r.saida.versaoNaPasta, 1);
  assert.equal(readFileSync(arq, 'utf8'), antes);
  rmSync(p, { recursive: true, force: true });
});

test('exportar: a textura do design system vai em texturas.css com as imagens; sem textura, nada disso', () => {
  const p = pasta(); const destino = pasta();
  const arq = dsNaPasta(p, 'teste-1', 1);
  const exportar = (...a) => spawnSync(process.execPath, [join(SCRIPTS, 'exportar.mjs'), '--ds', 'teste-1', '--destino', destino, ...a], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: p } });
  const skill = join(destino, '.claude', 'skills', 'ds-teste-1');
  let r = exportar(); assert.equal(r.status, 0, r.stderr);
  assert.ok(!existsSync(join(skill, 'texturas.css'))); assert.ok(!existsSync(join(skill, 'texturas'))); assert.doesNotMatch(readFileSync(join(skill, 'SKILL.md'), 'utf8'), /## Textura/);
  writeFileSync(arq, JSON.stringify({ ...ler(arq), textura: { fundo: 'carbono', cartao: 'ondas' } }, null, 2));
  r = exportar(); assert.equal(r.status, 0, r.stderr);
  const css = readFileSync(join(skill, 'texturas.css'), 'utf8');
  assert.match(css, /body\{background-color:var\(--fundo\);background-image:url\("texturas\/carbono\.png"\);background-size:96px auto\}/);
  assert.match(css, /\.cartao\{background-image:url\("texturas\/ondas\.png"\);background-size:180px auto\}/);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/); // nenhuma cor fixa
  assert.ok(existsSync(join(skill, 'texturas', 'carbono.png'))); assert.ok(existsSync(join(skill, 'texturas', 'ondas.png'))); assert.ok(!existsSync(join(skill, 'texturas', 'pontos.png')));
  const md = readFileSync(join(skill, 'SKILL.md'), 'utf8');
  assert.match(md, /## Textura/); assert.match(md, /Fibra de carbono/); assert.match(md, /texturas\.css/);
  // só os botões: a textura do fundo vai (as cores vão de apoio), a dos cartões não
  r = exportar('--camadas', 'botoes'); assert.equal(r.status, 0, r.stderr);
  const css2 = readFileSync(join(skill, 'texturas.css'), 'utf8');
  assert.match(css2, /carbono/); assert.doesNotMatch(css2, /ondas/); assert.ok(!existsSync(join(skill, 'texturas', 'ondas.png')));
  rmSync(p, { recursive: true, force: true }); rmSync(destino, { recursive: true, force: true });
});
