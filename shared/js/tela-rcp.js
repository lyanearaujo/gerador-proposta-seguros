'use strict';

const LS_RASCUNHO_RCP = 'neu_proposta_rascunho_rcp_v1';
const LS_CORRETORA = 'neu_corretora_v1';

const $ = function (s, r) { return (r || document).querySelector(s); };
const $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };

function h(tag, props, kids) {
  const e = document.createElement(tag);
  Object.keys(props || {}).forEach(function (k) {
    const v = props[k];
    if (v === undefined || v === null) return;
    if (k === 'text') e.textContent = v;
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v);
  });
  [].concat(kids || []).forEach(function (c) { e.append(c); });
  return e;
}

function lerLS(chave) { try { return JSON.parse(localStorage.getItem(chave)); } catch (_) { return null; } }
function gravarLS(chave, v) { try { localStorage.setItem(chave, JSON.stringify(v)); } catch (_) { /* ignora */ } }

/* ---------- estado ---------- */
let corretora = Object.assign({}, CORRETORA_PADRAO, lerLS(LS_CORRETORA) || {});
if (!Array.isArray(corretora.diferenciais)) {
  corretora.diferenciais = CORRETORA_PADRAO.diferenciais.map(function (x) { return Object.assign({}, x); });
}

function normalizarEstado(obj) {
  const base = estadoPadrao('rcp');
  if (!obj) return base;
  const e = Object.assign(base, obj);
  e.tipo = 'rcp';
  const padrao = conteudoPadrao('rcp');
  const salvo = (obj.conteudo || {}).rcp || {};
  e.conteudo.rcp = Object.assign({}, padrao, salvo);
  if (!Array.isArray(e.conteudo.rcp.requisitos)) {
    e.conteudo.rcp.requisitos = (padrao.requisitos || []).map(function (x) { return Object.assign({}, x); });
  }
  ['cliente', 'cnpj', 'endereco'].forEach(function (k) { e[k] = String(e[k] || ''); });
  e.profissao = e.profissao || 'generico';
  return e;
}

let rascunho = lerLS(LS_RASCUNHO_RCP);
let estado = normalizarEstado(rascunho && rascunho.estado);
const conteudo = function () { return estado.conteudo.rcp; };

/* ---------- aviso rápido ---------- */
let tAviso;
function aviso(msg) {
  const t = $('#aviso');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(tAviso);
  tAviso = setTimeout(function () { t.hidden = true; }, 3500);
}

/* ---------- prévia ---------- */
const frame = $('#preview');
let framePronto = false;
let tPrev, tSalvar;

function ajustarPreview() {
  const doc = frame.contentDocument;
  if (!doc || !doc.documentElement) return;
  const wrap = $('#previewWrap');
  const larg = 794;
  const alt = doc.documentElement.scrollHeight;
  const esc = Math.min(1, (wrap.clientWidth - 24) / larg);
  frame.style.width = larg + 'px';
  frame.style.height = alt + 'px';
  frame.style.transform = 'scale(' + esc + ')';
  const caixa = $('#escala');
  caixa.style.width = (larg * esc) + 'px';
  caixa.style.height = (alt * esc) + 'px';
}

function atualizarPreview() {
  if (!framePronto) return;
  const doc = frame.contentDocument;
  doc.body.setAttribute('data-tipo', 'rcp');
  doc.body.setAttribute('data-capa', estado.capa ? 'sim' : 'nao');
  doc.body.setAttribute('data-perfil', estado.profissao || 'generico');
  doc.body.innerHTML = montarProposta(estado, corretora);
  doc.title = nomeArquivo(estado);
  if (typeof ajustarDensidadePaginas === 'function') ajustarDensidadePaginas(doc.body);
  ajustarPreview();
  setTimeout(function () {
    if (typeof ajustarDensidadePaginas === 'function') ajustarDensidadePaginas(doc.body);
    ajustarPreview();
  }, 400);
}

function mudou() {
  clearTimeout(tPrev);
  tPrev = setTimeout(atualizarPreview, 150);
  clearTimeout(tSalvar);
  tSalvar = setTimeout(function () { gravarLS(LS_RASCUNHO_RCP, { estado: estado }); }, 500);
}

