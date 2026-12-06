// Funções comuns do DN Design System: ler um design system, ler as camadas e gerar o CSS dos tokens.
// Duas raízes: a PESSOAL (Documentos/dn-design-system, onde a pessoa grava os design systems e as variantes dela)
// e a do PLUGIN (exemplos e biblioteca-base, só leitura: o cache do plugin é apagado a cada atualização).
// Tudo procura primeiro na pessoal e depois no plugin.
import { readFileSync, existsSync, readdirSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { PAPEIS, papeisDe, nomePapel, normalizarValor, gruposDosPapeis, estilosDoValor, cssDoPapel, problemasDoValor } from './papeis.mjs';
export * from './papeis.mjs';
import { CAMADAS, PECAS, DEPENDE, NOMES, NOME_VARIANTE, PADRAO, valorCamada, estilosDaMescla, estilosUsados, cssDeTokens, deOndeDaFicha, fichaDoCss, secaoMd, problemasDaProporcao, regraDaProporcao, comoChegarNaProporcao, scriptIcones, TEXTURA_ONDE, comporPeca, mioloDe } from './base.mjs';
import * as B from './base.mjs';
export { CAMADAS, PECAS, DEPENDE, NOMES, NOME_VARIANTE, PADRAO, valorCamada, estilosDaMescla, estilosUsados, cssDeTokens, deOndeDaFicha, fichaDoCss, secaoMd, problemasDaProporcao, regraDaProporcao, comoChegarNaProporcao, scriptIcones, TEXTURA_ONDE, comporPeca } from './base.mjs';

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const BIB = join(RAIZ, 'biblioteca');

// Pasta pessoal: DN_DS_PASTA, se existir; no Windows, dentro da pasta Documentos do perfil (que pode estar no OneDrive);
// no Mac e no Linux, ~/dn-design-system.
function documentosDoWindows() {
  const rodar = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }); } catch { return ''; } };
  // 1º o registro (rápido). O reg.exe escreve na página de código do console: caminho com acento volta estragado
  // (não existe no disco) e aí vale o 2º, o PowerShell com saída em UTF-8, que sempre acerta.
  const m = rodar('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders', '/v', 'Personal'])
    .match(/Personal\s+REG_(?:EXPAND_)?SZ\s+(.+)/);
  const doReg = m ? m[1].trim().replace(/%([^%]+)%/g, (t, v) => process.env[v] ?? process.env[v.toUpperCase()] ?? t) : '';
  if (doReg && !doReg.includes('%') && existsSync(doReg)) return doReg;
  const doPs = rodar('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    "[Console]::OutputEncoding=[Text.Encoding]::UTF8;[Environment]::GetFolderPath('MyDocuments')"]).trim();
  if (doPs && existsSync(doPs)) return doPs;
  for (const n of ['Documentos', 'Documents']) if (existsSync(join(homedir(), n))) return join(homedir(), n);
  return join(homedir(), 'Documents');
}
export const PESSOAL = resolve(process.env.DN_DS_PASTA?.trim()
  || (process.platform === 'win32' ? join(documentosDoWindows(), 'dn-design-system') : join(homedir(), 'dn-design-system')));
export const BIB_PESSOAL = join(PESSOAL, 'biblioteca');
export const DS_PESSOAL = join(PESSOAL, 'design-systems');
export const REFERENCIAS = join(PESSOAL, 'referencias');
export const VITRINE_PESSOAL = join(PESSOAL, 'vitrine');
export const CONFIG = join(PESSOAL, 'config.json');
// Ordem de procura: a pessoal primeiro (o que a pessoa criou), depois o plugin (exemplos e biblioteca-base).
export const RAIZES = [
  { origem: 'pessoal', ds: DS_PESSOAL, bib: BIB_PESSOAL },
  { origem: 'exemplo', ds: join(RAIZ, 'design-systems'), bib: BIB },
];
// Um caminho está dentro de uma pasta? (no Windows, maiúscula não conta)
export function dentroDe(pasta, caminho) {
  const r = relative(resolve(pasta), resolve(caminho));
  return r === '' || (r !== '..' && !r.startsWith(`..${sep}`) && !isAbsolute(r));
}

// Cria a pasta pessoal na primeira vez que precisar (nunca apaga nada que já esteja lá).
export function garantirPessoal() {
  for (const p of [DS_PESSOAL, REFERENCIAS, VITRINE_PESSOAL, ...['cores', 'tipografia', 'medidas', 'formas', 'movimento', 'pecas'].map((c) => join(BIB_PESSOAL, c))]) mkdirSync(p, { recursive: true });
  if (!existsSync(CONFIG)) writeFileSync(CONFIG, `${JSON.stringify({ vitrine: null }, null, 2)}\n`);
  const leia = join(RAIZ, 'modelos', 'referencias-LEIA-ME.md');
  if (existsSync(leia) && !existsSync(join(REFERENCIAS, 'LEIA-ME.md'))) copyFileSync(leia, join(REFERENCIAS, 'LEIA-ME.md'));
  return PESSOAL;
}
export function lerConfig() {
  try { return { vitrine: null, ...lerJson(CONFIG) }; } catch { return { vitrine: null }; }
}
export function gravarConfig(mudar) {
  garantirPessoal();
  const novo = { ...lerConfig(), ...mudar };
  writeFileSync(CONFIG, `${JSON.stringify(novo, null, 2)}\n`);
  return novo;
}

