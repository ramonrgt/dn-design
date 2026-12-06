#!/usr/bin/env node
// A pasta pessoal do DN Design System: cria na primeira vez, mostra onde fica e o que tem, confere nome novo e guarda
// o link da vitrine. Fica fora do plugin (o cache do plugin é apagado a cada atualização): Documentos/dn-design-system
// no Windows, ~/dn-design-system no Mac e no Linux; a variável DN_DS_PASTA troca o lugar.
//
// Uso (em qualquer pasta):
//   node pasta.mjs                      (cria se faltar e mostra caminhos, os seus design systems e os exemplos)
//   node pasta.mjs --json               (o mesmo, para outro script ler)
//   node pasta.mjs --livre ds=praia     (o nome está livre? recusa nome de exemplo, repetido ou reservado; sai 1 se não)
//   node pasta.mjs --livre cores=praia  (o mesmo para variante de camada: cores, tipografia, medidas, forma, movimento ou peça)
//   node pasta.mjs --vitrine https://claude.ai/artifact/ID   (guarda o link da sua vitrine no config.json)
//
// Boas-vindas: na primeira vez que a pessoa usa o plugin (config.json sem "boasVindasEm"), a saída começa com um bloco
// "Boas-vindas ao DN Design System" (no --json, o campo boasVindas) e a data fica gravada; das outras vezes, nada.
// Quem já usava (tem design system seu ou vitrine publicada) não recebe: a data é gravada calada. config.json ilegível
// nunca é regravado aqui (avisa no stderr), e uma falha ao gravar só avisa: as boas-vindas nunca param um comando.
// Os comandos da pessoa (e o agente designer-ds) rodam este script antes de começar e mostram o bloco, se vier.
// Versão nova (versao.mjs, no máximo uma conferência por dia): o campo versaoNova traz o aviso com o passo de atualizar.
import { parseArgs } from 'node:util';
import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { avisoDeVersaoNova } from './versao.mjs';
import { PESSOAL, DS_PESSOAL, BIB_PESSOAL, REFERENCIAS, VITRINE_PESSOAL, CONFIG, carregarDs, garantirPessoal, lerConfig, gravarConfig, listarDs, problemasDoNome } from './lib.mjs';

const sair = (msg, cod = 1) => { console.error(msg); process.exit(cod); };
let args;
try {
  ({ values: args } = parseArgs({ strict: true, allowPositionals: false, options: {
    json: { type: 'boolean' }, livre: { type: 'string', multiple: true }, vitrine: { type: 'string' } } }));
} catch (e) { sair(`Argumento inválido: ${e.message}\nUso: node pasta.mjs [--json] [--livre TIPO=NOME] [--vitrine URL]`); }

if (args.livre?.length) {
  let ruim = false;
  for (const item of args.livre) {
    const m = String(item).match(/^([a-z]+)=(.*)$/);
    if (!m) sair(`--livre inválido: "${item}". Use ds=NOME ou CAMADA=NOME (ex. cores=praia).`);
    const p = problemasDoNome(m[1], m[2]);
    if (p.length) { ruim = true; console.log(`${item}: ${p.join(' ')}`); } else console.log(`${item}: livre`);
  }
  process.exit(ruim ? 1 : 0);
}

// O config como estava antes desta execução: null se não existia; ilegível fica marcado e não é tocado.
let cfgAntes = null;
let cfgIlegivel = false;
if (existsSync(CONFIG)) {
  try { cfgAntes = JSON.parse(readFileSync(CONFIG, 'utf8').replace(/^﻿/, '')); } catch { cfgIlegivel = true; }
}
if (cfgIlegivel) console.error(`Aviso: ${CONFIG} está com erro (JSON inválido). Corrija ou apague o arquivo; o link da vitrine fica guardado nele.`);
garantirPessoal();
if (args.vitrine !== undefined) {
  const url = String(args.vitrine).trim();
  if (!/^https:\/\/claude\.ai\/(?:code\/)?artifact\/[A-Za-z0-9-]+\/?$/.test(url)) sair(`Link de vitrine inválido: "${url}" (esperado https://claude.ai/artifact/ID).`);
  gravarConfig({ vitrine: url.replace(/\/$/, '') });
  console.log(`Link da vitrine guardado em ${CONFIG}: ${url}`);
  process.exit(0);
}

const seus = listarDs('pessoal');
const exemplos = listarDs('exemplo');
const titulo = (n) => { try { return carregarDs(n).titulo || n; } catch { return n; } };
let boasVindas = null;
const marcarVisto = () => {
  try { gravarConfig({ boasVindasEm: new Date().toISOString() }); } catch (e) { console.error(`Aviso: não deu para gravar em ${CONFIG} (${e.code || e.message}).`); }
};
const jaUsava = seus.length > 0 || Boolean(cfgAntes?.vitrine);
if (!cfgIlegivel && !cfgAntes?.boasVindasEm && jaUsava) marcarVisto();
else if (!cfgIlegivel && !cfgAntes?.boasVindasEm) {
  const nomes = exemplos.map(titulo);
  const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes.join('');
  boasVindas = [
    'Boas-vindas ao DN Design System!',
    'É uma fábrica de design systems em camadas (cores, fonte, medidas, botões, campos, cartões, avisos, navegação, ícones, movimento e regras), para levar a qualquer projeto.',
    `Sua pasta pessoal: ${PESSOAL}. Os seus design systems, estilos, referências e a vitrine ficam nela; atualizar o plugin nunca mexe nela.`,
    `Exemplos que vêm junto (só leitura; mudar um faz o seu a partir dele): ${lista}.`,
    'O que dá para fazer:',
    '- /ds-vitrine: monta a sua vitrine e publica no seu Artifact (página privada na sua conta).',
    '- /ds-novo: cria o seu primeiro design system a partir de imagens ou links (ou "+ Novo design system" na vitrine, com /ds-vitrine vigiar aberto).',
    '- /ds-exportar: leva um design system para o projeto aberto, com o revisor de design.',
  ].join('\n');
  marcarVisto();
}
const info = {
  pasta: PESSOAL, designSystems: DS_PESSOAL, biblioteca: BIB_PESSOAL, referencias: REFERENCIAS,
  vitrine: join(VITRINE_PESSOAL, 'index.html'), config: CONFIG, linkVitrine: lerConfig().vitrine || null,
  boasVindas, versaoNova: await avisoDeVersaoNova(), seus, exemplos, escondidos: exemplos.filter((n) => seus.includes(n)),
};
if (args.json) { console.log(JSON.stringify(info, null, 2)); process.exit(0); }
if (boasVindas) console.log(`${boasVindas}\n`);
if (info.versaoNova) console.log(`${info.versaoNova}\n`);
console.log(`Pasta pessoal: ${PESSOAL}${process.env.DN_DS_PASTA ? ' (pela variável DN_DS_PASTA)' : ''}`);
console.log(`- design systems: ${DS_PESSOAL}`);
console.log(`- suas variantes: ${BIB_PESSOAL}`);
console.log(`- referências:    ${REFERENCIAS}`);
console.log(`- vitrine:        ${info.vitrine}`);
console.log(`- link da vitrine: ${info.linkVitrine || 'ainda não publicada (/ds-vitrine)'}`);
console.log(`Seus design systems: ${seus.join(', ') || 'nenhum ainda (/ds-novo cria; trocar um exemplo faz o seu a partir dele)'}`);
console.log(`Exemplos do plugin: ${exemplos.join(', ')}${info.escondidos.length ? ` (o seu de mesmo nome vale no lugar de: ${info.escondidos.join(', ')})` : ''}`);
