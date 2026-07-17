// ===== ESTADO DE LA APLICACIÓN =====
let equipos = JSON.parse(localStorage.getItem('inventarioEquipos')) || [];
let editandoId = null;

// ===== ELEMENTOS DEL DOM =====
const listaEquipos = document.getElementById('listaEquipos');
const mensajeVacio = document.getElementById('mensajeVacio');
const formEquipo = document.getElementById('formEquipo');
const modal = document.getElementById('modal');
const modalTitulo = document.getElementById('modalTitulo');
const btnNuevo = document.getElementById('btnNuevo');
const btnCerrar = document.getElementById('btnCerrar');
const btnCancelar = document.getElementById('btnCancelar');
const modalOverlay = document.getElementById('modalOverlay');
const buscarInput = document.getElementById('buscar');
const filtroCategoria = document.getElementById('filtroCategoria');
const filtroEstado = document.getElementById('filtroEstado');

// Campos del formulario
const equipoId = document.getElementById('equipoId');
const nombre = document.getElementById('nombre');
const categoria = document.getElementById('categoria');
const estado = document.getElementById('estado');
const marca = document.getElementById('marca');
const serie = document.getElementById('serie');
const ubicacion = document.getElementById('ubicacion');
const valor = document.getElementById('valor');
const notas = document.getElementById('notas');

// Stats
const statTotal = document.getElementById('statTotal');
const statDisponibles = document.getElementById('statDisponibles');
const statEnUso = document.getElementById('statEnUso');
const statValor = document.getElementById('statValor');

// ===== GUARDAR EN LOCALSTORAGE =====
function guardarDatos() {
  localStorage.setItem('inventarioEquipos', JSON.stringify(equipos));
}

// ===== GENERAR ID ÚNICO =====
function generarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ===== ABRIR / CERRAR MODAL =====
function abrirModal(editar = false) {
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  modalTitulo.textContent = editar ? 'Editar equipo' : 'Nuevo equipo';
  if (!editar) {
    formEquipo.reset();
    equipoId.value = '';
    editandoId = null;
  }
}

function cerrarModal() {
  modal.classList.add('hidden');
  document.body.style.overflow = '';
  formEquipo.reset();
  editandoId = null;
}

// ===== ACTUALIZAR ESTADÍSTICAS =====
function actualizarStats() {
  const total = equipos.length;
  const disponibles = equipos.filter(e => e.estado === 'Disponible').length;
  const enUso = equipos.filter(e => e.estado === 'En uso' || e.estado === 'Prestado').length;
  const valorTotal = equipos.reduce((sum, e) => sum + (Number(e.valor) || 0), 0);

  statTotal.textContent = total;
  statDisponibles.textContent = disponibles;
  statEnUso.textContent = enUso;
  statValor.textContent = '$' + valorTotal.toLocaleString('es-CO');
}

