// ===== + Novo design system (Fatia 7B) =====
// Embutido pelo montar.mjs no script da vitrine (usa $, esc, D, NOMES, abrir, celular, menuCel, abrirDs de lá).
// A pessoa sobe as referências (capacidade assets: ficam na conta dela), diz a peça de cada uma e de cada link,
// responde as perguntas e clica "Criar design system": o pedido vai para o db (pedidos/NOME) e um comentário
// "enviado ao Claude" acorda o Claude Code que vigia a vitrine (/ds-vitrine vigiar), que roda o /ds-novo.
// O /ds-novo grava os passos e a pergunta no mesmo documento; a tela "Criando" escuta ao vivo.
// Sem as capacidades (HTML aberto do disco, ou quem não edita a vitrine) o formulário aparece, mas não envia:
// diz por quê e como criar pela pasta de referências.
//
// pedidos/NOME = { nome, titulo, refs:[{asset, arquivo, tipo, peca, nota} | {url, peca, nota}],
//   respostas:{ completo:'completo'|'pecas', quantos:'um'|'por-clima', proporcao:[{papel, pct}] },
//   estado:'enviado'|'recebido'|'criando'|'pergunta'|'feito'|'erro', avisado, fio, passos:[{texto, estado, detalhe, hora}],
//   pergunta?:{id, texto, detalhe, opcoes:[], resposta?, respondidaEm?}, erro?, versao?, criadoEm, atualizadoEm }

let emNovo = null; // null = fora; '' = formulário; 'nome' = tela Criando daquele pedido
const NV_TIPOS = { 'image/png': 'imagem', 'image/jpeg': 'imagem', 'image/webp': 'imagem', 'image/gif': 'imagem', 'image/svg+xml': 'imagem',
  'application/pdf': 'pdf', 'video/mp4': 'video', 'video/webm': 'video' };
const NV_EXT = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', pdf: 'application/pdf', mp4: 'video/mp4', webm: 'video/webm' };
const NV_MAX = 20 * 1024 * 1024;
const NV_PECAS = [['', 'Geral'], ...['cores', 'tipografia', 'medidas', 'forma', 'botoes', 'campos', 'cartoes', 'avisos', 'navegacao', 'icones', 'movimento', 'regras'].map((id) => [id, NOMES[id] || id])];
const NV_CINZAS = [['#E4E1DA', '#0E1014'], ['#A7AFBC', '#0E1014'], ['#6E7787', '#ECEEF2'], ['#4C5463', '#ECEEF2'], ['#353B47', '#ECEEF2'], ['#B7F34A', '#0E1014']];
const NV_RASCUNHO = 'dn-ds-novo-rascunho';

const NV = {
  cap: null,            // promessa de {db, assets, comments}
  db: null, assets: null, comments: null, edita: false, pronto: false,
  nome: '', imgs: [], links: [{ url: '', peca: '' }],
  completo: 'completo', quantos: 'um',
  prop: [{ papel: 'Fundo dominante', pct: 60 }, { papel: 'Blocos', pct: 30 }, { papel: 'Destaque (o que se clica)', pct: 10 }],
  enviando: false, aviso: '', pedidos: new Map(), lidos: false, falhaDb: '', escolha: {}, outra: {}, respondendo: false, respAviso: {}, vista: {},
};
let nvSeq = 0;
const nvHora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const nvSlug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
const nvKb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const nvUrlOk = (u) => /^https?:\/\/[^\s]+\.[^\s]+$/i.test(String(u || '').trim());
const NV_MAX_IMGS = 40;
const NV_MAX_LINKS = 20; // 40 + 20 = 60, o teto do pedido.mjs
const NV_RESERVADOS = ['base', 'mescla'];
// pergunta respondida: a resposta só vale para a pergunta de mesmo id (o Claude pode trocar a pergunta)
const nvRespondida = (q) => !!(q && q.resposta && q.respondidaId === q.id);
const nvSoma = () => NV.prop.reduce((s, x) => s + (Number.isFinite(+x.pct) ? +x.pct : 0), 0);

// ---- capacidades: carregam sozinhas; a página funciona sem elas ----
function nvCapacidades() {
  if (NV.cap) return NV.cap;
  const usar = (n) => (window.claude?.use ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null));
  NV.cap = Promise.all(['db', 'assets', 'comments', 'user'].map(usar)).then(async ([db, assets, comments, user]) => {
    // os pedidos só se leem e gravam por quem edita a vitrine (regra "admin"); sem a capacidade user, vale ter assets (também só para quem edita)
    let edita = !!assets;
    if (user) { try { edita = !!(await user.canEdit()); } catch (e) { /* fica pelo assets */ } }
    Object.assign(NV, { db: edita ? db : null, assets: edita ? assets : null, comments, edita, pronto: true });
    if (NV.db) nvEscutar();
    else NV.lidos = true;
    nvRedesenhar();
  });
  return NV.cap;
}
// Uma assinatura só, para todos os pedidos: alimenta a estante e a tela Criando.
function nvEscutar() {
  let timer = setTimeout(() => { NV.falhaDb = 'Os pedidos não carregaram ainda. Confira a conexão; a página tenta de novo sozinha.'; nvRedesenhar(); }, 10000);
  try {
    NV.db.collection('pedidos').onSnapshot((snap) => {
      const antes = { lidos: NV.lidos, falha: NV.falhaDb };
      if (!snap.metadata.fromCache) { clearTimeout(timer); NV.falhaDb = ''; }
      const novo = new Map(snap.docs.filter((d) => d.exists).map((d) => [d.id, d.data()]));
      const mudou = novo.size !== NV.pedidos.size || [...novo].some(([k, v]) => NV.pedidos.get(k) !== v);
      NV.pedidos = novo; NV.lidos = true;
      if (mudou || !antes.lidos || antes.falha !== NV.falhaDb) nvRedesenhar();
    }, (e) => { clearTimeout(timer); NV.falhaDb = `Não deu para ler os pedidos (${e?.code || 'erro'}).`; NV.lidos = true; nvRedesenhar(); });
  } catch (e) { clearTimeout(timer); NV.falhaDb = 'Não deu para ler os pedidos.'; NV.lidos = true; }
}
function nvRedesenhar() {
  const est = $('#nv-pedidos-est');
  if (est) { const foco = est.contains(document.activeElement) ? document.activeElement.getAttribute('href') : null;
    est.outerHTML = nvEstante(); if (foco) $(`#nv-pedidos-est a[href="${CSS.escape(foco)}"]`)?.focus(); }
  trocaRedesenhar(); // andamento do pedido "troca" na barra Gravar
  estiloRedesenhar(); // andamento dos pedidos "estilo" na linha da peça
  if (typeof videoRedesenhar === 'function') videoRedesenhar(); // pedidos "video" na página Vídeo (Fatia 11E)
  if (typeof gostoRedesenhar === 'function') gostoRedesenhar(); // leitura do gosto (Fatia 11G)
  if (typeof imagensRedesenhar === 'function') imagensRedesenhar(); // imagens que chegaram (Fatia 11I)
  if (typeof evolucoesRedesenhar === 'function') evolucoesRedesenhar(); // propostas e decisões (Fatia 11J)
  if (!$('#folha').hidden && FO.aba !== 'biblioteca') atualizarRodape();
  if (emNovo === null) return;
  if (emNovo === '') nvAtualizarForm(); else nvDesenharCriando();
}

