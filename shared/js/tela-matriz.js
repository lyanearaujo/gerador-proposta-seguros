'use strict';

const TIPO_FIXO = window.PRODUTO_FIXO || 'patrimonial';
const LS_RASCUNHO_PROD = 'neu_proposta_rascunho_' + TIPO_FIXO + '_v1';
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
  const base = estadoPadrao(TIPO_FIXO);
  if (!obj) return base;
  const e = Object.assign(base, obj);
  e.tipo = TIPO_FIXO;

  const padrao = conteudoPadrao(TIPO_FIXO);
  const salvo = (obj.conteudo || {})[TIPO_FIXO] || {};
  e.conteudo[TIPO_FIXO] = Object.assign({}, padrao, salvo);

  if (padrao.coberturasSelecionadas && !Array.isArray(e.conteudo[TIPO_FIXO].coberturasSelecionadas)) {
    e.conteudo[TIPO_FIXO].coberturasSelecionadas = padrao.coberturasSelecionadas.slice();
  }
  if (padrao.coberturasCustom && (!e.conteudo[TIPO_FIXO].coberturasCustom || typeof e.conteudo[TIPO_FIXO].coberturasCustom !== 'object')) {
    e.conteudo[TIPO_FIXO].coberturasCustom = Object.assign({}, padrao.coberturasCustom);
  }
  if (padrao.valoresCoberturas && (!e.conteudo[TIPO_FIXO].valoresCoberturas || typeof e.conteudo[TIPO_FIXO].valoresCoberturas !== 'object')) {
    e.conteudo[TIPO_FIXO].valoresCoberturas = {};
  }
  if (padrao.resumoValores) {
    e.conteudo[TIPO_FIXO].resumoValores = Object.assign({ liquido: [], total: [], pagamento: [] }, salvo.resumoValores || {});
  }
  if (!Array.isArray(e.conteudo[TIPO_FIXO].requisitos)) {
    e.conteudo[TIPO_FIXO].requisitos = (padrao.requisitos || []).map(function (x) { return Object.assign({}, x); });
  }
  if (padrao.comparativoConcorrente) {
    const ccPadrao = padrao.comparativoConcorrente;
    const ccSalvo = (salvo.comparativoConcorrente && typeof salvo.comparativoConcorrente === 'object') ? salvo.comparativoConcorrente : {};
    e.conteudo[TIPO_FIXO].comparativoConcorrente = Object.assign({}, ccPadrao, ccSalvo);
    if (!Array.isArray(e.conteudo[TIPO_FIXO].comparativoConcorrente.linhas)) {
      e.conteudo[TIPO_FIXO].comparativoConcorrente.linhas = (ccPadrao.linhas || []).map(function (x) { return Object.assign({}, x); });
    }
  }

  ['cliente', 'cnpj', 'endereco'].forEach(function (k) { e[k] = String(e[k] || ''); });
  return e;
}

let rascunho = lerLS(LS_RASCUNHO_PROD);
let estado = normalizarEstado(rascunho && rascunho.estado);
const conteudo = function () { return estado.conteudo[TIPO_FIXO]; };
const produto = function () { return obterProduto(TIPO_FIXO); };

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
  doc.body.setAttribute('data-tipo', TIPO_FIXO);
  doc.body.setAttribute('data-capa', estado.capa ? 'sim' : 'nao');
  doc.body.setAttribute('data-perfil', estado.perfilPatrimonial || 'generico');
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
  tSalvar = setTimeout(function () { gravarLS(LS_RASCUNHO_PROD, { estado: estado }); }, 500);
}

frame.addEventListener('load', function () {
  if (!frame.contentDocument.querySelector('link')) return;
  framePronto = true;
  atualizarPreview();
});
frame.srcdoc = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><link rel="stylesheet" href="shared/css/proposta.css?v=' + (window.VERSAO_APP || Date.now()) + '"></head><body></body></html>';
window.addEventListener('resize', ajustarPreview);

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