export const PASTA_TOKENS = { cores: 'cores', tipografia: 'tipografia', medidas: 'medidas', forma: 'formas', movimento: 'movimento' };

export const lerJson = (p) => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));

// Aceita o nome de um design system (procura na pasta pessoal e depois nos exemplos do plugin) ou o caminho de um ds.json.
// _origem diz de onde veio: 'pessoal' (a pessoa pode mudar) ou 'exemplo' (do plugin, só leitura).
export function carregarDs(qual = 'biblioteca-base') {
  const q = String(qual);
  if (NOME_VARIANTE.test(q)) {
    for (const r of RAIZES) {
      const arq = join(r.ds, q, 'ds.json');
      if (existsSync(arq)) return { ...lerJson(arq), _arquivo: arq, _origem: r.origem };
    }
  }
  const achado = [q, join(q, 'ds.json')].find((c) => c.endsWith('.json') && existsSync(c));
  if (!achado) throw new Error(`Design system "${q}" não encontrado. Os seus: ${listarDs('pessoal').join(', ') || 'nenhum ainda'}. Exemplos do plugin: ${listarDs('exemplo').join(', ')}.`);
  const abs = resolve(achado);
  return { ...lerJson(abs), _arquivo: abs, _origem: dentroDe(RAIZES[1].ds, abs) ? 'exemplo' : 'pessoal' };
}

// Nomes dos design systems: os pessoais e os exemplos (sem repetir; o pessoal de mesmo nome esconde o exemplo).
export function listarDs(origem) {
  const ler = (pasta) => (existsSync(pasta) ? readdirSync(pasta).filter((d) => NOME_VARIANTE.test(d) && existsSync(join(pasta, d, 'ds.json'))) : []);
  if (origem) return ler(RAIZES.find((r) => r.origem === origem).ds);
  return [...new Set(RAIZES.flatMap((r) => ler(r.ds)))];
}

// Onde procurar: o design system pessoal procura na pessoal e depois no plugin; o exemplo ('exemplo'), só no plugin
// (assim uma variante pessoal de mesmo nome nunca muda um exemplo).
const raizesDe = (so) => (so === 'exemplo' ? RAIZES.filter((r) => r.origem === 'exemplo') : RAIZES);
// Arquivo de uma variante de tokens (pessoal primeiro, depois o plugin), ou null.
export function arquivoVariante(camada, variante, so) {
  if (!PASTA_TOKENS[camada]) throw new Error(`"${camada}" não é uma camada de tokens.`);
  if (!NOME_VARIANTE.test(String(variante))) return null;
  for (const r of raizesDe(so)) { const arq = join(r.bib, PASTA_TOKENS[camada], `${variante}.json`); if (existsSync(arq)) return arq; }
  return null;
}
// Arquivo de um estilo de peça (pessoal primeiro, depois o plugin), ou null. A base.css e o exemplo.html são sempre do plugin.
export function arquivoEstilo(peca, estilo, so) {
  if (!PECAS.includes(peca) || !NOME_VARIANTE.test(String(estilo))) return null;
  if (estilo === 'base') return join(BIB, 'pecas', peca, 'base.css');
  for (const r of raizesDe(so)) { const arq = join(r.bib, 'pecas', peca, `${estilo}.css`); if (existsSync(arq)) return arq; }
  return null;
}
// De onde vem uma variante ou estilo: 'pessoal', 'exemplo' (plugin) ou null (não existe).
export function origemDe(camada, nome) {
  // pacote de ícones: o Lucide (e qualquer pacote na pasta do plugin) é do plugin; o trazido da internet é pessoal
  if (camada === 'pacote') return existsSync(join(BIB, 'icones', String(nome), 'lista.json')) ? 'exemplo' : existsSync(join(BIB_PESSOAL, 'icones', String(nome), 'lista.json')) ? 'pessoal' : null;
  const arq = PECAS.includes(camada) ? arquivoEstilo(camada, nome) : arquivoVariante(camada, nome);
  if (!arq) return null;
  return dentroDe(PESSOAL, arq) ? 'pessoal' : 'exemplo';
}

// Lê a variante de uma camada de tokens (cores, tipografia, medidas, forma ou os tokens de movimento de interface).
export function lerTokens(camada, variante, so) {
  if (!NOME_VARIANTE.test(String(variante))) throw new Error(`Nome de variante inválido em ${camada}: "${variante}".`);
  const arq = arquivoVariante(camada, variante, so);
  if (!arq) throw new Error(`A camada ${camada} não tem a variante "${variante}" (${so === 'exemplo' ? 'no plugin' : 'nem na sua pasta, nem no plugin'}).`);
  return lerJson(arq);
}