// ---- estante: pedidos em andamento, abaixo do "+ Novo design system" ----
function nvEstante() {
  // os pedidos "troca" (Gravar no DS) aparecem na barra de mudanças e os "estilo" (Criar, Internet) na linha da peça, não na estante
  // (e os "icones" e "fonte", da Fatia 8C, nas linhas Ícones e Fonte)
  const lista = [...NV.pedidos].filter(([, p]) => p && !['troca', 'estilo', 'icones', 'fonte', 'video', 'gosto', 'imagem', 'evolucao', 'evolucoes'].includes(p.tipo) && p.estado !== 'feito').sort(([, a], [, b]) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
  const rot = { enviado: 'enviado', recebido: 'recebido', criando: 'criando', pergunta: 'pergunta', erro: 'parou' };
  return `<div id="nv-pedidos-est">${lista.map(([id, p]) => `<a class="nv-ped" href="#novo/${encodeURIComponent(id)}"${emNovo === id ? ' aria-current="page"' : ''}><b>${esc(p.titulo || id)}</b><span class="mono">${esc(rot[p.estado] || p.estado || '')}</span></a>`).join('')}</div>`;
}
$('#estante').addEventListener('click', (ev) => {
  const a = ev.target.closest('a.dsc-novo, a.nv-ped'); if (!a) return;
  ev.preventDefault();
  const alvo = a.getAttribute('href').slice(1);
  if (location.hash.slice(1) === alvo) abrir(alvo, true); else location.hash = alvo;
  setTimeout(() => $('#ab-titulo').focus());
});

// ---- abrir e fechar a tela ----
function abrirNovo(nome) {
  emNovo = nome; pararTudo();
  for (const id of ['estilos', 'troca', 'monitor', 'caixa-banc', 'pg-estante', 'cab', 'cores-ed']) $(`#${id}`).hidden = true;
  naEstante = false; $('#ds-botao').removeAttribute('aria-current'); $('.topo').classList.remove('topo--oculto');
  $('.topo-dir').hidden = true;
  $('#novo').hidden = false;
  document.querySelectorAll('#menu .item[aria-current]').forEach((b) => b.removeAttribute('aria-current'));
  $('#ab-grupo').textContent = nome ? 'Novo · pedido' : 'Novo';
  $('#ab-titulo').textContent = 'Novo design system';
  $('#ab-sub').textContent = 'Suba as referências e diga o que cada uma ensina. O Claude estuda tudo e monta o design system a partir delas.';
  $('#cel-nome').textContent = 'Novo design system';
  document.title = 'Novo design system · DN Design System';
  desenharEstante();
  nvCapacidades();
  if (nome) nvDesenharCriando(); else { nvLerRascunho(); nvDesenharForm(); }
}
function fecharNovo() {
  if (emNovo === null) return;
  emNovo = null;
  $('#novo').hidden = true; $('#novo').innerHTML = '';
  $('#troca').hidden = false; $('.topo-dir').hidden = false;
  desenharEstante();
}

// ---- rascunho: o formulário sobrevive a recarregar a página (só neste navegador) ----
function nvGravarRascunho() {
  try {
    localStorage.setItem(NV_RASCUNHO, JSON.stringify({ nome: NV.nome, completo: NV.completo, quantos: NV.quantos, prop: NV.prop, links: NV.links,
      imgs: NV.imgs.filter((r) => r.asset).map(({ asset, arquivo, tipo, tam, peca }) => ({ asset, arquivo, tipo, tam, peca })) }));
  } catch (e) { /* navegador sem armazenamento: segue sem rascunho */ }
}
let nvRascunhoLido = false;
function nvLerRascunho() {
  if (nvRascunhoLido) return; nvRascunhoLido = true;
  try {
    const r = JSON.parse(localStorage.getItem(NV_RASCUNHO) || 'null'); if (!r || typeof r !== 'object') return;
    if (typeof r.nome === 'string') NV.nome = r.nome.slice(0, 60);
    if (['completo', 'pecas'].includes(r.completo)) NV.completo = r.completo;
    if (['um', 'por-clima'].includes(r.quantos)) NV.quantos = r.quantos;
    if (Array.isArray(r.prop) && r.prop.length >= 2 && r.prop.length <= 6) NV.prop = r.prop.map((x) => ({ papel: String(x.papel || '').slice(0, 40), pct: Math.round(+x.pct) || 0 }));
    if (Array.isArray(r.links)) NV.links = r.links.filter((l) => l && typeof l.url === 'string').slice(0, 30).map((l) => ({ url: l.url.slice(0, 500), peca: NV_PECAS.some(([id]) => id === l.peca) ? l.peca : '' }));
    if (!NV.links.length || NV.links[NV.links.length - 1].url) NV.links.push({ url: '', peca: '' });
    if (Array.isArray(r.imgs)) NV.imgs = r.imgs.filter((x) => x && /^[0-9a-f]{32}$/.test(x.asset)).slice(0, 40).map((x) => ({ k: ++nvSeq, asset: x.asset, arquivo: String(x.arquivo || 'imagem').slice(0, 120),
      tipo: NV_TIPOS[x.tipo] ? x.tipo : 'image/png', tam: +x.tam || 0, peca: NV_PECAS.some(([id]) => id === x.peca) ? x.peca : '', previa: `/_blob/${x.asset}` }));
  } catch (e) { /* rascunho quebrado: começa limpo */ }
}
function nvLimparRascunho() { try { localStorage.removeItem(NV_RASCUNHO); } catch (e) {} }

// ---- formulário ----
const nvSel = (val, rotulo) => `<select aria-label="${esc(rotulo)}">${NV_PECAS.map(([id, n]) => `<option value="${id}"${id === val ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
function nvCartao(r) {
  const cls = NV_TIPOS[r.tipo] || 'imagem';
  const previa = !r.previa ? `<span>${esc(cls.toUpperCase())}</span>`
    : cls === 'imagem' ? `<img src="${esc(r.previa)}" alt="">`
      : cls === 'video' ? `<video src="${esc(r.previa)}" muted playsinline preload="metadata"></video>` : '<span>PDF</span>';
  const st = r.erro ? `<span class="st ruim" role="alert">${esc(r.erro)}</span>` : r.subindo ? '<span class="st">Subindo…</span>' : `<span class="st">${esc(nvKb(r.tam || 0))} · guardada na sua conta</span>`;
  return `<div class="nv-arq" data-k="${r.k}"><div class="nv-img">${previa}</div><button type="button" class="nv-tirar" data-tirar-img="${r.k}" aria-label="Tirar ${esc(r.arquivo)}">✕</button><span class="n" title="${esc(r.arquivo)}">${esc(r.arquivo)}</span>${st}<span class="nv-lbl">Ensina</span>${nvSel(r.peca, `O que ${r.arquivo} ensina`)}</div>`;
}
function nvLinhaLink(l, i) {
  const ult = i === NV.links.length - 1;
  return `<div class="nv-link" data-i="${i}"><input type="url" inputmode="url" aria-label="Link ${i + 1}" placeholder="${i ? 'Cole outro link' : 'Cole um link (site, post, vídeo, Figma)'}" value="${esc(l.url)}">${nvSel(l.peca, `O que o link ${i + 1} ensina`)}<button type="button" class="tirar" data-tirar-link="${i}" aria-label="Tirar o link ${i + 1}"${ult && !l.url ? ' disabled' : ''}>✕</button><span class="nv-fig" aria-live="polite">${nvFigTexto(l)}</span></div>`;
}
// Fatia 8D: link do Figma reconhecido diz o que o Claude vai ler do arquivo
const nvFigma = (u) => /^https:\/\/(www\.)?figma\.com\/(design|file|proto)\//i.test(String(u || '').trim());
const NV_FIG_PECA = { cores: 'as cores', tipografia: 'a fonte', medidas: 'as medidas', forma: 'a forma', botoes: 'os botões', campos: 'os campos', cartoes: 'os cartões', avisos: 'os avisos', navegacao: 'a navegação', icones: 'os ícones', movimento: 'o movimento', regras: 'as regras' };
function nvFigTexto(l) {
  if (!nvFigma(l.url)) return '';
  return `${l.peca ? `Figma: vou ler só ${NV_FIG_PECA[l.peca] || 'essa peça'}.` : 'Figma: vou ler botões, campos, cartões, avisos, navegação, fonte e ícones.'}<small>O arquivo precisa estar aberto para quem tem o link.</small>`;
}
function nvFaixas() {
  const soma = nvSoma();
  const barra = NV.prop.map((x, i) => { const [bg, fg] = NV_CINZAS[i % NV_CINZAS.length]; const pct = Math.max(0, +x.pct || 0);
    return `<span style="flex:${pct};background:${bg};color:${fg}" title="${esc(`${pct} · ${x.papel}`)}">${pct >= 12 ? esc(`${pct} · ${x.papel.toLowerCase()}`) : pct}</span>`; }).join('');
  const eds = NV.prop.map((x, i) => `<div class="nv-fx" data-f="${i}"><input type="text" class="papel" aria-label="Papel da faixa ${i + 1}" value="${esc(x.papel)}" maxlength="40"><div class="lin"><input type="number" class="pct" min="1" max="100" step="1" inputmode="numeric" aria-label="Porcentagem de ${esc(x.papel || `faixa ${i + 1}`)}" value="${esc(x.pct)}"><span>%</span><button type="button" class="tirar" data-tirar-faixa="${i}" aria-label="Tirar a faixa ${esc(x.papel || i + 1)}"${NV.prop.length <= 2 ? ' disabled' : ''}>✕</button></div></div>`).join('');
  return { barra: `<div class="nv-faixas" aria-hidden="true">${soma > 0 ? barra : ''}</div>`, eds, soma };
}
function nvProblemasProp() {
  const e = []; const soma = nvSoma();
  if (NV.prop.length < 2 || NV.prop.length > 6) e.push('use de 2 a 6 faixas');
  if (NV.prop.some((x) => !Number.isInteger(+x.pct) || +x.pct < 1 || +x.pct > 100)) e.push('cada faixa de 1 a 100, sem vírgula');
  if (soma !== 100) e.push(soma > 100 ? `soma ${soma}: tire ${soma - 100}` : `soma ${soma}: falta ${100 - soma}`);
  if (NV.prop.some((x) => !String(x.papel).trim())) e.push('dê um nome a cada faixa');
  const ps = NV.prop.map((x) => String(x.papel).trim().toLowerCase()); if (new Set(ps).size !== ps.length) e.push('duas faixas com o mesmo nome');
  return e;
}
function nvResumo() {
  const g = new Map();
  for (const r of NV.imgs.filter((x) => x.asset)) { const k = r.peca; g.set(k, { i: (g.get(k)?.i || 0) + 1, l: g.get(k)?.l || 0 }); }
  for (const l of NV.links.filter((x) => nvUrlOk(x.url))) { const k = l.peca; const f = nvFigma(l.url) ? 1 : 0; g.set(k, { i: g.get(k)?.i || 0, l: (g.get(k)?.l || 0) + 1 - f, f: (g.get(k)?.f || 0) + f }); }
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const ordem = NV_PECAS.map(([id]) => id).filter((id) => g.has(id));
  return ordem.length ? ordem.map((id) => { const x = g.get(id); return `<span><b>${esc(NV_PECAS.find(([k]) => k === id)[1])}</b> · ${esc([x.i && pl(x.i, 'imagem', 'imagens'), x.f && `${x.f} Figma`, x.l && pl(x.l, 'link', 'links')].filter(Boolean).join(', '))}</span>`; }).join('')
    : '<span>Nenhuma referência ainda: suba uma imagem ou cole um link.</span>';
}
// O que impede o envio, numa frase (o botão desativado sempre diz por quê).
function nvBloqueio() {
  const slug = nvSlug(NV.nome);
  if (!window.claude?.use) return 'Esta cópia da vitrine foi aberta do disco: abra pelo link do Artifact (/ds-vitrine) para criar daqui.';
  if (!NV.pronto) return 'Ligando a vitrine à sua conta…';
  if (!NV.edita || !NV.db || !NV.assets) return 'Só quem edita esta vitrine cria design system por ela.';
  if (NV.falhaDb) return NV.falhaDb;
  if (!NV.lidos) return 'Lendo os pedidos que já existem…';
  if (NV_RESERVADOS.includes(slug)) return `"${slug}" é nome reservado: escolha outro.`;
  if (NV.nome.trim() && !slug) return 'O nome precisa de ao menos uma letra ou número.';
  if (slug && D.dss.some((d) => d.nome === slug)) return `Já existe um design system "${slug}" na estante: escolha outro nome.`;
  const ped = slug && NV.pedidos.get(slug); if (ped) return ped.estado === 'feito' ? `Já houve um pedido "${slug}": escolha outro nome.` : `Já há um pedido "${slug}" em andamento: escolha outro nome ou abra o pedido na estante.`;
  if (NV.imgs.some((r) => r.subindo)) return 'Espere as imagens terminarem de subir.';
  if (NV.imgs.some((r) => r.erro)) return 'Tire as imagens que não subiram.';
  const links = NV.links.filter((l) => l.url.trim());
  if (links.some((l) => !nvUrlOk(l.url))) return 'Um link não parece endereço de site: comece com https://.';
  if (!NV.imgs.some((r) => r.asset) && !links.length) return 'Suba ao menos uma imagem ou cole um link.';
  const pp = nvProblemasProp(); if (pp.length) return `Acerte a proporção: ${pp.join('; ')}.`;
  return '';
}
function nvDesenharForm() {
  const sem = !window.claude?.use;
  const fx = nvFaixas();
  const solta = NV.assets
    ? `<div class="nv-solta" id="nv-solta"><b>Solte as imagens aqui</b><span>PNG, JPG, WEBP, GIF, SVG, PDF ou vídeo curto (MP4, WEBM) · até 20 MB cada</span><button type="button" class="acao" id="nv-escolher">Escolher arquivos</button><input type="file" id="nv-arquivos" multiple accept="${Object.keys(NV_TIPOS).join(',')}" hidden></div>`
    : `<div class="nv-aviso">${sem ? 'Esta cópia foi aberta do disco e não sobe imagens.' : NV.pronto ? 'Subir imagens fica para quem edita esta vitrine.' : 'Ligando a vitrine à sua conta…'} Sem subir pela vitrine, ponha as imagens na pasta de referências do DN Design System (em Documentos) e peça ao Claude Code para criar o design system a partir dela.</div>`;
  $('#novo').innerHTML = `<div class="nv">
 <section class="nv-bloco"><h2>1 · Nome</h2><p>Curto, em português. Se ficar em branco, o Claude sugere um.</p>
  <div class="nv-nome"><label for="nv-n">Nome do design system</label><input type="text" id="nv-n" maxlength="60" autocomplete="off" value="${esc(NV.nome)}"><span class="nv-lbl" id="nv-slug" aria-live="polite"></span></div></section>
 <section class="nv-bloco"><h2>2 · Imagens e capturas</h2><p>Para cada uma, diga o que ela ensina. "Geral" vale para o design system todo; uma peça ensina só aquela peça.</p>
  ${solta}<div class="nv-grade" id="nv-grade">${NV.imgs.map(nvCartao).join('')}</div><span class="nv-ok" id="nv-aviso-img" role="status"></span></section>
 <section class="nv-bloco"><h2>3 · Links</h2><p>Site, post ou vídeo. Rede social e site com login o Claude abre no seu navegador.</p>
  <div id="nv-links">${NV.links.map(nvLinhaLink).join('')}</div></section>
 <section class="nv-bloco"><h2>O que vai</h2><div class="nv-resumo" id="nv-resumo">${nvResumo()}</div></section>
 <section class="nv-bloco"><h2>4 · Perguntas</h2><p>O Claude pergunta isto antes de criar. Responda aqui; o que faltar ele pergunta no Claude Code.</p>
  <fieldset class="nv-op"><legend>Completo ou só algumas peças?</legend><label><input type="radio" name="nv-completo" value="completo"${NV.completo === 'completo' ? ' checked' : ''}><i></i>Completo</label><label><input type="radio" name="nv-completo" value="pecas"${NV.completo === 'pecas' ? ' checked' : ''}><i></i>Só as peças com referência</label></fieldset>
  <span class="nv-lbl nv-dica">Completo: o Claude copia cada peça que a referência mostra; o que ela não mostrar vem da base.</span>
  <fieldset class="nv-op"><legend>Quantos design systems?</legend><label><input type="radio" name="nv-quantos" value="um"${NV.quantos === 'um' ? ' checked' : ''}><i></i>Um</label><label><input type="radio" name="nv-quantos" value="por-clima"${NV.quantos === 'por-clima' ? ' checked' : ''}><i></i>Um por clima de cor que o Claude achar</label></fieldset>
  <div class="nv-perg"><b>Proporção de cor</b><span class="nv-lbl">De 2 a 6 faixas, soma 100. As cores saem das referências, com o HEX exato.</span>
   <div id="nv-barra">${fx.barra}</div><div class="nv-faixas-ed" id="nv-faixas">${fx.eds}</div>
   <div class="nv-lin"><button type="button" class="acao" id="nv-mais-faixa"${NV.prop.length >= 6 ? ' disabled' : ''}>+ Faixa</button><span class="nv-ok" id="nv-soma" aria-live="polite"></span></div></div></section>
 <div class="nv-fim"><span class="mono" id="nv-pronto"></span>
  <div class="nv-criar"><button type="button" class="nv-grande" id="nv-criar">Criar design system</button><span class="nv-ok" id="nv-estado" role="status"></span></div>
  <p>O pedido fica guardado na sua vitrine e chega ao Claude Code que estiver aberto vigiando a vitrine. Se nenhum estiver, abra o Claude Code e peça para criar o design system que você pediu na vitrine: ele acha o pedido sozinho.</p></div>
</div>`;
  nvAtualizarForm();
}
// Atualiza só o que depende do que se digitou, sem redesenhar os campos (o foco fica onde está).
function nvAtualizarForm() {
  if (!$('#nv-criar')) return;
  if (!$('#nv-solta') && NV.assets) { nvDesenharForm(); return; } // as capacidades chegaram depois do primeiro desenho
  const slug = nvSlug(NV.nome);
  $('#nv-slug').textContent = NV.nome.trim() ? (slug ? `Na sua pasta: ${slug}` : '') : '';
  $('#nv-resumo').innerHTML = nvResumo();
  const fx = nvFaixas(); $('#nv-barra').innerHTML = fx.barra;
  const pp = nvProblemasProp();
  const soma = $('#nv-soma'); soma.textContent = pp.length ? pp.join('; ') : 'Soma 100'; soma.classList.toggle('ruim', !!pp.length);
  const nImg = NV.imgs.filter((r) => r.asset).length; const nLink = NV.links.filter((l) => nvUrlOk(l.url)).length;
  $('#nv-pronto').textContent = `Pronto para criar · ${NV.nome.trim() || 'nome pelo Claude'}`;
  const motivo = NV.enviando ? 'Enviando…' : nvBloqueio();
  const b = $('#nv-criar'); b.setAttribute('aria-disabled', motivo ? 'true' : 'false');
  const est = $('#nv-estado');
  est.classList.toggle('ruim', !!motivo && !NV.enviando);
  est.textContent = NV.aviso || motivo || `${nImg} ${nImg === 1 ? 'imagem' : 'imagens'}, ${nLink} ${nLink === 1 ? 'link' : 'links'} e as respostas vão juntos`;
  b.setAttribute('aria-describedby', 'nv-estado');
}

// ---- subir e tirar imagens ----
async function nvSubir(files) {
  if (!NV.assets || NV.enviando) return;
  const avisos = [];
  const novos = [];
  for (const f of files) {
    const tipo = NV_TIPOS[f.type] ? f.type : NV_EXT[(f.name.split('.').pop() || '').toLowerCase()];
    if (!tipo) { avisos.push(`${f.name}: tipo que o Claude não estuda`); continue; }
    if (f.size > NV_MAX || (tipo === 'image/svg+xml' && f.size > 2 * 1048576)) { avisos.push(`${f.name}: passa de ${tipo === 'image/svg+xml' ? '2' : '20'} MB`); continue; }
    if (!f.size) { avisos.push(`${f.name}: arquivo vazio`); continue; }
    if (NV.imgs.length >= NV_MAX_IMGS) { avisos.push(`${f.name}: passa de ${NV_MAX_IMGS} imagens por pedido`); continue; }
    const r = { k: ++nvSeq, arquivo: f.name.slice(0, 120), tipo, tam: f.size, peca: '', subindo: true, previa: URL.createObjectURL(f), local: true };
    NV.imgs.push(r); novos.push([r, f]);
  }
  $('#nv-aviso-img').textContent = avisos.length ? `Ficou de fora: ${avisos.join('; ')}.` : '';
  $('#nv-aviso-img').classList.toggle('ruim', !!avisos.length);
  $('#nv-grade').insertAdjacentHTML('beforeend', novos.map(([r]) => nvCartao(r)).join(''));
  nvAtualizarForm();
  for (const [r, f] of novos) {
    try {
      const up = await NV.assets.upload(f, { type: r.tipo });
      r.asset = up.id; r.subindo = false; r.tam = up.sizeBytes || r.tam;
      if (!NV.imgs.includes(r)) { NV.assets.delete(up.id).catch(() => {}); continue; } // tirou antes de terminar
    } catch (e) {
      r.subindo = false;
      r.erro = { too_large: 'Grande demais.', unsupported_type: 'Tipo não aceito.', quota_or_state: 'O espaço da vitrine acabou.', rate_limited: 'Muitas de uma vez: tire e suba de novo.', not_granted: 'Sem permissão para subir.' }[e?.code] || 'Não subiu: tire e tente de novo.';
    }
    const el = $(`.nv-arq[data-k="${r.k}"]`); if (el) el.outerHTML = nvCartao(r);
    nvGravarRascunho(); nvAtualizarForm();
  }
}
async function nvTirarImg(k) {
  const i = NV.imgs.findIndex((r) => r.k === k); if (i < 0) return;
  const [r] = NV.imgs.splice(i, 1);
  if (r.local && r.previa?.startsWith('blob:')) URL.revokeObjectURL(r.previa);
  $(`.nv-arq[data-k="${k}"]`)?.remove();
  // o asset some da conta só se nenhum pedido enviado aponta para ele
  const usado = r.asset && [...NV.pedidos.values()].some((p) => (p.refs || []).some((x) => x.asset === r.asset));
  if (r.asset && !usado && NV.lidos && !NV.falhaDb && NV.assets) NV.assets.delete(r.asset).catch(() => {});
  nvGravarRascunho(); nvAtualizarForm();
  const prox = $('#nv-grade .nv-tirar') || $('#nv-escolher'); prox?.focus();
}

// ---- eventos do formulário (delegados em #novo) ----
$('#novo').addEventListener('click', (ev) => {
  const t = ev.target;
  if (t.closest('#nv-escolher')) { $('#nv-arquivos').click(); return; }
  const ti = t.closest('[data-tirar-img]'); if (ti) { nvTirarImg(+ti.dataset.tirarImg); return; }
  const tl = t.closest('[data-tirar-link]');
  if (tl && !tl.disabled) {
    NV.links.splice(+tl.dataset.tirarLink, 1);
    if (!NV.links.length || NV.links[NV.links.length - 1].url) NV.links.push({ url: '', peca: '' });
    $('#nv-links').innerHTML = NV.links.map(nvLinhaLink).join(''); $('#nv-links input').focus();
    nvGravarRascunho(); nvAtualizarForm(); return;
  }
  const tf = t.closest('[data-tirar-faixa]');
  if (tf && !tf.disabled && NV.prop.length > 2) { NV.prop.splice(+tf.dataset.tirarFaixa, 1); nvRefazerFaixas(); $('#nv-faixas .pct').focus(); return; }
  if (t.closest('#nv-mais-faixa') && NV.prop.length < 6) {
    NV.prop.push({ papel: `Faixa ${NV.prop.length + 1}`, pct: Math.max(1, 100 - nvSoma()) || 1 });
    nvRefazerFaixas(); const ps = document.querySelectorAll('#nv-faixas .papel'); ps[ps.length - 1].focus(); return;
  }
  if (t.closest('#nv-criar')) { nvCriar(); return; }
  if (t.closest('#nv-responder')) { nvResponder(); return; }
  const abre = t.closest('[data-abrir-ds]'); if (abre) abrirDs(abre.dataset.abrirDs); // sem linha de origem: aplica e abre a página de amostra, sem motion
});
function nvRefazerFaixas() {
  const fx = nvFaixas(); $('#nv-faixas').innerHTML = fx.eds; $('#nv-mais-faixa').disabled = NV.prop.length >= 6;
  nvGravarRascunho(); nvAtualizarForm();
}
$('#novo').addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.id === 'nv-n') { NV.nome = t.value; NV.aviso = ''; }
  else if (t.closest('.nv-link') && t.type === 'url') {
    const i = +t.closest('.nv-link').dataset.i; NV.links[i].url = t.value;
    if (i === NV.links.length - 1 && t.value.trim() && NV.links.length < NV_MAX_LINKS) { NV.links.push({ url: '', peca: '' }); $('#nv-links').insertAdjacentHTML('beforeend', nvLinhaLink(NV.links[i + 1], i + 1)); }
    t.closest('.nv-link').querySelector('.tirar').disabled = false;
    const fig = t.closest('.nv-link').querySelector('.nv-fig'); const ft = nvFigTexto(NV.links[i]); if (fig && fig.innerHTML !== ft) fig.innerHTML = ft;
  } else if (t.closest('.nv-fx')) {
    const f = NV.prop[+t.closest('.nv-fx').dataset.f];
    if (t.classList.contains('papel')) f.papel = t.value; else f.pct = t.value === '' ? '' : +t.value;
  } else if (t.closest('.nv-respondo')) { NV.outra[NV.chave] = t.value; return; }
  else return;
  nvGravarRascunho(); nvAtualizarForm();
});
$('#novo').addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.name === 'nv-completo') NV.completo = t.value;
  else if (t.name === 'nv-quantos') NV.quantos = t.value;
  else if (t.name === 'nv-resp') { NV.escolha[NV.chave] = t.value; return; }
  else if (t.tagName === 'SELECT' && t.closest('.nv-arq')) { const r = NV.imgs.find((x) => x.k === +t.closest('.nv-arq').dataset.k); if (r) r.peca = t.value; }
  else if (t.tagName === 'SELECT' && t.closest('.nv-link')) {
    const l = NV.links[+t.closest('.nv-link').dataset.i]; l.peca = t.value;
    const fig = t.closest('.nv-link').querySelector('.nv-fig'); if (fig) fig.innerHTML = nvFigTexto(l);
  }
  else if (t.id === 'nv-arquivos') { nvSubir([...t.files]); t.value = ''; return; }
  else return;
  nvGravarRascunho(); nvAtualizarForm();
});
for (const tipo of ['dragenter', 'dragover']) $('#novo').addEventListener(tipo, (ev) => { const z = ev.target.closest?.('#nv-solta'); if (!z) return; ev.preventDefault(); z.classList.add('sobre'); });
$('#novo').addEventListener('dragleave', (ev) => { const z = ev.target.closest?.('#nv-solta'); if (z && !z.contains(ev.relatedTarget)) z.classList.remove('sobre'); });
$('#novo').addEventListener('drop', (ev) => { const z = ev.target.closest?.('#nv-solta'); if (!z) return; ev.preventDefault(); z.classList.remove('sobre'); nvSubir([...(ev.dataTransfer?.files || [])]); });

