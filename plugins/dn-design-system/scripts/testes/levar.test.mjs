// Fatia 14 · "Levar para o Claude": a vitrine monta o mesmo que o /ds-exportar (uma fonte só), o plugin tem o formato
// do Claude Code e o zip abre. Rodar: node --test scripts/testes/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { listarDs, carregarDs, valorCamada, texturaDoDs, menuDoDs, transicoesDoDs, motionSiteDoDs, PECAS } from '../lib.mjs';
import { regrasDoDs, estiloDoDs, lerRegras } from '../regras.mjs';
import { imagensDoDs } from '../imagens.mjs';
import { coletarKit, codigoLevar } from '../kit.mjs';
import * as M from '../levar.mjs';

const kit = coletarKit();
// a página recebe o kit como JSON e roda o código embutido: o mesmo caminho aqui
const kitDaPagina = JSON.parse(JSON.stringify(kit));
const P = (0, eval)(codigoLevar());
const hoje = '2026-12-04';
const nomes = listarDs();
const igual = (a, b, onde) => {
  assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), `${onde}: arquivos diferentes`);
  for (const k of Object.keys(a)) {
    const x = a[k]; const y = b[k];
    if (typeof x === 'string') assert.equal(x, y, `${onde}: ${k}`);
    else assert.ok(Buffer.from(x).equals(Buffer.from(y)), `${onde}: ${k} (bytes)`);
  }
};

test('a página monta a skill igual ao /ds-exportar, em todo design system e em camadas soltas', () => {
  assert.ok(nomes.length >= 4);
  for (const n of nomes) {
    const ds = carregarDs(n);
    igual(M.montarSkill(ds, kit, { hoje }).arquivos, P.montarSkill(ds, kitDaPagina, { hoje }).arquivos, n);
  }
  const ds = carregarDs(nomes[0]);
  for (const c of ['botoes', 'avisos', 'movimento', 'cores', 'navegacao', 'regras', 'icones,campos'])
    igual(M.montarSkill(ds, kit, { camadas: c, hoje }).arquivos, P.montarSkill(ds, kitDaPagina, { camadas: c, hoje }).arquivos, `${nomes[0]} ${c}`);
});

test('o design system como a vitrine o tem (D.dss) monta o mesmo que o ds.json', () => {
  const lista = lerRegras();
  for (const n of nomes) {
    const d = carregarDs(n);
    // o que o montar.mjs põe em D.dss
    const naTela = { nome: d.nome, titulo: d.titulo, exemplo: d._origem === 'exemplo', descricao: d.descricao, versao: d.versao,
      camadas: { ...d.camadas, ...Object.fromEntries(PECAS.map((p) => [p, valorCamada(d.camadas, p)])), pacote: valorCamada(d.camadas, 'pacote') },
      historico: d.historico || [], textura: texturaDoDs(d), menu: menuDoDs(d), transicoes: transicoesDoDs(d), motionSite: motionSiteDoDs(d),
      imagens: imagensDoDs(d), regras: regrasDoDs(d, lista), estilo: d.estilo ? estiloDoDs(d).respostas : null, proporcao: d.proporcao || null, regraProporcao: '' };
    const a = M.montarSkill(d, kit, { hoje }).arquivos;
    const b = P.montarSkill(P.dsDaVitrine(naTela), kitDaPagina, { hoje }).arquivos;
    // proporção null na tela = sem proporção no ds.json
    igual(a, b, `${n} pela tela`);
  }
});

