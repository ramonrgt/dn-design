// Testes do buscar.mjs (Fatia 8B): prévia em números, leitura do Uiverse e do shadcn, busca e a linha "Origem:" da ficha.
// Uso: node scripts/testes/buscar.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previaDeTailwind, itemUiverse, itensShadcn, itemHyperui, buscar } from '../buscar.mjs';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deOndeDaFicha } from '../lib.mjs';

test('Tailwind vira números de forma; estados e cores ficam de fora', () => {
  const p = previaDeTailwind('inline-flex h-9 px-4 py-2 rounded-md font-medium border shadow-xs bg-background hover:bg-accent dark:bg-input/30 uppercase');
  assert.deepEqual(p, { h: 36, px: 16, py: 8, r: 6, fw: 500, bw: 1, sh: [0, 1, 2, 0, 0], f: 'vazio', tt: 1 });
});

test('Uiverse: lê autor, etiquetas e a forma do botão; a cor nunca entra', () => {
  const html = `<button class="pilula">Ir</button>
<style>
/* From Uiverse.io by fulano - Tags: rounded, glow, button */
.pilula { border-radius: 999px; padding: 12px 28px; background: #ff00aa; color: #fff; font-weight: bold; box-shadow: 0 6px 14px -6px #ff00aa; border: none; }
.pilula:hover { transform: scale(1.1); }
@media (max-width: 400px) { .pilula { padding: 2px; } }
</style>`;
  const it = itemUiverse('botoes', 'Buttons', 'fulano_brave-cat-12.html', html);
  assert.equal(it.id, 'uiverse:Buttons/fulano_brave-cat-12');
  assert.equal(it.autor, 'fulano');
  assert.deepEqual(it.tags, ['rounded', 'glow', 'button']);
  assert.equal(it.nome, 'Pilula');
  assert.equal(it.link, 'https://uiverse.io/fulano/brave-cat-12');
  assert.deepEqual(it.previa, { r: 999, py: 12, px: 28, f: 'cheio', fw: 700, sh: [0, 6, 14, -6, 0], bw: 0 });
  assert.ok(!JSON.stringify(it.previa).includes('#'));
});