export function listarVariantes(camada) {
  const nomes = RAIZES.flatMap((r) => {
    const pasta = join(r.bib, PASTA_TOKENS[camada]);
    return existsSync(pasta) ? readdirSync(pasta).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')) : [];
  });
  return [...new Set(nomes)].filter((v) => NOME_VARIANTE.test(v));
}

// Camadas que o /ds-trocar troca: as de tokens (cores, tipografia, medidas, forma) e as peças.
// Movimento aqui é o de interface (tokens --dur-* e --curva-*); as animações de vídeo não se trocam.
// "pacote" (Fatia 8C) é o pacote de desenhos dos ícones (lucide, ph, tabler...): a camada "icones" é o CSS de tamanho.
export const TROCAVEIS = ['cores', 'tipografia', 'medidas', 'forma', ...PECAS, 'pacote', 'movimento'];
export const NOME_TROCAVEL = { ...NOMES, forma: 'Forma', movimento: 'Movimento da tela', pacote: 'Pacote de ícones' };
// "mescla" é o nome que a vitrine dá à soma de estilos: nenhum estilo pode se chamar assim.
export const NOMES_PROIBIDOS = ['mescla'];

// Nome novo (design system, variante de tokens ou estilo de peça): recusa nome reservado, inválido ou que já existe
// (no plugin ou na pasta pessoal). Devolve a lista de problemas (vazia se o nome está livre).
export function problemasDoNome(tipo, nome) {
  const n = String(nome ?? '');
  if (!NOME_VARIANTE.test(n)) return [`"${n}" não serve de nome: use letras minúsculas, números e hífen (ex. praia-clara).`];
  if (NOMES_PROIBIDOS.includes(n) || n === 'base') return [`"${n}" é nome reservado.`];
  if (tipo === 'ds') {
    if (listarDs('exemplo').includes(n)) return [`"${n}" é o nome de um exemplo do plugin: escolha outro nome.`];
    if (listarDs('pessoal').includes(n)) return [`Você já tem um design system "${n}".`];
    return [];
  }
  if (!TROCAVEIS.includes(tipo)) return [`"${tipo}" não é ds nem uma camada trocável (${TROCAVEIS.join(', ')}).`];
  const o = tipo === 'pacote' ? (existsSync(join(BIB, 'icones', n)) ? 'exemplo' : existsSync(join(BIB_PESSOAL, 'icones', n)) ? 'pessoal' : null) : origemDe(tipo, n);
  if (o === 'exemplo') return [`A camada ${tipo} já tem "${n}" no plugin: escolha outro nome.`];
  if (o === 'pessoal') return [`Você já tem "${n}" na camada ${tipo}.`];
  return [];
}

// Pasta de referências: referencias/NOME/ dentro da pasta pessoal (nunca no GitHub). Subpasta com nome de linha do menu
// é subreferência (ensina só aquela camada); qualquer outra subpasta e os arquivos soltos são referência geral.
export const LINHAS_REFERENCIA = [...TROCAVEIS, 'regras'];
const APELIDOS_REFERENCIA = { fonte: 'tipografia', fontes: 'tipografia', letra: 'tipografia', cor: 'cores', proporcao: 'cores', paleta: 'cores',
  medida: 'medidas', respiro: 'medidas', cantos: 'forma', formas: 'forma', botao: 'botoes', campo: 'campos', cartao: 'cartoes',
  aviso: 'avisos', erros: 'avisos', menu: 'navegacao', icone: 'icones', animacao: 'movimento', regra: 'regras' };
// "Botões" → "botoes", "fonte" → "tipografia", "inspiração" → null (geral).
export function linhaDaSubpasta(nome) {
  const n = String(nome).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/[\s_]+/g, '-');
  if (LINHAS_REFERENCIA.includes(n)) return n;
  return APELIDOS_REFERENCIA[n] || null;
}
// A peça de um arquivo da pasta: a primeira subpasta (depois de referencias/NOME/) com nome de linha do menu; sem ela, null (geral).
export function pecaDoArquivo(arquivo) {
  for (const p of String(arquivo).split('/').slice(2, -1)) { const l = linhaDaSubpasta(p); if (l) return l; }
  return null;
}
// Chave para saber se uma referência já está citada (no Windows, maiúscula não conta no caminho).
export const chaveDaReferencia = (r) => (r.tipo === 'arquivo' ? (process.platform === 'win32' ? String(r.arquivo).toLowerCase() : r.arquivo)
  : r.tipo === 'link' ? r.url : `imagem:${String(r.ensina || '').trim()}`);
