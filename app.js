const API_URL = 'https://script.google.com/macros/s/AKfycbwWkzs-3KOod6iGq8TTjFVZkhiYdfafWFDiD4JktJSapCC9fpyP4bNk3jB4-SRjfKs/exec';
const FALLBACK_FOTO = 'assets/logo-samuraikan.png';

const viewHome = document.getElementById('view-home');
const viewLista = document.getElementById('view-lista');
const listaAlunos = document.getElementById('lista-alunos');
const loadingLista = document.getElementById('loading-lista');
const filtroFaixa = document.getElementById('filtro-faixa');

const headerTitulo = document.getElementById('header-titulo');
const headerSub = document.getElementById('header-sub');
const btnHeaderVoltar = document.getElementById('btn-header-voltar');

const navInicio = document.getElementById('nav-inicio');
const navSegQua = document.getElementById('nav-seg-qua');
const navTerQui = document.getElementById('nav-ter-qui');

const modalEl = document.getElementById('modalAluno');
const modal = modalEl ? new bootstrap.Modal(modalEl) : null;
const etapaCodigo = document.getElementById('etapa-codigo');
const etapaBoletim = document.getElementById('etapa-boletim');
const formCodigo = document.getElementById('form-codigo');
const inputCodigo = document.getElementById('input-codigo');
const btnValidar = document.getElementById('btn-validar');
const erroCodigo = document.getElementById('erro-codigo');

let alunoSelecionado = null;
let alunosTurmaAtual = [];

function normalizarFaixa(faixa) {
  return String(faixa || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function classeFaixa(faixa) {
  const slug = normalizarFaixa(faixa).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug ? `faixa-${slug}` : 'faixa-branca';
}

function escaparHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto ?? '';
  return div.innerHTML;
}

function sanitizarFotoUrl(url) {
  const valor = String(url || '').trim();
  if (!valor) return FALLBACK_FOTO;
  if (/^(https?:\/\/|\.{0,2}\/|assets\/)/i.test(valor)) {
    return valor;
  }
  return FALLBACK_FOTO;
}

async function fetchJsonApi(url) {
  const res = await fetch(url, { cache: 'no-store' });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Resposta inválida do Apps Script (verifique se o acesso está como "Qualquer pessoa").');
  }
}

function setNavAtiva(chave) {
  if (navInicio) navInicio.classList.toggle('active', chave === 'home');
  if (navSegQua) navSegQua.classList.toggle('active', chave === 'Seg/Qua');
  if (navTerQui) navTerQui.classList.toggle('active', chave === 'Ter/Qui');
}