/* ---------- editor de coberturas (caixinhas por grupo) ---------- */
function editorCoberturas(prod) {
  const cont = $('#lista-coberturas');
  cont.innerHTML = '';
  if (!prod.gruposCoberturas) return;

  const d = conteudo();
  if (!Array.isArray(d.coberturasSelecionadas)) d.coberturasSelecionadas = [];
  if (!d.coberturasCustom) d.coberturasCustom = {};

  prod.gruposCoberturas.forEach(function (g) {
    const box = h('div', { class: 'grupo-check' });
    box.append(h('div', { class: 'grupo-titulo', text: g.grupo }));

    g.itens.forEach(function (it) {
      const marcado = d.coberturasSelecionadas.indexOf(it.id) >= 0;
      const chk = h('input', { type: 'checkbox' });
      chk.checked = marcado;

      let campoCustom = null;
      if (it.customizavel) {
        campoCustom = h('textarea', {
          rows: 2,
          placeholder: it.placeholder || 'Descreva a cobertura...',
          class: 'campo-cob-custom'
        });
        campoCustom.value = d.coberturasCustom[it.id] || '';
        campoCustom.hidden = !marcado;
        campoCustom.addEventListener('input', function () {
          d.coberturasCustom[it.id] = campoCustom.value;
          mudou();
        });
      }

      chk.addEventListener('change', function () {
        const idx = d.coberturasSelecionadas.indexOf(it.id);
        if (chk.checked && idx < 0) d.coberturasSelecionadas.push(it.id);
        if (!chk.checked && idx >= 0) d.coberturasSelecionadas.splice(idx, 1);
        if (campoCustom) campoCustom.hidden = !chk.checked;
        editorTabelaMatriz(prod);
        mudou();
      });

      const lbl = h('label', { class: 'check cob-item' }, [chk, h('span', { text: it.nome })]);
      box.append(lbl);
      if (campoCustom) box.append(campoCustom);
    });

    cont.append(box);
  });
}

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

