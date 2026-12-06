// Gera animacoes.js e catalogo.md a partir do Estúdio de Motion (ramonrgt/estudio-motion).
// Uso: node gerar.mjs [caminho do index.html do Estúdio]
// Padrão: C:/Dev/estudio-motion/estudio/index.html
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const aqui = dirname(fileURLToPath(import.meta.url));
const fonte = process.argv[2] || 'C:/Dev/estudio-motion/estudio/index.html';
const src = readFileSync(fonte, 'utf8');

const ini = src.indexOf('// ───────── tempo e curvas');
const fim = src.indexOf('// ───────── interface');
if (ini < 0 || fim < 0) throw new Error('Marcadores do Estúdio não encontrados (tempo e curvas / interface).');
let codigo = src.slice(ini, fim).trimEnd();

// Mudanças mínimas: a cor de destaque vira variável (LIME e ACC_RGB), trocada a cada quadro pelo palco.
const antes = "const LIME = '#B7F34A', INK = '#0B0D12';";
if (!codigo.includes(antes)) throw new Error('Linha do LIME mudou no Estúdio: ajuste o gerar.mjs.');
codigo = codigo.replace(antes, "let LIME = '#B7F34A', ACC_RGB = '183,243,74'; const INK = '#0B0D12'; // DS: destaque trocável");
codigo = codigo.replace(/'rgba\(183,\s*243,\s*74,([^']*)\)'/g, '`rgba(${ACC_RGB},$1)`');
codigo = codigo.replace(/rgba\(183,\s*243,\s*74,/g, 'rgba(${ACC_RGB},');
const n = (codigo.match(/A\.push\(/g) || []).length;

const cabecalho = `/* DS_MOTION — as ${n} animações do Estúdio de Motion (ramonrgt/estudio-motion) para a camada Movimento do DN Design System.
 * Arquivo GERADO por gerar.mjs a partir de estudio/index.html. Não edite à mão: rode "node gerar.mjs" de novo.
 * Script clássico (sem import/export): pode ser embutido inline numa página do Artifact.
 *
 * API
 *   DS_MOTION.animacoes            lista: { numero, nome, termo, grupo, duracao, id, faz, quando, dica, layers, html, draw(t, r) }
 *   DS_MOTION.montar(elemento)     cria um palco 16:9 (mundo 1280×720 escalado à largura) dentro de qualquer elemento; devolve o palco
 *   palco.tocar(n, opcoes)         toca a animação n (1–${n}, id, nome ou termo); opcoes: { loop = true, velocidade = 1, cor, pausaFinal = 0.8, aoTerminar }
 *   palco.parar()                  para o relógio (o quadro atual fica na tela)
 *   palco.quadro(t)                desenha o quadro no tempo t (s), sem tocar — draw é função pura de t
 *   palco.cor(c)                   troca a cor de destaque na hora (reabre a animação atual no mesmo tempo)
 *   palco.destruir()               para e remove o palco do elemento
 *   DS_MOTION.tocar(n, opcoes) / DS_MOTION.parar()   atalhos para o último palco montado
 *   DS_MOTION.buscar(x)            acha por número, id, nome ou termo (devolve o objeto ou null)
 * Cor de destaque: opcoes.cor > variável CSS --primaria do elemento > lime #B7F34A (o padrão do Estúdio).
 * Fontes: Inter, Inter Tight, JetBrains Mono e Caveat (Google Fonts) devem estar carregadas na página.
 * Movimento reduzido: com prefers-reduced-motion, tocar() mostra o quadro final parado (opcoes.ignorarReducao = true força tocar).
 * Exemplo:  const p = DS_MOTION.montar(document.querySelector('#tela')); p.tocar(37, { cor: '#FF5A5F' });
 */
(function () {
`;

// o motor do palco mora em gerar-motor.js (sem as 2 linhas de comentário do topo)
const motor = '\n\n' + readFileSync(join(aqui, 'gerar-motor.js'), 'utf8').split('\n').slice(2).join('\n');

const saida = cabecalho + codigo + motor;
writeFileSync(join(aqui, 'animacoes.js'), saida);

// catálogo: avalia o arquivo num contexto sem DOM (a carga não toca no DOM)
const ctx = { window: {}, console };
vm.createContext(ctx); vm.runInContext(saida, ctx);
const L = ctx.window.DS_MOTION.animacoes;
const um = s => String(s).replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
let md = `# Catálogo da camada Movimento · vídeo (${L.length} animações)\n\nGerado por \`gerar.mjs\` a partir do Estúdio de Motion (\`ramonrgt/estudio-motion\`). Não edite à mão: rode o script de novo. Toque qualquer uma com \`palco.tocar(Nº)\` (ver \`LEIA-ME.md\`) ou abra \`teste.html\`.\n\n| Nº | Nome | Termo em inglês | Grupo | Quando usar |\n|---|---|---|---|---|\n`;
for (const d of L) md += `| ${String(d.numero).padStart(2, '0')} | ${um(d.nome)} | ${um(d.termo)} | ${um(d.grupo)} | ${um(d.quando)} |\n`;
writeFileSync(join(aqui, 'catalogo.md'), md);
console.log(`ok: ${L.length} animações; animacoes.js ${Buffer.byteLength(saida)} bytes`);