function mostrarHome() {
  if (!viewHome || !viewLista) return;
  viewLista.classList.add('d-none');
  viewHome.classList.remove('d-none');
  if (btnHeaderVoltar) btnHeaderVoltar.classList.add('d-none');
  if (headerTitulo) headerTitulo.textContent = 'Judô Samuraikan';
  if (headerSub) headerSub.textContent = 'Desde de 1971 • Juazeiro - BA';
  setNavAtiva('home');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('.btn-turma').forEach((btn) => {
  btn.addEventListener('click', () => {
    const turma = btn.dataset.turma;
    if (!turma) return;
    const rotulo = turma === 'Seg/Qua' ? 'Segunda e Quarta' : 'Terça e Quinta';
    carregarTurma(turma, rotulo);
  });
});

if (viewHome && viewLista) {
  [navSegQua, navTerQui].forEach((navBtn) => {
    if (!navBtn) return;
    navBtn.addEventListener('click', () => {
      const turma = navBtn.dataset.turma;
      if (!turma) return;
      const rotulo = turma === 'Seg/Qua' ? 'Segunda e Quarta' : 'Terça e Quinta';
      carregarTurma(turma, rotulo);
    });
  });

  if (navInicio) navInicio.addEventListener('click', mostrarHome);
  if (btnHeaderVoltar) btnHeaderVoltar.addEventListener('click', mostrarHome);
}

if (filtroFaixa) {
  filtroFaixa.addEventListener('change', renderizarAlunos);
}

if (modalEl) {
  modalEl.addEventListener('hidden.bs.modal', () => {
    alunoSelecionado = null;
    if (inputCodigo) inputCodigo.value = '';
    if (erroCodigo) erroCodigo.classList.add('d-none');
    if (etapaCodigo) etapaCodigo.classList.remove('d-none');
    if (etapaBoletim) etapaBoletim.classList.add('d-none');
  });
}

function renderizarAlunos() {
  if (!listaAlunos) return;
  const faixaFiltro = filtroFaixa ? normalizarFaixa(filtroFaixa.value) : '';
  const filtrados = faixaFiltro
    ? alunosTurmaAtual.filter((a) => normalizarFaixa(a.faixaAtual) === faixaFiltro)
    : alunosTurmaAtual;

  if (!filtrados.length) {
    listaAlunos.innerHTML =
      '<div class="col-12"><div class="alert alert-secondary rounded-4">Nenhum aluno encontrado para esse filtro.</div></div>';
    return;
  }

  listaAlunos.innerHTML = filtrados
    .map((a) => {
      const foto = sanitizarFotoUrl(a.fotoUrl);
      const faixa = a.faixaAtual || 'Branca';
      return `
        <div class="col-12 col-md-6 col-lg-4">
          <div class="card sam-card h-100">
            <div class="card-body p-3 d-flex align-items-center justify-content-between gap-3">
              <div class="d-flex align-items-center gap-3 min-w-0">
                <img src="${escaparHtml(foto)}" alt="${escaparHtml(a.nome)}" class="foto-aluno flex-shrink-0" onerror="this.onerror=null;this.src='${FALLBACK_FOTO}'">
                <div class="text-truncate">
                  <div class="fw-bold text-truncate">${escaparHtml(a.nome)}</div>
                  <span class="badge ${classeFaixa(faixa)}">${escaparHtml(faixa)}</span>
                </div>
              </div>
              <button
                type="button"
                class="btn btn-sm btn-sam-bordo flex-shrink-0 px-3 py-2 fw-semibold btn-saiba-mais"
                data-id="${escaparHtml(a.id)}"
                data-nome="${escaparHtml(a.nome)}">
                SAIBA MAIS
              </button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

if (listaAlunos) {
  listaAlunos.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-saiba-mais');
    if (!btn) return;
    abrirModal(btn.dataset.id, btn.dataset.nome);
  });
}

async function carregarTurma(turma, rotulo) {
  if (!listaAlunos) return;

  if (viewHome && viewLista) {
    viewHome.classList.add('d-none');
    viewLista.classList.remove('d-none');
    if (btnHeaderVoltar) btnHeaderVoltar.classList.remove('d-none');
    if (headerTitulo) headerTitulo.textContent = rotulo;
    if (headerSub) headerSub.textContent = 'Acompanhamento dos Alunos(a)';
    setNavAtiva(turma);
  }

  if (filtroFaixa) filtroFaixa.value = '';
  alunosTurmaAtual = [];
  listaAlunos.innerHTML = '';
  if (loadingLista) loadingLista.classList.remove('d-none');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (!API_URL || API_URL.includes('COLE_AQUI_A_URL_DO_SEU_APPS_SCRIPT')) {
    if (loadingLista) loadingLista.classList.add('d-none');
    listaAlunos.innerHTML =
      '<div class="col-12"><div class="alert alert-warning rounded-4">Configure a URL do Google Apps Script em <code>js/app.js</code>.</div></div>';
    return;
  }

  try {
    const data = await fetchJsonApi(`${API_URL}?action=list&turma=${encodeURIComponent(turma)}`);
    if (loadingLista) loadingLista.classList.add('d-none');

    if (!data.ok) {
      listaAlunos.innerHTML = `<div class="col-12"><div class="alert alert-danger rounded-4">${escaparHtml(data.message || 'Erro ao carregar a turma.')}</div></div>`;
      return;
    }

    if (!Array.isArray(data.alunos) || !data.alunos.length) {
      listaAlunos.innerHTML =
        '<div class="col-12"><div class="alert alert-secondary rounded-4">Nenhum aluno encontrado nesta turma.</div></div>';
      return;
    }

    alunosTurmaAtual = data.alunos;
    renderizarAlunos();
  } catch (err) {
    if (loadingLista) loadingLista.classList.add('d-none');
    const msg = err && err.message ? err.message : 'Erro ao carregar a turma.';
    listaAlunos.innerHTML = `<div class="col-12"><div class="alert alert-danger rounded-4">${escaparHtml(msg)}</div></div>`;
  }
}

window.abrirModal = function (id, nome) {
  if (!modal) return;
  alunoSelecionado = id;
  const modalNome = document.getElementById('modal-nome');
  if (modalNome) modalNome.textContent = nome || 'Aluno(a)';
  if (inputCodigo) inputCodigo.value = '';
  if (erroCodigo) erroCodigo.classList.add('d-none');
  if (etapaCodigo) etapaCodigo.classList.remove('d-none');
  if (etapaBoletim) etapaBoletim.classList.add('d-none');
  modal.show();
};

if (formCodigo) {
  formCodigo.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (erroCodigo) erroCodigo.classList.add('d-none');
    const codigo = inputCodigo ? inputCodigo.value.trim() : '';
    if (!codigo || !alunoSelecionado) return;

    if (btnValidar) {
      btnValidar.disabled = true;
      btnValidar.textContent = 'Validando...';
    }

    try {
      const url = `${API_URL}?action=detalhes&id=${encodeURIComponent(alunoSelecionado)}&codigo=${encodeURIComponent(codigo)}`;
      const data = await fetchJsonApi(url);

      if (!data.ok || !data.detalhes) {
        if (erroCodigo) {
          erroCodigo.textContent = data.message || 'Código inválido.';
          erroCodigo.classList.remove('d-none');
        }
        return;
      }

      const d = data.detalhes;
      const detFoto = document.getElementById('det-foto');
      if (detFoto) {
        detFoto.style.display = '';
        detFoto.src = sanitizarFotoUrl(d.fotoUrl);
        detFoto.onerror = () => {
          detFoto.onerror = null;
          detFoto.src = FALLBACK_FOTO;
        };
      }

      const detNome = document.getElementById('det-nome');
      if (detNome) detNome.textContent = d.nome || '';

      const idadeBruta = d.idade !== undefined && d.idade !== null ? String(d.idade).trim() : '';
      const idadeTexto = idadeBruta && idadeBruta.toLowerCase() !== 'não informada'
        ? (/anos$/i.test(idadeBruta) ? idadeBruta : `${idadeBruta} anos`)
        : 'Não informada';
      const detIdade = document.getElementById('det-idade');
      if (detIdade) detIdade.textContent = idadeTexto;

      const badge = document.getElementById('det-faixa');
      if (badge) {
        const faixaAtual = d.faixaAtual || 'Branca';
        badge.className = `badge ${classeFaixa(faixaAtual)} mt-1`;
        badge.textContent = faixaAtual;
      }

      const detProxima = document.getElementById('det-proxima');
      const detDesempenho = document.getElementById('det-desempenho');
      const detComportamento = document.getElementById('det-comportamento');
      const detObs = document.getElementById('det-obs');

      if (detProxima) detProxima.textContent = d.proximaGraduacao || 'A definir';
      if (detDesempenho) detDesempenho.textContent = d.desempenho || 'Não informado';
      if (detComportamento) detComportamento.textContent = d.comportamento || 'Não informado';
      if (detObs) detObs.textContent = d.observacaoSensei || 'Sem observações no momento.';

      if (etapaCodigo) etapaCodigo.classList.add('d-none');
      if (etapaBoletim) etapaBoletim.classList.remove('d-none');
    } catch (err) {
      if (erroCodigo) {
        erroCodigo.textContent = err && err.message ? err.message : 'Erro ao validar o código.';
        erroCodigo.classList.remove('d-none');
      }
    } finally {
      if (btnValidar) {
        btnValidar.disabled = false;
        btnValidar.textContent = 'Consultar boletim';
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const turmaPagina = document.body.dataset.turma;
  const rotuloPagina = document.body.dataset.rotulo;
  if (turmaPagina && listaAlunos) {
    carregarTurma(turmaPagina, rotuloPagina || turmaPagina);
  }
});