test('cor trocada na vitrine e ainda não gravada na pasta entra no tokens.css', () => {
  const d = carregarDs(nomes[0]);
  const base = M.montarSkill(d, kit, { hoje }).arquivos['tokens.css'];
  const com = P.montarSkill(P.dsDaVitrine({ ...d, exemplo: d._origem === 'exemplo', cores: { base: d.camadas.cores, tokens: { destaque: '#123456' } } }), kitDaPagina, { hoje }).arquivos['tokens.css'];
  assert.notEqual(base, com);
  assert.match(com, /--destaque: #123456;/);
});

test('o plugin tem o formato do Claude Code: marketplace local, plugin.json, skill, kit e três agentes', () => {
  const ds = carregarDs(nomes[0]);
  const { arquivos: a, nome } = P.montarPlugin(P.dsDaVitrine({ ...ds, exemplo: ds._origem === 'exemplo' }), kitDaPagina, { hoje });
  igual(a, M.montarPlugin(ds, kit, { hoje }).arquivos, 'plugin');
  assert.equal(nome, `ds-${ds.nome}`);
  const mk = JSON.parse(a[`${nome}/.claude-plugin/marketplace.json`]);
  assert.equal(mk.name, nome); assert.equal(mk.plugins[0].name, nome); assert.equal(mk.plugins[0].source, './plugin');
  const pj = JSON.parse(a[`${nome}/plugin/.claude-plugin/plugin.json`]);
  assert.equal(pj.name, nome); assert.match(pj.version, /^\d+\.0\.0$/);
  const sk = a[`${nome}/plugin/skills/design-system/SKILL.md`];
  assert.match(sk, /^---\nname: design-system\ndescription: .{20,}\n---\n/);
  assert.ok(sk.includes(`\${CLAUDE_PLUGIN_ROOT}/kit/${nome}`));
  assert.ok(a[`${nome}/plugin/kit/${nome}/SKILL.md`].startsWith(`---\nname: ${nome}\n`));
  assert.ok(a[`${nome}/plugin/kit/${nome}/exportacao.json`]);
  for (const ag of M.AGENTES) {
    const t = a[`${nome}/plugin/agents/${ag}.md`];
    assert.ok(t, ag);
    assert.match(t.replace(/\r/g, ''), new RegExp(`^---\\nname: ${ag}\\ndescription: .{40,}\\n`), `${ag}: frontmatter`);
    assert.doesNotMatch(t, /^(permissionMode|hooks|mcpServers):/m, `${ag}: campo que plugin ignora`);
  }
  assert.ok(a[`${nome}/LEIA-ME.txt`].includes(`claude plugin install ${nome}@${nome}`));
  assert.equal(P.nomeDoZip(ds), `ds-${ds.nome}-v${ds.versao}.zip`);
});

// leitor mínimo de zip (diretório central), para conferir o que a página entrega
function lerZip(buf) {
  const b = Buffer.from(buf); const fim = b.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(fim > 0, 'sem fim de diretório');
  const qtd = b.readUInt16LE(fim + 10); let p = b.readUInt32LE(fim + 16); const saida = {};
  for (let i = 0; i < qtd; i++) {
    assert.equal(b.readUInt32LE(p), 0x02014b50);
    const metodo = b.readUInt16LE(p + 10); const crc = b.readUInt32LE(p + 16); const tam = b.readUInt32LE(p + 20);
    const n = b.readUInt16LE(p + 28); const x = b.readUInt16LE(p + 30); const c = b.readUInt16LE(p + 32); const loc = b.readUInt32LE(p + 42);
    const nome = b.subarray(p + 46, p + 46 + n).toString('utf8');
    const ini = loc + 30 + b.readUInt16LE(loc + 26) + b.readUInt16LE(loc + 28);
    const dados = metodo === 0 ? b.subarray(ini, ini + tam) : inflateRawSync(b.subarray(ini, ini + tam));
    saida[nome] = { dados, crc };
    p += 46 + n + x + c;
  }
  return saida;
}

test('o zip abre, com CRC certo, os nomes em UTF-8 e o conteúdo de cada arquivo', () => {
  const ds = carregarDs(nomes[0]);
  const { arquivos } = P.montarPlugin(P.dsDaVitrine({ ...ds, exemplo: ds._origem === 'exemplo' }), kitDaPagina, { hoje });
  const z = lerZip(P.zipar(arquivos, new Date(2026, 11, 4, 22, 30)));
  assert.deepEqual(Object.keys(z).sort(), Object.keys(arquivos).sort());
  for (const [k, v] of Object.entries(arquivos)) {
    const bytes = typeof v === 'string' ? Buffer.from(v, 'utf8') : Buffer.from(v);
    assert.ok(z[k].dados.equals(bytes), k);
    assert.equal(z[k].crc, M.crc32(bytes), `${k}: crc`);
  }
  assert.equal(M.crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});

test('erros claros: proporção inválida e camada que não existe', () => {
  const ds = carregarDs(nomes[0]);
  assert.throws(() => M.montarSkill({ ...ds, proporcao: [{ papel: 'x', token: 'nao-existe', pct: 100 }] }, kit, { hoje }), /Proporção de cor inválida/);
  assert.throws(() => M.montarSkill(ds, kit, { camadas: 'botoes,foguete', hoje }), /Camada desconhecida: foguete/);
  assert.throws(() => M.montarSkill({ ...ds, nome: 'Com Espaço' }, kit, { hoje }), /Nome de design system inválido/);
});
