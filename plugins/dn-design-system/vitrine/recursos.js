// ===== Fatia 8C: linhas Ícones e Fonte da vitrine (embutido pelo montar.mjs no fim do script principal) =====
// Ícones: a linha mostra o pacote do design system (tira, nome, licença) e "Trocar pacote" abre a folha "Pacote de ícones":
//   Biblioteca (pacotes já trazidos + Lucide, menos o em uso: prévia na hora e "Gravar no DS" na barra de mudanças),
//   Internet (catálogo da Iconify embutido, só licença livre: vira pedido "icones" ao Claude) e Criar (ícone novo: pedido).
// Fonte: a linha mostra os 3 papéis (título, texto, números) e "Trocar fonte" abre a folha "Fonte": Biblioteca (famílias
//   já usadas nas tipografias e as trazidas) e Internet (catálogo do Fontsource/Google Fonts). As duas viram pedido "fonte":
//   o Claude baixa o .woff2 e a licença para a pasta pessoal e cria a tipografia nova (recursos.mjs --pedido).
// O andamento dos pedidos aparece na própria linha. Nada de terceiros vai para o GitHub.
const CAT_IC = D.catIcones; // {baixadoEm, sugeridos, pacotes: [{id, nome, autor, licenca, total, categoria, altura, amostra: [{b, w, h}]}]} ou null
const CAT_FO = D.catFontes; // {baixadoEm, sugeridas, fontes: [[id, família, cat, "400 700", licença, google]]} ou null
const FONTES_CAT = (CAT_FO?.fontes || []).map(([id, familia, cat, pesos, licenca, google]) => ({ id, familia, cat, pesos: String(pesos).split(' ').map(Number).filter(Boolean), licenca, google: !!google }));
const RC_PAGINA = 20;
const RC_TIRA = ['busca', 'casa', 'sino', 'carrinho', 'coracao', 'pessoa'];
const LIC_CURTA = { 'Apache-2.0': 'Apache', 'OFL-1.1': 'OFL', 'CC0-1.0': 'CC0', 'CC-BY-4.0': 'Livre com crédito', 'CC-BY-3.0': 'Livre com crédito', 'BSD-3-Clause': 'BSD', 'UFL-1.0': 'UFL' };
const licCurta = (l) => LIC_CURTA[l] || String(l || '').split(' ')[0] || '?';
const milhar = (n) => Number(n || 0).toLocaleString('pt-BR');
function pacoteAtual() { return D.icones.pacotes[raiz.dataset.pacote] || D.icones.pacotes.lucide; }
const slugFam = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const PAPEL_FONTE = { titulo: { nome: 'Título', token: 'fonte-titulo', usar: 'no título', amostra: 'Aa Título de tela', peso: 800 },
  texto: { nome: 'Texto', token: 'fonte-texto', usar: 'no texto', amostra: 'Texto de leitura 123', peso: 400 },
  mono: { nome: 'Números', longo: 'Números e rótulos', token: 'fonte-mono', usar: 'nos números', amostra: 'R$ 1.234,50 · 12/26', peso: 400 } };
const SUGERIDAS_PAPEL = { titulo: ['inter-tight', 'space-grotesk', 'sora', 'manrope', 'fraunces', 'dm-serif-display'],
  texto: ['inter', 'ibm-plex-sans', 'source-sans-3', 'work-sans', 'noto-sans', 'lora'],
  mono: ['jetbrains-mono', 'ibm-plex-mono', 'dm-mono', 'space-mono', 'roboto-mono', 'fira-code'] };
const CATS = [['todas', 'Todas'], ['sans', 'Sem serifa'], ['serif', 'Com serifa'], ['mono', 'Mono'], ['display', 'Display'], ['manuscrita', 'Manuscrita']];
const NOME_CAT = { sans: 'sem serifa', serif: 'com serifa', mono: 'mono', display: 'display', manuscrita: 'manuscrita' };

const estiloRc = document.createElement('style');
estiloRc.textContent = `.rc-tab td{vertical-align:middle}
.rc-tira{display:flex;gap:10px;align-items:center;color:var(--fg);flex-wrap:wrap}
.rc-tira .icone{width:22px;height:22px}
.rc-col{width:240px}
#rc-pedidos{margin-top:12px;color:var(--fg)}
.rc-fam{font-size:20px;line-height:1.25;color:var(--fg);overflow-wrap:anywhere}
.pp-trocar-unico .icone--pacote{fill:currentColor;stroke:none}
.fo-item.rc-item{grid-template-columns:20px 168px minmax(0,1fr) auto}
.rc-item .rc-tira{gap:8px}.rc-item .rc-tira .icone{width:20px;height:20px}
.rc-am{font-size:19px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--fg)}
.rc-am.sem{opacity:.55}
.rc-selos{display:flex;flex-direction:column;align-items:flex-end;gap:4px}
.rc-det{font-size:12.5px;color:var(--dim);padding:6px 6px 10px 38px;border-bottom:1px solid var(--line)}
.rc-tit{font:600 11.5px var(--fm);color:var(--dim);text-transform:uppercase;letter-spacing:.05em;margin:8px 0 2px}
.rc-cats{display:flex;flex-wrap:wrap;gap:4px}
.rc-cats label{display:inline-flex;align-items:center;min-height:44px;padding:0 10px;border-radius:9px;border:1px solid var(--line);font:600 13px var(--fb);color:var(--dim);cursor:pointer;position:relative}
.rc-cats input{position:absolute;opacity:0;width:1px;height:1px;margin:0}
.rc-cats label:has(input:checked){border-color:var(--fg);color:var(--fg);background:var(--panel2)}
.rc-cats label:has(input:focus-visible){outline:2px solid var(--lime);outline-offset:2px}
.vit-ic-lu{position:relative}.vit-ic-lu::after{content:"";position:absolute;top:6px;right:6px;width:6px;height:6px;border-radius:50%;background:var(--mute)}
.rc-tentar{all:unset;color:var(--lime);text-decoration:underline;cursor:pointer;margin-left:6px;min-height:24px}
.rc-tentar:focus-visible{outline:2px solid var(--lime);outline-offset:2px}
@media (max-width:767px){
 .pp-mais{min-height:44px}
 .rc-tab tr{display:grid;grid-template-columns:auto minmax(0,1fr)}
 .rc-tab th,.rc-tab td{border-bottom:0}
 .rc-tab tr{border-bottom:1px solid var(--line)}
 .rc-tab td.rc-col{grid-column:1/-1;grid-row:2;width:auto;padding-top:0}
 .fo-item.rc-item{grid-template-columns:20px minmax(0,1fr) auto}
 .rc-item .rc-tira,.rc-item .rc-am{grid-column:2/-1;grid-row:2}
 .rc-item .rc-selos{grid-column:3;grid-row:1}
 .rc-det{padding-left:6px}
}`;
document.head.appendChild(estiloRc);