// ---- criar: grava o pedido e avisa o Claude ----
async function nvAvisarClaude(alvo, texto) {
  // alvo = {anchor} (fio novo) ou {threadId}; devolve o fio, ou null se ninguém pode receber agora
  if (!NV.comments || !alvo) return null;
  try {
    if (await NV.comments.canSendToClaude() !== 'available') return null;
    const r = await NV.comments.sendToClaude({ ...alvo, text: texto });
    return r.threadId;
  } catch (e) { return null; }
}
async function nvCriar() {
  if (NV.enviando) return;
  const motivo = nvBloqueio(); if (motivo) { $('#nv-estado').textContent = motivo; return; }
  NV.enviando = true; NV.aviso = ''; nvAtualizarForm();
  const slug = nvSlug(NV.nome) || `novo-${Date.now().toString(36)}`;
  const agora = new Date().toISOString();
  const pedido = {
    nome: slug, titulo: NV.nome.trim().slice(0, 60),
    refs: [...NV.imgs.filter((r) => r.asset).map((r) => ({ asset: r.asset, arquivo: r.arquivo, tipo: r.tipo, peca: r.peca || null, nota: '' })),
      ...NV.links.filter((l) => nvUrlOk(l.url)).map((l) => ({ url: l.url.trim(), peca: l.peca || null, nota: '' }))],
    respostas: { completo: NV.completo, quantos: NV.quantos, proporcao: NV.prop.map((x) => ({ papel: String(x.papel).trim(), pct: +x.pct })) },
    estado: 'enviado', avisado: false, fio: null,
    passos: [{ texto: 'Pedido gravado na sua vitrine', estado: 'ok', detalhe: '', hora: nvHora() }],
    criadoEm: agora, atualizadoEm: agora,
  };
  const doc = NV.db.doc(`pedidos/${slug}`);
  // a âncora do aviso sai já, junto com a gravação: o aviso ao Claude precisa do clique recente
  const ancora = NV.comments ? NV.comments.anchorFor($('#nv-criar')).catch(() => null) : Promise.resolve(null);
  try {
    const ja = await doc.get();
    if (ja.exists) throw { code: 'existe' };
    await doc.set(pedido);
  } catch (e) {
    NV.enviando = false;
    NV.aviso = e?.code === 'existe' ? `Já há um pedido "${slug}": escolha outro nome.`
      : ['invalid_argument', 'permission_denied', 'not_granted'].includes(e?.code) ? 'Só quem edita esta vitrine cria design system por ela.'
        : `O pedido não foi gravado (${e?.code || 'erro'}). Confira a conexão e clique de novo.`;
    nvAtualizarForm(); return;
  }
  // gravado: o formulário e o rascunho já podem ser limpos (as imagens agora são do pedido)
  Object.assign(NV, { nome: '', imgs: [], links: [{ url: '', peca: '' }], aviso: '' });
  nvLimparRascunho();
  NV.enviando = false;
  location.hash = `novo/${encodeURIComponent(slug)}`;
  const texto = `Novo design system pela vitrine: "${pedido.titulo || slug}" (pedido ${slug}, ${pedido.refs.length} referências). Claude: rode /ds-novo pedido=${slug}.`;
  let fio = null;
  try { const anchor = await ancora; if (anchor) fio = await nvAvisarClaude({ anchor }, texto); } catch (e) { fio = null; }
  if (fio) { try { await doc.update({ avisado: true, fio, atualizadoEm: new Date().toISOString() }); } catch (e) { /* o Claude acha pelo /ds-novo */ } }
}