frame.addEventListener('load', function () {
  if (!frame.contentDocument.querySelector('link')) return;
  framePronto = true;
  atualizarPreview();
});
frame.srcdoc = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><link rel="stylesheet" href="shared/css/proposta.css?v=' + (window.VERSAO_APP || Date.now()) + '"></head><body></body></html>';
window.addEventListener('resize', ajustarPreview);

/* ---------- seletor de profissão ---------- */
function montarSeletorProfissao() {
  const sel = $('#select-profissao');
  sel.innerHTML = '';
  const perfis = window.PERFIS_RCP || {};
  Object.keys(perfis).forEach(function (k) {
    const opt = h('option', { value: k, text: perfis[k].rotulo });
    if (estado.profissao === k) opt.selected = true;
    sel.append(opt);
  });
  sel.addEventListener('change', function () {
    estado.profissao = sel.value;
    mudou();
  });

  $('#btnAplicarPerfil').addEventListener('click', function () {
    const perfil = perfis[sel.value];
    if (!perfil) return;
    if (!confirm('Substituir o subtítulo, texto de abertura, destaques e gerenciamento de riscos pelos textos sugeridos para "' + perfil.rotulo + '"?')) return;
    const d = conteudo();
    d.tipoTexto = perfil.tipoTexto;
    d.intro = perfil.intro;
    d.destaques = perfil.destaques.map(function (x) { return Object.assign({}, x); });
    d.riscos = perfil.riscos.map(function (x) { return Object.assign({}, x); });
    sincronizarForm();
    mudou();
    aviso('Textos de "' + perfil.rotulo + '" aplicados.');
  });
}

/* ---------- ligação campo <-> estado ---------- */
function resolver(path) {
  const partes = path.split('.');
  let alvo;
  if (partes[0] === 'c') { alvo = conteudo(); partes.shift(); }
  else if (partes[0] === 'corr') { alvo = corretora; partes.shift(); }
  else alvo = estado;
  while (partes.length > 1) {
    const k = partes.shift();
    if (!alvo[k] || typeof alvo[k] !== 'object') alvo[k] = {};
    alvo = alvo[k];
  }
  return { obj: alvo, chave: partes[0] };
}

$('#form').addEventListener('input', function (ev) {
  const t = ev.target;
  const p = t.dataset ? t.dataset.path : null;
  if (!p) return;
  if (t.dataset.mask === 'cnpj') t.value = mascaraCpfCnpj(t.value);
  const r = resolver(p);
  r.obj[r.chave] = t.value;
  if (p.indexOf('corr.') === 0) gravarLS(LS_CORRETORA, corretora);
  mudou();
});

/* ---------- editor de listas ---------- */
function editorLista(cont, arr, campos, novo, rotuloAdd) {
  cont.innerHTML = '';
  arr.forEach(function (item, i) {
    const caixa = h('div', { class: 'campos' });
    campos.forEach(function (c) {
      const inp = h(c.longo ? 'textarea' : 'input', { placeholder: c.ph || '', rows: c.longo ? 2 : undefined });
      inp.value = item[c.k] || '';
      inp.addEventListener('input', function () { item[c.k] = inp.value; mudou(); });
      caixa.append(h('label', {}, [h('span', { text: c.rot }), inp]));
    });
    const rm = h('button', { type: 'button', class: 'x', title: 'Remover este item', text: '×' });
    rm.addEventListener('click', function () {
      arr.splice(i, 1);
      editorLista(cont, arr, campos, novo, rotuloAdd);
      mudou();
    });
    cont.append(h('div', { class: 'item' }, [caixa, rm]));
  });
  const add = h('button', { type: 'button', class: 'add', text: '+ ' + rotuloAdd });
  add.addEventListener('click', function () {
    arr.push(novo());
    editorLista(cont, arr, campos, novo, rotuloAdd);
    mudou();
  });
  cont.append(add);
}