// ---------- linhas ----------
const tiraDe = (pk, n = 5) => `<span class="rc-tira" aria-hidden="true">${RC_TIRA.slice(0, n).map((nome) => svgIco(icoDe(nome, pk.id))).join('')}</span>`;
const tiraCat = (x, n = 6) => `<span class="rc-tira" aria-hidden="true">${(x.amostra || []).slice(0, n).map((a) => `<svg class="icone icone--pacote" viewBox="0 0 ${+a.w || 24} ${+a.h || 24}" aria-hidden="true">${a.b}</svg>`).join('')}</span>`;
function linhaIcones() {
  const pk = pacoteAtual(); const mudou = pk.id !== gravado(dsAtual, 'pacote');
  const aberta = !!bancAberta.icones;
  return `<div class="pp"><table class="pp-tab rc-tab"><caption class="so-leitor">Pacote de ícones do ${esc(dsAtual.titulo)}</caption><tbody>
    <tr><th scope="row">Pacote</th><td class="rc-col">${tiraDe(pk)}</td><td class="pp-nm"><b${mudou ? ' class="mudou"' : ''}>${esc(pk.nome)}</b><small>${milhar(pk.lista.length)} ícones · ${esc(licCurta(pk.licenca))}${mudou ? ' · na mesa' : ''}${pk.deLucide.length ? ` · ${pk.deLucide.length} do Lucide` : ''}</small></td></tr></tbody></table>
    <button type="button" class="pp-trocar-unico" id="trocar-pacote" aria-haspopup="dialog" aria-label="Trocar o pacote de ícones">${ic('atualizar')}Trocar pacote</button>
    <div id="rc-pedidos" class="pp-pedidos" aria-live="polite">${andamentoRc('icones')}</div>
    <button type="button" class="pp-mais" id="ver-estados" aria-expanded="${aberta}" aria-controls="caixa-banc">Ver todos os ${pk.lista.length} ícones</button></div>`;
}
const familia1 = (v) => String(v || '').split(',')[0].replace(/["']/g, '').trim();
function fichaFamilia(fam) {
  const id = slugFam(fam);
  const bib = D.fontesBib.find((f) => f.id === id); const cat = FONTES_CAT.find((f) => f.id === id);
  // fora da pasta e do catálogo livre (SF Pro, Segoe, -apple-system): é fonte do aparelho, sem licença para mostrar
  if (!bib && !cat) return { id, familia: fam, sistema: true, licenca: null, pesos: null };
  return { id, familia: fam, licenca: bib?.licenca || cat.licenca, pesos: bib?.pesos || cat?.pesos || null };
}
const pesosTxt = (p) => (!p?.length ? '' : p.length === 1 ? `${p[0]}` : `${Math.min(...p)} a ${Math.max(...p)}`);
function linhaFonte() {
  const t = tipoAtual().tokens; const aberta = !!bancAberta.tipografia;
  const linhas = Object.entries(PAPEL_FONTE).map(([k, x]) => {
    const f = fichaFamilia(familia1(t[x.token]));
    return `<tr><th scope="row">${esc(x.longo || x.nome)}</th><td class="rc-col"><span class="rc-fam" style="font-family:var(--${x.token});font-weight:${x.peso}">${esc(x.amostra)}</span></td>
      <td class="pp-nm"><b>${f.sistema ? 'Fonte do sistema' : esc(f.familia)}</b><small>${f.sistema ? 'a do aparelho, sem arquivo' : [pesosTxt(f.pesos), licCurta(f.licenca)].filter(Boolean).join(' · ')}</small></td></tr>`;
  }).join('');
  return `<div class="pp"><table class="pp-tab rc-tab"><caption class="so-leitor">Fontes do ${esc(dsAtual.titulo)} por papel</caption><tbody>${linhas}</tbody></table>
    <button type="button" class="pp-trocar-unico" id="trocar-fonte" aria-haspopup="dialog" aria-label="Trocar a fonte">${ic('atualizar')}Trocar fonte</button>
    <div id="rc-pedidos" class="pp-pedidos" aria-live="polite">${andamentoRc('fonte')}</div>
    <button type="button" class="pp-mais" id="ver-estados" aria-expanded="${aberta}" aria-controls="caixa-banc">Ver a escala de tamanhos</button></div>`;
}

// ---------- pedidos e andamento ----------
const pedidosRc = (tipo) => (typeof NV !== 'undefined' ? [...NV.pedidos.values()].filter((x) => x && x.tipo === tipo && (x.ds === dsAtual.nome || x.como === dsAtual.nome)) : []);
const emAndamento = (x) => !['feito', 'erro'].includes(x.estado);
function quemRc(x) {
  if (x.tipo === 'icones') return x.modo === 'criar' ? `Ícone “${x.nomeIcone}”` : `Pacote ${x.pacoteNome || x.pacote}`;
  return `${PAPEL_FONTE[x.papel]?.nome || x.papel} · ${x.familia || x.fonte}`;
}
function andamentoRc(tipo) {
  const lista = pedidosRc(tipo).filter((x) => !(x.estado === 'feito' && (dsAtual.versao > (x.versaoDe || 0) || (dsAtual.nome === x.como && !dsAtual.exemplo))))
    .sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm))).slice(0, 3);
  return lista.map((x) => {
    const q = quemRc(x); let t; let cls = '';
    if (x.estado === 'feito') { t = `${q}: pronto${x.resultado ? ` (${x.resultado})` : ''}. Recarregue a vitrine para ver.`; cls = 'ok'; }
    else if (x.estado === 'erro') return `<p class="mudas-estado ruim">${esc(`${q}: o Claude parou. ${x.erro || ''}`)}<button type="button" class="rc-tentar" data-rc-tentar="${esc(x.nome)}">Tentar de novo</button></p>`;
    else if (x.estado === 'recebido' || x.estado === 'criando') t = `${q}: o Claude está ${x.tipo === 'fonte' ? 'baixando…' : x.modo === 'criar' ? 'desenhando…' : 'baixando e ligando os nomes…'}`;
    else t = x.avisado ? `${q}: enviado ao Claude. Aparece aqui sozinho quando ficar pronto.` : `${q}: pedido guardado. O Claude atende assim que abrir a vitrine; aparece aqui sozinho.`;
    return `<p class="mudas-estado ${cls}">${esc(t)}</p>`;
  }).join('');
}
function rcRedesenhar() {
  const c = $('#rc-pedidos'); if (c && (atual === 'icones' || atual === 'tipografia')) c.innerHTML = andamentoRc(atual === 'icones' ? 'icones' : 'fonte');
  if (!$('#folha').hidden && (FO.modo === 'icones' || FO.modo === 'fonte')) rcRodape();
}
async function enviarRc(dados, texto) {
  FO.enviando = true; FO.aviso = ''; rcRodape();
  const ancora = NV.comments ? NV.comments.anchorFor($('#fo-usar')).catch(() => null) : Promise.resolve(null);
  const id = `${dados.tipo}-${dsAtual.nome.slice(0, 24)}-${Date.now().toString(36)}`;
  const agora = new Date().toISOString();
  const pedido = { ...dados, nome: id, ds: dsAtual.nome, titulo: dsAtual.exemplo ? `${dsAtual.titulo} (meu)`.slice(0, 60) : dsAtual.titulo, versaoDe: dsAtual.versao,
    como: dsAtual.exemplo ? `${dsAtual.nome.slice(0, 36)}-meu` : null, estado: 'enviado', avisado: false, fio: null, criadoEm: agora, atualizadoEm: agora };
  try { await NV.db.doc(`pedidos/${id}`).set(pedido); } catch (e) {
    FO.enviando = false;
    FO.aviso = ['invalid_argument', 'permission_denied', 'not_granted'].includes(e?.code) ? 'Só quem edita esta vitrine manda pedido por ela.' : `O pedido não foi gravado (${e?.code || 'erro'}). Confira a conexão e clique de novo.`;
    rcRodape(); return;
  }
  FO.enviando = false;
  const linha = FO.modo === 'icones' ? 'icones' : 'tipografia';
  fecharFolha(); abrir(linha, false);
  let fio = null;
  try { const anchor = await ancora; if (anchor) fio = await nvAvisarClaude({ anchor }, `${texto} (pedido ${id}). Claude: rode /ds-trocar pedido=${id}.`); } catch (e) { fio = null; }
  if (fio) { try { await NV.db.doc(`pedidos/${id}`).update({ avisado: true, fio, atualizadoEm: new Date().toISOString() }); } catch (e) { /* o Claude acha pelo /ds-vitrine vigiar */ } }
  rcRedesenhar();
}