// Uma referência do ds.json: {tipo: 'arquivo' | 'link' | 'imagem', arquivo | url, peca?, ensina}. Devolve a lista de problemas.
export function problemasDaReferencia(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return ['referência que não é um objeto'];
  const erros = [];
  if (!['arquivo', 'link', 'imagem'].includes(r.tipo)) erros.push(`tipo "${r.tipo}" (use arquivo, link ou imagem)`);
  const arq = String(r.arquivo || '');
  if (r.tipo === 'arquivo' && !/^referencias\/[^/]+\/.+/.test(arq)) erros.push(`arquivo "${r.arquivo}" fora de referencias/NOME/`);
  if (r.tipo === 'arquivo' && (/[\\:]/.test(arq) || arq.split('/').some((p) => p === '..' || p === '.' || p === ''))) erros.push(`arquivo "${r.arquivo}" com caminho inválido (use / e nada de . ou ..)`);
  if (r.tipo !== 'arquivo' && r.arquivo !== undefined) erros.push(`campo "arquivo" numa referência do tipo ${r.tipo}`);
  if (r.tipo !== 'link' && r.url !== undefined) erros.push(`campo "url" numa referência do tipo ${r.tipo}`);
  const esperada = r.tipo === 'arquivo' ? pecaDoArquivo(arq) : null;
  if (r.tipo === 'arquivo' && (r.peca ?? null) !== esperada) erros.push(esperada ? `o arquivo está na subpasta de ${esperada}: use "peca": "${esperada}"` : `o arquivo não está numa subpasta de peça: tire o "peca"`);
  if (r.tipo === 'link' && !/^https?:\/\/\S+$/.test(String(r.url || ''))) erros.push(`link "${r.url}" não é http(s)`);
  if (r.peca != null && !LINHAS_REFERENCIA.includes(r.peca)) erros.push(`peca "${r.peca}" não é linha do menu (${LINHAS_REFERENCIA.join(', ')})`);
  if (!String(r.ensina || '').trim()) erros.push('falta o "ensina" (o que a referência ensina de estilo)');
  return erros;
}

// Peças: cada camada de peça é uma pasta (biblioteca/pecas/botoes/) com a base.css completa e estilos que a estendem
// (só as regras que mudam, sempre lendo tokens). A peça pronta de um estilo é a base + o estilo, nessa ordem.
export function listarVariantesPeca(peca) {
  if (!PECAS.includes(peca) || !existsSync(join(BIB, 'pecas', peca))) return [];
  const v = [...new Set(RAIZES.flatMap((r) => {
    const pasta = join(r.bib, 'pecas', peca);
    return existsSync(pasta) ? readdirSync(pasta).filter((f) => f.endsWith('.css')).map((f) => f.replace(/\.css$/, '')) : [];
  }))].filter((x) => NOME_VARIANTE.test(x) && !NOMES_PROIBIDOS.includes(x));
  return ['base', ...v.filter((x) => x !== 'base').sort()];
}


