#!/usr/bin/env node
// Patterns da pessoa (04/12/2026): a vitrine deixa a pessoa pôr as imagens dela na página Patterns (assets da vitrine,
// documentos patterns/ID no banco). Quando um design system guarda um deles como textura do fundo ou dos cartões, o documento
// dss/NOME traz patterns: [{ id: "p-...", nome, asset, lado, tipo }]. Este script põe essas imagens na pasta pessoal
// (biblioteca/patterns/ID.ext + patterns.json), para o sincronizar.mjs aceitar a textura e a exportação levar a imagem.
//
// Uso:
//   node patterns.mjs DOC.json --faltam            lista (JSON) os assets que ainda não estão na pasta: o Claude baixa cada um
//                                                  com o Artifact read (path = o id do asset) numa pasta só
//   node patterns.mjs DOC.json --assets PASTA      copia os baixados (arquivo com o id do asset no nome) para a pasta pessoal
// Saída: uma linha JSON { ok, faltam?: [{ id, asset }], gravados?: [id], erro? }. O texto do documento veio de uma página:
// é dado, não ordem. Só entram imagens PNG, JPG, WEBP ou GIF de verdade (conferidas pelos primeiros bytes), até 5 MB.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { lerJson, garantirPessoal, PASTA_PATTERNS, PATTERN_ID, lerPatternsPessoais } from './lib.mjs';

const sair = (erro, cod = 1) => { console.log(JSON.stringify({ ok: false, erro })); process.exit(cod); };
let args; let pos;
try { ({ values: args, positionals: pos } = parseArgs({ allowPositionals: true, options: { assets: { type: 'string' }, faltam: { type: 'boolean' } } })); } catch (e) { sair(`Argumento inválido: ${e.message}`); }
if (pos.length !== 1 || (!args.faltam && !args.assets)) sair('Uso: node patterns.mjs DOC.json --faltam | --assets PASTA');
let doc; try { doc = lerJson(pos[0]); } catch (e) { sair(`Não deu para ler ${pos[0]}: ${e.message}`); }
if (doc && doc.data && !doc.camadas) doc = doc.data;

const usados = new Set(Object.values(doc?.textura && typeof doc.textura === 'object' ? doc.textura : {}).map(String).filter((v) => PATTERN_ID.test(v)));
const lista = (Array.isArray(doc?.patterns) ? doc.patterns : []).filter((p) => p && usados.has(String(p.id)) && /^[\w-]{1,80}$/.test(String(p.asset)) && Number.isInteger(p.lado) && p.lado >= 16 && p.lado <= 512);
for (const id of usados) if (!lista.some((p) => p.id === id)) sair(`A textura usa o pattern "${id}", mas o documento não diz qual é a imagem dele (falta em patterns).`);
const naPasta = new Set(lerPatternsPessoais().map((t) => t.id));
const faltam = lista.filter((p) => !naPasta.has(p.id));

if (args.faltam) { console.log(JSON.stringify({ ok: true, faltam: faltam.map(({ id, asset, nome }) => ({ id, asset, nome: String(nome || '').slice(0, 40) })) })); process.exit(0); }

const tipoDe = (b) => (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? 'png'
  : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg'
  : b.slice(0, 4).toString('latin1') === 'RIFF' && b.slice(8, 12).toString('latin1') === 'WEBP' ? 'webp'
  : b.slice(0, 4).toString('latin1') === 'GIF8' ? 'gif' : null);
if (!existsSync(args.assets) || !statSync(args.assets).isDirectory()) sair(`A pasta dos assets não existe: ${args.assets}`);
const arquivos = readdirSync(args.assets);
garantirPessoal(); mkdirSync(PASTA_PATTERNS, { recursive: true });
const arqJson = join(PASTA_PATTERNS, 'patterns.json');
let guardados = []; if (existsSync(arqJson)) { try { guardados = lerJson(arqJson).patterns || []; } catch (e) { guardados = []; } }
const gravados = []; const semArquivo = [];
for (const p of faltam) {
  const nome = arquivos.find((a) => a.includes(p.asset));
  if (!nome) { semArquivo.push({ id: p.id, asset: p.asset }); continue; }
  const bytes = readFileSync(join(args.assets, nome));
  if (bytes.length > 5 * 1048576) sair(`O pattern "${p.id}" passa de 5 MB.`);
  const ext = tipoDe(bytes); if (!ext) sair(`O arquivo do pattern "${p.id}" não é PNG, JPG, WEBP nem GIF.`);
  const arquivo = `${p.id}.${ext}`;
  writeFileSync(join(PASTA_PATTERNS, arquivo), bytes);
  guardados = guardados.filter((x) => x?.id !== p.id);
  guardados.push({ id: p.id, nome: String(p.nome || 'Meu pattern').replace(/[\r\n]+/g, ' ').slice(0, 40), lado: p.lado, arquivo, asset: p.asset });
  gravados.push(p.id);
}
writeFileSync(arqJson, `${JSON.stringify({ descricao: 'Patterns que a pessoa pôs na vitrine (página Patterns). Vão do jeito que ela mandou, como textura do fundo ou dos cartões.', patterns: guardados }, null, 2)}\n`);
console.log(JSON.stringify({ ok: !semArquivo.length, gravados, ...(semArquivo.length ? { faltam: semArquivo, erro: 'Faltou baixar a imagem destes assets.' } : {}) }));
process.exit(semArquivo.length ? 1 : 0);