test('Uiverse: nome e etiqueta com marcação são limpos; arquivo sem autor_apelido fica de fora', () => {
  const it = itemUiverse('botoes', 'Buttons', 'x_odd-dog-1.html', '<!-- From Uiverse.io by x - Tags: <img src=x onerror=alert(1)>, ok --><button class="a-b" style="">x</button><style>.a-b{border-radius:4px;padding:4px 8px}</style>');
  assert.ok(it.tags.every((t) => !/[<>"]/.test(t)));
  assert.equal(itemUiverse('botoes', 'Buttons', '../../etc.html', '<button>x</button>'), null);
});

test('shadcn: cada variante do botão vira um item (perigo e link ficam de fora)', () => {
  const json = { files: [{ content: `const buttonVariants = cva(
  "inline-flex rounded-md text-sm font-medium",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        destructive:
          "bg-destructive text-white",
        outline:
          "border bg-background shadow-xs",
        link: "underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 px-3",
      },
    },
    defaultVariants: {` }] };
  const itens = itensShadcn('botoes', 'button', json);
  assert.deepEqual(itens.map((x) => x.id), ['shadcn:button/default', 'shadcn:button/outline']);
  assert.equal(itens[1].previa.f, 'vazio');
  assert.equal(itens[1].previa.h, 36);
});

test('busca em português acha pelo sinônimo em inglês e respeita as fontes', () => {
  const itens = [{ id: 'a', fonte: 'uiverse', nome: 'Neon', autor: 'x', tags: ['glow'] }, { id: 'b', fonte: 'shadcn', nome: 'Botão', autor: 'shadcn', tags: ['button'] }];
  assert.deepEqual(buscar(itens, 'brilho').map((x) => x.id), ['a']);
  assert.deepEqual(buscar(itens, '', ['shadcn']).map((x) => x.id), ['b']);
});

test('linha Origem da ficha vira {fonte, autor, licenca, link}; link que não é https fica de fora', () => {
  assert.deepEqual(deOndeDaFicha('Botões · estilo X (estende: base)\nOrigem: Uiverse.io · por fulano · licença MIT · https://uiverse.io/fulano/a-b-1'),
    { fonte: 'Uiverse.io', autor: 'fulano', licenca: 'MIT', link: 'https://uiverse.io/fulano/a-b-1' });
  assert.equal(deOndeDaFicha('Origem: shadcn/ui · licença MIT · javascript:alert(1)').link, null);
  assert.equal(deOndeDaFicha('Botões · estilo X (estende: base)'), null);
  assert.equal(deOndeDaFicha('Botões · estilo X (estende: base)\n   Origem: HyperUI · por Mark Mead · licença MIT · https://www.hyperui.dev/components/marketing/buttons').autor, 'Mark Mead');
});

test('HyperUI: o título vira o nome, as classes da peça viram a prévia; o -dark fica de fora', () => {
  const html = '<html><head><title>Solid and bordered - Buttons - HyperUI</title></head><body class="flex p-6"><a class="inline-flex rounded-full border bg-indigo-600 px-6 py-3 text-sm font-semibold shadow-sm hover:bg-indigo-700" href="#">Ir</a></body></html>';
  const it = itemHyperui('botoes', 'marketing/buttons', '1.html', html);
  assert.equal(it.id, 'hyperui:marketing/buttons/1');
  assert.equal(it.nome, 'Solid and bordered');
  assert.ok(it.tags.includes('pill'));
  assert.deepEqual(it.previa, { r: 999, bw: 1, f: 'cheio', px: 24, py: 12, fs: 14, fw: 600, sh: [0, 1, 3, 0, 0] });
  assert.equal(itemHyperui('botoes', 'marketing/buttons', '1-dark.html', html), null);
});

// trazer e garantirCatalogo leem a pasta pessoal na hora do import: rodam num processo filho com DN_DS_PASTA temporária
const BUSCAR = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'buscar.mjs')).href;
function filho(pasta, codigo) {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', codigo], { encoding: 'utf8', env: { ...process.env, DN_DS_PASTA: pasta } });
  return { ok: r.status === 0, saida: (r.stdout || '').trim(), erro: (r.stderr || '').trim() };
}
function pastaFalsa({ licenca = true } = {}) {
  const p = mkdtempSync(join(tmpdir(), 'dn-buscar-'));
  const uiv = join(p, 'cache', 'uiverse', 'Buttons'); mkdirSync(uiv, { recursive: true });
  writeFileSync(join(uiv, 'fulano_brave-cat-12.html'), '<button class="x">Ir</button><style>.x{border-radius:4px;padding:4px 8px}</style>');
  if (licenca) writeFileSync(join(p, 'cache', 'uiverse', 'LICENSE'), 'MIT License\n\nCopyright (c) 2023 Uiverse.io\n\nPermission is hereby granted...');
  const item = (id) => ({ id, fonte: 'uiverse', peca: 'botoes', nome: 'X', autor: 'fulano', tags: [], licenca: 'MIT', link: 'https://uiverse.io/fulano/brave-cat-12', previa: { r: 4, px: 8 } });
  writeFileSync(join(p, 'cache', 'catalogo.json'), JSON.stringify({ versao: 2, baixadoEm: '2026-11-01T00:00:00.000Z', fontes: {},
    pecas: { botoes: [item('uiverse:Buttons/fulano_brave-cat-12'), item('uiverse:Buttons/../../../fora')] } }));
  return p;
}

test('trazer: copia a fonte e grava LICENSE.txt com o crédito e o copyright', () => {
  const p = pastaFalsa();
  const r = filho(p, `import { trazer } from '${BUSCAR}'; console.log(JSON.stringify(trazer('uiverse:Buttons/fulano_brave-cat-12', 'botoes', 'meu-x')));`);
  assert.ok(r.ok, r.erro);
  const lic = readFileSync(join(p, 'biblioteca', 'origens', 'botoes', 'meu-x', 'LICENSE.txt'), 'utf8');
  assert.ok(lic.startsWith('Uiverse.io · por fulano · licença MIT · https://uiverse.io/fulano/brave-cat-12'));
  assert.match(lic, /Copyright/);
  assert.equal(JSON.parse(r.saida).linhaFicha, 'Origem: Uiverse.io · por fulano · licença MIT · https://uiverse.io/fulano/brave-cat-12');
  rmSync(p, { recursive: true, force: true });
});

test('trazer: sem a licença no cache recusa e não deixa pasta; id adulterado recusa mesmo estando no catálogo', () => {
  const p = pastaFalsa({ licenca: false });
  const r = filho(p, `import { trazer } from '${BUSCAR}'; trazer('uiverse:Buttons/fulano_brave-cat-12', 'botoes', 'sem-lic');`);
  assert.ok(!r.ok); assert.match(r.erro, /licença/);
  assert.ok(!existsSync(join(p, 'biblioteca', 'origens', 'botoes', 'sem-lic')));
  const p2 = pastaFalsa();
  const r2 = filho(p2, `import { trazer } from '${BUSCAR}'; trazer('uiverse:Buttons/../../../fora', 'botoes', 'fora');`);
  assert.ok(!r2.ok); assert.match(r2.erro, /Id inválido/);
  rmSync(p, { recursive: true, force: true }); rmSync(p2, { recursive: true, force: true });
});

test('garantirCatalogo sem rede: fica o catálogo velho com a data antiga e as falhas gravadas', () => {
  const p = pastaFalsa();
  const r = filho(p, `globalThis.fetch = async () => { throw new Error('sem rede'); };
    const { garantirCatalogo } = await import('${BUSCAR}'); const c = await garantirCatalogo(); console.log(JSON.stringify({ d: c.baixadoEm, f: c.falhas.length }));`);
  assert.ok(r.ok, r.erro);
  assert.deepEqual(JSON.parse(r.saida.split('\n').pop()), { d: '2026-11-01T00:00:00.000Z', f: 3 });
  const gravado = JSON.parse(readFileSync(join(p, 'cache', 'catalogo.json'), 'utf8'));
  assert.equal(gravado.baixadoEm, '2026-11-01T00:00:00.000Z'); assert.equal(gravado.falhas.length, 3);
  rmSync(p, { recursive: true, force: true });
});