export function lerUmEstilo(peca, variante, so) {
  if (NOMES_PROIBIDOS.includes(variante)) throw new Error(`"${variante}" é nome reservado (a vitrine chama assim a soma de estilos): dê outro nome ao estilo.`);
  const arq = arquivoEstilo(peca, variante, so);
  if (!arq) throw new Error(`A camada ${peca} não tem o estilo "${variante}". Estilos: ${listarVariantesPeca(peca).join(', ')}`);
  const extra = readFileSync(arq, 'utf8');
  const ficha = fichaDoCss(extra);
  if (!/estende:\s*base/i.test(ficha)) throw new Error(`O estilo ${peca}/${variante}.css precisa dizer "(estende: base)" no primeiro comentário.`);
  const nome = (ficha.match(/estilo\s+([^(\n]+?)\s*\(estende/i) || [, variante])[1];
  return { id: variante, nome, ficha, extra, deOnde: deOndeDaFicha(ficha) };
}
// Peça pronta de um valor: string (um estilo ou a mescla "a+b", para todos os papéis) ou objeto de papéis.
// A composição (base, mescla, papéis) é a comporPeca da base.mjs, a mesma que a vitrine usa para montar o plugin.
export const leitorDePecas = (so) => ({
  base: (peca) => readFileSync(join(BIB, 'pecas', peca, 'base.css'), 'utf8'),
  exemplo: (peca) => { const a = join(BIB, 'pecas', peca, 'exemplo.html'); return existsSync(a) ? readFileSync(a, 'utf8').trim() : ''; },
  estilo: (peca, id) => lerUmEstilo(peca, id, so),
});
export function lerPeca(peca, valor = 'base', so) { return comporPeca(peca, valor, leitorDePecas(so)); }


// Variantes que uma camada trocável aceita.
export function variantesDe(camada) {
  if (camada === 'pacote') return listarPacotes();
  return PECAS.includes(camada) ? listarVariantesPeca(camada) : listarVariantes(camada);
}

// Nome curto do valor de uma camada de peça ("Bloco", ou "Primário: Bloco · Secundário, Outros: Base").
export function nomeDoValor(peca, valor) {
  try { return lerPeca(peca, valor).nome; } catch { return typeof valor === 'string' ? valor : JSON.stringify(valor); }
}
export { papeisDe };

// Lê o que uma camada trocável aponta (variante de tokens, estilo ou mescla de peça); erra se não existir.
export function lerCamada(camada, valor, so) {
  if (camada === 'pacote') return lerIcones(valor, so);
  return PECAS.includes(camada) ? lerPeca(camada, valor, so) : lerTokens(camada, valor, so);
}








// Ícones: conjunto de SVG de licença livre em biblioteca/icones/CONJUNTO/ (NOME.svg + lista.json + LICENSE.txt).
// Cada SVG já vem com class="icone", currentColor e aria-hidden; o tamanho e o traço vêm dos tokens --icone-*.
// Fatia 8C: cada design system escolhe o pacote (camada "pacote", padrão lucide). Pacote trazido da Iconify fica em
// PESSOAL/biblioteca/icones/PREFIXO/ (recursos.mjs); o nome da biblioteca que ele não tem usa o desenho do Lucide
// (de: 'lucide', a vitrine e a exportação dizem quais). O desenho do pacote é cheio ou de traço próprio: vem com a
// classe icone--pacote (fill da cor do texto, sem o traço do token); o do Lucide é só traço (--icone-traco).
export const CONJUNTO_ICONES = 'lucide';
// Pacotes na biblioteca: o Lucide (plugin) e os trazidos para a pasta pessoal.
export function listarPacotes() {
  const de = (pasta) => (existsSync(pasta) ? readdirSync(pasta).filter((d) => NOME_VARIANTE.test(d) && existsSync(join(pasta, d, 'lista.json'))) : []);
  return [...new Set([...de(join(BIB, 'icones')), ...de(join(BIB_PESSOAL, 'icones'))])];
}
// O corpo do SVG de um pacote vem de terceiros. Lista branca: só elementos de desenho; nenhum evento (on...=),
// prefixo de espaço de nomes, animação, entidade, link ou url de fora. Cor preta fixa vira a cor do texto.
const ELEMENTOS_SVG = new Set(['path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect', 'g', 'defs', 'clippath', 'mask', 'lineargradient', 'radialgradient', 'stop', 'title']);
export function corpoSeguro(corpo) {
  const b = String(corpo || '');
  if (!b || b.length > 20000) return null;
  const tags = [...b.matchAll(/<\s*\/?\s*([^\s/>]+)/g)].map((m) => m[1].toLowerCase());
  if (tags.some((t) => !ELEMENTOS_SVG.has(t)) || /<!|<\?/.test(b)) return null;
  if (/(^|[^a-z-])on[a-z]+\s*=/i.test(b) || /(href|src)\s*=/i.test(b) || /javascript:|url\(\s*['"]?(?!#)/i.test(b) || /&#|&[a-z]+;/i.test(b)) return null;
  return b.replace(/(fill|stroke)="(#000000|#000|black)"/gi, '$1="currentColor"');
}

export function lerIcones(conjunto = CONJUNTO_ICONES, so) {
  if (!NOME_VARIANTE.test(String(conjunto))) throw new Error(`Nome de pacote de ícones inválido: "${conjunto}".`);
  const pastas = [join(BIB, 'icones', conjunto), ...(so === 'exemplo' ? [] : [join(BIB_PESSOAL, 'icones', conjunto)])];
  const pasta = pastas.find((p) => existsSync(join(p, 'lista.json')));
  if (!pasta) throw new Error(`O pacote de ícones "${conjunto}" não está na biblioteca (${listarPacotes().join(', ')}). Traga com: node recursos.mjs icones --trazer ${conjunto}`);
  const info = lerJson(join(pasta, 'lista.json'));
  if (conjunto === CONJUNTO_ICONES) {
    const icones = info.icones.map(({ nome, lucide }) => {
      const svg = readFileSync(join(pasta, `${nome}.svg`), 'utf8').trim();
      return { nome, origem: lucide, svg, miolo: mioloDe(svg), vb: '0 0 24 24', de: 'lucide' };
    });
    return { ...info, conjunto, pasta, icones, faltam: [], deLucide: [] };
  }
  const lucide = lerIcones(CONJUNTO_ICONES);
  const proprios = (Array.isArray(info.icones) ? info.icones : []).filter((i) => NOME_VARIANTE.test(String(i?.nome)) && existsSync(join(pasta, `${i.nome}.svg`))).map(({ nome, origem, vb }) => {
    const svg = readFileSync(join(pasta, `${nome}.svg`), 'utf8').trim();
    const miolo = corpoSeguro(mioloDe(svg)); // o arquivo pode ter sido mexido depois de trazido: confere de novo
    if (!miolo) return null;
    const v = /^0 0 \d{1,4}(\.\d+)? \d{1,4}(\.\d+)?$/.test(String(vb)) ? vb : '0 0 24 24';
    return { nome, origem: String(origem || nome), svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v}" class="icone icone--pacote" aria-hidden="true">${miolo}</svg>`, miolo, vb: v, de: conjunto };
  }).filter(Boolean);
  const tem = new Set(proprios.map((i) => i.nome));
  const deLucide = lucide.icones.filter((i) => !tem.has(i.nome));
  // ícone a mais do pacote (criado pelo Claude) entra depois dos da biblioteca
  const ordem = lucide.icones.map((i) => i.nome);
  const icones = [...proprios, ...deLucide].sort((a, b) => (ordem.indexOf(a.nome) + 1 || 999) - (ordem.indexOf(b.nome) + 1 || 999));
  return { ...info, conjunto, pasta, icones, faltam: deLucide.map((i) => i.nome), deLucide: deLucide.map((i) => i.nome), pastaLucide: lucide.pasta };
}

// Fontes com arquivo (Fatia 8C): a variante de tipografia lista em "arquivos" as pastas de PESSOAL/biblioteca/fontes/ID/
// (fonte.json + .woff2 + LICENSE.txt, trazidas pelo recursos.mjs). Devolve as fichas com o caminho de cada arquivo.
export function fontesDaTipografia(t) {
  return (Array.isArray(t?.arquivos) ? t.arquivos : []).filter((id) => NOME_VARIANTE.test(String(id))).map((id) => {
    const pasta = join(BIB_PESSOAL, 'fontes', id);
    if (!existsSync(join(pasta, 'fonte.json'))) throw new Error(`A fonte "${id}" não está na sua biblioteca (${pasta}). Traga com: node recursos.mjs fontes --trazer ${id}`);
    const f = lerJson(join(pasta, 'fonte.json'));
    const arquivos = (f.arquivos || []).filter((a) => /^[a-z0-9-]+\.woff2$/.test(String(a.arquivo)) && existsSync(join(pasta, a.arquivo)))
      .map((a) => ({ peso: Number(a.peso) || 400, estilo: a.estilo === 'italic' ? 'italic' : 'normal', arquivo: a.arquivo, caminho: join(pasta, a.arquivo) }));
    if (!arquivos.length) throw new Error(`A fonte "${id}" não tem arquivo .woff2 em ${pasta}.`);
    return { id, familia: String(f.familia || id).replace(/["\\<>]/g, ''), licenca: f.licenca, pasta, licencaArq: join(pasta, 'LICENSE.txt'), arquivos };
  });
}
// @font-face de cada arquivo: embutido (data URI, vitrine) ou com o caminho relativo (exportação: "fontes/").
export function cssFontFace(fontes, { prefixo = null } = {}) {
  return fontes.flatMap((f) => f.arquivos.map((a) => `@font-face{font-family:"${f.familia}";font-style:${a.estilo};font-weight:${a.peso};font-display:swap;src:url(${prefixo == null ? `data:font/woff2;base64,${readFileSync(a.caminho).toString('base64')}` : `"${prefixo}${f.id}/${a.arquivo}"`}) format("woff2")}`)).join('\n');
}


export function lerTexturas() {
  const pasta = join(BIB, 'texturas');
  const lista = lerJson(join(pasta, 'texturas.json')).texturas;
  const daBib = lista.map((t) => {
    if (!NOME_VARIANTE.test(String(t.id)) || !/^[a-z0-9-]+\.png$/.test(String(t.arquivo)) || !(Number.isInteger(t.lado) && t.lado >= 16 && t.lado <= 512)) throw new Error(`Textura inválida em biblioteca/texturas/texturas.json: ${JSON.stringify(t)}`);
    const caminho = join(pasta, t.arquivo);
    if (!existsSync(caminho)) throw new Error(`Falta a imagem da textura ${t.id}: ${caminho}`);
    return { id: t.id, nome: String(t.nome || t.id), lado: t.lado, arquivo: t.arquivo, caminho };
  });
  return [...daBib, ...lerPatternsPessoais()];
}
// Patterns da pessoa (04/12): as imagens que ela sobe na vitrine (página Patterns), baixadas pelo patterns.mjs para
// PESSOAL/biblioteca/patterns, com patterns.json = { patterns: [{ id: "p-...", nome, lado, arquivo, asset }] }. Valem como
// textura (fundo ou cartões) igual às da biblioteca, mas vão do jeito que ela mandou (não são relevo tom sobre tom).
export const PASTA_PATTERNS = join(BIB_PESSOAL, 'patterns');
export const PATTERN_ID = /^p-[a-z0-9]{4,24}$/;
export function lerPatternsPessoais() {
  const arq = join(PASTA_PATTERNS, 'patterns.json');
  if (!existsSync(arq)) return [];
  let lista; try { lista = lerJson(arq).patterns; } catch (e) { return []; }
  return (Array.isArray(lista) ? lista : []).filter((t) => t && PATTERN_ID.test(String(t.id)) && /^p-[a-z0-9]+\.(png|jpg|webp|gif)$/.test(String(t.arquivo)) && Number.isInteger(t.lado) && t.lado >= 16 && t.lado <= 512 && existsSync(join(PASTA_PATTERNS, t.arquivo)))
    .map((t) => ({ id: t.id, nome: String(t.nome || t.id).slice(0, 40), lado: t.lado, arquivo: t.arquivo, caminho: join(PASTA_PATTERNS, t.arquivo), meu: true }));
}
// Régua de um "textura" que veio de fora (documento do banco): só fundo e cartao, cada um "liso" ou uma textura da biblioteca.
export function problemasDaTextura(tx, lista = lerTexturas()) {
  if (tx == null) return [];
  if (typeof tx !== 'object' || Array.isArray(tx)) return ['a textura tem de ser { fundo, cartao }'];
  const erros = [];
  for (const [k, v] of Object.entries(tx)) {
    if (!Object.hasOwn(TEXTURA_ONDE, k)) erros.push(`"${String(k).slice(0, 30)}" não é um lugar de textura (use fundo ou cartao)`);
    else if (v !== 'liso' && !lista.some((x) => x.id === v)) erros.push(PATTERN_ID.test(String(v)) ? `o pattern "${v}" ainda não foi baixado para a pasta (rode o patterns.mjs com as imagens do documento)` : `a textura "${String(v).slice(0, 30)}" não existe na biblioteca`);
  }
  return erros;
}
// Menu do site (Fatia 11D): onde fica o menu e como ele se mexe. O design system guarda "menu": { tipo };
// sem o campo, vale o padrão (no topo). A biblioteca fica em biblioteca/pecas/navegacao/menus (menus.json, menus.css, menus.js, exemplo.html).
export const PASTA_MENUS = join(BIB, 'pecas', 'navegacao', 'menus');
export function lerMenus() {
  const j = lerJson(join(PASTA_MENUS, 'menus.json'));
  const menus = j.menus.map((m) => {
    if (!NOME_VARIANTE.test(String(m.id)) || !m.nome) throw new Error(`Menu inválido em menus.json: ${JSON.stringify(m)}`);
    return { id: m.id, nome: String(m.nome), bom: String(m.bom || ''), celular: String(m.celular || ''), movimento: String(m.movimento || '') };
  });
  if (!menus.some((m) => m.id === j.padrao)) throw new Error(`O menu padrão "${j.padrao}" não está na lista`);
  return { padrao: j.padrao, menus };
}
// Régua de um "menu" que veio de fora (documento do banco): { tipo } com um tipo da biblioteca, e nada mais.
export function problemasDoMenu(menu, m = lerMenus()) {
  if (menu == null) return [];
  if (typeof menu !== 'object' || Array.isArray(menu)) return ['o menu tem de ser { tipo }'];
  const erros = [];
  for (const k of Object.keys(menu)) if (k !== 'tipo') erros.push(`"${String(k).slice(0, 30)}" não é um campo do menu (só tipo)`);
  if (!m.menus.some((x) => x.id === menu.tipo)) erros.push(`o tipo de menu "${String(menu.tipo).slice(0, 30)}" não existe (use ${m.menus.map((x) => x.id).join(', ')})`);
  return erros;
}
// Fatia 15 · acabamentos de cartão: biblioteca/pecas/cartoes/acabamentos (acabamentos.json, comum.css e um ID.css por acabamento).
// No ds.json: acabamento: { cartao: ID }; sem o campo (ou liso), nenhum. Só tokens; o CSS vale sob data-acab-cartao="ID".
export const PASTA_ACABAMENTOS = join(BIB, 'pecas', 'cartoes', 'acabamentos');
export function lerAcabamentos() {
  const j = lerJson(join(PASTA_ACABAMENTOS, 'acabamentos.json'));
  const grupos = j.grupos.map((g) => ({ id: g.id, nome: g.nome }));
  const acabamentos = j.acabamentos.map((x) => {
    if (!NOME_VARIANTE.test(String(x.id)) || x.id === 'liso' || !x.nome || !grupos.some((g) => g.id === x.grupo)) throw new Error(`Acabamento inválido em acabamentos.json: ${JSON.stringify(x)}`);
    const arq = join(PASTA_ACABAMENTOS, `${x.id}.css`);
    if (!existsSync(arq)) throw new Error(`Falta o CSS do acabamento ${x.id}: ${arq}`);
    return { ...x, css: readFileSync(arq, 'utf8') };
  });
  return { padrao: 'liso', grupos, acabamentos, comum: readFileSync(join(PASTA_ACABAMENTOS, 'comum.css'), 'utf8') };
}
// Régua de um "acabamento" que veio de fora (documento do banco): { cartao } com liso ou um acabamento da biblioteca, e nada mais.
export function problemasDoAcabamento(ac, a = lerAcabamentos()) {
  if (ac == null) return [];
  if (typeof ac !== 'object' || Array.isArray(ac)) return ['o acabamento tem de ser { cartao }'];
  const erros = [];
  for (const k of Object.keys(ac)) if (k !== 'cartao') erros.push(`"${String(k).slice(0, 30)}" não é um lugar de acabamento (só cartao)`);
  if (ac.cartao !== 'liso' && !a.acabamentos.some((x) => x.id === ac.cartao)) erros.push(`o acabamento "${String(ac.cartao).slice(0, 30)}" não existe (use liso, ${a.acabamentos.map((x) => x.id).join(', ')})`);
  return erros;
}
// Fatia 11E · transições: quatro momentos (abrir, trocar, dialogo, escolher), cada um seco, suave ou marcado. No ds.json:
// transicoes: { abrir, trocar, dialogo, escolher }; sem o campo (ou momento faltando), vale o padrão (suave).
// A biblioteca fica em biblioteca/movimento/transicoes/transicoes.json (momentos com a receita, jeitos com duração e curva).
export const PASTA_TRANSICOES = join(BIB, 'movimento', 'transicoes');
export function lerTransicoes() {
  const j = lerJson(join(PASTA_TRANSICOES, 'transicoes.json'));
  const momentos = j.momentos.map((m) => {
    if (!NOME_VARIANTE.test(String(m.id)) || !m.nome) throw new Error(`Momento inválido em transicoes.json: ${JSON.stringify(m)}`);
    return { id: m.id, nome: String(m.nome), texto: String(m.texto || ''), receita: String(m.receita || '') };
  });
  const jeitos = j.jeitos.map((x) => {
    if (!NOME_VARIANTE.test(String(x.id)) || !/^\d+ms$/.test(String(x.dur)) || !x.curva) throw new Error(`Jeito inválido em transicoes.json: ${JSON.stringify(x)}`);
    return { id: x.id, nome: String(x.nome), texto: String(x.texto || ''), dur: x.dur, curva: String(x.curva) };
  });
  if (!jeitos.some((x) => x.id === j.padrao)) throw new Error(`O jeito padrão "${j.padrao}" não está na lista`);
  return { padrao: j.padrao, momentos, jeitos };
}
// Régua das "transicoes" que vieram de fora (documento do banco): só momentos e jeitos da biblioteca.
export function problemasDasTransicoes(tr, t = lerTransicoes()) {
  if (tr == null) return [];
  if (typeof tr !== 'object' || Array.isArray(tr)) return ['as transições têm de ser { abrir, trocar, dialogo, escolher }'];
  const erros = [];
  for (const k of Object.keys(tr)) {
    if (!t.momentos.some((m) => m.id === k)) erros.push(`"${String(k).slice(0, 30)}" não é um momento (use ${t.momentos.map((m) => m.id).join(', ')})`);
    else if (!t.jeitos.some((x) => x.id === tr[k])) erros.push(`o jeito "${String(tr[k]).slice(0, 30)}" de ${k} não existe (use ${t.jeitos.map((x) => x.id).join(', ')})`);
  }
  return erros;
}
// Fatia 11H · motion do site: nove estilos (biblioteca/movimento/site/site.json), cada um com receita, peso e a versão parada.
// No ds.json: motionSite: [ids ligados]; sem o campo, vale o padrão da biblioteca. A pessoa liga quantos quiser, até todos.
export const PASTA_MOTION_SITE = join(BIB, 'movimento', 'site');
export function lerMotionSite() {
  const j = lerJson(join(PASTA_MOTION_SITE, 'site.json'));
  const estilos = j.estilos.map((e) => {
    if (!NOME_VARIANTE.test(String(e.id)) || !e.nome || ![1, 2, 3].includes(e.peso) || !e.parado || !e.receita) throw new Error(`Estilo de motion inválido em site.json: ${JSON.stringify(e).slice(0, 120)}`);
    return { id: e.id, nome: String(e.nome), como: String(e.como || ''), onde: String(e.onde || ''), peso: e.peso, uso: String(e.uso || ''), parado: String(e.parado), receita: String(e.receita) };
  });
  if (new Set(estilos.map((e) => e.id)).size !== estilos.length) throw new Error('Estilo de motion repetido em site.json');
  const padrao = (j.padrao || []).filter((id) => estilos.some((e) => e.id === id));
  return { padrao, estilos };
}
// Régua do "motionSite" que veio de fora (documento do banco): lista de ids da biblioteca, sem repetir.
export function problemasDoMotionSite(v, m = lerMotionSite()) {
  if (v == null) return [];
  if (!Array.isArray(v)) return ['o motion do site tem de ser uma lista de estilos'];
  const erros = [];
  for (const id of v) if (!m.estilos.some((e) => e.id === id)) erros.push(`o estilo de motion "${String(id).slice(0, 30)}" não existe (use ${m.estilos.map((e) => e.id).join(', ')})`);
  if (new Set(v).size !== v.length) erros.push('estilo de motion repetido');
  return erros;
}

// Fatia 14: o corpo destas está na base.mjs (sem disco, a vitrine usa o mesmo); aqui só o padrão lido da biblioteca.
export const texturaDoDs = (ds, lista = lerTexturas()) => B.texturaDoDs(ds, lista);
export const menuDoDs = (ds, m = lerMenus()) => B.menuDoDs(ds, m);
export const acabamentoDoDs = (ds, a = lerAcabamentos()) => B.acabamentoDoDs(ds, a);
export const transicoesDoDs = (ds, t = lerTransicoes()) => B.transicoesDoDs(ds, t);
export const cssDasTransicoes = (tr, t = lerTransicoes()) => B.cssDasTransicoes(tr, t);
export const motionSiteDoDs = (ds, m = lerMotionSite()) => B.motionSiteDoDs(ds, m);
export const cssDaTextura = (tx, lista = lerTexturas(), prefixo = 'texturas/') => B.cssDaTextura(tx, lista, prefixo);
