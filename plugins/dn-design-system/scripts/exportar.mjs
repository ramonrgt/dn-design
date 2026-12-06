#!/usr/bin/env node
// Exporta um design system (inteiro ou só algumas camadas) como skill autossuficiente no projeto de destino,
// sempre junto com os agentes (revisor-de-design, construtor-de-tela e motion-da-tela).
// Fatia 14: a montagem é a do levar.mjs (a mesma que a vitrine usa no "Levar para o Claude"); aqui só se coleta o kit
// do disco e se grava. Com --plugin ou --zip, grava o plugin do Claude Code, igual ao que a vitrine baixa.
//
// Lê das duas raízes: a pasta pessoal (seus design systems e variantes) e o plugin (exemplos e biblioteca-base).
// Uso:
//   node exportar.mjs --ds biblioteca-base --destino C:\caminho\do\projeto --camadas tudo
//   node exportar.mjs --ds biblioteca-base --destino . --camadas botoes,cores
//   node exportar.mjs --ds grafite-meu --plugin C:\pasta      (a pasta ds-NOME do plugin, pronta para instalar)
//   node exportar.mjs --ds grafite-meu --zip C:\pasta\ds-grafite-meu-v7.zip
//   node exportar.mjs --listar            (mostra os design systems e as camadas)
import { mkdirSync, writeFileSync, readFileSync, existsSync, copyFileSync, rmSync } from 'node:fs';
import { join, resolve, relative, sep, dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { CAMADAS, NOMES, carregarDs, listarDs } from './lib.mjs';
import { coletarKit } from './kit.mjs';
import { montarSkill, montarPlugin, agentesDoKit, zipar, nomeDoZip } from './levar.mjs';

let args;
try {
  ({ values: args } = parseArgs({ strict: true, allowPositionals: false, options: {
    ds: { type: 'string' }, destino: { type: 'string' }, camadas: { type: 'string' }, listar: { type: 'boolean' },
    plugin: { type: 'string' }, zip: { type: 'string' } } }));
} catch (e) {
  console.error(`Argumento inválido: ${e.message}\nUso: --ds NOME --destino PASTA --camadas tudo|botoes,cores  (ou --plugin PASTA, --zip ARQ.zip, --listar)`);
  process.exit(1);
}

if (args.listar) {
  console.log('Seus design systems:', listarDs('pessoal').join(', ') || 'nenhum ainda');
  console.log('Exemplos do plugin:', listarDs('exemplo').filter((n) => !listarDs('pessoal').includes(n)).join(', '));
  console.log('Camadas:', CAMADAS.map((c) => `${c} (${NOMES[c]})`).join(', '));
  process.exit(0);
}

const falhar = (msg) => { console.error(msg); process.exit(1); };
let ds;
try { ds = carregarDs(args.ds || 'biblioteca-base'); } catch (e) { falhar(e.message); }
const hoje = new Date().toLocaleDateString('sv-SE'); // data local, AAAA-MM-DD
const kit = coletarKit();
// grava { caminho: texto ou bytes } dentro de uma pasta (só abaixo dela)
function gravarArquivos(pasta, arquivos) {
  for (const [c, conteudo] of Object.entries(arquivos)) {
    const alvo = join(pasta, ...c.split('/'));
    const r = relative(pasta, alvo);
    if (!r || r.startsWith('..')) falhar(`Caminho fora da pasta: ${c}`);
    mkdirSync(dirname(alvo), { recursive: true });
    writeFileSync(alvo, conteudo);
  }
}

// ---- plugin do Claude Code (o mesmo pacote do "Levar para o Claude" da vitrine) ----
if (args.plugin || args.zip) {
  let p;
  try { p = montarPlugin(ds, kit, { hoje }); } catch (e) { falhar(e.message); }
  if (args.plugin) {
    const pasta = resolve(args.plugin);
    if (!existsSync(pasta)) falhar(`A pasta não existe: ${pasta}`);
    const alvo = join(pasta, p.nome);
    if (existsSync(alvo)) rmSync(alvo, { recursive: true, force: true }); // a versão nova substitui a anterior
    gravarArquivos(pasta, p.arquivos);
    console.log(`Plugin "${ds.titulo}" v${ds.versao} gravado em ${alvo}`);
  }
  if (args.zip) {
    const arq = resolve(args.zip.endsWith('.zip') ? args.zip : join(args.zip, nomeDoZip(ds)));
    mkdirSync(dirname(arq), { recursive: true });
    writeFileSync(arq, zipar(p.arquivos));
    console.log(`Zip do plugin: ${arq}`);
  }
  for (const a of p.avisos) console.log(`Aviso: ${a}`);
  process.exit(0);
}

// ---- skill no projeto ----
const destino = resolve(args.destino || process.cwd());
if (!existsSync(destino)) falhar(`A pasta de destino não existe: ${destino}`);
let s;
try { s = montarSkill(ds, kit, { camadas: args.camadas, hoje }); } catch (e) { falhar(e.message); }
const pastaSkills = join(destino, '.claude', 'skills');
const pastaSkill = join(pastaSkills, s.nomeSkill);
const rel = relative(pastaSkills, pastaSkill);
if (!rel || rel.startsWith('..') || rel.includes(sep)) falhar(`Pasta de destino da skill fora do lugar: ${pastaSkill}`);
if (existsSync(pastaSkill)) rmSync(pastaSkill, { recursive: true, force: true }); // reexportar substitui a cópia anterior
mkdirSync(pastaSkill, { recursive: true });
gravarArquivos(pastaSkill, s.arquivos);

// agentes (vão sempre): o que já havia diferente no projeto fica em NOME.md.anterior
const avisos = [...s.avisos];
const pastaAgentes = join(destino, '.claude', 'agents');
mkdirSync(pastaAgentes, { recursive: true });
const gravados = [];
for (const [arq, texto] of Object.entries(agentesDoKit(kit))) {
  const alvo = join(pastaAgentes, arq);
  if (existsSync(alvo) && readFileSync(alvo, 'utf8') !== texto) {
    copyFileSync(alvo, alvo + '.anterior');
    avisos.push(`Já havia um ${arq.replace(/\.md$/, '')} diferente no projeto: a versão antiga ficou em ${arq}.anterior.`);
  }
  writeFileSync(alvo, texto);
  gravados.push(alvo);
}

console.log(`Exportado "${ds.titulo}" v${ds.versao} para ${pastaSkill}`);
const apoioTudo = [...s.plano.tokensApoio, ...s.plano.pecasApoio];
console.log(`Camadas: ${s.listaCamadas}${apoioTudo.length ? ` (apoio incluído: ${apoioTudo.join(', ')})` : ''}`);
console.log(`Agentes: ${gravados.join(', ')}`);
for (const a of avisos) console.log(`Aviso: ${a}`);
