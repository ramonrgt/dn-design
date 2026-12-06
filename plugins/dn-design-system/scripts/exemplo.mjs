#!/usr/bin/env node
// Promove um design system da pasta pessoal a EXEMPLO do plugin (/ds-exemplo NOME): copia o ds.json e as variantes
// pessoais que ele usa (cores, tipografia, medidas, forma, movimento e estilos de peça) para a fábrica, para commitar.
// Só funciona com a fábrica aberta: a pasta com .git e plugins/dn-design-system/ (nunca grava no cache do plugin).
// Imagens de referência nunca vão: o ds.json leva só o texto das referências.
//
// Uso (na raiz da fábrica):
//   node plugins/dn-design-system/scripts/exemplo.mjs praia --seco        (mostra o que copiaria)
//   node plugins/dn-design-system/scripts/exemplo.mjs praia               (copia)
//   node plugins/dn-design-system/scripts/exemplo.mjs praia --atualizar   (substitui o exemplo e as variantes de mesmo nome)
//   --fabrica PASTA troca a pasta da fábrica (padrão: a pasta atual).
import { existsSync, readFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { PESSOAL, DS_PESSOAL, PECAS, TROCAVEIS, PASTA_TOKENS, NOME_VARIANTE, carregarDs, lerCamada, lerTokens, estilosDaMescla,
  valorCamada, origemDe, arquivoVariante, arquivoEstilo, problemasDaProporcao, problemasDaReferencia, dentroDe } from './lib.mjs';

const sair = (msg) => { console.error(msg); process.exit(1); };
let args; let pos;
try {
  ({ values: args, positionals: pos } = parseArgs({ strict: true, allowPositionals: true, options: {
    fabrica: { type: 'string' }, seco: { type: 'boolean' }, atualizar: { type: 'boolean' } } }));
} catch (e) { sair(`Argumento inválido: ${e.message}\nUso: node exemplo.mjs NOME [--seco] [--atualizar] [--fabrica PASTA]`); }
if (pos.length !== 1 || !NOME_VARIANTE.test(pos[0])) sair('Diga qual design system seu vira exemplo: node exemplo.mjs NOME (letras minúsculas, números e hífen).');
const nome = pos[0];

const FAB = resolve(args.fabrica || process.cwd());
const PLUGIN = join(FAB, 'plugins', 'dn-design-system');
if (!existsSync(join(FAB, '.git')) || !existsSync(join(PLUGIN, '.claude-plugin', 'plugin.json')))
  sair(`${FAB} não é a fábrica (precisa ter .git e plugins/dn-design-system/). Abra a fábrica e rode de lá: o /ds-exemplo é do dono do plugin.`);
if (/[\\/]plugins[\\/]cache[\\/]/i.test(PLUGIN)) sair('Isto é o cache do plugin instalado, não a fábrica.');
if (dentroDe(PESSOAL, FAB) || dentroDe(FAB, PESSOAL)) sair(`A pasta pessoal (${PESSOAL}) e a fábrica (${FAB}) não podem estar uma dentro da outra.`);

const arqDs = join(DS_PESSOAL, nome, 'ds.json');
if (!existsSync(arqDs)) sair(`Você não tem o design system "${nome}" na pasta pessoal (${arqDs}).`);
const ds = carregarDs(arqDs);
delete ds._arquivo; delete ds._origem;
if (ds.nome !== nome) sair(`O ds.json da pasta "${nome}" diz "nome": "${ds.nome}". Acerte antes de promover.`);

// Tudo o que o design system aponta tem de existir e estar certo.
try { for (const c of TROCAVEIS) lerCamada(c, valorCamada(ds.camadas, c)); } catch (e) { sair(e.message); }
const erros = problemasDaProporcao(ds.proporcao, lerTokens('cores', valorCamada(ds.camadas, 'cores')).tokens);
if (erros.length) sair(`Proporção de cor: ${erros.join(' ')}`);
(ds.referencias || []).forEach((r, i) => { const e = problemasDaReferencia(r); if (e.length) sair(`Referência ${i + 1}: ${e.join('; ')}.`); });

// O que copiar: o ds.json e cada variante/estilo pessoal que ele usa.
const copias = [{ de: arqDs, para: join(PLUGIN, 'design-systems', nome, 'ds.json'), o: `design-systems/${nome}/ds.json` }];
// Pacote de ícones e fonte baixados da internet são de terceiros: não entram no plugin (nada de terceiro vai para o GitHub).
if (origemDe('pacote', valorCamada(ds.camadas, 'pacote')) === 'pessoal') sair(`O ${ds.titulo || nome} usa o pacote de ícones "${valorCamada(ds.camadas, 'pacote')}", baixado da internet: ele não vai para o plugin. Troque para o Lucide (/ds-trocar ${nome} pacote=lucide) antes de promover.`);
if ((lerTokens('tipografia', valorCamada(ds.camadas, 'tipografia')).arquivos || []).length) sair(`O ${ds.titulo || nome} usa fonte baixada em arquivo (tipografia ${valorCamada(ds.camadas, 'tipografia')}): ela não vai para o plugin. Use uma tipografia com fonte do Google Fonts antes de promover.`);
for (const c of TROCAVEIS) {
  if (c === 'pacote') continue;
  const valor = valorCamada(ds.camadas, c);
  for (const v of PECAS.includes(c) ? estilosDaMescla(c, valor) : [valor]) {
    if (origemDe(c, v) !== 'pessoal') continue;
    const de = PECAS.includes(c) ? arquivoEstilo(c, v) : arquivoVariante(c, v);
    const parte = PECAS.includes(c) ? join('pecas', c, `${v}.css`) : join(PASTA_TOKENS[c], `${v}.json`);
    copias.push({ de, para: join(PLUGIN, 'biblioteca', parte), o: `biblioteca/${parte.split('\\').join('/')}` });
  }
}

const iguais = (a, b) => readFileSync(a).equals(readFileSync(b));
const conflitos = copias.filter((c) => existsSync(c.para) && !iguais(c.de, c.para));
if (conflitos.length && !args.atualizar) sair(`O plugin já tem, com outro conteúdo:\n- ${conflitos.map((c) => c.o).join('\n- ')}\nSe é para substituir (atualizar o exemplo), repita com --atualizar.`);

for (const c of copias) console.log(`${args.seco ? '(seco) ' : ''}${existsSync(c.para) ? (iguais(c.de, c.para) ? 'igual, fica' : 'substitui') : 'novo'}: plugins/dn-design-system/${c.o}`);
if (args.seco) process.exit(0);
for (const c of copias) { mkdirSync(dirname(c.para), { recursive: true }); copyFileSync(c.de, c.para); }
console.log(`\n"${ds.titulo}" v${ds.versao} agora é exemplo do plugin. Falta: subir a versão do plugin (plugin.json), montar a vitrine, commitar e dar push; quem atualizar o plugin recebe o exemplo.`);
console.log(`O seu continua na pasta pessoal (e vale no lugar do exemplo na sua vitrine). Para mudar o exemplo depois: mude o seu e rode /ds-exemplo ${nome} --atualizar.`);
console.log(`Arquivos: ${copias.map((c) => relative(FAB, c.para).split('\\').join('/')).join(', ')}`);