// ---------- folha: estado ----------
function abrirFolhaRc(modo, volta, retomar) {
  const temBibIc = bibIcones().length; const papel = retomar?.papel || 'titulo';
  Object.assign(FO, { modo, volta, aviso: '', enviando: false, p: null, r: null,
    rc: { aba: modo === 'icones' ? (retomar ? 'internet' : temBibIc ? 'biblioteca' : 'internet') : (retomar ? 'internet' : bibFontes(papel).length ? 'biblioteca' : 'internet'),
      q: '', escolha: retomar ? (retomar.pacote || retomar.fonte) : null, todos: false, pag: RC_PAGINA, tam: 'todos', papel, cat: papel === 'mono' ? 'mono' : 'todas',
      cri: { nome: '', desc: '', ref: '', refAberto: false } } });
  FO.aba = FO.rc.aba;
  rcDesenharFolha();
  for (const el of [$('#lado'), $('#centro'), $('.barra-cel')]) el.inert = true;
  $('#fo-veu').hidden = false; $('#folha').hidden = false;
  ($('#folha .fo-lista input:checked') || $('#folha input[name="rc-pap"]:checked') || $('#fo-x')).focus();
}
// Biblioteca de ícones: todos os pacotes menos o gravado no design system (o da mesa vem marcado)
const bibIcones = () => Object.values(D.icones.pacotes).filter((pk) => pk.id !== gravado(dsAtual, 'pacote'));
const famEmUso = (papel) => slugFam(familia1(tipoAtual().tokens[PAPEL_FONTE[papel].token]));
const bibFontes = (papel) => D.fontesBib.filter((f) => f.id !== famEmUso(papel) && (papel !== 'mono' ? f.cat !== 'mono' : f.cat === 'mono'));
function catalogoIcones() {
  const rc = FO.rc; const todos = CAT_IC?.pacotes || [];
  const q = normal(rc.q).trim();
  if (q) return { busca: todos.filter((x) => normal(`${x.nome} ${x.autor} ${x.id}`).includes(q)) };
  const sug = (CAT_IC.sugeridos || []).map((id) => todos.find((x) => x.id === id)).filter(Boolean).slice(0, 6);
  const resto = todos.filter((x) => !sug.includes(x) && (rc.tam === 'todos' || String(x.altura) === rc.tam || (rc.tam === '16' && /16px/.test(x.categoria))));
  return { sug, resto };
}
function catalogoFontes() {
  const rc = FO.rc; const q = normal(rc.q).trim();
  const daCat = FONTES_CAT.filter((f) => rc.cat === 'todas' || f.cat === rc.cat);
  if (q) return { busca: daCat.filter((f) => normal(f.familia).includes(q) || f.id.includes(q.replace(/\s+/g, '-'))) };
  const sug = SUGERIDAS_PAPEL[rc.papel].map((id) => FONTES_CAT.find((f) => f.id === id)).filter((f) => f && (rc.cat === 'todas' || f.cat === rc.cat)).slice(0, 6);
  return { sug, resto: daCat.filter((f) => !sug.includes(f)) };
}
// o que está escolhido agora (pacote ou fonte), na biblioteca ou no catálogo
function escolhaRc() {
  const rc = FO.rc; if (!rc.escolha) return null;
  if (FO.modo === 'icones') {
    const bib = D.icones.pacotes[rc.escolha];
    if (rc.aba === 'biblioteca' || (rc.aba === 'internet' && bib)) return bib ? { bib: true, pk: bib } : null;
    const x = (CAT_IC?.pacotes || []).find((p) => p.id === rc.escolha); return x ? { bib: false, x } : null;
  }
  if (rc.aba === 'biblioteca') { const f = D.fontesBib.find((x) => x.id === rc.escolha); return f ? { bib: true, f } : null; }
  const f = FONTES_CAT.find((x) => x.id === rc.escolha); return f ? { bib: false, f } : null;
}
// por que o botão do rodapé está desligado (vazio = pode)
function rcBloqueio() {
  const rc = FO.rc;
  if (FO.modo === 'icones' && rc.aba === 'criar') {
    if (!/^[a-z][a-z0-9-]{1,30}$/.test(rc.cri.nome.trim())) return 'Dê um nome ao ícone: letras minúsculas, números e hífen (ex. coleira).';
    if (rc.cri.desc.trim().length < 8) return 'Descreva o ícone em uma frase.';
  } else {
    const e = escolhaRc(); if (!e) return FO.modo === 'icones' ? 'Escolha um pacote.' : 'Escolha uma fonte.';
    if (FO.modo === 'icones' && e.bib) return e.pk.id === raiz.dataset.pacote && e.pk.id === gravado(dsAtual, 'pacote') ? 'Esse é o pacote em uso.' : '';
  }
  if (typeof NV === 'undefined' || !window.claude?.use) return 'Esta cópia foi aberta do disco: abra a vitrine pelo link do Artifact para mandar ao Claude.';
  if (!NV.pronto) return 'Ligando a vitrine à sua conta…';
  if (!NV.db) return 'Só quem edita esta vitrine manda pedido por ela.';
  if (FO.enviando) return 'Enviando…';
  if (FO.modo === 'icones' && rc.aba !== 'criar') {
    const and = pedidosRc('icones').filter((x) => x.modo !== 'criar' && emAndamento(x));
    const igual = and.find((x) => x.pacote === rc.escolha);
    if (igual) return `Já pedido: o Claude está trazendo o ${quemRc(igual).replace(/^Pacote /, '')}. Veja o andamento na linha Ícones.`;
    if (and.length) return `Espere o pedido do ${quemRc(and[0]).replace(/^Pacote /, '')} terminar.`;
  }
  if (FO.modo === 'fonte') {
    const and = pedidosRc('fonte').filter((x) => x.papel === rc.papel && emAndamento(x));
    if (and.some((x) => x.fonte === rc.escolha)) return `Já pedido: o Claude está trazendo a ${and[0].familia || and[0].fonte}. Veja o andamento na linha Fonte.`;
    if (and.length) return `Espere o pedido da ${and[0].familia || and[0].fonte} terminar.`;
  }
  return '';
}
function rotuloRc() {
  const rc = FO.rc; const e = escolhaRc(); const tit = dsAtual.titulo;
  if (FO.modo === 'icones') {
    if (rc.aba === 'criar') return 'Enviar ao Claude';
    if (e?.bib || rc.aba === 'biblioteca') return tit.length > 10 ? 'Usar' : `Usar no ${tit}`;
    if (dsAtual.exemplo) return 'Salvar numa cópia';
    return tit.length > 10 ? 'Salvar e usar' : `Salvar e usar no ${tit}`;
  }
  const u = PAPEL_FONTE[rc.papel].usar;
  return rc.aba === 'biblioteca' ? `Usar ${u}` : `Salvar e usar ${u}`;
}
function estadoRc() {
  const rc = FO.rc; const e = escolhaRc();
  if (FO.aviso) return FO.aviso;
  const m = rcBloqueio(); if (m && !/^Escolha|^Dê um nome|^Descreva/.test(m)) return m;
  if (FO.modo === 'icones') {
    if (rc.aba === 'criar') return m ? '' : `O Claude desenha “${rc.cri.nome.trim()}” no traço do ${pacoteAtual().nome} e põe na grade.`;
    if (!e) return '';
    if (e.bib) return `Troca na mesa agora. Depois, “Gravar” na linha grava a versão nova do ${dsAtual.titulo}.`;
    return `O Claude baixa o ${e.x.nome}, liga os nomes do sistema e troca no ${dsAtual.exemplo ? 'seu, feito a partir do ' : ''}${dsAtual.titulo}. Leva alguns minutos.`;
  }
  if (!e) return '';
  return `O Claude ${e.bib ? 'usa' : 'baixa'} a ${e.f.familia} ${e.bib ? '' : 'para a sua pasta '}e cria a tipografia nova do ${dsAtual.titulo}.`;
}
function rcRodape() {
  const f = $('#folha > footer'); if (!f) return;
  const foco = document.activeElement?.id; const m = rcBloqueio();
  // nada escolhido: a linha de estado fica vazia à vista; o motivo vai no toque do botão e para o leitor de tela
  const est = estadoRc(); const motivo = m && !est ? m : '';
  f.innerHTML = `<p class="mudas-estado ${FO.aviso ? 'ruim' : ''}" id="fo-estado" aria-live="polite">${esc(est)}${motivo ? `<span class="so-leitor">${esc(motivo)}</span>` : ''}</p>
    <div class="fo-botoes"><button type="button" class="mudas-texto" id="fo-cancelar">Cancelar</button>
    <button type="button" class="mudas-gravar" id="fo-usar"${m ? ` disabled aria-describedby="fo-estado" title="${esc(m)}"` : ''}>${esc(rotuloRc())}</button></div>`;
  if (foco && f.querySelector(`#${CSS.escape(foco)}`)) $(`#${CSS.escape(foco)}`).focus();
}