/* ---------- editor da tabela matricial ---------- */
function editorTabelaMatriz(prod) {
  const d = conteudo();
  const cont = $('#editor-tabela');
  cont.innerHTML = '';
  const rebuild = function () { editorTabelaMatriz(prod); mudou(); };

  if (!d.valoresCoberturas) d.valoresCoberturas = {};
  if (!d.resumoValores) d.resumoValores = { liquido: [], total: [], pagamento: [] };

  const ativas = prod.obterCoberturasAtivas(d);
  const tab = h('table', { class: 'tab-ed tab-matriz-ed' });

  const cab1 = h('tr');
  const nenhuma = h('input', { type: 'radio', name: 'destaque-col' });
  nenhuma.checked = d.destaqueCol < 0 || d.destaqueCol >= d.colunas.length;
  nenhuma.addEventListener('change', function () { d.destaqueCol = -1; mudou(); });
  cab1.append(h('th', { rowspan: 2 }, [h('label', { class: 'recom' }, [nenhuma, ' Sem destaque'])]));

  d.colunas.forEach(function (nome, i) {
    const inp = h('input', { placeholder: 'Nome da seguradora' });
    inp.value = nome;
    inp.addEventListener('input', function () { d.colunas[i] = inp.value; mudou(); });

    const rad = h('input', { type: 'radio', name: 'destaque-col' });
    rad.checked = d.destaqueCol === i;
    rad.addEventListener('change', function () { d.destaqueCol = i; mudou(); });

    const rm = h('button', { type: 'button', class: 'x pequeno', title: 'Remover seguradora', text: '×' });
    rm.addEventListener('click', function () {
      if (d.colunas.length <= 1) { aviso('A tabela precisa de pelo menos 1 seguradora.'); return; }
      d.colunas.splice(i, 1);
      Object.keys(d.valoresCoberturas).forEach(function (cid) {
        if (Array.isArray(d.valoresCoberturas[cid])) d.valoresCoberturas[cid].splice(i, 1);
      });
      ['liquido', 'total', 'pagamento'].forEach(function (k) {
        if (Array.isArray(d.resumoValores[k])) d.resumoValores[k].splice(i, 1);
      });
      if (d.destaqueCol === i) d.destaqueCol = -1;
      else if (d.destaqueCol > i) d.destaqueCol -= 1;
      rebuild();
    });

    cab1.append(h('th', { colspan: 2 }, [inp, h('label', { class: 'recom' }, [rad, ' Recomendada']), rm]));
  });

  const addCol = h('button', { type: 'button', class: 'add', text: '+ Seguradora' });
  addCol.addEventListener('click', function () {
    d.colunas.push('Seguradora ' + (d.colunas.length + 1));
    rebuild();
  });
  cab1.append(h('th', { rowspan: 2 }, [addCol]));
  tab.append(cab1);

  const cab2 = h('tr');
  d.colunas.forEach(function () {
    cab2.append(h('th', { class: 'sub-th-ed', text: 'Limite de garantia' }));
    cab2.append(h('th', { class: 'sub-th-ed', text: 'Franquia' }));
  });
  tab.append(cab2);

  if (!ativas.length) {
    const trVazio = h('tr');
    trVazio.append(h('td', { colspan: 1 + (d.colunas.length * 2), class: 'aviso-tab-vazia', text: 'Marque as coberturas acima para preencher os limites e franquias aqui.' }));
    tab.append(trVazio);
  } else {
    ativas.forEach(function (cob) {
      if (!Array.isArray(d.valoresCoberturas[cob.id])) d.valoresCoberturas[cob.id] = [];
      const arr = d.valoresCoberturas[cob.id];
      const tr = h('tr');
      tr.append(h('td', { class: 'nome-cob-ed', text: cob.nome }));

      d.colunas.forEach(function (_, ci) {
        if (!arr[ci]) arr[ci] = { lmg: '', franq: '' };

        const inpLmg = h('input', { placeholder: 'Limite (R$)' });
        inpLmg.value = arr[ci].lmg || '';
        inpLmg.addEventListener('input', function () { arr[ci].lmg = inpLmg.value; mudou(); });
        inpLmg.addEventListener('blur', function () {
          const f = dinheiroSeNumerico(inpLmg.value);
          if (f !== inpLmg.value) { inpLmg.value = f; arr[ci].lmg = f; mudou(); }
        });

        const inpFranq = h('input', { placeholder: 'Franquia' });
        inpFranq.value = arr[ci].franq || '';
        inpFranq.addEventListener('input', function () { arr[ci].franq = inpFranq.value; mudou(); });
        inpFranq.addEventListener('blur', function () {
          const f = dinheiroSeNumerico(inpFranq.value);
          if (f !== inpFranq.value) { inpFranq.value = f; arr[ci].franq = f; mudou(); }
        });

        tr.append(h('td', {}, [inpLmg]));
        tr.append(h('td', {}, [inpFranq]));
      });

      tab.append(tr);
    });
  }

  const linhasFinais = [
    { chave: 'liquido', rotulo: 'Valor Líquido', ph: 'Ex.: 6840,00', formatarMoeda: true },
    { chave: 'total', rotulo: 'Valor Total (Bruto)', ph: 'Ex.: 7344,79', formatarMoeda: true, destaque: true },
    { chave: 'pagamento', rotulo: 'Forma de Pagamento', ph: 'Ex.: 6x sem juros - Débito em conta', formatarMoeda: false }
  ];

  linhasFinais.forEach(function (lf) {
    if (!Array.isArray(d.resumoValores[lf.chave])) d.resumoValores[lf.chave] = [];
    const arr = d.resumoValores[lf.chave];
    const tr = h('tr', { class: lf.destaque ? 'tr-total-ed' : 'tr-resumo-ed' });
    tr.append(h('td', { class: 'nome-cob-ed', text: lf.rotulo }));

    d.colunas.forEach(function (_, ci) {
      const inp = h('input', { placeholder: lf.ph });
      inp.value = arr[ci] || '';
      inp.addEventListener('input', function () { arr[ci] = inp.value; mudou(); });
      if (lf.formatarMoeda) {
        inp.addEventListener('blur', function () {
          const f = dinheiroSeNumerico(inp.value);
          if (f !== inp.value) { inp.value = f; arr[ci] = f; mudou(); }
        });
      }
      tr.append(h('td', { colspan: 2 }, [inp]));
    });

    tab.append(tr);
  });

  cont.append(h('div', { class: 'rolagem' }, [tab]));
}

/* ---------- editor do comparativo com concorrente (Condomínio) ---------- */
function editorConcorrente(prod) {
  const sec = $('#secao-concorrente');
  if (!sec) return;
  const d = conteudo();
  if (!prod.suportaComparativoConcorrente || !d.comparativoConcorrente) {
    sec.hidden = true;
    return;
  }
  sec.hidden = false;
  const cc = d.comparativoConcorrente;
  const chk = $('#chk-concorrente');
  const box = $('#box-concorrente');
  chk.checked = !!cc.ativo;
  box.hidden = !cc.ativo;

  chk.onchange = function () {
    cc.ativo = chk.checked;
    box.hidden = !cc.ativo;
    mudou();
  };

  if (!Array.isArray(cc.linhas)) cc.linhas = [];
  editorLista($('#lista-concorrente'), cc.linhas, [
    { k: 'item', rot: 'Cobertura / Condição', ph: 'Ex.: Danos Elétricos' },
    { k: 'concorrente', rot: 'Concorrente', ph: 'Ex.: R$ 60.000,00' },
    { k: 'nossa', rot: 'Nossa Proposta', ph: 'Ex.: R$ 120.000,00' }
  ], function () { return { item: '', concorrente: '', nossa: '' }; }, 'Adicionar item comparado');
}