// ===== RENDERIZAR EQUIPOS =====
function renderizarEquipos() {
  const textoBusqueda = buscarInput.value.toLowerCase().trim();
  const catFiltro = filtroCategoria.value;
  const estFiltro = filtroEstado.value;

  let filtrados = equipos.filter(eq => {
    const coincideBusqueda =
      eq.nombre.toLowerCase().includes(textoBusqueda) ||
      (eq.marca || '').toLowerCase().includes(textoBusqueda) ||
      (eq.serie || '').toLowerCase().includes(textoBusqueda);

    const coincideCategoria = !catFiltro || eq.categoria === catFiltro;
    const coincideEstado = !estFiltro || eq.estado === estFiltro;

    return coincideBusqueda && coincideCategoria && coincideEstado;
  });

  listaEquipos.innerHTML = '';

  if (filtrados.length === 0) {
    mensajeVacio.classList.remove('hidden');
    if (equipos.length > 0) {
      mensajeVacio.innerHTML = `
        <p>No se encontraron equipos con esos filtros.</p>
        <p>Prueba cambiando la búsqueda o los filtros.</p>
      `;
    } else {
      mensajeVacio.innerHTML = `
        <p>No hay equipos todavía.</p>
        <p>Haz clic en <strong>+ Nuevo equipo</strong> para agregar el primero.</p>
      `;
    }
  } else {
    mensajeVacio.classList.add('hidden');

    filtrados.forEach(eq => {
      const card = document.createElement('div');
      card.className = 'equipo-card';
      card.innerHTML = `
        <div class="equipo-header">
          <div class="equipo-nombre">${escaparHTML(eq.nombre)}</div>
          <div class="equipo-meta">
            <span class="badge badge-categoria">${escaparHTML(eq.categoria)}</span>
            <span class="badge badge-${eq.estado.replace(/\s/g, '\\ ')}">${escaparHTML(eq.estado)}</span>
          </div>
        </div>
        <div class="equipo-info">
          ${eq.marca ? `<span><strong>Marca:</strong> ${escaparHTML(eq.marca)}</span>` : ''}
          ${eq.serie ? `<span><strong>Serie:</strong> ${escaparHTML(eq.serie)}</span>` : ''}
          ${eq.ubicacion ? `<span><strong>Ubicación:</strong> ${escaparHTML(eq.ubicacion)}</span>` : ''}
          ${eq.valor ? `<span><strong>Valor:</strong> $${Number(eq.valor).toLocaleString('es-CO')}</span>` : ''}
        </div>
        ${eq.notas ? `<div class="equipo-notas">${escaparHTML(eq.notas)}</div>` : ''}
        <div class="equipo-actions">
          <button class="btn-icon" data-action="editar" data-id="${eq.id}">Editar</button>
          <button class="btn-icon danger" data-action="eliminar" data-id="${eq.id}">Eliminar</button>
        </div>
      `;
      listaEquipos.appendChild(card);
    });
  }

  actualizarStats();
}

// ===== ESCAPAR HTML (seguridad básica) =====
function escaparHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

// ===== GUARDAR EQUIPO (AGREGAR O EDITAR) =====
formEquipo.addEventListener('submit', (e) => {
  e.preventDefault();

  const datos = {
    id: editandoId || generarId(),
    nombre: nombre.value.trim(),
    categoria: categoria.value,
    estado: estado.value,
    marca: marca.value.trim(),
    serie: serie.value.trim(),
    ubicacion: ubicacion.value.trim(),
    valor: Number(valor.value) || 0,
    notas: notas.value.trim()
  };

  if (editandoId) {
    const index = equipos.findIndex(eq => eq.id === editandoId);
    if (index !== -1) {
      equipos[index] = datos;
    }
  } else {
    equipos.push(datos);
  }

  guardarDatos();
  renderizarEquipos();
  cerrarModal();
});

// ===== EDITAR EQUIPO =====
function editarEquipo(id) {
  const eq = equipos.find(e => e.id === id);
  if (!eq) return;

  editandoId = eq.id;
  equipoId.value = eq.id;
  nombre.value = eq.nombre;
  categoria.value = eq.categoria;
  estado.value = eq.estado;
  marca.value = eq.marca || '';
  serie.value = eq.serie || '';
  ubicacion.value = eq.ubicacion || '';
  valor.value = eq.valor || '';
  notas.value = eq.notas || '';

  abrirModal(true);
}

// ===== ELIMINAR EQUIPO =====
function eliminarEquipo(id) {
  if (!confirm('¿Seguro que quieres eliminar este equipo?')) return;
  equipos = equipos.filter(eq => eq.id !== id);
  guardarDatos();
  renderizarEquipos();
}

// ===== EVENTOS DE BOTONES EN LAS CARDS =====
listaEquipos.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;

  const id = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === 'editar') {
    editarEquipo(id);
  } else if (action === 'eliminar') {
    eliminarEquipo(id);
  }
});

// ===== EVENTOS DEL MODAL =====
btnNuevo.addEventListener('click', () => abrirModal(false));
btnCerrar.addEventListener('click', cerrarModal);
btnCancelar.addEventListener('click', cerrarModal);
modalOverlay.addEventListener('click', cerrarModal);

// Cerrar con tecla Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
    cerrarModal();
  }
});

// ===== BÚSQUEDA Y FILTROS EN TIEMPO REAL =====
buscarInput.addEventListener('input', renderizarEquipos);
filtroCategoria.addEventListener('change', renderizarEquipos);
filtroEstado.addEventListener('change', renderizarEquipos);

// ===== INICIAR APP =====
renderizarEquipos();