// ---------- folha: desenho ----------
const seloLic = (l) => `<span class="fo-lic" title="Licença">${esc(licCurta(l))}</span>`;
function itemPacote(o) { // o: {id, nome, sub, tira, lic, selos}
  return `<label class="fo-item rc-item"><input type="radio" name="rc-esc" value="${esc(o.id)}"${o.id === FO.rc.escolha ? ' checked' : ''}>${o.tira}<span><b>${esc(o.nome)}</b><small>${esc(o.sub)}</small></span><span class="rc-selos">${o.selos || ''}${seloLic(o.lic)}</span></label>`;
}
function detalheIcone(e) {
  if (!e || e.bib) return e?.pk && e.pk.deLucide.length ? `<p class="rc-det">${esc(`O ${e.pk.nome} não tem ${e.pk.deLucide.length} nomes do sistema (${e.pk.deLucide.slice(0, 5).join(', ')}${e.pk.deLucide.length > 5 ? '…' : ''}): ficam com o desenho do Lucide.`)}</p>` : '';
  return `<p class="rc-det">Os nomes do sistema que o ${esc(e.x.nome)} não tiver ficam com o desenho do Lucide.${/^CC-BY/.test(e.x.licenca) ? ' Pede crédito: o Claude grava o autor no DS e na exportação.' : ''}${e.x.site ? ` <a href="${esc(e.x.site)}" target="_blank" rel="noopener noreferrer">ver o autor ↗</a>` : ''}</p>`;
}
function listaPacotes(lista, rotulo) {
  const e = escolhaRc();
  return `<div class="fo-lista" role="radiogroup" aria-label="${esc(rotulo)}">${lista.map((x) => {
    const naBib = D.icones.pacotes[x.id]; const ped = pedidosRc('icones').some((p) => p.pacote === x.id && emAndamento(p));
    const selos = `${naBib ? '<span class="fo-selo">Na sua biblioteca</span>' : ''}${ped ? '<span class="fo-selo">já pedido</span>' : ''}`;
    return itemPacote({ id: x.id, nome: x.nome, sub: `${milhar(x.total)} ícones · ${x.autor}`, tira: tiraCat(x), lic: x.licenca, selos })
      + (x.id === FO.rc.escolha ? detalheIcone(e) : '');
  }).join('')}</div>`;
}
function corpoIcones() {
  const rc = FO.rc;
  if (rc.aba === 'biblioteca') {
    const l = bibIcones();
    if (!l.length) return '<div class="fo-pouco vazio"><p>Você só tem o pacote em uso.</p><button type="button" class="fo-ir" data-rc-ir="internet">Buscar na internet</button></div>';
    const e = escolhaRc();
    return `<div class="fo-lista" role="radiogroup" aria-label="Pacotes da biblioteca">${l.map((pk) => itemPacote({ id: pk.id, nome: pk.nome, sub: `${milhar(pk.lista.length)} ícones${pk.autor ? ` · ${pk.autor}` : ''}${pk.id === raiz.dataset.pacote ? ' · na mesa' : ''}`, tira: tiraDe(pk, 6), lic: pk.licenca })
      + (pk.id === rc.escolha ? detalheIcone(e) : '')).join('')}</div>`;
  }
  if (rc.aba === 'criar') {
    const c = rc.cri; const existe = c.nome.trim() && icoDe(c.nome.trim(), 'lucide') || D.icones.pacotes[raiz.dataset.pacote]?.lista.some((i) => i.nome === c.nome.trim());
    return `<div class="fo-campo"><label for="rc-nome">Nome do ícone</label><input type="text" id="rc-nome" placeholder="Nome (ex. coleira)" value="${esc(c.nome)}" maxlength="31" autocomplete="off" spellcheck="false" aria-describedby="rc-nome-dica"><small class="fo-nota" id="rc-nome-dica">${existe ? `Já existe: troca o desenho de ${esc(c.nome.trim())}.` : 'Letras minúsculas e hífen.'}</small></div>
      <div class="fo-campo"><label for="rc-desc">Como é o ícone</label><textarea id="rc-desc" rows="3" maxlength="400" placeholder="Ex.: coleira vista de frente, com a plaquinha redonda">${esc(c.desc)}</textarea></div>
      <button type="button" class="pp-mais" id="rc-ref-abre" aria-expanded="${c.refAberto}" aria-controls="rc-ref-caixa">Mandar uma referência (opcional)</button>
      <div class="fo-campo" id="rc-ref-caixa"${c.refAberto ? '' : ' hidden'}><label for="rc-ref">Link da imagem ou do Figma</label><input type="url" id="rc-ref" placeholder="https://" value="${esc(c.ref)}" maxlength="500" autocomplete="off"></div>
      <p class="fo-nota">Traço do ${esc(pacoteAtual().nome)}, grade de ${esc(pacoteAtual().lista[0]?.vb?.split(' ')[2] || 24)} px.</p>`;
  }
  if (!CAT_IC) return '<div class="fo-vem"><b>Catálogo da Iconify</b><span>O catálogo não veio nesta vitrine (sem rede quando ela foi montada). Ele volta na próxima vez que o Claude montar a vitrine. A Biblioteca continua funcionando.</span></div>';
  const c = catalogoIcones();
  let corpo;
  if (c.busca) corpo = c.busca.length ? `<p class="fo-conta" role="status">${c.busca.length} ${c.busca.length === 1 ? 'pacote' : 'pacotes'}</p>${listaPacotes(c.busca.slice(0, rc.pag), 'Pacotes achados')}${c.busca.length > rc.pag ? `<button type="button" class="pp-mais" id="rc-mais">Mais ${Math.min(RC_PAGINA, c.busca.length - rc.pag)} de ${c.busca.length - rc.pag}</button>` : ''}`
    : `<div class="fo-pouco vazio" role="status"><p>Nenhum pacote com “${esc(rc.q)}”.</p><button type="button" class="fo-ir" id="rc-limpar">Limpar busca</button></div>`;
  else {
    const tams = [['todos', 'Todos'], ['24', '24 px'], ['20', '20 px'], ['16', '16 px']];
    corpo = `<p class="rc-tit">Sugeridos</p>${listaPacotes(c.sug, 'Pacotes sugeridos')}
      <button type="button" class="pp-mais" id="rc-todos" aria-expanded="${rc.todos}" aria-controls="rc-todos-caixa">Ver todos os ${CAT_IC.pacotes.length} pacotes</button>
      <div id="rc-todos-caixa"${rc.todos ? '' : ' hidden'}>${rc.todos ? `<div class="rc-cats" role="radiogroup" aria-label="Tamanho da grade">${tams.map(([k, n]) => `<label><input type="radio" name="rc-tam" value="${k}"${rc.tam === k ? ' checked' : ''}>${n}</label>`).join('')}</div>
        ${listaPacotes(c.resto.slice(0, rc.pag), 'Todos os pacotes')}${c.resto.length > rc.pag ? `<button type="button" class="pp-mais" id="rc-mais">Mais ${Math.min(RC_PAGINA, c.resto.length - rc.pag)} de ${c.resto.length - rc.pag}</button>` : ''}` : ''}</div>`;
  }
  return `<div class="fo-busca"><label for="rc-q" class="so-leitor">Procurar pacote</label><input type="search" id="rc-q" placeholder="Procurar pacote (nome ou autor)" value="${esc(rc.q)}" maxlength="60" autocomplete="off"></div>
    <p class="fo-nota">Iconify · ${CAT_IC.pacotes.length} pacotes livres · catálogo de ${esc(String(CAT_IC.baixadoEm).slice(8, 10))}/${esc(String(CAT_IC.baixadoEm).slice(5, 7))}</p>
    <div id="rc-lista">${corpo}</div>
    <p class="fo-nota">Só pacotes de licença livre. O Claude baixa para a sua pasta (nunca no GitHub).</p>`;
}
// prévia das fontes do catálogo: carrega do Google Fonts só a família da linha que aparece (com só as letras da amostra)
const fontesCarregadas = new Map(); // id → 'ok' | 'falhou' | 'carregando'
function carregarPrevia(f) {
  if (!f.google || fontesCarregadas.has(f.id)) return;
  fontesCarregadas.set(f.id, 'carregando');
  const l = document.createElement('link'); l.rel = 'stylesheet';
  const texto = [...new Set(Object.values(PAPEL_FONTE).map((x) => x.amostra).join('') + f.familia)].join('');
  l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.familia).replace(/%20/g, '+')}&display=swap&text=${encodeURIComponent(texto)}`;
  const fim = (ok) => { fontesCarregadas.set(f.id, ok ? 'ok' : 'falhou'); document.querySelectorAll(`.rc-am[data-f="${CSS.escape(f.id)}"]`).forEach((el) => el.classList.toggle('sem', !ok)); if (!ok && FO.rc?.escolha === f.id) rcDesenharCorpo(); };
  l.onload = () => document.fonts.load(`20px "${f.familia}"`, 'Aa').then((r) => fim(r.length > 0), () => fim(false));
  l.onerror = () => fim(false);
  setTimeout(() => { if (fontesCarregadas.get(f.id) === 'carregando') fim(false); }, 8000);
  document.head.appendChild(l);
}
function itemFonte(f, bib) {
  const x = PAPEL_FONTE[FO.rc.papel]; const est = bib ? 'ok' : fontesCarregadas.get(f.id);
  const pilha = bib ? f.pilha : `"${f.familia}", var(--fonte-texto)`;
  const sub = `${NOME_CAT[f.cat] || f.cat}${f.pesos?.length ? ` · ${f.pesos.length} ${f.pesos.length === 1 ? 'peso' : 'pesos'}` : ''}${bib ? ' · na biblioteca' : ''}`;
  const sem = !bib && (!f.google || est === 'falhou');
  return `<label class="fo-item rc-item"><input type="radio" name="rc-esc" value="${esc(f.id)}"${f.id === FO.rc.escolha ? ' checked' : ''}><span class="rc-am${sem ? ' sem' : ''}" data-f="${esc(f.id)}" style="font-family:${esc(pilha)};font-weight:${x.peso}">${esc(x.amostra)}</span><span><b>${esc(f.familia)}</b><small>${esc(sub)}</small></span><span class="rc-selos">${sem ? '<span class="fo-selo">sem prévia</span>' : ''}${pedidosRc('fonte').some((p) => p.fonte === f.id && p.papel === FO.rc.papel && emAndamento(p)) ? '<span class="fo-selo">já pedido</span>' : ''}${seloLic(f.licenca)}</span></label>`;
}
function detalheFonte(f, bib) {
  const queridos = [400, 500, 600, 700, 800];
  const pesos = f.pesos?.length ? (queridos.filter((w) => f.pesos.includes(w)).length ? queridos.filter((w) => f.pesos.includes(w)) : f.pesos.slice(0, 4)) : [];
  const alvo = PAPEL_FONTE[FO.rc.papel].peso;
  const perto = pesos.length && !pesos.includes(alvo) ? pesos.reduce((a, b) => (Math.abs(b - alvo) < Math.abs(a - alvo) ? b : a)) : null;
  const sem = !bib && (!f.google || fontesCarregadas.get(f.id) === 'falhou');
  return `<p class="rc-det">${bib ? `A ${esc(f.familia)} já está na biblioteca.` : `O Claude baixa ${pesos.length ? `os pesos ${pesos.join(', ')}` : 'os pesos'} em .woff2 e a licença.`}${perto ? ` ${esc(f.familia)} não tem ${alvo}: o ${PAPEL_FONTE[FO.rc.papel].nome.toLowerCase()} fica em ${perto}, o mais perto.` : ''}${sem ? ' A prévia não carregou aqui. A fonte chega certa quando o Claude baixar.' : ''}</p>`;
}
function listaFontes(lista, rotulo, bib) {
  for (const f of lista) if (!bib) carregarPrevia(f);
  return `<div class="fo-lista" role="radiogroup" aria-label="${esc(rotulo)}">${lista.map((f) => itemFonte(f, bib) + (f.id === FO.rc.escolha ? detalheFonte(f, bib) : '')).join('')}</div>`;
}
function corpoFonte() {
  const rc = FO.rc;
  if (rc.aba === 'biblioteca') {
    const l = bibFontes(rc.papel);
    if (!l.length) return '<div class="fo-pouco vazio"><p>A biblioteca só tem a fonte em uso neste papel.</p><button type="button" class="fo-ir" data-rc-ir="internet">Buscar na internet</button></div>';
    const mostrar = rc.todos || l.length <= 8 ? l : l.slice(0, 6);
    return `${listaFontes(mostrar, 'Fontes da biblioteca', true)}${mostrar.length < l.length ? `<button type="button" class="pp-mais" id="rc-todos" aria-expanded="false">Mais ${l.length - mostrar.length}</button>` : ''}`;
  }
  if (!CAT_FO) return '<div class="fo-vem"><b>Catálogo de fontes</b><span>O catálogo do Google Fonts (Fontsource) não veio nesta vitrine (sem rede quando ela foi montada). Ele volta na próxima vez que o Claude montar a vitrine. A Biblioteca continua funcionando.</span></div>';
  const c = catalogoFontes(); const cats = `<div class="rc-cats" role="radiogroup" aria-label="Categoria">${CATS.map(([k, n]) => `<label><input type="radio" name="rc-cat" value="${k}"${rc.cat === k ? ' checked' : ''}>${n}</label>`).join('')}</div>`;
  let corpo;
  const nomeCat = rc.cat === 'todas' ? '' : ` em ${CATS.find(([k]) => k === rc.cat)[1]}`;
  if (c.busca) corpo = c.busca.length ? `<p class="fo-conta" role="status">${c.busca.length} ${c.busca.length === 1 ? 'fonte' : 'fontes'}</p>${listaFontes(c.busca.slice(0, rc.pag), 'Fontes achadas')}${c.busca.length > rc.pag ? `<button type="button" class="pp-mais" id="rc-mais">Mais ${Math.min(RC_PAGINA, c.busca.length - rc.pag)} de ${c.busca.length - rc.pag}</button>` : ''}`
    : `<div class="fo-pouco vazio" role="status"><p>Nenhuma fonte com “${esc(rc.q)}”${esc(nomeCat)}.</p><button type="button" class="fo-ir" id="${rc.cat === 'todas' ? 'rc-limpar' : 'rc-todas'}">${rc.cat === 'todas' ? 'Limpar busca' : 'Procurar em todas'}</button></div>`;
  else corpo = `${c.sug.length ? `<p class="rc-tit">Sugeridas para ${{ titulo: 'o título', texto: 'o texto', mono: 'os números' }[rc.papel]}</p>${listaFontes(c.sug, 'Fontes sugeridas')}` : ''}
      <button type="button" class="pp-mais" id="rc-todos" aria-expanded="${rc.todos}" aria-controls="rc-todos-caixa">Ver todas as ${milhar(c.resto.length + c.sug.length)} fontes</button>
      <div id="rc-todos-caixa"${rc.todos ? '' : ' hidden'}>${rc.todos ? `${listaFontes(c.resto.slice(0, rc.pag), 'Todas as fontes')}${c.resto.length > rc.pag ? `<button type="button" class="pp-mais" id="rc-mais">Mais ${Math.min(RC_PAGINA, c.resto.length - rc.pag)} de ${milhar(c.resto.length - rc.pag)}</button>` : ''}` : ''}</div>`;
  return `<div class="fo-busca"><label for="rc-q" class="so-leitor">Procurar fonte</label><input type="search" id="rc-q" placeholder="Procurar fonte (ex. Fraunces)" value="${esc(rc.q)}" maxlength="60" autocomplete="off"></div>
    <p class="fo-nota">Google Fonts · ${milhar(FONTES_CAT.length)} famílias livres (pelo Fontsource) · catálogo de ${esc(String(CAT_FO.baixadoEm).slice(8, 10))}/${esc(String(CAT_FO.baixadoEm).slice(5, 7))}</p>
    ${cats}<div id="rc-lista">${corpo}</div>
    <p class="fo-nota">Só fontes de licença livre (OFL, Apache). O Claude baixa para a sua pasta (nunca no GitHub).</p>`;
}
function rcDesenharCorpo() {
  const corpo = $('#fo-corpo'); if (!corpo) return;
  const topo = corpo.scrollTop; const foco = document.activeElement;
  const fid = foco?.id; const fnome = foco?.name; const fval = foco?.value;
  corpo.innerHTML = FO.modo === 'icones' ? corpoIcones() : corpoFonte(); corpo.scrollTop = topo;
  rcRodape();
  if (fid && $(`#${CSS.escape(fid)}`)) $(`#${CSS.escape(fid)}`).focus();
  else if (fnome) $(`#folha input[name="${CSS.escape(fnome)}"][value="${CSS.escape(fval)}"]`)?.focus();
}
function rcDesenharFolha() {
  const rc = FO.rc; const ic_ = FO.modo === 'icones';
  const abas = ic_ ? [['biblioteca', `Biblioteca · ${bibIcones().length}`], ['internet', 'Internet'], ['criar', 'Criar']]
    : [['biblioteca', `Biblioteca · ${bibFontes(rc.papel).length}`], ['internet', 'Internet']];
  const seletor = ic_ ? '' : `<div class="fo-pap" role="radiogroup" aria-label="Qual papel trocar">${Object.entries(PAPEL_FONTE).map(([k, x]) => `<label><input type="radio" name="rc-pap" value="${k}"${k === rc.papel ? ' checked' : ''}>${x.nome}</label>`).join('')}</div>`;
  $('#folha').innerHTML = `<header><div class="fo-tit"><div><h2 id="fo-t">${ic_ ? 'Pacote de ícones' : 'Fonte'}</h2><p>${esc(dsAtual.titulo)} · ${ic_ ? 'as cores ficam as do design system' : 'troque um papel por vez'}</p></div>
      <button type="button" class="fo-x" id="fo-x" aria-label="Fechar">✕</button></div>${seletor}
    <div class="fo-abas" role="tablist" aria-label="${ic_ ? 'De onde vem o pacote' : 'De onde vem a fonte'}">${abas.map(([k, n]) => `<button type="button" role="tab" id="fo-a-${k}" aria-selected="${rc.aba === k}" aria-controls="fo-corpo" tabindex="${rc.aba === k ? 0 : -1}" data-aba="${k}">${n}</button>`).join('')}</div></header>
    <div class="fo-corpo" id="fo-corpo" role="tabpanel" aria-labelledby="fo-a-${rc.aba}">${ic_ ? corpoIcones() : corpoFonte()}</div>
    <footer></footer>`;
  rcRodape();
}