/* ---------- editor da tabela simples ---------- */
function editorTabelaSimples() {
  const d = conteudo();
  const cont = $('#editor-tabela');
  cont.innerHTML = '';
  const rebuild = function () { editorTabelaSimples(); mudou(); };

  const tab = h('table', { class: 'tab-ed' });
  const cab = h('tr');

  const nenhuma = h('input', { type: 'radio', name: 'destaque-col' });
  nenhuma.checked = d.destaqueCol < 0 || d.destaqueCol >= d.colunas.length;
  nenhuma.addEventListener('change', function () { d.destaqueCol = -1; mudou(); });
  cab.append(h('th', {}, [h('label', { class: 'recom' }, [nenhuma, ' Sem coluna em destaque'])]));

  d.colunas.forEach(function (nome, i) {
    const inp = h('input', { placeholder: 'Nome da coluna' });
    inp.value = nome;
    inp.addEventListener('input', function () { d.colunas[i] = inp.value; mudou(); });
    const rad = h('input', { type: 'radio', name: 'destaque-col' });
    rad.checked = d.destaqueCol === i;
    rad.addEventListener('change', function () { d.destaqueCol = i; mudou(); });
    const rm = h('button', { type: 'button', class: 'x pequeno', title: 'Remover coluna', text: '×' });
    rm.addEventListener('click', function () {
      if (d.colunas.length <= 1) { aviso('A tabela precisa de pelo menos 1 coluna.'); return; }
      d.colunas.splice(i, 1);
      d.linhas.forEach(function (l) { l.vals.splice(i, 1); });
      if (d.destaqueCol === i) d.destaqueCol = -1;
      else if (d.destaqueCol > i) d.destaqueCol -= 1;
      rebuild();
    });
    cab.append(h('th', {}, [inp, h('label', { class: 'recom' }, [rad, ' Recomendada']), rm]));
  });
  const addCol = h('button', { type: 'button', class: 'add', text: '+ Coluna' });
  addCol.addEventListener('click', function () {
    d.colunas.push('Nova opção');
    d.linhas.forEach(function (l) { l.vals.push(''); });
    rebuild();
  });
  cab.append(h('th', {}, [addCol]));
  tab.append(cab);

  d.linhas.forEach(function (l, li) {
    while (l.vals.length < d.colunas.length) l.vals.push('');
    const tr = h('tr');
    const rot = h('input', { placeholder: 'Nome da linha (ex.: Valor Total)' });
    rot.value = l.rot;
    rot.addEventListener('input', function () { l.rot = rot.value; mudou(); });
    const neg = h('input', { type: 'checkbox' });
    neg.checked = !!l.neg;
    neg.addEventListener('change', function () { l.neg = neg.checked; mudou(); });
    tr.append(h('td', {}, [rot, h('label', { class: 'recom' }, [neg, ' Linha em negrito'])]));
    d.colunas.forEach(function (_, ci) {
      const v = h('input', { placeholder: 'Valor' });
      v.value = l.vals[ci] || '';
      v.addEventListener('input', function () { l.vals[ci] = v.value; mudou(); });
      v.addEventListener('blur', function () {
        const f = dinheiroSeNumerico(v.value);
        if (f !== v.value) { v.value = f; l.vals[ci] = f; mudou(); }
      });
      tr.append(h('td', {}, [v]));
    });
    const rm = h('button', { type: 'button', class: 'x pequeno', title: 'Remover linha', text: '×' });
    rm.addEventListener('click', function () { d.linhas.splice(li, 1); rebuild(); });
    tr.append(h('td', {}, [rm]));
    tab.append(tr);
  });

  cont.append(h('div', { class: 'rolagem' }, [tab]));
  const addLinha = h('button', { type: 'button', class: 'add', text: '+ Linha' });
  addLinha.addEventListener('click', function () {
    d.linhas.push({ rot: '', vals: d.colunas.map(function () { return ''; }), neg: false });
    rebuild();
  });
  cont.append(addLinha);
}

