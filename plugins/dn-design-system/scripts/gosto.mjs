// Fatia 11G · o gosto da pessoa: exemplos "Muito bom", "Bom" e "Ruim" (imagem ou link), de qualquer tela ou de um tipo de tela,
// e a leitura que o Claude escreve depois de ver os exemplos ("O que aprendi do seu gosto").
// Na vitrine o gosto fica no pedido pedidos/gosto-NOME (tipo "gosto"): a página põe os exemplos, o Claude grava a leitura.
// Na pasta pessoal: design-systems/NOME/gosto.md (o texto, que vai na exportação) e gosto/ (as imagens). Nunca no GitHub.
//   node scripts/gosto.mjs gravar NOME ARQUIVO.json   (o JSON é o pedido lido do banco; escreve o gosto.md)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CAIXAS_GOSTO = [['mb', 'Muito bom', 'O que você quer que o sistema copie.'], ['b', 'Bom', 'Está ok: dá para usar como base.'], ['r', 'Ruim', 'O que o sistema deve evitar.']];
export const TIPOS_TELA = [['entrada', 'Tela de entrada'], ['lista', 'Lista'], ['formulario', 'Formulário'], ['painel', 'Painel']];
export const MAX_EXEMPLOS = 24;
const CX = new Set(CAIXAS_GOSTO.map((c) => c[0])); const TP = new Set(TIPOS_TELA.map((t) => t[0]));
const urlOk = (u) => typeof u === 'string' && u.length <= 300 && /^https?:\/\/[^\s/$.?#][^\s]*$/i.test(u);
const textoOk = (s, n) => typeof s === 'string' && s.trim().length > 0 && s.length <= n;

// régua do pedido de gosto (o que a vitrine grava e o que o Claude devolve)
export function problemasDoGosto(g) {
  if (g == null) return [];
  if (typeof g !== 'object' || Array.isArray(g)) return ['o gosto tem de ser { exemplos, leitura, conferida, correcao }'];
  const erros = [];
  const ex = g.exemplos ?? [];
  if (!Array.isArray(ex)) erros.push('exemplos tem de ser uma lista');
  else {
    if (ex.length > MAX_EXEMPLOS) erros.push(`no máximo ${MAX_EXEMPLOS} exemplos`);
    ex.slice(0, 50).forEach((e, i) => {
      if (!e || typeof e !== 'object') { erros.push(`exemplo ${i + 1} vazio`); return; }
      if (!CX.has(e.caixa)) erros.push(`exemplo ${i + 1}: caixa "${String(e.caixa).slice(0, 10)}" não existe`);
      if (e.tipo != null && !TP.has(e.tipo)) erros.push(`exemplo ${i + 1}: tipo de tela "${String(e.tipo).slice(0, 20)}" não existe`);
      if (e.url != null && !urlOk(e.url)) erros.push(`exemplo ${i + 1}: link inválido`);
      if (e.asset != null && !(typeof e.asset === 'string' && /^[\w-]{1,80}$/.test(e.asset))) erros.push(`exemplo ${i + 1}: imagem inválida`);
      if (e.url == null && e.asset == null) erros.push(`exemplo ${i + 1}: falta a imagem ou o link`);
    });
  }
  if (g.leitura != null) {
    const l = g.leitura;
    if (typeof l !== 'object' || Array.isArray(l)) erros.push('a leitura tem de ser { titulo, gosta, naoGosta }');
    else {
      if (!textoOk(l.titulo, 200)) erros.push('a leitura precisa de um título de até 200 letras');
      for (const k of ['gosta', 'naoGosta']) if (l[k] != null && (!Array.isArray(l[k]) || l[k].length > 12 || l[k].some((x) => !textoOk(x, 240)))) erros.push(`${k} tem de ser uma lista de até 12 frases`);
    }
  }
  if (g.conferida != null && typeof g.conferida !== 'boolean') erros.push('conferida é sim ou não');
  if (g.correcao != null && !(typeof g.correcao === 'string' && g.correcao.length <= 600)) erros.push('a correção tem até 600 letras');
  return erros.slice(0, 6);
}

const nomeCx = (k) => (CAIXAS_GOSTO.find((c) => c[0] === k) || [k, k])[1];
const nomeTipo = (k) => (TIPOS_TELA.find((t) => t[0] === k) || [k, k])[1];
// o gosto em texto: vai para gosto.md e para o SKILL.md exportado (guia de criação)
export function textoDoGosto(g, titulo = '') {
  if (!g || typeof g !== 'object') return '';
  const l = g.leitura; const ex = Array.isArray(g.exemplos) ? g.exemplos : [];
  const linhas = [`# Gosto${titulo ? ` do ${titulo}` : ''}`, ''];
  if (l?.titulo) {
    linhas.push('## O que aprendi', '', `**${l.titulo.trim()}**`, '');
    for (const x of l.gosta || []) linhas.push(`- ${x.trim()}`);
    if ((l.naoGosta || []).length) linhas.push(`- Não gosta: ${l.naoGosta.map((x) => x.trim().replace(/\.$/, '')).join('; ')}.`);
    linhas.push('', g.conferida ? 'Conferido pela pessoa: está certo.' : 'Ainda não conferido pela pessoa.');
    if (g.correcao?.trim()) linhas.push('', `Correção da pessoa: ${g.correcao.trim()}`);
    linhas.push('');
  }
  if (ex.length) {
    linhas.push('## Exemplos', '');
    for (const [k] of CAIXAS_GOSTO) {
      const daqui = ex.filter((e) => e.caixa === k); if (!daqui.length) continue;
      linhas.push(`### ${nomeCx(k)}`, '');
      for (const e of daqui) linhas.push(`- ${e.tipo ? `(${nomeTipo(e.tipo)}) ` : ''}${e.url || `imagem ${e.arquivo || e.asset}`}`);
      linhas.push('');
    }
  }
  return linhas.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
// gosto.md ao lado do ds.json (ou '' se não houver)
export function gostoDaPasta(arquivoDs) {
  if (!arquivoDs) return '';
  const a = join(dirname(arquivoDs), 'gosto.md');
  return existsSync(a) ? readFileSync(a, 'utf8') : '';
}
// a parte "O que aprendi" do gosto.md, para a vitrine mostrar quando o banco ainda não tem a leitura
export function leituraDoTexto(md) {
  const m = String(md || '').replace(/\r/g, '').match(/## O que aprendi\n+\*\*(.+?)\*\*\n+([\s\S]*?)(?:\n## |\n?$)/);
  if (!m) return null;
  const itens = m[2].split('\n').filter((x) => /^- /.test(x)).map((x) => x.slice(2).trim());
  const nao = itens.find((x) => /^Não gosta:/.test(x));
  return { titulo: m[1].trim(), gosta: itens.filter((x) => x !== nao), naoGosta: nao ? nao.replace(/^Não gosta:\s*/, '').replace(/\.$/, '').split(/;\s*/) : [] };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [cmd, nome, arq] = process.argv.slice(2);
  if (cmd !== 'gravar' || !nome || !arq) { console.error('Uso: node scripts/gosto.mjs gravar NOME ARQUIVO.json'); process.exit(1); }
  const { carregarDs } = await import('./lib.mjs');
  const ds = carregarDs(nome);
  if (ds._origem !== 'pessoal') { console.error(`${nome} não é um design system seu: o gosto só se grava na sua pasta.`); process.exit(1); }
  const g = JSON.parse(readFileSync(arq, 'utf8'));
  const e = problemasDoGosto(g); if (e.length) { console.error(`Gosto inválido: ${e.join('; ')}.`); process.exit(1); }
  const destino = join(dirname(ds._arquivo), 'gosto.md');
  writeFileSync(destino, textoDoGosto(g, ds.titulo || nome));
  console.log(`Gosto gravado: ${destino}`);
}
