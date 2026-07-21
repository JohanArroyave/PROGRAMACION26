// ===== ESTADO =====
let equipos = JSON.parse(localStorage.getItem('inventarioEquipos')) || [];
let editandoId = null;
let fotoActualBase64 = null;

// Migrar equipos viejos (sin cantidad / historial / foto)
equipos = equipos.map(eq => ({
  cantidad: 1,
  foto: null,
  historial: [],
  prestamoActual: null,
  ...eq
}));

// ===== DOM =====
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
const btnExportar = document.getElementById('btnExportar');
const btnTema = document.getElementById('btnTema');

// Formulario equipo
const equipoId = document.getElementById('equipoId');
const nombre = document.getElementById('nombre');
const categoria = document.getElementById('categoria');
const estado = document.getElementById('estado');
const marca = document.getElementById('marca');
const serie = document.getElementById('serie');
const ubicacion = document.getElementById('ubicacion');
const cantidad = document.getElementById('cantidad');
const valor = document.getElementById('valor');
const notas = document.getElementById('notas');
const fotoInput = document.getElementById('fotoInput');
const fotoPreview = document.getElementById('fotoPreview');
const fotoPlaceholder = document.getElementById('fotoPlaceholder');
const btnQuitarFoto = document.getElementById('btnQuitarFoto');

// Stats
const statTotal = document.getElementById('statTotal');
const statDisponibles = document.getElementById('statDisponibles');
const statEnUso = document.getElementById('statEnUso');
const statValor = document.getElementById('statValor');

// Modal préstamo
const modalPrestamo = document.getElementById('modalPrestamo');
const modalPrestamoOverlay = document.getElementById('modalPrestamoOverlay');
const formPrestamo = document.getElementById('formPrestamo');
const prestamoEquipoId = document.getElementById('prestamoEquipoId');
const prestamoEquipoNombre = document.getElementById('prestamoEquipoNombre');
const prestadoA = document.getElementById('prestadoA');
const fechaDevolucion = document.getElementById('fechaDevolucion');
const notaPrestamo = document.getElementById('notaPrestamo');
const btnCerrarPrestamo = document.getElementById('btnCerrarPrestamo');
const btnCancelarPrestamo = document.getElementById('btnCancelarPrestamo');

// Modal historial
const modalHistorial = document.getElementById('modalHistorial');
const modalHistorialOverlay = document.getElementById('modalHistorialOverlay');
const historialTitulo = document.getElementById('historialTitulo');
const historialLista = document.getElementById('historialLista');
const btnCerrarHistorial = document.getElementById('btnCerrarHistorial');
const btnCerrarHistorial2 = document.getElementById('btnCerrarHistorial2');

// ===== UTILIDADES =====
function guardarDatos() {
  localStorage.setItem('inventarioEquipos', JSON.stringify(equipos));
}

function generarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function escaparHTML(texto) {
  if (!texto) return '';
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

function formatearFecha(fechaISO) {
  if (!fechaISO) return '—';
  const d = new Date(fechaISO);
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ===== TEMA CLARO / OSCURO =====
function aplicarTema() {
  const tema = localStorage.getItem('temaInventario') || 'oscuro';
  if (tema === 'claro') {
    document.body.classList.add('tema-claro');
    btnTema.textContent = '☀️';
  } else {
    document.body.classList.remove('tema-claro');
    btnTema.textContent = '🌙';
  }
}

btnTema.addEventListener('click', () => {
  const esClaro = document.body.classList.contains('tema-claro');
  localStorage.setItem('temaInventario', esClaro ? 'oscuro' : 'claro');
  aplicarTema();
});

// ===== FOTO (base64) =====
fotoInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  if (file.size > 800 * 1024) {
    alert('La imagen es muy grande. Usa una de menos de 800 KB.');
    fotoInput.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = (ev) => {
    // Redimensionar para no saturar localStorage
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const max = 400;
      let w = img.width;
      let h = img.height;
      if (w > max || h > max) {
        if (w > h) {
          h = Math.round(h * max / w);
          w = max;
        } else {
          w = Math.round(w * max / h);
          h = max;
        }
      }
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      fotoActualBase64 = canvas.toDataURL('image/jpeg', 0.7);
      fotoPreview.src = fotoActualBase64;
      fotoPreview.classList.remove('hidden');
      fotoPlaceholder.classList.add('hidden');
      btnQuitarFoto.classList.remove('hidden');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

btnQuitarFoto.addEventListener('click', () => {
  fotoActualBase64 = null;
  fotoPreview.src = '';
  fotoPreview.classList.add('hidden');
  fotoPlaceholder.classList.remove('hidden');
  btnQuitarFoto.classList.add('hidden');
  fotoInput.value = '';
});

function mostrarFotoEnForm(base64) {
  if (base64) {
    fotoActualBase64 = base64;
    fotoPreview.src = base64;
    fotoPreview.classList.remove('hidden');
    fotoPlaceholder.classList.add('hidden');
    btnQuitarFoto.classList.remove('hidden');
  } else {
    fotoActualBase64 = null;
    fotoPreview.src = '';
    fotoPreview.classList.add('hidden');
    fotoPlaceholder.classList.remove('hidden');
    btnQuitarFoto.classList.add('hidden');
  }
  fotoInput.value = '';
}

// ===== MODAL EQUIPO =====
function abrirModal(editar = false) {
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  modalTitulo.textContent = editar ? 'Editar equipo' : 'Nuevo equipo';
  if (!editar) {
    formEquipo.reset();
    equipoId.value = '';
    editandoId = null;
    cantidad.value = 1;
    mostrarFotoEnForm(null);
  }
}

function cerrarModal() {
  modal.classList.add('hidden');
  document.body.style.overflow = '';
  formEquipo.reset();
  editandoId = null;
  mostrarFotoEnForm(null);
}

// ===== MODAL PRÉSTAMO =====
function abrirModalPrestamo(id) {
  const eq = equipos.find(e => e.id === id);
  if (!eq) return;
  prestamoEquipoId.value = id;
  prestamoEquipoNombre.textContent = eq.nombre;
  formPrestamo.reset();
  prestamoEquipoId.value = id;
  modalPrestamo.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function cerrarModalPrestamo() {
  modalPrestamo.classList.add('hidden');
  document.body.style.overflow = '';
  formPrestamo.reset();
}

// ===== MODAL HISTORIAL =====
function abrirHistorial(id) {
  const eq = equipos.find(e => e.id === id);
  if (!eq) return;

  historialTitulo.textContent = `Historial — ${eq.nombre}`;
  const historial = eq.historial || [];

  if (historial.length === 0) {
    historialLista.innerHTML = '<div class="historial-vacio">Sin préstamos registrados aún.</div>';
  } else {
    // Más recientes primero
    const ordenado = [...historial].reverse();
    historialLista.innerHTML = ordenado.map(h => `
      <div class="historial-item">
        <div class="hi-persona">${escaparHTML(h.persona)}</div>
        <div class="hi-fechas">
          Prestado: ${formatearFecha(h.fechaPrestamo)}
          · Devuelto: ${h.fechaDevolucionReal ? formatearFecha(h.fechaDevolucionReal) : 'Aún prestado'}
          ${h.fechaEstimada ? ` · Estimado: ${formatearFecha(h.fechaEstimada)}` : ''}
        </div>
        ${h.nota ? `<div class="hi-nota">${escaparHTML(h.nota)}</div>` : ''}
      </div>
    `).join('');
  }

  modalHistorial.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function cerrarHistorial() {
  modalHistorial.classList.add('hidden');
  document.body.style.overflow = '';
}

// ===== STATS =====
function actualizarStats() {
  const totalItems = equipos.reduce((s, e) => s + (Number(e.cantidad) || 1), 0);
  const disponibles = equipos
    .filter(e => e.estado === 'Disponible')
    .reduce((s, e) => s + (Number(e.cantidad) || 1), 0);
  const enUso = equipos
    .filter(e => e.estado === 'En uso' || e.estado === 'Prestado')
    .reduce((s, e) => s + (Number(e.cantidad) || 1), 0);
  const valorTotal = equipos.reduce((s, e) => {
    return s + (Number(e.valor) || 0) * (Number(e.cantidad) || 1);
  }, 0);

  statTotal.textContent = totalItems;
  statDisponibles.textContent = disponibles;
  statEnUso.textContent = enUso;
  statValor.textContent = '$' + valorTotal.toLocaleString('es-CO');
}

// ===== RENDER =====
function renderizarEquipos() {
  const textoBusqueda = buscarInput.value.toLowerCase().trim();
  const catFiltro = filtroCategoria.value;
  const estFiltro = filtroEstado.value;

  const filtrados = equipos.filter(eq => {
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
    mensajeVacio.innerHTML = equipos.length > 0
      ? `<p>No se encontraron equipos con esos filtros.</p><p>Prueba cambiando la búsqueda o los filtros.</p>`
      : `<p>No hay equipos todavía.</p><p>Haz clic en <strong>+ Nuevo equipo</strong> para agregar el primero.</p>`;
  } else {
    mensajeVacio.classList.add('hidden');

    filtrados.forEach(eq => {
      const cant = Number(eq.cantidad) || 1;
      const valUnit = Number(eq.valor) || 0;
      const valTotal = valUnit * cant;
      const prestamo = eq.prestamoActual;

      const card = document.createElement('div');
      card.className = 'equipo-card';
      card.innerHTML = `
        <div class="equipo-card-top">
          ${eq.foto
            ? `<img class="equipo-foto" src="${eq.foto}" alt="${escaparHTML(eq.nombre)}">`
            : `<div class="equipo-foto-placeholder">📷</div>`
          }
          <div class="equipo-header-info">
            <div class="equipo-nombre">${escaparHTML(eq.nombre)}</div>
            <div class="equipo-meta">
              <span class="badge badge-categoria">${escaparHTML(eq.categoria)}</span>
              <span class="badge badge-${eq.estado.replace(/\s/g, '\\ ')}">${escaparHTML(eq.estado)}</span>
            </div>
          </div>
        </div>
        <div class="equipo-info">
          ${eq.marca ? `<span><strong>Marca:</strong> ${escaparHTML(eq.marca)}</span>` : ''}
          ${eq.serie ? `<span><strong>Serie:</strong> ${escaparHTML(eq.serie)}</span>` : ''}
          ${eq.ubicacion ? `<span><strong>Ubicación:</strong> ${escaparHTML(eq.ubicacion)}</span>` : ''}
          <span><strong>Cantidad:</strong> ${cant}</span>
          ${valUnit ? `<span><strong>Valor unit.:</strong> $${valUnit.toLocaleString('es-CO')}</span>` : ''}
          ${valUnit && cant > 1 ? `<span><strong>Valor total:</strong> $${valTotal.toLocaleString('es-CO')}</span>` : ''}
        </div>
        ${prestamo ? `
          <div class="prestamo-activo">
            Prestado a: <strong>${escaparHTML(prestamo.persona)}</strong>
            ${prestamo.fechaEstimada ? ` · Dev. est.: ${formatearFecha(prestamo.fechaEstimada)}` : ''}
          </div>
        ` : ''}
        ${eq.notas ? `<div class="equipo-notas">${escaparHTML(eq.notas)}</div>` : ''}
        <div class="equipo-actions">
          ${eq.estado !== 'Prestado'
            ? `<button class="btn-icon warning" data-action="prestar" data-id="${eq.id}">Prestar</button>`
            : `<button class="btn-icon success" data-action="devolver" data-id="${eq.id}">Devolver</button>`
          }
          <button class="btn-icon" data-action="historial" data-id="${eq.id}">Historial</button>
          <button class="btn-icon" data-action="editar" data-id="${eq.id}">Editar</button>
          <button class="btn-icon danger" data-action="eliminar" data-id="${eq.id}">Eliminar</button>
        </div>
      `;
      listaEquipos.appendChild(card);
    });
  }

  actualizarStats();
}

// ===== GUARDAR EQUIPO =====
formEquipo.addEventListener('submit', (e) => {
  e.preventDefault();

  const datosBase = {
    nombre: nombre.value.trim(),
    categoria: categoria.value,
    estado: estado.value,
    marca: marca.value.trim(),
    serie: serie.value.trim(),
    ubicacion: ubicacion.value.trim(),
    cantidad: Math.max(1, Number(cantidad.value) || 1),
    valor: Number(valor.value) || 0,
    notas: notas.value.trim(),
    foto: fotoActualBase64
  };

  if (editandoId) {
    const index = equipos.findIndex(eq => eq.id === editandoId);
    if (index !== -1) {
      // Conservar historial y préstamo actual
      equipos[index] = {
        ...equipos[index],
        ...datosBase,
        id: editandoId
      };
    }
  } else {
    equipos.push({
      id: generarId(),
      ...datosBase,
      historial: [],
      prestamoActual: null
    });
  }

  guardarDatos();
  renderizarEquipos();
  cerrarModal();
});

// ===== EDITAR =====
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
  cantidad.value = eq.cantidad || 1;
  valor.value = eq.valor || '';
  notas.value = eq.notas || '';
  mostrarFotoEnForm(eq.foto || null);
  abrirModal(true);
}

// ===== ELIMINAR =====
function eliminarEquipo(id) {
  if (!confirm('¿Seguro que quieres eliminar este equipo?')) return;
  equipos = equipos.filter(eq => eq.id !== id);
  guardarDatos();
  renderizarEquipos();
}

// ===== PRESTAR =====
formPrestamo.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = prestamoEquipoId.value;
  const eq = equipos.find(e => e.id === id);
  if (!eq) return;

  const registro = {
    id: generarId(),
    persona: prestadoA.value.trim(),
    fechaPrestamo: new Date().toISOString(),
    fechaEstimada: fechaDevolucion.value || null,
    fechaDevolucionReal: null,
    nota: notaPrestamo.value.trim() || ''
  };

  eq.historial = eq.historial || [];
  eq.historial.push(registro);
  eq.prestamoActual = {
    historialId: registro.id,
    persona: registro.persona,
    fechaPrestamo: registro.fechaPrestamo,
    fechaEstimada: registro.fechaEstimada,
    nota: registro.nota
  };
  eq.estado = 'Prestado';

  guardarDatos();
  renderizarEquipos();
  cerrarModalPrestamo();
});

// ===== DEVOLVER =====
function devolverEquipo(id) {
  const eq = equipos.find(e => e.id === id);
  if (!eq || !eq.prestamoActual) return;

  if (!confirm(`¿Marcar como devuelto el equipo prestado a ${eq.prestamoActual.persona}?`)) return;

  const histId = eq.prestamoActual.historialId;
  const hist = (eq.historial || []).find(h => h.id === histId);
  if (hist) {
    hist.fechaDevolucionReal = new Date().toISOString();
  }

  eq.prestamoActual = null;
  eq.estado = 'Disponible';

  guardarDatos();
  renderizarEquipos();
}

// ===== EXPORTAR CSV =====
function exportarCSV() {
  if (equipos.length === 0) {
    alert('No hay equipos para exportar.');
    return;
  }

  const headers = [
    'Nombre', 'Categoría', 'Estado', 'Marca', 'Serie', 'Ubicación',
    'Cantidad', 'Valor unitario', 'Valor total', 'Prestado a', 'Notas'
  ];

  const filas = equipos.map(eq => {
    const cant = Number(eq.cantidad) || 1;
    const val = Number(eq.valor) || 0;
    return [
      eq.nombre,
      eq.categoria,
      eq.estado,
      eq.marca || '',
      eq.serie || '',
      eq.ubicacion || '',
      cant,
      val,
      val * cant,
      eq.prestamoActual ? eq.prestamoActual.persona : '',
      eq.notas || ''
    ].map(celda => {
      const str = String(celda).replace(/"/g, '""');
      return `"${str}"`;
    }).join(',');
  });

  const csv = '\uFEFF' + [headers.join(','), ...filas].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `inventario-equipos-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ===== EVENTOS DE CARDS =====
listaEquipos.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;

  const id = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === 'editar') editarEquipo(id);
  else if (action === 'eliminar') eliminarEquipo(id);
  else if (action === 'prestar') abrirModalPrestamo(id);
  else if (action === 'devolver') devolverEquipo(id);
  else if (action === 'historial') abrirHistorial(id);
});

// ===== EVENTOS GENERALES =====
btnNuevo.addEventListener('click', () => abrirModal(false));
btnCerrar.addEventListener('click', cerrarModal);
btnCancelar.addEventListener('click', cerrarModal);
modalOverlay.addEventListener('click', cerrarModal);

btnCerrarPrestamo.addEventListener('click', cerrarModalPrestamo);
btnCancelarPrestamo.addEventListener('click', cerrarModalPrestamo);
modalPrestamoOverlay.addEventListener('click', cerrarModalPrestamo);

btnCerrarHistorial.addEventListener('click', cerrarHistorial);
btnCerrarHistorial2.addEventListener('click', cerrarHistorial);
modalHistorialOverlay.addEventListener('click', cerrarHistorial);

btnExportar.addEventListener('click', exportarCSV);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!modal.classList.contains('hidden')) cerrarModal();
    if (!modalPrestamo.classList.contains('hidden')) cerrarModalPrestamo();
    if (!modalHistorial.classList.contains('hidden')) cerrarHistorial();
  }
});

buscarInput.addEventListener('input', renderizarEquipos);
filtroCategoria.addEventListener('change', renderizarEquipos);
filtroEstado.addEventListener('change', renderizarEquipos);

// ===== INICIAR =====
aplicarTema();
guardarDatos(); // guarda migración si había datos viejos
renderizarEquipos();