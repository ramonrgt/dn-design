// Testes do leitor de CSS e da reescrita por papel (Fatia 8A). Rode: node --test scripts/testes/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerCss, escreverCss, dividirTopo, classesDe, compostos, seletorDoPapel, cssDoPapel, problemasDoValor,
  valoresDosPapeis, normalizarValor, comPapel, estilosDoValor, gruposDosPapeis, papeisDe } from '../papeis.mjs';
import { PECAS, listarVariantesPeca, lerPeca, valorCamada } from '../lib.mjs';

test('lerCss: regras, comentários, @media com regras dentro, @keyframes e @import', () => {
  const nos = lerCss('/* ficha {com chave} */\n@import url("a;b.css");\n.a{color:red}\n@media (max-width:767px){.b{x:"}"}}\n@keyframes k{to{opacity:0}}');
  assert.deepEqual(nos.map((n) => n.tipo), ['comentario', 'instrucao', 'regra', 'bloco', 'at']);
  assert.equal(nos[3].filhos[0].seletor, '.b');
  assert.equal(nos[3].filhos[0].corpo, 'x:"}"');
  assert.equal(nos[4].corpo, 'to{opacity:0}');
  assert.match(escreverCss(nos), /@media \(max-width:767px\)\{\n {2}\.b\{x:"\}"\}\n\}/);
});
test('lerCss recusa CSS quebrado', () => {
  assert.throws(() => lerCss('.a{color:red'), /sem fechar/);
  assert.throws(() => lerCss('.a{}}'), /sobrando/);
});
test('dividirTopo, classesDe e compostos', () => {
  assert.deepEqual(dividirTopo('.a:is(.b,.c),.d[x=","]'), ['.a:is(.b,.c)', '.d[x=","]']);
  assert.deepEqual(classesDe('.a:not(.b) [data-x=".c"] .d'), ['a', 'b', 'd']);
  const s = '.x > .btn:is(.y, .z)::after';
  assert.deepEqual(compostos(s).map(({ ini, fim }) => s.slice(ini, fim)), ['.x', '.btn:is(.y, .z)::after']);
});
test('seletor do papel: botões (modificador)', () => {
  assert.equal(seletorDoPapel('botoes', '.btn', ['primario']), '.btn:where(.btn--primario)');
  assert.equal(seletorDoPapel('botoes', '.btn svg', ['primario']), '.btn:where(.btn--primario) svg');
  assert.equal(seletorDoPapel('botoes', '.btn--secundario:hover', ['primario']), null);
  assert.equal(seletorDoPapel('botoes', '.btn--contorno', ['secundario']), '.btn--contorno:where(:not(.btn--primario))');
  assert.equal(seletorDoPapel('botoes', '.btn--perigo:hover', ['primario']), null);
  assert.equal(seletorDoPapel('botoes', '.cartao--destaque .btn--primario', ['primario']), '.cartao--destaque .btn--primario:where(.btn--primario)');
  assert.equal(seletorDoPapel('botoes', '.btn::before', ['primario']), '.btn:where(.btn--primario)::before');
  // sem a peça no seletor: fica com o papel "resto" (secundário)
  assert.equal(seletorDoPapel('botoes', '.giro', ['primario']), null);
  assert.equal(seletorDoPapel('botoes', '.giro', ['secundario']), '.giro');
  // dois papéis juntos
  assert.equal(seletorDoPapel('botoes', '.btn', ['secundario']), '.btn:where(:not(.btn--primario))');
});
test('seletor do papel: campos, cartões, avisos e navegação', () => {
  assert.equal(seletorDoPapel('campos', '.entrada', ['busca']), '.entrada:where(.busca *)');
  assert.equal(seletorDoPapel('campos', '.campo>label', ['padrao']), '.campo:where(:not(.busca *))>label');
  assert.equal(seletorDoPapel('campos', '.chip', ['busca']), null);
  assert.equal(seletorDoPapel('cartoes', '.cartao .li', ['destaque']), '.cartao:where(.cartao--destaque,.cartao--bloco) .li');
  assert.equal(seletorDoPapel('cartoes', '.cartao--bloco', ['simples']), null);
  assert.equal(seletorDoPapel('avisos', '.recado__acao:hover', ['recado']), '.recado__acao:hover');
  assert.equal(seletorDoPapel('avisos', '.recado__acao:hover', ['alerta']), null);
  assert.equal(seletorDoPapel('avisos', '.estado h3', ['alerta']), '.estado h3');
  assert.equal(seletorDoPapel('navegacao', '.barra-acao .btn', ['barra']), '.barra-acao .btn');
  assert.equal(seletorDoPapel('navegacao', '.aba::after', ['barra']), null);
});
test('cssDoPapel: com todos os papéis volta igual; @media vazio sai', () => {
  const css = '.btn{a:1}\n@media (x){.btn--secundario{b:2}}';
  assert.equal(cssDoPapel('botoes', css, ['primario', 'secundario']), css);
  assert.doesNotMatch(cssDoPapel('botoes', css, ['primario']), /@media/);
});
test('valor da camada: string, objeto, "todos", forma curta', () => {
  assert.deepEqual(valoresDosPapeis('botoes', 'bloco'), { primario: 'bloco', secundario: 'bloco' });
  assert.deepEqual(valoresDosPapeis('botoes', { primario: 'bloco', todos: 'contorno' }), { primario: 'bloco', secundario: 'contorno' });
  assert.deepEqual(valoresDosPapeis('icones', 'base'), { todos: 'base' });
  assert.equal(normalizarValor('botoes', { primario: 'bloco', secundario: 'bloco' }), 'bloco');
  assert.deepEqual(normalizarValor('botoes', { primario: 'bloco', secundario: 'base' }), { primario: 'bloco' });
  assert.deepEqual(comPapel('botoes', 'contorno', 'primario', 'bloco'), { todos: 'contorno', primario: 'bloco' });
  assert.equal(comPapel('botoes', { primario: 'bloco' }, 'primario', 'base'), 'base');
  assert.deepEqual(estilosDoValor('cartoes', { simples: 'vidro+ponta-redonda', destaque: 'cheio' }).sort(), ['cheio', 'ponta-redonda', 'vidro']);
  assert.deepEqual(gruposDosPapeis('botoes', { primario: 'bloco' }), [{ estilo: 'bloco', papeis: ['primario'] }, { estilo: 'base', papeis: ['secundario'] }]);
  assert.ok(problemasDoValor('botoes', { terciario: 'x' }).length);
  assert.ok(problemasDoValor('icones', { todos: 'base' }).length);
  assert.ok(problemasDoValor('botoes', { primario: 'A B' }).length);
  assert.deepEqual(problemasDoValor('botoes', 'vidro+ponta'), []);
  assert.deepEqual(valorCamada({ botoes: { primario: 'bloco', outros: 'base' } }, 'botoes'), { primario: 'bloco' });
});
test('papel antigo botoes.outros (até a Fatia 9B): aceito, ignorado e tirado na forma curta', () => {
  const antigo = { primario: 'teste-1-primario', secundario: 'teste-1-secundario', outros: 'teste-1-texto' };
  assert.deepEqual(problemasDoValor('botoes', antigo), []);
  assert.deepEqual(valoresDosPapeis('botoes', antigo), { primario: 'teste-1-primario', secundario: 'teste-1-secundario' });
  assert.deepEqual(normalizarValor('botoes', antigo), { primario: 'teste-1-primario', secundario: 'teste-1-secundario' });
  assert.equal(normalizarValor('botoes', { outros: 'bloco' }), 'base');
  assert.deepEqual(comPapel('botoes', antigo, 'secundario', 'so-texto'), { primario: 'teste-1-primario', secundario: 'so-texto' });
  assert.deepEqual(estilosDoValor('botoes', { outros: 'bloco' }), []);
  assert.ok(problemasDoValor('botoes', {}).length);
  assert.ok(problemasDoValor('campos', { outros: 'x' }).length, 'outros só é antigo nos botões');
  assert.throws(() => comPapel('botoes', 'base', 'outros', 'bloco'), /não é papel/);
});
test('todos os estilos do plugin se leem em todos os papéis, só com tokens', () => {
  for (const p of PECAS) {
    const papeis = papeisDe(p);
    if (!papeis) continue;
    for (const e of listarVariantesPeca(p)) {
      for (const papel of papeis) {
        const peca = lerPeca(p, { [papel]: e });
        assert.ok(peca.css.startsWith(lerPeca(p, 'base').css), `${p}.${papel}=${e}: a base continua por baixo`);
        const semComentario = peca.extra.replace(/\/\*[\s\S]*?\*\//g, '');
        assert.doesNotMatch(semComentario, /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i, `${p}.${papel}=${e}: cor fixa`);
        lerCss(peca.extra); // o CSS reescrito se lê de novo
      }
      // todos os papéis com o mesmo estilo dão o estilo inteiro
      const inteiro = lerPeca(p, Object.fromEntries(papeis.map((x) => [x, e])));
      assert.equal(inteiro.css, lerPeca(p, e).css);
    }
  }
});
test('revisão 8A: busca na âncora, @keyframes em todos os papéis, regra de família com dois papéis', () => {
  assert.equal(seletorDoPapel('campos', '.busca .entrada', ['busca']), '.busca .entrada:where(.busca *)');
  assert.equal(seletorDoPapel('campos', '.busca .entrada', ['padrao']), null);
  assert.equal(seletorDoPapel('campos', '.busca', ['busca']), '.busca');
  assert.match(cssDoPapel('botoes', '.btn--primario{animation:k 1s}@keyframes k{to{opacity:0}}', ['primario']), /@keyframes k/);
  assert.equal(seletorDoPapel('avisos', '.alerta + .recados', ['recado']), '.alerta + .recados');
  assert.equal(seletorDoPapel('avisos', '.alerta + .recados', ['alerta']), '.alerta + .recados');
});