// ---------- folha: ações ----------
function rcUsar() {
  const rc = FO.rc; const e = escolhaRc();
  if (rcBloqueio()) { rcRodape(); return; }
  if (FO.modo === 'icones') {
    if (rc.aba === 'criar') {
      const nome = rc.cri.nome.trim(); const pk = pacoteAtual();
      enviarRc({ tipo: 'icones', modo: 'criar', nomeIcone: nome, descricao: rc.cri.desc.trim().slice(0, 400), ref: /^https?:\/\//i.test(rc.cri.ref.trim()) ? rc.cri.ref.trim().slice(0, 500) : '', pacote: pk.id,
        resumo: `Ícone novo "${nome}" no traço do ${pk.nome}` }, `Ícone novo pela vitrine em "${dsAtual.titulo}": "${nome}" no traço do ${pk.nome}`);
      return;
    }
    if (e.bib) { // biblioteca: prévia na mesa; "Gravar" na barra de mudanças grava a versão nova
      raiz.dataset.pacote = e.pk.id; fecharFolha(); abrir('icones', false); $('#trocar-pacote')?.focus(); return;
    }
    enviarRc({ tipo: 'icones', modo: 'trocar', pacote: e.x.id, pacoteNome: e.x.nome, licenca: e.x.licenca, autor: e.x.autor, resumo: `Pacote de ícones: ${pacoteAtual().nome} → ${e.x.nome} (${e.x.licenca})` },
      `Pacote de ícones pela vitrine em "${dsAtual.titulo}": ${e.x.nome} da Iconify (${e.x.licenca})`);
    return;
  }
  const f = e.f; const papel = PAPEL_FONTE[rc.papel];
  enviarRc({ tipo: 'fonte', fonte: f.id, familia: f.familia, papel: rc.papel, licenca: f.licenca, deBiblioteca: !!e.bib,
    resumo: `Fonte · ${papel.nome}: ${familia1(tipoAtual().tokens[papel.token])} → ${f.familia} (${f.licenca})` },
  `Fonte pela vitrine em "${dsAtual.titulo}": ${f.familia} ${papel.usar} (${f.licenca})`);
}
function rcTrocarAba(k) { FO.rc.aba = k; FO.aba = k; FO.rc.escolha = null; FO.rc.q = ''; FO.rc.pag = RC_PAGINA; FO.aviso = ''; rcDesenharFolha(); $(`#fo-a-${k}`)?.focus(); if (typeof NV !== 'undefined') nvCapacidades().then(() => { if (!$('#folha').hidden && (FO.modo === 'icones' || FO.modo === 'fonte')) rcRodape(); }); }
const ehRc = () => FO.modo === 'icones' || FO.modo === 'fonte';
// os ouvintes de captura vêm antes dos da folha Trocar estilo e param o evento quando a folha é desta fatia
$('#folha').addEventListener('click', (ev) => {
  if (!ehRc()) return; const t = ev.target;
  if (t.closest('#fo-x, #fo-cancelar')) return; // o ouvinte da folha fecha
  ev.stopImmediatePropagation();
  if (t.closest('#fo-usar')) { rcUsar(); return; }
  const a = t.closest('.fo-abas [data-aba]'); if (a) { rcTrocarAba(a.dataset.aba); return; }
  const ir = t.closest('[data-rc-ir]'); if (ir) { rcTrocarAba(ir.dataset.rcIr); return; }
  if (t.closest('#rc-todos')) { FO.rc.todos = !FO.rc.todos; FO.rc.pag = RC_PAGINA; rcDesenharCorpo(); $('#rc-todos')?.focus(); return; }
  if (t.closest('#rc-mais')) { const n = FO.rc.pag; FO.rc.pag += RC_PAGINA; rcDesenharCorpo(); ($$rc('#folha input[name="rc-esc"]')[n] || $('#rc-mais') || $('#fo-x')).focus(); return; }
  if (t.closest('#rc-limpar')) { FO.rc.q = ''; FO.rc.pag = RC_PAGINA; rcDesenharCorpo(); $('#rc-q')?.focus(); return; }
  if (t.closest('#rc-todas')) { FO.rc.cat = 'todas'; FO.rc.pag = RC_PAGINA; rcDesenharCorpo(); $('#folha input[name="rc-cat"][value="todas"]')?.focus(); return; }
  if (t.closest('#rc-ref-abre')) { FO.rc.cri.refAberto = !FO.rc.cri.refAberto; rcDesenharCorpo(); $('#rc-ref-abre')?.focus(); }
}, true);
const $$rc = (s) => [...document.querySelectorAll(s)];
$('#folha').addEventListener('change', (ev) => {
  if (!ehRc()) return; const t = ev.target; ev.stopImmediatePropagation();
  if (t.name === 'rc-esc') { FO.rc.escolha = t.value; FO.aviso = ''; rcDesenharCorpo(); return; }
  if (t.name === 'rc-tam') { FO.rc.tam = t.value; FO.rc.pag = RC_PAGINA; rcDesenharCorpo(); return; }
  if (t.name === 'rc-cat') { FO.rc.cat = t.value; FO.rc.pag = RC_PAGINA; FO.rc.escolha = null; rcDesenharCorpo(); return; }
  if (t.name === 'rc-pap') { FO.rc.papel = t.value; FO.rc.escolha = null; FO.rc.cat = t.value === 'mono' ? 'mono' : 'todas'; FO.rc.pag = RC_PAGINA; rcDesenharFolha(); $(`#folha input[name="rc-pap"][value="${t.value}"]`)?.focus(); }
}, true);
$('#folha').addEventListener('input', (ev) => {
  if (!ehRc()) return; const t = ev.target; ev.stopImmediatePropagation();
  if (t.id === 'rc-q') { FO.rc.q = t.value; FO.rc.pag = RC_PAGINA; const l = $('#rc-lista'); if (l) { const corpo = FO.modo === 'icones' ? corpoIcones() : corpoFonte(); const tmp = document.createElement('div'); tmp.innerHTML = corpo; l.innerHTML = tmp.querySelector('#rc-lista').innerHTML; } rcRodape(); return; }
  if (t.id === 'rc-nome') { FO.rc.cri.nome = t.value.toLowerCase(); const d = $('#rc-nome-dica'); const n = FO.rc.cri.nome.trim(); if (d) d.textContent = n && (D.icones.pacotes.lucide.lista.some((i) => i.nome === n) || pacoteAtual().lista.some((i) => i.nome === n)) ? `Já existe: troca o desenho de ${n}.` : 'Letras minúsculas e hífen.'; rcRodape(); return; }
  if (t.id === 'rc-desc') { FO.rc.cri.desc = t.value; rcRodape(); return; }
  if (t.id === 'rc-ref') { FO.rc.cri.ref = t.value; }
}, true);
$('#folha').addEventListener('keydown', (ev) => {
  if (!ehRc() || (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft')) return;
  const aba = ev.target.closest('.fo-abas [data-aba]'); if (!aba) return;
  ev.stopImmediatePropagation(); ev.preventDefault();
  const todas = $$rc('#folha .fo-abas [data-aba]'); const i = todas.indexOf(aba);
  rcTrocarAba(todas[(i + (ev.key === 'ArrowRight' ? 1 : -1) + todas.length) % todas.length].dataset.aba);
}, true);
// botões das linhas Ícones e Fonte (antes do ouvinte das peças, que só conhece "Trocar estilo")
$('#estilos').addEventListener('click', (ev) => {
  const b = ev.target.closest('#trocar-pacote, #trocar-fonte');
  if (b) { ev.stopImmediatePropagation(); abrirFolhaRc(b.id === 'trocar-pacote' ? 'icones' : 'fonte', b); return; }
  const tn = ev.target.closest('[data-rc-tentar]');
  if (tn) { ev.stopImmediatePropagation(); const p = typeof NV !== 'undefined' && NV.pedidos.get(tn.dataset.rcTentar); if (p) abrirFolhaRc(p.tipo === 'icones' ? 'icones' : 'fonte', tn, p.modo === 'criar' ? null : p); }
}, true);