/* ---------- sincroniza o formulário ---------- */
function sincronizarForm() {
  const d = conteudo();
  $('#capa').checked = estado.capa;
  $('#select-profissao').value = estado.profissao || 'generico';

  $$('[data-path]').forEach(function (inp) {
    const r = resolver(inp.dataset.path);
    inp.value = r.obj[r.chave] || '';
  });

  editorLista($('#lista-destaques'), d.destaques,
    [{ k: 't', rot: 'Título em negrito', ph: 'Ex.: Defesa Jurídica:' }, { k: 'x', rot: 'Texto', longo: true }],
    function () { return { t: '', x: '' }; }, 'Adicionar destaque');

  editorLista($('#lista-cards'), d.cards,
    [{ k: 'r', rot: 'Título do quadro', ph: 'Ex.: Vigência da apólice' }, { k: 'v', rot: 'Informação principal', ph: 'Ex.: 12 meses' }, { k: 'd', rot: 'Detalhe (opcional)', ph: '' }],
    function () { return { r: '', v: '', d: '' }; }, 'Adicionar quadro');

  editorLista($('#lista-analise'), d.analise,
    [{ k: 't', rot: 'Título em negrito (opcional)', ph: '' }, { k: 'x', rot: 'Texto', longo: true }],
    function () { return { t: '', x: '' }; }, 'Adicionar ponto da análise');

  editorTabelaSimples();

  editorLista($('#lista-riscos'), d.riscos,
    [{ k: 't', rot: 'Título em negrito', ph: 'Ex.: Prontuário Médico:' }, { k: 'x', rot: 'Texto', longo: true }],
    function () { return { t: '', x: '' }; }, 'Adicionar recomendação');

  if (!Array.isArray(d.requisitos)) d.requisitos = [];
  editorLista($('#lista-requisitos'), d.requisitos,
    [{ k: 'x', rot: 'Requisito de aceitação', longo: true }],
    function () { return { x: '' }; }, 'Adicionar requisito');

  editorLista($('#lista-dif'), corretora.diferenciais,
    [{ k: 'x', rot: 'Diferencial' }],
    function () { return { x: '' }; }, 'Adicionar diferencial');

  atualizarPreview();
}

$('#lista-dif').addEventListener('input', function () { gravarLS(LS_CORRETORA, corretora); });
$('#capa').addEventListener('change', function () { estado.capa = $('#capa').checked; mudou(); });

/* ---------- botões ---------- */
$('#btnNovo').addEventListener('click', function () {
  if (!confirm('Começar uma proposta nova de RC Profissional?')) return;
  estado = estadoPadrao('rcp');
  estado.profissao = $('#select-profissao').value || 'generico';
  sincronizarForm();
  mudou();
  aviso('Proposta nova pronta para preencher.');
});

$('#btnExemplo').addEventListener('click', function () {
  if (!confirm('Carregar a proposta de exemplo?')) return;
  estado.conteudo.rcp = conteudoPadrao('rcp');
  aplicarExemplo(estado);
  sincronizarForm();
  mudou();
});

$('#btnSalvar').addEventListener('click', function () {
  const blob = new Blob([JSON.stringify({ versao: estado.versao, estado: estado }, null, 2)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: nomeArquivo(estado) + '.json' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  aviso('Arquivo salvo na pasta Downloads.');
});

$('#btnAbrir').addEventListener('click', function () { $('#arquivo').click(); });
$('#arquivo').addEventListener('change', function (ev) {
  const f = ev.target.files[0];
  if (!f) return;
  const leitor = new FileReader();
  leitor.onload = function () {
    try {
      const obj = JSON.parse(leitor.result);
      if (!obj || !obj.estado || !obj.estado.conteudo) throw new Error('formato');
      estado = normalizarEstado(obj.estado);
      sincronizarForm();
      mudou();
      aviso('Proposta aberta.');
    } catch (_) {
      alert('Não consegui abrir esse arquivo. Escolha um arquivo .json salvo por este sistema.');
    }
  };
  leitor.readAsText(f);
  ev.target.value = '';
});

$('#btnPdf').addEventListener('click', function () {
  atualizarPreview();
  const pend = validarProposta(estado);
  const estouros = frame.contentDocument
    ? frame.contentDocument.querySelectorAll('.pagina-estouro').length
    : 0;
  if (estouros > 0) {
    pend.push('Há ' + estouros + ' página(s) com texto excedendo o limite da folha A4 (marcada com borda tracejada vermelha na prévia).');
  }
  if (pend.length && !confirm('Atenção antes de gerar o PDF:\n\n• ' + pend.join('\n• ') + '\n\nGerar mesmo assim?')) return;
  const nome = nomeArquivo(estado);
  const tituloAntes = document.title;
  document.title = nome;
  frame.contentDocument.title = nome;
  const restaurar = function () {
    document.title = tituloAntes;
    window.removeEventListener('afterprint', restaurar);
  };
  window.addEventListener('afterprint', restaurar);
  frame.contentWindow.focus();
  frame.contentWindow.print();
});

/* ---------- início ---------- */
montarSeletorProfissao();
sincronizarForm();
if (rascunho && rascunho.estado) aviso('Rascunho anterior de RC recuperado.');