// ---- tela Criando ----
function nvDesenharCriando() {
  const nome = emNovo; const p = NV.pedidos.get(nome);
  const caixa = $('#novo');
  if (!p) {
    const msg = !window.claude?.use ? 'Esta cópia foi aberta do disco: abra a vitrine pelo link do Artifact para ver o pedido.'
      : NV.falhaDb || (!NV.lidos || !NV.pronto ? 'Carregando o pedido…' : `Não há pedido "${nome}" nesta vitrine.`);
    caixa.innerHTML = `<div class="nv"><section class="nv-bloco"><h2>Pedido ${esc(nome)}</h2><p role="status">${esc(msg)}</p><div class="nv-lin"><a class="acao" href="#novo">+ Novo design system</a></div></section></div>`;
    return;
  }
  const passos = Array.isArray(p.passos) ? p.passos : [];
  const feitos = passos.filter((x) => x.estado === 'ok').length;
  const pct = p.estado === 'feito' ? 100 : passos.length ? Math.round((feitos / Math.max(passos.length, 6)) * 100) : 0;
  const marca = { ok: '✓', erro: '!', agora: '', fila: '' };
  const lis = passos.map((x) => `<li class="${esc(['ok', 'agora', 'fila', 'erro'].includes(x.estado) ? x.estado : 'fila')}"><span class="st" aria-hidden="true">${marca[x.estado] || ''}</span><span>${esc(x.texto || '')}<span class="so-leitor"> (${esc({ ok: 'feito', agora: 'agora', fila: 'na fila', erro: 'parou' }[x.estado] || '')})</span></span><small>${esc(x.detalhe || (x.estado === 'agora' ? 'agora' : x.hora || ''))}</small></li>`).join('');
  let extra = '';
  if (p.estado === 'enviado') extra = p.avisado
    ? '<div class="nv-aviso" role="status"><b>Enviado ao Claude.</b> Esperando o Claude Code que vigia a vitrine pegar o pedido.</div>'
    : `<div class="nv-aviso" role="status"><b>Nenhum Claude Code está vigiando a vitrine agora.</b> Abra o Claude Code (em qualquer pasta) e peça para criar o design system que você pediu na vitrine: ele acha este pedido. Para os próximos chegarem sozinhos, deixe um Claude Code aberto vigiando a vitrine.</div>`;
  if (p.estado === 'erro') extra = `<div class="nv-aviso" role="alert"><b>O Claude parou.</b> ${esc(p.erro || 'Veja o Claude Code.')}</div>`;
  if (p.estado === 'feito') {
    const tem = D.dss.some((d) => d.nome === nome);
    extra = `<div class="nv-aviso" role="status"><b>Pronto: ${esc(p.titulo || nome)} v${esc(p.versao || 1)}.</b> ${tem ? '' : 'A vitrine nova está sendo publicada: recarregue a página em instantes.'}</div>${tem ? `<div class="nv-lin"><button type="button" class="nv-grande" data-abrir-ds="${esc(nome)}">Abrir ${esc(p.titulo || nome)} na vitrine</button></div>` : ''}`;
  }
  const feito = p.estado === 'feito' ? nvFeito(p, nome, lis, passos.length) : null;
  const q = p.pergunta;
  let perg = '';
  const kq = q && typeof q === 'object' ? `${nome}#${q.id}` : nome;
  NV.chave = kq;
  if (p.estado === 'pergunta' && q && typeof q === 'object' && q.texto && !nvRespondida(q)) {
    NV.vista[nome] = q.id;
    const ops = (Array.isArray(q.opcoes) ? q.opcoes : []).slice(0, 6).map(String);
    const esc1 = NV.escolha[kq];
    // a opção que o Claude recomenda vem marcada (a pessoa pode trocar); vale só se for uma das opções
    const sug = typeof q.sugerida === 'string' && ops.includes(q.sugerida) ? q.sugerida : null;
    if (esc1 == null && sug) NV.escolha[kq] = sug;
    perg = `<section class="nv-bloco" aria-labelledby="nv-perg-t"><h2 id="nv-perg-t">Uma pergunta do Claude</h2><p>${esc(q.texto)}${q.detalhe ? ` ${esc(q.detalhe)}` : ''}</p>
  <fieldset class="nv-op"><legend class="so-leitor">Escolha uma resposta</legend>${ops.map((o) => `<label><input type="radio" name="nv-resp" value="${esc(o)}"${(esc1 ?? sug) === o ? ' checked' : ''}><i></i>${esc(o)}${o === sug ? ' <span class="nv-sug">sugerido</span>' : ''}</label>`).join('')}</fieldset>
  <div class="nv-nome nv-respondo"><label for="nv-outra">${ops.length ? 'Ou escreva outra resposta' : 'Sua resposta'}</label><input type="text" id="nv-outra" maxlength="300" value="${esc(NV.outra[kq] || '')}"></div>
  <div class="nv-lin"><button type="button" class="nv-grande" id="nv-responder"${NV.respondendo ? ' aria-disabled="true"' : ''}>Responder</button><span class="nv-ok" id="nv-resp-estado" role="status">${esc(NV.respAviso[kq] || '')}</span></div></section>`;
  } else if (nvRespondida(q)) perg = `<section class="nv-bloco"><h2>Pergunta respondida</h2><p>${esc(q.texto || '')}</p><span class="nv-ok">Você respondeu: ${esc(q.resposta)}</span>${NV.respAviso[kq] ? `<span class="nv-lbl" role="status">${esc(NV.respAviso[kq])}</span>` : ''}</section>`;
  // não redesenha por cima do que a pessoa está digitando na resposta
  const ae = document.activeElement; const naCaixa = caixa.contains(ae);
  const foco = ae?.id === 'nv-outra';
  const resumoAberto = ae?.tagName === 'SUMMARY' && ae.parentElement?.classList[0];
  const focoSel = !foco && naCaixa ? (ae.id ? `#${CSS.escape(ae.id)}` : ae.name === 'nv-resp' ? `input[name="nv-resp"][value="${CSS.escape(ae.value)}"]` : ae.dataset?.abrirDs ? '[data-abrir-ds]' : resumoAberto ? `.${CSS.escape(resumoAberto)} > summary` : null) : null;
  // o redesenho ao vivo não fecha o que a pessoa abriu (licença, passos)
  const abertos = [...caixa.querySelectorAll('details[open]')].map((d) => d.classList[0]).filter(Boolean);
  caixa.innerHTML = feito ? `<div class="nv">${feito}</div>` : `<div class="nv">
 <section class="nv-bloco"><h2>${p.estado === 'feito' ? 'Criado' : 'Criando'} · ${esc(p.titulo || nome)}</h2><p>Pode fechar esta página: o Claude segue no Claude Code e a vitrine mostra o design system quando ele terminar.</p>
  <div class="nv-barra" role="progressbar" aria-label="Progresso" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
  <ol class="nv-passos">${lis}</ol>${extra}</section>${perg}</div>`;
  for (const c of abertos) caixa.querySelector(`details.${CSS.escape(c)}`)?.setAttribute('open', '');
  if (foco) { const o = $('#nv-outra'); if (o) { o.focus(); o.setSelectionRange(o.value.length, o.value.length); } }
  else if (focoSel) caixa.querySelector(focoSel)?.focus();
  else if (naCaixa) $('#ab-titulo').focus();
}
// ---- tela Feito (Fatia 8D): o que veio da referência, peça por peça ----
// p.resultado = { cores:[{hex,papel,pct}], pecas:[{id,de:'referencia'|'base',nota}], fonte:{nome,de,noLugarDe,licenca},
//   icones:{pacote,de:'referencia'|'parecido'|'base',quantos,licenca,credito,marcasFora} }, gravado pelo /ds-novo.
// Veio do banco: tudo passa pelo esc, e a cor só entra no estilo se for #RRGGBB. Sem resultado, fica a tela de passos.
const NV_ORG = [['botoes', 'Botões'], ['campos', 'Campos'], ['cartoes', 'Cartões'], ['avisos', 'Avisos'], ['navegacao', 'Navegação']];
function nvFeito(p, nome, lis, nPassos) {
  const r = p.resultado && typeof p.resultado === 'object' && !Array.isArray(p.resultado) ? p.resultado : null;
  if (!r) return null;
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : null);
  const txt = (x, n = 80) => String(x ?? '').slice(0, n);
  const titulo = p.titulo || nome;
  const tem = D.dss.some((d) => d.nome === nome);
  const cores = (Array.isArray(r.cores) ? r.cores : []).map(obj).filter((c) => c && /^#[0-9a-f]{6}$/i.test(String(c.hex))).slice(0, 8);
  const faixa = cores.length ? `<div class="nv-cores">${cores.map((c) => { const t = `${txt(c.papel, 30)} ${c.hex}${+c.pct > 0 ? ` · ${Math.round(+c.pct)}%` : ''}`.trim();
    return `<span class="nv-cor" style="flex:${Math.min(100, Math.max(4, Math.round(+c.pct) || 10))};background:${c.hex}" title="${esc(t)}"><span class="so-leitor">${esc(t)}</span></span>`; }).join('')}</div>` : '';
  const acao = tem ? `<button type="button" class="nv-grande" data-abrir-ds="${esc(nome)}">Ver o ${esc(titulo)}</button>` : '<span class="nv-lbl" role="status">Publicando a vitrine…</span>';
  const pecas = new Map((Array.isArray(r.pecas) ? r.pecas : []).map(obj).filter(Boolean).map((x) => [x.id, x]));
  const itens = NV_ORG.map(([id, n]) => { const x = pecas.get(id) || {}; const ref = x.de === 'referencia'; return { n, ref, nota: txt(x.nota, 120) || (ref ? '' : 'Igual à base') }; });
  const f = obj(r.fonte); const ic = obj(r.icones);
  if (f && f.nome) itens.push({ n: 'Fonte', ref: f.de === 'referencia', nota: f.noLugarDe ? `${txt(f.nome, 40)}, no lugar de ${txt(f.noLugarDe, 40)}` : txt(f.nome, 40) });
  if (ic && ic.pacote) itens.push({ n: 'Ícones', ref: ic.de === 'referencia', nota: ic.de === 'referencia' ? `Os da referência${+ic.quantos > 0 ? ` · ${Math.round(+ic.quantos)}` : ''}` : ic.de === 'parecido' ? `${txt(ic.pacote, 40)}, os mais parecidos` : `${txt(ic.pacote, 40)}` });
  itens.sort((a, b) => b.ref - a.ref);
  const cards = itens.map((x) => `<li class="nv-org"><b>${esc(x.n)}</b><span class="nv-tag ${x.ref ? 'ref' : 'base'}">${x.ref ? 'Da referência' : 'Da base'}</span>${x.nota ? `<span>${esc(x.nota)}</span>` : ''}</li>`).join('');
  const lic = [];
  if (f && f.nome) lic.push(`Fonte ${txt(f.nome, 40)} · licença livre${f.licenca ? ` (${txt(f.licenca, 30)})` : ''}.`);
  if (ic && ic.pacote) lic.push(ic.credito ? `Ícones ${txt(ic.pacote, 40)}: o crédito “${txt(ic.credito, 120)}” vai junto quando você levar o design system a um projeto.` : `Ícones ${txt(ic.pacote, 40)} · licença livre${ic.licenca ? ` (${txt(ic.licenca, 30)})` : ''}.`);
  const fora = Math.round(+(ic && ic.marcasFora) || 0);
  if (fora > 0) lic.push(`${fora} ${fora === 1 ? 'ícone de marca ficou' : 'ícones de marca ficaram'} fora: logo de empresa não entra em design system.`);
  const licenca = lic.length ? `<details class="nv-licenca"><summary>${ic && ic.credito ? 'Ícones pedem crédito: já vai junto' : 'Fonte e ícones: livres para usar'}</summary>${lic.map((l) => `<p>${esc(l)}</p>`).join('')}</details>` : '';
  return `<section class="nv-bloco nv-feito"><div class="nv-feito-topo"><h2>Pronto · ${esc(titulo)} v${esc(p.versao || 1)}</h2>${faixa}${acao}</div>
  <h3>O que veio da referência</h3><ul class="nv-origem">${cards}</ul>${licenca}
  <details class="nv-mais"><summary>Ver os passos (${nPassos})</summary><ol class="nv-passos">${lis}</ol></details></section>`;
}
async function nvResponder() {
  const nome = emNovo; const p = NV.pedidos.get(nome); if (!p?.pergunta || NV.respondendo) return;
  const kq = `${nome}#${p.pergunta.id}`;
  const resp = String(NV.outra[kq] || '').trim() || NV.escolha[kq];
  const st = $('#nv-resp-estado');
  if (!resp) { st.textContent = 'Escolha uma opção ou escreva a resposta.'; st.classList.add('ruim'); return; }
  if (p.pergunta.id !== NV.vista[nome]) { nvDesenharCriando(); const s2 = $('#nv-resp-estado'); if (s2) { s2.textContent = 'O Claude trocou a pergunta: leia de novo antes de responder.'; s2.classList.add('ruim'); } return; }
  NV.respondendo = true; st.classList.remove('ruim'); st.textContent = 'Enviando…';
  const ancora = NV.comments && !p.fio ? NV.comments.anchorFor($('#nv-responder')).catch(() => null) : Promise.resolve(null);
  try {
    // só os campos da resposta: o update mescla, e o resto da pergunta fica como o Claude gravou
    await NV.db.doc(`pedidos/${nome}`).update({ pergunta: { resposta: resp.slice(0, 300), respondidaEm: new Date().toISOString(), respondidaId: p.pergunta.id }, atualizadoEm: new Date().toISOString() });
  } catch (e) { NV.respondendo = false; st.textContent = `Não foi gravada (${e?.code || 'erro'}). Tente de novo.`; st.classList.add('ruim'); return; }
  const texto = `Resposta do pedido ${nome}: ${resp.slice(0, 300)}`;
  let fio = null;
  try { const anchor = await ancora; fio = await nvAvisarClaude(p.fio ? { threadId: p.fio } : anchor ? { anchor } : null, texto); } catch (e) { fio = null; }
  NV.respondendo = false;
  NV.respAviso[kq] = fio ? 'Resposta enviada ao Claude.' : 'Resposta gravada. Se o Claude Code não seguir sozinho, diga a ele: continue o pedido.';
  nvDesenharCriando();
}