/* ---------- sincroniza o formulário ---------- */
function sincronizarForm() {
  const prod = produto();
  const d = conteudo();
  $('#capa').checked = estado.capa;

  $$('[data-path]').forEach(function (inp) {
    const r = resolver(inp.dataset.path);
    inp.value = r.obj[r.chave] || '';
  });

  const dicaCards = $('#dica-cards');
  if (dicaCards) dicaCards.textContent = prod.dicaCards || '';

  editorCoberturas(prod);
  editorConcorrente(prod);

  editorLista($('#lista-destaques'), d.destaques,
    [{ k: 't', rot: 'Título em negrito', ph: 'Ex.: Foco Estrutural:' }, { k: 'x', rot: 'Texto', longo: true }],
    function () { return { t: '', x: '' }; }, 'Adicionar destaque');

  editorLista($('#lista-cards'), d.cards,
    [{ k: 'r', rot: 'Título do quadro', ph: 'Ex.: Vigência da apólice' }, { k: 'v', rot: 'Informação principal', ph: 'Ex.: 12 meses' }, { k: 'd', rot: 'Detalhe (opcional)', ph: '' }],
    function () { return { r: '', v: '', d: '' }; }, 'Adicionar quadro');

  editorLista($('#lista-analise'), d.analise,
    [{ k: 't', rot: 'Título em negrito (opcional)', ph: '' }, { k: 'x', rot: 'Texto', longo: true }],
    function () { return { t: '', x: '' }; }, 'Adicionar ponto da análise');

  editorTabelaMatriz(prod);

  editorLista($('#lista-riscos'), d.riscos,
    [{ k: 't', rot: 'Título em negrito', ph: 'Ex.: Extintores de Incêndio:' }, { k: 'x', rot: 'Texto', longo: true }],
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
  if (!confirm('Começar uma proposta nova? O que está na tela será apagado.')) return;
  estado = estadoPadrao(TIPO_FIXO);
  sincronizarForm();
  mudou();
  aviso('Proposta nova pronta para preencher.');
});

$('#btnExemplo').addEventListener('click', function () {
  if (!confirm('Carregar a proposta de exemplo?')) return;
  estado.conteudo[TIPO_FIXO] = conteudoPadrao(TIPO_FIXO);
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

/* ---------- seletor de ramo/atividade (Patrimonial) ---------- */
function montarSeletorPerfil() {
  const sel = $('#select-perfil-patrimonial');
  const btn = $('#btnAplicarPerfilPatrimonial');
  const perfis = window.PERFIS_PATRIMONIAL;
  if (!sel || !btn || !perfis) return;

  sel.innerHTML = '';
  Object.keys(perfis).forEach(function (k) {
    const opt = h('option', { value: k, text: perfis[k].rotulo });
    if (estado.perfilPatrimonial === k) opt.selected = true;
    sel.append(opt);
  });

  sel.addEventListener('change', function () {
    estado.perfilPatrimonial = sel.value;
    mudou();
  });

  btn.addEventListener('click', function () {
    const perfil = perfis[sel.value];
    if (!perfil) return;
    if (!confirm('Aplicar os textos e coberturas sugeridas para "' + perfil.rotulo + '"?')) return;
    const d = conteudo();
    d.tipoTexto = perfil.tipoTexto;
    d.intro = perfil.intro;
    d.destaques = perfil.destaques.map(function (x) { return Object.assign({}, x); });
    d.riscos = perfil.riscos.map(function (x) { return Object.assign({}, x); });
    if (Array.isArray(perfil.coberturasSugeridas)) {
      d.coberturasSelecionadas = perfil.coberturasSugeridas.slice();
    }
    if (perfil.enquadramento && Array.isArray(d.cards) && d.cards[0]) {
      d.cards[0].v = perfil.enquadramento;
    }
    sincronizarForm();
    mudou();
    aviso('Perfil "' + perfil.rotulo + '" aplicado.');
  });
}

/* ---------- início ---------- */
montarSeletorPerfil();
sincronizarForm();
if (rascunho && rascunho.estado) aviso('Rascunho anterior recuperado.');