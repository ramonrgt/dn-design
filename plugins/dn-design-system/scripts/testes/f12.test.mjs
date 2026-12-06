// Testes da Fatia 12 da vitrine (03/12/2026): o palco e os efeitos na página de amostra. Rode: node --test scripts/testes/*.test.mjs
// Cada fatia (12A, 12B, 12C) acrescenta os seus no fim.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const VIT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'vitrine');
const fonte = () => readFileSync(join(VIT, 'fonte.html'), 'utf8');

test('12A o palco põe a página de amostra ao lado dos controles nas páginas de efeito', () => {
  const f = fonte();
  assert.equal((f.match(/<section class="palco" id="palco"[^>]*hidden>/g) || []).length, 1);
  assert.match(f, /<div class="palco-ctl" id="palco-ctl"><\/div><div class="palco-mon" id="palco-mon"><div class="palco-leg" id="palco-leg" aria-live="polite">/);
  assert.match(f, /const PALCO = \{ movimento: '#transicoes'[,}]/);
  // o monitor deixa de ficar escondido nas páginas do palco, e a estante e a galeria nunca abrem o palco
  assert.match(f, /palcoPor\(!est && !gal && Object\.hasOwn\(PALCO, id\) \? id : null\);/);
  assert.match(f, /\$\('#monitor'\)\.hidden = id !== 'amostra' && id !== 'cores' && !palcoAtual;/);
  // véus e diálogos numa camada presa no alto da .tela (não rolam junto); sticky dentro da .pgam pede overflow:clip
  assert.match(f, /\.palco-camada\{position:sticky;top:0;height:0;z-index:20\}/);
  assert.match(f, /\.palco \.pgam\{overflow:clip\}/);
  assert.match(f, /\.palco \.tela\{position:relative;height:var\(--palco-h\);overflow:auto/);
  // celular: controles em cima, amostra embaixo, o botão principal preso no pé
  assert.match(f, /\.palco-ctl \.mc-rod\{order:4;position:sticky;bottom:0/);
});

test('12A as transições tocam na página de amostra, com o tempo e a curva de cada jeito', () => {
  const f = fonte();
  assert.match(f, /'Quatro momentos, vistos na página de amostra com as cores do seu design system\. Escolha o jeito de cada um: seco, suave ou marcado\.'/);
  assert.match(f, /const TS_TOCA = \{ abrir: tsAbrir, trocar: tsTrocar, dialogo: tsDialogo, escolher: tsEscolher \};/);
  assert.doesNotMatch(f, /class="ts-tela"|TS_MONTA|id="ts-todas"/); // as caixas genéricas da 11E saíram
  assert.match(f, /tsPag\('cartoes'\)/); assert.match(f, /\.lp-cta \.btn--primario/); assert.match(f, /\.lp-cores i/);
  // duração e curva vêm de TRS.jeitos; movimento reduzido = seco; o diálogo fecha com 2/3 do tempo e devolve o foco
  assert.match(f, /const tsJ = \(k\) => \{ const id = tsReduz\(\) \? 'seco' : TSE\.jeito\[k\]; const j = TR_J\[id\]/);
  assert.match(f, /j, 2 \/ 3\)/); assert.match(f, /volta\.focus\(\{ preventScroll: true \}\)/);
  // a ação principal continua uma só, e grava como antes
  assert.equal((f.match(/class="gx-usar" id="ts-usar"/g) || []).length, 1);
  assert.match(f, /trEd = Object\.fromEntries\(Object\.entries\(TSE\.jeito\)\.filter/);
});

const amostra = () => readFileSync(join(VIT, 'amostra.html'), 'utf8');

test('12B Motion do site entra no palco, com os nove estilos numa lista e o laço só com o palco aberto', () => {
  const f = fonte();
  assert.match(f, /const PALCO = \{ movimento: '#transicoes', motion: '#motion-site'/);
  assert.match(f, /const PALCO_SAI = \{ movimento: \(\) => tsLimpar\(\), motion: \(\) => msParar\(\)/);
  assert.match(f, /'Nove jeitos de um site se mover\. Ligue os que quiser e role a página de amostra: os ligados agem juntos, do jeito que o site vai ficar\.'/);
  assert.match(f, /<span class="num-t">Estilo \$\{i \+ 1\} de \$\{n\}<\/span>/);
  assert.match(f, /class="rc-chave" role="switch" data-msc=/); assert.match(f, /id="ms-parado"/);
  assert.equal((f.match(/class="gx-usar" id="ms-usar">Usar estes estilos</g) || []).length, 1);
  assert.match(f, /de \$\{MSB\.estilos\.length\} ligados/); assert.match(f, /'Role a página de amostra'/);
  // as caixas da 11H saíram: o exemplo é a página de amostra
  assert.doesNotMatch(f, /MS_MONTA|msRolador|class="ms-palco|\.ms-palco\{/);
  // o laço liga com o palco e para ao sair; cada quadro só mexe com o estilo ligado e sem movimento reduzido
  assert.match(f, /if \(palcoAtual === 'motion'\) msLigar\(\);/);
  assert.match(f, /function msParar\(\) \{ cancelAnimationFrame\(MSE\.raf\); MSE\.raf = 0;/);
  assert.match(f, /const vivo = \(k\) => !!MSE\.on\[k\] && !msParado\(\);/);
  assert.match(f, /const msParado = \(\) => tsReduz\(\) \|\| !!MSE\.parado;/);
  // clicar num estilo marca onde ele age; "Quase parado" mostra em Cartões
  assert.match(f, /const cs = id === 'quase'; const p = tsPag\(cs \? 'cartoes' : 'produto'\)/);
  assert.match(f, /\.palco-onde\{position:absolute;z-index:4;pointer-events:none;border:2px dashed var\(--lime\)/);
  // grava como antes (a mesa e o motionSite)
  assert.match(f, /msEd = v\.join\(\) === msGravado\(\)\.join\(\) \? null : v;/);
});

test('12B as seções do motion fazem parte da página Produto, com a marcação do biblioteca/movimento/site', () => {
  const a = amostra();
  const prod = a.slice(a.indexOf('data-pag="produto"'), a.indexOf('data-pag="formulario"'));
  assert.match(prod, /<section class="lp-prende" data-prende style="--passos:3">/);
  assert.equal((prod.match(/class="lp-passo" data-passo>/g) || []).length, 3);
  assert.match(prod, /<section class="lp-lado" data-lado>/); assert.match(prod, /class="lp-trilho" data-trilho data-fora-ok/);
  assert.match(prod, /<p class="lp-frase" data-texto-monta data-montado="1"><span class="so-leitor">Água gelada o dia inteiro, onde você estiver\.<\/span>/);
  assert.doesNotMatch(a, /f12x/); // nada do protótipo
  // só tokens: nenhuma cor escrita à mão nas seções novas
  const css = a.slice(a.indexOf('/* Fatia 12B'), a.indexOf('/* 2 · Formulário'));
  assert.doesNotMatch(css, /#[0-9a-f]{3,6}\b|rgba?\(/i);
  // a receita da biblioteca usa os mesmos atributos
  const js = readFileSync(join(VIT, '..', 'biblioteca', 'movimento', 'site', 'site.js'), 'utf8');
  for (const at of ['data-prende', 'data-passo', 'data-lado', 'data-trilho', 'data-texto-monta']) assert.match(js, new RegExp(at));
});

test('12C Regras com e sem entram no palco: interruptor em cada regra, sem e com na página de amostra, uma ação principal', () => {
  const f = fonte();
  assert.match(f, /const PALCO = \{ movimento: '#transicoes', motion: '#motion-site', regras: '#regras-cs' \};/);
  assert.match(f, /regras: \(\) => rcsLimpar\(\) \};/);
  assert.match(f, /'Cada regra com um interruptor\. Escolha uma para ver a página de amostra sem e com ela\. Só as ligadas vão na exportação\.'/);
  assert.match(f, /<span class="num-t">Regra \$\{i \+ 1\} de \$\{n\}/); assert.match(f, /class="rc-chave" role="switch" data-rcc=/);
  assert.equal((f.match(/class="gx-usar" id="rc-usar">Usar estas regras</g) || []).length, 1);
  assert.match(f, /data-rcs="sem" aria-pressed="\$\{v === 'sem'\}">Sem a regra<\/button><button type="button" data-rcs="com"/);
  assert.match(f, /a\.innerHTML = '<b>Aqui<\/b>'/); assert.match(f, /class="rc-diz \$\{v\}"/);
  // duas cópias da página de verdade (que fica escondida e intocada); sair do palco devolve a página
  assert.match(f, /p\.after\(RCE\.sem, RCE\.com\); p\.hidden = true;/);
  assert.match(f, /if \(RCE\.real\) RCE\.real\.hidden = RCE\.real\.dataset\.pag !== pagAm;/);
  // a mesa das regras continua a mesma (rgPor e gravarMesa); a barra de mudanças sai desta página
  assert.match(f, /rgPor\(c\.dataset\.rcc, c\.getAttribute\('aria-checked'\) !== 'true'\)/);
  assert.match(f, /\.palco\[data-palco="regras"\]:not\(\[hidden\]\) ~ #troca\{display:none\}/);
  assert.match(f, /\.palco\[data-palco="regras"\] \.palco-ctl\{max-height:calc\(100vh - 186px\)\}/);
  // o desenho miúdo da 11F saiu
  assert.doesNotMatch(f, /RC_CAB|class="rc-amo|\.rc-amo|Ver com e sem|rc-lado/);
});

test('12C exemplo na página de amostra para muito mais regras, pelo menos 2 por grupo, só com tokens', async () => {
  const f = fonte();
  const { lerRegras } = await import('../regras.mjs');
  const rs = lerRegras(); const grupo = Object.fromEntries(rs.map((r) => [r.id, r.grupo]));
  const bloco = f.slice(f.indexOf('const RC_EX = {'), f.indexOf('const RC_CODIGO'));
  const ex = [...bloco.matchAll(/^  '([a-z0-9-]+)': \['([pfct])', /gm)].map((m) => m[1]);
  assert.ok(ex.length >= 100, `só ${ex.length} exemplos`);
  for (const id of ex) assert.ok(grupo[id], id);
  for (const g of new Set(rs.map((r) => r.grupo))) assert.ok(ex.filter((id) => grupo[id] === g).length >= 2, g);
  // cada exemplo tem as duas frases (sem e com), e nenhuma cor escrita à mão
  assert.equal((bloco.match(/^  '[a-z0-9-]+': \[/gm) || []).length, ex.length);
  assert.doesNotMatch(bloco, /(?:background|color|border)[^;'"]*#[0-9a-f]{3}|rgba?\(/i);
  const css = f.slice(f.indexOf('/* Fatia 12C'), f.indexOf('/* Fatia 11G'));
  assert.doesNotMatch(css.replace(/--(?:k-cor|lime|ink)/g, ''), /#[0-9a-f]{3,6}\b|rgba?\(/i);
  // regra sem exemplo: uma frase honesta, nunca uma caixa genérica
  assert.match(f, /'Sem exemplo na página de amostra: acontece com o tempo, num gesto ou em outra tela/);
  assert.match(f, /if \(!ex\) \{ leg\.innerHTML = `<span class="rc-rt">\$\{esc\(rgTit\(r\)\)\}<\/span><p class="rc-diz nada">/);
});
