/* =========================================================
   app.js · Interfaz de la página de inicio
   - Megamenú de categorías en la barra superior
   - Buscador (Brave Search + tus marcadores)
   - Dashboard de bloques personalizables con arrastrar y soltar
   - Gestor de marcadores (crear, editar, borrar, reordenar)
   - Ajustes, importación y botón "Guardar en mi inicio"
   ========================================================= */
'use strict';
const { $, $$, esc } = U;
const ui = { editando: false, catAbierta: null, secAbierta: null, filtroMega: '', gestorCat: null, eligiendoIcono: false };

/* =========================================================
   Iconos (favicons)
   Se prueban varias fuentes en orden; si todas fallan se
   muestra la inicial de la web en un círculo de color.
   La fuente que funcionó se recuerda para la próxima vez.
   ========================================================= */
const cacheIconos = Local.get('inicio-iconos', {}) || {};
let guardarIconosT;
function fuentesIcono(l, grande) {
  const h = U.host(l.u); if (!h) return [];
  const modo = Estado.datos?.prefs?.iconos || 'web';
  const propio = l.ic ? [l.ic] : [];
  if (modo === 'google') return [`https://www.google.com/s2/favicons?domain=${h}&sz=64`, ...propio];
  if (modo === 'duck') return [`https://icons.duckduckgo.com/ip3/${h}.ico`, ...propio];
  const apple = `https://${h}/apple-touch-icon.png`, ico = `https://${h}/favicon.ico`;
  return grande ? [apple, ...propio, ico] : [...propio, ico, apple];
}
// tam: '' pequeño (listas) · 'm' mediano (megamenú) · 'g' grande (bloques)
function fav(l, tam = '') {
  const grande = tam === 'm' || tam === 'g';
  const h = U.host(l.u), letra = esc((h[0] || '?').toUpperCase());
  let lista = fuentesIcono(l, grande);
  const clave = (grande ? 'g:' : 'p:') + h;
  const recordada = cacheIconos[clave];
  if (recordada === 'x') lista = [];
  else if (recordada && lista.includes(recordada)) lista = [recordada, ...lista.filter(x => x !== recordada)];
  const cls = `fav${tam ? ' ' + tam : ''}`;
  if (!lista.length) return `<span class="${cls} letra" style="--h:${U.tono(h)}">${letra}</span>`;
  return `<span class="${cls}" data-clave="${esc(clave)}" data-letra="${letra}" data-h="${U.tono(h)}"><img alt="" loading="lazy" referrerpolicy="no-referrer" src="${esc(lista[0])}" data-resto="${esc(JSON.stringify(lista.slice(1)))}" onload="iconoOk(this)" onerror="iconoFallo(this)"></span>`;
}
// Algunas webs devuelven una imagen de 1x1 en vez de un error: se trata como fallo
window.iconoOk = img => {
  if (img.naturalWidth < 8) return iconoFallo(img);
  const caja = img.parentNode; cacheIconos[caja.dataset.clave] = img.src.startsWith('data:') ? undefined : img.src;
  clearTimeout(guardarIconosT); guardarIconosT = setTimeout(() => Local.set('inicio-iconos', cacheIconos), 2000);
};
window.iconoFallo = img => {
  const resto = JSON.parse(img.dataset.resto || '[]');
  if (resto.length) { img.dataset.resto = JSON.stringify(resto.slice(1)); img.src = resto[0]; return }
  const caja = img.parentNode; cacheIconos[caja.dataset.clave] = 'x';
  clearTimeout(guardarIconosT); guardarIconosT = setTimeout(() => Local.set('inicio-iconos', cacheIconos), 2000);
  caja.classList.add('letra'); caja.style.setProperty('--h', caja.dataset.h); caja.textContent = caja.dataset.letra;
};

/* =========================================================
   Avisos con "Deshacer"
   ========================================================= */
let deshacerFn = null, avisoT;
function aviso(txt, deshacer) {
  $('#avisoTxt').textContent = txt; deshacerFn = deshacer || null;
  $('#avisoDeshacer').hidden = !deshacer;
  $('#aviso').classList.add('ver'); clearTimeout(avisoT);
  avisoT = setTimeout(() => $('#aviso').classList.remove('ver'), deshacer ? 6000 : 3500);
}
$('#avisoDeshacer').onclick = () => { if (deshacerFn) { deshacerFn(); deshacerFn = null; Almacen.cambiado(); pintarTodo() } $('#aviso').classList.remove('ver') };
// Guarda una copia antes de un cambio para poder deshacerlo
function instantanea() { const copia = JSON.parse(JSON.stringify(Estado.datos)); return () => { Estado.datos = copia } }

/* =========================================================
   Estado de sincronización (punto de color en la barra)
   ========================================================= */
Almacen.alEstado = (e, txt) => {
  const map = { local: ['', 'Solo en este navegador'], ok: ['ok', 'Guardado en GitHub'], guardando: ['pend', 'Guardando…'], pendiente: ['pend', 'Cambios sin subir'], error: ['err', txt || 'Error al guardar'] };
  const [cls, t] = map[e] || map.local;
  $('#estado').innerHTML = `<i class="punto ${cls}"></i><span>${esc(t)}</span>`;
  $('#estado').title = e === 'local' ? 'Conecta tu repositorio en Ajustes para guardar los cambios en GitHub' : t;
};

/* =========================================================
   Megamenú
   Panel de tres columnas que se despliega bajo la barra:
   1) pestañas con las secciones de la categoría
   2) tarjetas con icono, nombre y descripción
   3) tus marcadores más visitados de esa categoría
   ========================================================= */
const visitas = Local.get('inicio-visitas', {}) || {};
// Cuenta las visitas a cada marcador (solo en este navegador)
function contarVisita(u) { visitas[u] = (visitas[u] || 0) + 1; Local.set('inicio-visitas', visitas) }
document.addEventListener('click', e => { const a = e.target.closest('a.m-item,a.m-visto,a.tile,.sugerencias a'); if (a && !ui.editando) contarVisita(a.href) });
document.addEventListener('auxclick', e => { const a = e.target.closest('a.m-item,a.m-visto,a.tile,.sugerencias a'); if (a && e.button === 1) contarVisita(a.href) });

function pintarCats() {
  const d = Estado.datos;
  $('#cats').innerHTML = (d?.cats || []).map(c =>
    `<button class="cat-btn ${ui.catAbierta === c.id ? 'on' : ''}" data-cat="${c.id}" aria-expanded="${ui.catAbierta === c.id}" aria-haspopup="true">${icono(c.icono, 16)}<span>${esc(c.name)}</span>${icono('abajo', 13, 'flecha')}</button>`).join('');
  document.documentElement.style.setProperty('--alto-barra', $('#barra').offsetHeight + 'px');
  moverIndicador();
}
// Coloca la línea de color bajo la categoría abierta (con animación)
function moverIndicador() {
  const ind = $('#indicador'), b = ui.catAbierta && $(`.cat-btn[data-cat="${ui.catAbierta}"]`);
  if (!b) { ind.classList.remove('ver'); return }
  const rb = b.getBoundingClientRect(), rr = $('#barra').getBoundingClientRect();
  ind.style.width = (rb.width - 20) + 'px'; ind.style.transform = `translateX(${rb.left - rr.left + 10}px)`; ind.classList.add('ver');
}
$('#cats').addEventListener('scroll', moverIndicador);

function tarjeta(l, i) {
  return `<a class="m-item" href="${esc(l.u)}" style="--i:${i}" title="${esc(l.u)}">${fav(l, 'm')}
    <span class="txt"><span class="nom">${esc(l.t)}</span><span class="des">${esc(l.de || U.host(l.u))}</span></span>${icono('flecha', 16, 'ir')}</a>`;
}
function pintarMega() {
  const m = $('#mega'), c = Estado.datos?.cats.find(x => x.id === ui.catAbierta);
  if (!c) { m.classList.remove('abierto'); return }
  if (!c.sections.some(s => s.id === ui.secAbierta)) ui.secAbierta = c.sections[0]?.id;
  const total = c.sections.reduce((n, s) => n + s.links.length, 0);
  // La columna izquierda solo se reconstruye al cambiar de categoría (así no se pierde el foco del filtro)
  if (m.dataset.cat !== c.id || !m.querySelector('.m-lado')) {
    m.dataset.cat = c.id; ui.filtroMega = '';
    m.innerHTML = `<div class="m-lado">
        <div class="m-cat"><span class="insignia">${icono(c.icono, 20)}</span><span><b>${esc(c.name)}</b><small>${total} marcadores · ${c.sections.length} secciones</small></span></div>
        <label class="m-filtro">${icono('buscar', 15)}<input placeholder="Filtrar en ${esc(c.name)}" aria-label="Filtrar marcadores"></label>
        <nav class="m-tabs" role="tablist"></nav></div>
      <div class="m-centro"></div><aside class="m-dest"></aside>`;
    m.querySelector('.m-filtro input').oninput = e => { ui.filtroMega = e.target.value; pintarCentroMega(c) };
  }
  m.querySelector('.m-tabs').innerHTML = c.sections.map(s =>
    `<button class="m-tab ${s.id === ui.secAbierta && !ui.filtroMega ? 'on' : ''}" role="tab" data-sec="${s.id}"><span class="t">${esc(s.name)}</span><span class="n">${s.links.length}</span></button>`).join('');
  pintarCentroMega(c);
  // Columna derecha: más visitados de la categoría y acciones rápidas
  const vistos = c.sections.flatMap(s => s.links).filter(l => visitas[l.u]).sort((a, b) => visitas[b.u] - visitas[a.u]).slice(0, 6);
  m.querySelector('.m-dest').innerHTML = `<h4>Más visitados</h4>
    ${vistos.length ? vistos.map((l, i) => `<a class="m-visto" href="${esc(l.u)}" style="--i:${i}">${fav(l)}<span class="nom">${esc(l.t)}</span><small>${visitas[l.u]}</small></a>`).join('')
      : '<p class="vacio">Aún no has abierto ningún marcador de esta categoría desde aquí.</p>'}
    <div class="m-tarjeta"><b>${esc(c.name)}</b><p>Añade una web nueva o reorganiza esta categoría.</p>
      <div class="btns"><button class="btn prim peq" data-accion="anadir-aqui">${icono('mas', 15)}Añadir</button><button class="btn peq" data-accion="gestionar-aqui">${icono('lapiz', 15)}Editar</button></div></div>`;
  m.classList.add('abierto');
  requestAnimationFrame(moverIndicador);
}
function pintarCentroMega(c) {
  const centro = $('#mega .m-centro'); if (!centro) return;
  const q = U.norm(ui.filtroMega || '');
  $$('#mega .m-tab').forEach(t => t.classList.toggle('on', !q && t.dataset.sec === ui.secAbierta));
  if (q) {
    const res = c.sections.flatMap(s => s.links).filter(l => U.norm(l.t + ' ' + (l.de || '') + ' ' + l.u).includes(q));
    centro.innerHTML = `<div class="m-centro-cab"><h3>Resultados</h3><small>${res.length}</small></div>`
      + (res.length ? `<div class="m-grid">${res.map(tarjeta).join('')}</div>` : '<p class="vacio">No hay marcadores que coincidan.</p>');
    return;
  }
  const s = c.sections.find(x => x.id === ui.secAbierta);
  centro.innerHTML = s ? `<div class="m-centro-cab"><h3>${esc(s.name)}</h3><small>${s.links.length} marcadores</small></div>
    ${s.links.length ? `<div class="m-grid">${s.links.map(tarjeta).join('')}</div>` : '<p class="vacio">Esta sección está vacía.</p>'}` : '<p class="vacio">Esta categoría no tiene secciones.</p>';
}
let megaT, tabT;
function abrirMega(id) { clearTimeout(megaT); if (ui.catAbierta === id) return; ui.catAbierta = id; ui.secAbierta = null; pintarCats(); pintarMega() }
function cerrarMega(ms = 260) { clearTimeout(megaT); megaT = setTimeout(() => { ui.catAbierta = null; pintarCats(); pintarMega() }, ms) }
// Ratón: se abre al pasar por encima (con un pequeño retardo) y se cierra al salir
$('#cats').addEventListener('mouseover', e => { const b = e.target.closest('[data-cat]'); if (!b) return; clearTimeout(megaT); megaT = setTimeout(() => abrirMega(b.dataset.cat), ui.catAbierta ? 60 : 150) });
$('#cats').addEventListener('mouseleave', e => { if (!e.relatedTarget || !e.relatedTarget.closest('#mega')) cerrarMega() });
$('#mega').addEventListener('mouseenter', () => clearTimeout(megaT));
$('#mega').addEventListener('mouseleave', e => { if (!e.relatedTarget || !e.relatedTarget.closest('#cats')) cerrarMega() });
// Pestañas de secciones: cambian al pasar el ratón o al hacer clic
$('#mega').addEventListener('mouseover', e => {
  const t = e.target.closest('[data-sec]'); if (!t || t.dataset.sec === ui.secAbierta) return;
  clearTimeout(tabT); tabT = setTimeout(() => { ui.secAbierta = t.dataset.sec; ui.filtroMega = ''; const inp = $('#mega .m-filtro input'); if (inp) inp.value = ''; pintarCentroMega(Estado.datos.cats.find(x => x.id === ui.catAbierta)) }, 90);
});
$('#mega').addEventListener('mouseout', e => { if (e.target.closest('[data-sec]')) clearTimeout(tabT) });
// Clic (pantallas táctiles): abre/cierra
$('#cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; if (ui.catAbierta === b.dataset.cat) cerrarMega(0); else { clearTimeout(megaT); abrirMega(b.dataset.cat) } });
$('#mega').addEventListener('click', e => {
  const t = e.target.closest('[data-sec]');
  if (t) { ui.secAbierta = t.dataset.sec; ui.filtroMega = ''; $('#mega .m-filtro input').value = ''; pintarCentroMega(Estado.datos.cats.find(x => x.id === ui.catAbierta)); return }
  const a = e.target.closest('[data-accion]'); if (!a) return;
  if (a.dataset.accion === 'anadir-aqui') { const id = ui.catAbierta, sec = ui.secAbierta; cerrarMega(0); abrirDialogoEnlace({ catId: id, secId: sec }) }
  if (a.dataset.accion === 'gestionar-aqui') { ui.gestorCat = ui.catAbierta; cerrarMega(0); abrirGestor() }
});
// Teclado: Esc cierra; flechas arriba/abajo recorren las secciones
document.addEventListener('keydown', e => {
  if (!ui.catAbierta) return;
  if (e.key === 'Escape') cerrarMega(0);
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest('.m-tabs')) {
    e.preventDefault(); const tabs = $$('#mega .m-tab'), i = tabs.indexOf(document.activeElement);
    const sig = tabs[(i + (e.key === 'ArrowDown' ? 1 : -1) + tabs.length) % tabs.length]; sig.focus(); sig.click();
  }
});
document.addEventListener('click', e => { if (ui.catAbierta && !e.target.closest('#mega,#cats')) cerrarMega(0) });
window.addEventListener('resize', moverIndicador);

/* =========================================================
   Buscador: Brave Search + sugerencias de tus marcadores
   ========================================================= */
let sugSel = -1, sugLista = [];
function buscarMarcadores(q, max = 8) {
  const palabras = U.norm(q).split(/\s+/).filter(Boolean); if (!palabras.length) return [];
  return todosLosEnlaces().map(x => {
    const nom = U.norm(x.l.t), resto = U.norm((x.l.de || '') + ' ' + U.host(x.l.u) + ' ' + x.s.name + ' ' + x.c.name);
    if (!palabras.every(p => nom.includes(p) || resto.includes(p))) return null;
    return { ...x, punt: (nom.startsWith(palabras[0]) ? 3 : 0) + (nom.includes(palabras[0]) ? 1 : 0) };
  }).filter(Boolean).sort((a, b) => b.punt - a.punt).slice(0, max);
}
function pintarSugerencias() {
  const caja = $('#sugerencias'), q = $('#busqueda').value.trim();
  sugLista = q ? buscarMarcadores(q) : [];
  if (!sugLista.length) { caja.hidden = true; return }
  caja.innerHTML = sugLista.map((x, i) => `<a class="enlace ${i === sugSel ? 'sel' : ''}" href="${esc(x.l.u)}">${fav(x.l)}<span class="nom">${esc(x.l.t)}</span><span class="des">${esc(x.c.name)} › ${esc(x.s.name)}</span></a>`).join('')
    + `<div class="nota" style="margin:6px 8px 2px">Pulsa Intro para buscar «${esc(q)}» en Brave Search</div>`;
  caja.hidden = false;
}
$('#busqueda').addEventListener('input', () => { sugSel = -1; pintarSugerencias() });
$('#busqueda').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); sugSel = Math.min(sugSel + 1, sugLista.length - 1); pintarSugerencias() }
  if (e.key === 'ArrowUp') { e.preventDefault(); sugSel = Math.max(sugSel - 1, -1); pintarSugerencias() }
  if (e.key === 'Escape') { $('#sugerencias').hidden = true }
});
$('#busqueda').addEventListener('blur', () => setTimeout(() => $('#sugerencias').hidden = true, 200));
$('#formBusqueda').addEventListener('submit', e => {
  e.preventDefault();
  const q = $('#busqueda').value.trim(); if (!q) return;
  if (sugSel >= 0 && sugLista[sugSel]) { location.href = sugLista[sugSel].l.u; return }
  // Si parece una dirección web, se abre directamente
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(q) && !/\s/.test(q)) { location.href = 'https://' + q; return }
  if (/^https?:\/\//i.test(q)) { location.href = q; return }
  location.href = 'https://search.brave.com/search?q=' + encodeURIComponent(q);
});
// Tecla "/" para ir al buscador
document.addEventListener('keydown', e => {
  if (e.key === '/' && !e.target.closest('input,textarea,select,[contenteditable]') && !document.querySelector('dialog[open]')) { e.preventDefault(); $('#busqueda').focus() }
});

/* =========================================================
   Portada: bloques de accesos (en filas) + widgets (en columnas)
   ========================================================= */
function pintarContenido() {
  const c = $('#contenido');
  if (!Estado.datos) {
    c.innerHTML = `<div class="bienvenida panel">
      <h1>Bienvenido a tu página de inicio</h1>
      <p>Todavía no hay marcadores. Importa el archivo que exportaste desde Brave (Gestor de marcadores → menú → Exportar marcadores) o empieza desde cero.</p>
      <p class="nota">Si ya los subiste antes desde otro navegador, conecta tu repositorio en Ajustes y se cargarán solos.</p>
      <div class="btns"><button class="btn prim" data-importar="sustituir">Importar marcadores de Brave</button><button class="btn" id="btnVacio">Empezar vacío</button><button class="btn" id="btnBienvenidaAjustes">${icono('ajustes', 15)}Conectar GitHub</button></div></div>`;
    $('#btnVacio').onclick = () => { Estado.datos = completar(datosVacios()); Almacen.cambiado(); pintarTodo() };
    $('#btnBienvenidaAjustes').onclick = abrirAjustes;
    return;
  }
  const p = Estado.datos.prefs;
  const hayWidgets = p.widgets.tiempo || p.widgets.noticias || p.widgets.deportes;
  c.innerHTML = `<section class="bloques ${ui.editando ? 'editando' : ''}" id="bloques" aria-label="Accesos directos"></section>
    ${hayWidgets ? `<section class="widgets" aria-label="Widgets">
      ${p.widgets.tiempo ? '<div class="panel" id="wTiempo"></div>' : ''}
      ${p.widgets.noticias ? '<div class="panel" id="wNoticias"></div>' : ''}
      ${p.widgets.deportes ? '<div class="panel" id="wDeportes"></div>' : ''}
    </section>` : ''}`;
  pintarBloques();
  if (p.widgets.tiempo) Widgets.tiempo($('#wTiempo'));
  if (p.widgets.noticias) Widgets.noticias($('#wNoticias'));
  if (p.widgets.deportes) Widgets.deportes($('#wDeportes'));
}
// Cada bloque es una fila: título a la izquierda y sus accesos a la derecha
function pintarBloques() {
  const cont = $('#bloques'); if (!cont) return;
  cont.classList.toggle('editando', ui.editando);
  const bs = Estado.datos.dashboard, ed = ui.editando;
  cont.innerHTML = bs.map(b => `<div class="panel bloque" data-bloque="${b.id}">
      <div class="bloque-cab">
        ${ed ? `<span class="asa" title="Arrastra para mover el bloque" data-asa>${icono('asa', 16)}</span>` : ''}
        ${ed ? `<input class="titulo" value="${esc(b.title)}" data-titulo="${b.id}" aria-label="Título del bloque">` : `<span class="titulo" title="${esc(b.title)}">${esc(b.title)}</span>`}
        ${ed ? `<button class="mini rojo" data-borrar-bloque="${b.id}" title="Eliminar bloque" aria-label="Eliminar bloque">${icono('papelera', 16)}</button>` : ''}
      </div>
      <div class="mosaico" data-mosaico="${b.id}">
        ${b.links.map(l => `<a class="tile" href="${esc(l.u)}" data-tile="${l.id}" ${ed ? 'draggable="true"' : ''} title="${esc(l.t + '\n' + l.u)}">${fav(l, 'g')}<span class="nom">${esc(l.t)}</span>${ed ? `<button class="quitar" data-quitar="${l.id}" aria-label="Quitar ${esc(l.t)}">${icono('cerrar', 13)}</button>` : ''}</a>`).join('')}
        ${ed ? `<button class="tile nuevo" data-nuevo-acceso="${b.id}">${icono('mas', 22)}<span class="nom">Añadir</span></button>` : ''}
        ${!ed && !b.links.length ? '<p class="vacio">Bloque vacío. Pulsa el lápiz de arriba para añadir accesos.</p>' : ''}
      </div></div>`).join('')
    + (ed ? `<button class="anadir-bloque" id="btnNuevoBloque">${icono('mas', 18)}Nuevo bloque</button>` : '')
    + (!bs.length && !ed ? `<div class="panel"><p style="margin:0">Pulsa el lápiz de la barra superior para crear filas con tus accesos rápidos (IA, redes sociales, prensa…).</p></div>` : '');
}
// Interacción con los bloques
$('#contenido').addEventListener('click', e => {
  if (!Estado.datos) return;
  const t = e.target;
  if (ui.editando && t.closest('.tile:not(.nuevo)') && !t.closest('[data-quitar]')) { e.preventDefault(); return } // no navegar mientras se edita
  const q = t.closest('[data-quitar]');
  if (q) {
    e.preventDefault();
    const deshacer = instantanea();
    Estado.datos.dashboard.forEach(b => b.links = b.links.filter(l => l.id !== q.dataset.quitar));
    Almacen.cambiado(); pintarBloques(); aviso('Acceso quitado', deshacer); return;
  }
  const nb = t.closest('[data-borrar-bloque]');
  if (nb) {
    const deshacer = instantanea(); const b = Estado.datos.dashboard.find(x => x.id === nb.dataset.borrarBloque);
    Estado.datos.dashboard = Estado.datos.dashboard.filter(x => x !== b);
    Almacen.cambiado(); pintarBloques(); aviso(`Bloque «${b.title}» eliminado`, deshacer); return;
  }
  const na = t.closest('[data-nuevo-acceso]'); if (na) { abrirDialogoAcceso(na.dataset.nuevoAcceso); return }
  if (t.closest('#btnNuevoBloque')) {
    Estado.datos.dashboard.push({ id: U.id(), title: 'Nuevo bloque', links: [] });
    Almacen.cambiado(); pintarBloques();
    const inp = $$('[data-titulo]').pop(); inp && (inp.focus(), inp.select());
  }
});
$('#contenido').addEventListener('change', e => {
  const inp = e.target.closest('[data-titulo]'); if (!inp) return;
  const b = Estado.datos.dashboard.find(x => x.id === inp.dataset.titulo); b.title = inp.value.trim() || 'Sin título'; Almacen.cambiado();
});
$('#btnEditar').onclick = () => {
  if (!Estado.datos) return;
  ui.editando = !ui.editando; $('#btnEditar').classList.toggle('on', ui.editando);
  $('#btnEditar').title = ui.editando ? 'Terminar de personalizar' : 'Personalizar el dashboard';
  pintarBloques();
  if (ui.editando) aviso('Modo edición: arrastra accesos y bloques, renombra o quita. Pulsa el lápiz otra vez para terminar.');
};

/* =========================================================
   Arrastrar y soltar (dashboard y gestor)
   Tipos: "tile" (acceso del dashboard), "bloque" y "fila"
   (marcador en el gestor), "gcat" (categoría en el gestor)
   ========================================================= */
const arr = { tipo: null, id: null };
function limpiarMarcas() { $$('.soltar-antes,.soltar-despues,.drop-target').forEach(x => x.classList.remove('soltar-antes', 'soltar-despues', 'drop-target')) }
function finArrastre() { arr.tipo = arr.id = null; limpiarMarcas(); $$('.arrastrando').forEach(x => x.classList.remove('arrastrando')) }
// Antes o después del elemento según la posición del ratón (horizontal o vertical)
function lado(el, e, vertical) { const r = el.getBoundingClientRect(); return vertical ? (e.clientY < r.top + r.height / 2 ? 'antes' : 'despues') : (e.clientX < r.left + r.width / 2 ? 'antes' : 'despues') }
function marcar(el, cls) { if (!el.classList.contains(cls)) { limpiarMarcas(); el.classList.add(cls) } }

document.addEventListener('mousedown', e => {
  // Los bloques solo se pueden arrastrar desde su asa (⠿)
  const asa = e.target.closest('[data-asa]'); $$('.bloque[draggable]').forEach(b => b.removeAttribute('draggable'));
  if (asa) asa.closest('.bloque').setAttribute('draggable', 'true');
});
document.addEventListener('dragstart', e => {
  const tile = e.target.closest?.('[data-tile]'), bloque = e.target.closest?.('.bloque[draggable]'), fila = e.target.closest?.('[data-fila]'), gcat = e.target.closest?.('[data-gcat]');
  if (tile && ui.editando) { arr.tipo = 'tile'; arr.id = tile.dataset.tile }
  else if (bloque) { arr.tipo = 'bloque'; arr.id = bloque.dataset.bloque }
  else if (fila) { arr.tipo = 'fila'; arr.id = fila.dataset.fila }
  else if (gcat) { arr.tipo = 'gcat'; arr.id = gcat.dataset.gcat }
  else return;
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', arr.id);
  const el = tile || bloque || fila || gcat; requestAnimationFrame(() => el.classList.add('arrastrando'));
});
document.addEventListener('dragover', e => {
  if (!arr.tipo) return;
  const ok = el => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; return el };
  if (arr.tipo === 'tile') {
    const t = e.target.closest('[data-tile]'); if (t && t.dataset.tile !== arr.id) { ok(); marcar(t, 'soltar-' + lado(t, e)); return }
    const m = e.target.closest('[data-mosaico]'); if (m) { ok(); marcar(m, 'drop-target'); return }
  }
  if (arr.tipo === 'bloque') { const b = e.target.closest('.bloque'); if (b && b.dataset.bloque !== arr.id) { ok(); marcar(b, 'soltar-' + lado(b, e, true)) } return }
  if (arr.tipo === 'fila') {
    const f = e.target.closest('[data-fila]'); if (f && f.dataset.fila !== arr.id) { ok(); marcar(f, 'soltar-' + lado(f, e, true)); return }
    const s = e.target.closest('[data-gsec]'); if (s) { ok(); marcar(s, 'drop-target'); return }
    const c = e.target.closest('[data-gcat]'); if (c) { ok(); marcar(c, 'drop-target'); return }
  }
  if (arr.tipo === 'gcat') { const c = e.target.closest('[data-gcat]'); if (c && c.dataset.gcat !== arr.id) { ok(); marcar(c, 'soltar-' + lado(c, e, true)) } return }
  limpiarMarcas();
});
document.addEventListener('drop', e => {
  if (!arr.tipo) return; e.preventDefault();
  const d = Estado.datos, deshacer = instantanea(); let cambiado = false;
  if (arr.tipo === 'tile') {
    const origen = d.dashboard.find(b => b.links.some(l => l.id === arr.id)); const l = origen.links.find(x => x.id === arr.id);
    const t = e.target.closest('[data-tile]'), m = e.target.closest('[data-mosaico]');
    if (t && t.dataset.tile !== arr.id) {
      const destino = d.dashboard.find(b => b.links.some(x => x.id === t.dataset.tile));
      origen.links.splice(origen.links.indexOf(l), 1);
      const i = destino.links.findIndex(x => x.id === t.dataset.tile) + (t.classList.contains('soltar-despues') ? 1 : 0);
      destino.links.splice(i, 0, l); cambiado = true;
    } else if (m) { origen.links.splice(origen.links.indexOf(l), 1); d.dashboard.find(b => b.id === m.dataset.mosaico).links.push(l); cambiado = true }
    if (cambiado) pintarBloques();
  }
  if (arr.tipo === 'bloque') {
    const b = e.target.closest('.bloque');
    if (b && b.dataset.bloque !== arr.id) {
      const mio = d.dashboard.find(x => x.id === arr.id); d.dashboard.splice(d.dashboard.indexOf(mio), 1);
      d.dashboard.splice(d.dashboard.findIndex(x => x.id === b.dataset.bloque) + (b.classList.contains('soltar-despues') ? 1 : 0), 0, mio);
      cambiado = true; pintarBloques();
    }
  }
  if (arr.tipo === 'fila') {
    const loc = localizar(arr.id); if (loc) {
      const f = e.target.closest('[data-fila]'), s = e.target.closest('[data-gsec]'), c = e.target.closest('[data-gcat]');
      let destinoSec = null, idx = null;
      if (f && f.dataset.fila !== arr.id) { const lf = localizar(f.dataset.fila); destinoSec = lf.s; idx = f.classList.contains('soltar-despues') ? 1 : 0; loc.s.links.splice(loc.s.links.indexOf(loc.l), 1); idx += destinoSec.links.indexOf(lf.l); destinoSec.links.splice(idx, 0, loc.l) }
      else if (s) { destinoSec = d.cats.flatMap(x => x.sections).find(x => x.id === s.dataset.gsec); loc.s.links.splice(loc.s.links.indexOf(loc.l), 1); destinoSec.links.push(loc.l) }
      else if (c) { const cat = d.cats.find(x => x.id === c.dataset.gcat); if (!cat.sections.length) cat.sections.push({ id: U.id(), name: 'General', links: [] }); destinoSec = cat.sections[0]; loc.s.links.splice(loc.s.links.indexOf(loc.l), 1); destinoSec.links.push(loc.l); aviso(`«${loc.l.t}» movido a ${cat.name} › ${destinoSec.name}`, deshacer) }
      if (destinoSec) { cambiado = true; pintarGestor() }
    }
  }
  if (arr.tipo === 'gcat') {
    const c = e.target.closest('[data-gcat]');
    if (c && c.dataset.gcat !== arr.id) {
      const mio = d.cats.find(x => x.id === arr.id); d.cats.splice(d.cats.indexOf(mio), 1);
      d.cats.splice(d.cats.findIndex(x => x.id === c.dataset.gcat) + (c.classList.contains('soltar-despues') ? 1 : 0), 0, mio);
      cambiado = true; pintarGestor(); pintarCats();
    }
  }
  finArrastre();
  if (cambiado) Almacen.cambiado();
});
document.addEventListener('dragend', finArrastre);
function localizar(id) { for (const c of Estado.datos.cats) for (const s of c.sections) { const l = s.links.find(x => x.id === id); if (l) return { c, s, l } } return null }

/* =========================================================
   Diálogo: añadir o editar un marcador
   ========================================================= */
let editandoEnlace = null;
function rellenarSelects(catId, secId) {
  const cats = Estado.datos.cats;
  $('#selCat').innerHTML = cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('') + `<option value="nueva">+ Nueva categoría…</option>`;
  $('#selCat').value = catId && cats.some(c => c.id === catId) ? catId : (cats[0]?.id || 'nueva');
  rellenarSecciones(secId);
}
function rellenarSecciones(secId) {
  const v = $('#selCat').value, c = Estado.datos.cats.find(x => x.id === v);
  $('#wNuevaCat').hidden = v !== 'nueva';
  $('#selSec').innerHTML = (c?.sections || []).map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('') + `<option value="nueva">+ Nueva sección…</option>`;
  if (secId && c?.sections.some(s => s.id === secId)) $('#selSec').value = secId;
  $('#wNuevaSec').hidden = $('#selSec').value !== 'nueva';
}
$('#selCat').onchange = () => rellenarSecciones();
$('#selSec').onchange = () => { $('#wNuevaSec').hidden = $('#selSec').value !== 'nueva' };
// opciones: { enlaceId } para editar; { u, t, catId, secId } para añadir
function abrirDialogoEnlace(op = {}) {
  if (!Estado.datos) { Estado.datos = completar(datosVacios()) }
  const f = $('#formEnlace'); f.reset();
  const loc = op.enlaceId ? localizar(op.enlaceId) : null; editandoEnlace = loc;
  $('#dlgEnlaceTitulo').textContent = loc ? 'Editar marcador' : 'Añadir marcador';
  rellenarSelects(loc ? loc.c.id : op.catId, loc ? loc.s.id : op.secId);
  if (loc) { f.u.value = loc.l.u; f.t.value = loc.l.t; f.de.value = loc.l.de || '' }
  else { f.u.value = op.u || ''; f.t.value = op.t || '' }
  $('#dlgEnlace').showModal(); (op.u || loc ? f.t : f.u).focus();
}
$('#dlgEnlace').addEventListener('close', () => {
  if ($('#dlgEnlace').returnValue !== 'ok') { editandoEnlace = null; return }
  const f = $('#formEnlace'); let u = f.u.value.trim();
  if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
  u = U.urlSegura(u); if (!u) { aviso('La dirección no es válida'); return }
  const d = Estado.datos, deshacer = instantanea();
  let cat = d.cats.find(c => c.id === f.c.value);
  if (!cat) { cat = { id: U.id(), name: f.nc.value.trim() || 'Nueva categoría', icono: iconoPara(f.nc.value), sections: [] }; d.cats.push(cat) }
  let sec = cat.sections.find(s => s.id === f.s.value);
  if (!sec) { sec = { id: U.id(), name: f.ns.value.trim() || 'General', links: [] }; cat.sections.push(sec) }
  const t = f.t.value.trim() || U.nombreDesdeHost(U.host(u)), de = f.de.value.trim();
  if (editandoEnlace) {
    const { s, l } = editandoEnlace;
    if (l.u !== u && U.host(l.u) !== U.host(u)) delete l.ic; // otra web: el icono guardado ya no vale
    Object.assign(l, { u, t, de });
    if (s !== sec) { s.links.splice(s.links.indexOf(l), 1); sec.links.push(l) }
    aviso(`«${t}» actualizado`, deshacer);
  } else {
    sec.links.push({ id: U.id(), t, de, u });
    aviso(`«${t}» guardado en ${cat.name} › ${sec.name}`, deshacer);
    if (new URLSearchParams(location.search).has('add')) { history.replaceState(null, '', location.pathname); setTimeout(() => aviso('Guardado. Ya puedes cerrar esta pestaña.'), 3600) }
  }
  editandoEnlace = null; Almacen.cambiado(); pintarTodo();
});
$('#btnAnadir').onclick = () => abrirDialogoEnlace({ catId: ui.catAbierta });

/* =========================================================
   Diálogo: añadir un acceso a un bloque del dashboard
   ========================================================= */
let bloqueDestino = null;
function abrirDialogoAcceso(bloqueId) {
  bloqueDestino = bloqueId; $('#formAcceso').reset(); $('#accesoRes').hidden = true;
  $('#dlgAcceso').showModal(); $('#accesoBusq').focus();
}
function anadirAcceso(l) {
  const b = Estado.datos.dashboard.find(x => x.id === bloqueDestino); if (!b) return;
  b.links.push({ id: U.id(), t: l.t, u: l.u, ...(l.ic ? { ic: l.ic } : {}) });
  Almacen.cambiado(); pintarBloques();
}
$('#accesoBusq').addEventListener('input', e => {
  const r = buscarMarcadores(e.target.value, 12), caja = $('#accesoRes');
  caja.hidden = !r.length;
  caja.innerHTML = r.map(x => `<div class="enlace" data-elegir="${x.l.id}">${fav(x.l)}<span class="nom">${esc(x.l.t)}</span><span class="des">${esc(x.s.name)}</span></div>`).join('');
});
$('#accesoRes').addEventListener('click', e => {
  const el = e.target.closest('[data-elegir]'); if (!el) return;
  anadirAcceso(localizar(el.dataset.elegir).l); $('#dlgAcceso').close('elegido'); aviso('Acceso añadido');
});
$('#dlgAcceso').addEventListener('close', () => {
  if ($('#dlgAcceso').returnValue !== 'ok') return;
  const f = $('#formAcceso'); let u = f.u.value.trim();
  if (!u) { const r = buscarMarcadores(f.q.value, 1)[0]; if (r) { anadirAcceso(r.l); aviso('Acceso añadido') } return }
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u; u = U.urlSegura(u); if (!u) return;
  anadirAcceso({ u, t: f.t.value.trim() || U.nombreDesdeHost(U.host(u)) }); aviso('Acceso añadido');
});

/* =========================================================
   Gestor de marcadores (pantalla completa)
   ========================================================= */
let gestorEl = null, gestorFiltro = '';
function abrirGestor() {
  if (!Estado.datos) return;
  if (!gestorEl) {
    gestorEl = document.createElement('div'); gestorEl.className = 'gestor';
    gestorEl.innerHTML = `<div class="gestor-cab"><h2>${icono('lista', 20)}Gestionar marcadores</h2>
      <input class="caja" id="gFiltro" placeholder="Buscar en todos…" style="max-width:280px">
      <button class="btn prim" id="gAnadir">${icono('mas', 16)}Añadir marcador</button><button class="btn" id="gCerrar">Cerrar</button></div>
      <div class="gestor-cuerpo"><nav class="g-cats" id="gCats"></nav><div class="g-main" id="gMain"></div></div>`;
    document.body.appendChild(gestorEl);
    $('#gCerrar').onclick = cerrarGestor;
    $('#gAnadir').onclick = () => abrirDialogoEnlace({ catId: ui.gestorCat });
    $('#gFiltro').oninput = e => { gestorFiltro = e.target.value; pintarGestor() };
    gestorEl.addEventListener('click', clicGestor);
    gestorEl.addEventListener('change', cambioGestor);
  }
  gestorEl.hidden = false; document.body.style.overflow = 'hidden';
  if (!Estado.datos.cats.some(c => c.id === ui.gestorCat)) ui.gestorCat = Estado.datos.cats[0]?.id;
  pintarGestor();
}
function cerrarGestor() { if (gestorEl) gestorEl.hidden = true; document.body.style.overflow = ''; pintarTodo() }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && gestorEl && !gestorEl.hidden && !document.querySelector('dialog[open]')) cerrarGestor() });
$('#btnGestor').onclick = abrirGestor;

function filaHTML(l) {
  return `<div class="fila" draggable="true" data-fila="${l.id}">${fav(l)}
    <div class="txt"><div><span class="nom">${esc(l.t)}</span>${l.de ? ` <span class="des">— ${esc(l.de)}</span>` : ''}</div><div class="url">${esc(l.u)}</div></div>
    <a class="mini" href="${esc(l.u)}" target="_blank" rel="noopener" title="Abrir en otra pestaña">${icono('abrir', 16)}</a>
    <button class="mini" data-editar="${l.id}" title="Editar">${icono('lapiz', 16)}</button>
    <button class="mini rojo" data-borrar="${l.id}" title="Eliminar">${icono('cerrar', 16)}</button></div>`;
}
function pintarGestor() {
  if (!gestorEl || gestorEl.hidden) return;
  const d = Estado.datos;
  $('#gCats').innerHTML = d.cats.map(c => `<button class="g-cat ${c.id === ui.gestorCat && !gestorFiltro ? 'on' : ''}" draggable="true" data-gcat="${c.id}">${icono(c.icono, 16)}${esc(c.name)}<span class="n">${c.sections.reduce((n, s) => n + s.links.length, 0)}</span></button>`).join('')
    + `<button class="g-cat" id="gNuevaCat" style="color:var(--muted)">${icono('mas', 16)}Nueva categoría</button>`;
  const main = $('#gMain');
  if (gestorFiltro) {
    const r = buscarMarcadores(gestorFiltro, 200);
    main.innerHTML = `<p class="nota">${r.length} resultados para «${esc(gestorFiltro)}»</p>` + r.map(x => `<div class="nota" style="margin:10px 0 2px">${esc(x.c.name)} › ${esc(x.s.name)}</div>${filaHTML(x.l)}`).join('');
    return;
  }
  const c = d.cats.find(x => x.id === ui.gestorCat);
  if (!c) { main.innerHTML = '<p class="nota">Crea una categoría para empezar.</p>'; return }
  main.innerHTML = `<div class="g-cat-cab">
      <button class="insignia" data-cambiar-icono title="Cambiar el icono de la categoría" aria-label="Cambiar el icono">${icono(c.icono, 22)}</button>
      <input value="${esc(c.name)}" data-cat-nombre="${c.id}" aria-label="Nombre de la categoría">
      <button class="btn" data-nueva-sec="${c.id}">${icono('mas', 15)}Sección</button>
      <button class="btn peligro" data-borrar-cat="${c.id}">${icono('papelera', 15)}Eliminar categoría</button></div>
    ${ui.eligiendoIcono ? `<div class="selector-iconos" role="listbox" aria-label="Icono de la categoría">${Object.entries(ICONOS_CATEGORIA).map(([k, n]) =>
      `<button class="${k === c.icono ? 'on' : ''}" data-elegir-icono="${k}" title="${esc(n)}" aria-label="${esc(n)}">${icono(k, 18)}</button>`).join('')}</div>` : ''}
    <p class="nota">Arrastra los marcadores para reordenarlos. Suéltalos en otra sección o en una categoría de la izquierda para moverlos. También puedes arrastrar las categorías para cambiar su orden en la barra.</p>
    ${c.sections.map((s, i) => `<div class="g-sec" data-gsec="${s.id}">
      <div class="g-sec-cab"><input value="${esc(s.name)}" data-sec-nombre="${s.id}" aria-label="Nombre de la sección">
        <button class="mini" data-sec-subir="${s.id}" title="Subir sección" ${i ? '' : 'disabled'}>${icono('arriba', 16)}</button>
        <button class="mini" data-sec-bajar="${s.id}" title="Bajar sección" ${i < c.sections.length - 1 ? '' : 'disabled'}>${icono('abajo', 16)}</button>
        <button class="mini" data-anadir-en="${s.id}" title="Añadir marcador aquí">${icono('mas', 16)}</button>
        <button class="mini rojo" data-borrar-sec="${s.id}" title="Eliminar sección">${icono('papelera', 16)}</button></div>
      ${s.links.map(filaHTML).join('') || '<div class="zona-vacia">Sección vacía: arrastra marcadores aquí</div>'}</div>`).join('')}`;
}
function clicGestor(e) {
  const t = e.target, d = Estado.datos;
  const cat = t.closest('[data-gcat]'); if (cat && !t.closest('#gNuevaCat')) { ui.gestorCat = cat.dataset.gcat; gestorFiltro = ''; $('#gFiltro').value = ''; pintarGestor(); return }
  if (t.closest('#gNuevaCat')) { const c = { id: U.id(), name: 'Nueva categoría', icono: 'carpeta', sections: [{ id: U.id(), name: 'General', links: [] }] }; d.cats.push(c); ui.gestorCat = c.id; Almacen.cambiado(); pintarGestor(); pintarCats(); $('[data-cat-nombre]').select(); return }
  const ed = t.closest('[data-editar]'); if (ed) { abrirDialogoEnlace({ enlaceId: ed.dataset.editar }); return }
  const bo = t.closest('[data-borrar]');
  if (bo) { const deshacer = instantanea(), loc = localizar(bo.dataset.borrar); loc.s.links.splice(loc.s.links.indexOf(loc.l), 1); Almacen.cambiado(); pintarGestor(); aviso(`«${loc.l.t}» eliminado`, () => { deshacer(); pintarGestor() }); return }
  const ae = t.closest('[data-anadir-en]'); if (ae) { abrirDialogoEnlace({ catId: ui.gestorCat, secId: ae.dataset.anadirEn }); return }
  const c = d.cats.find(x => x.id === ui.gestorCat);
  if (t.closest('[data-cambiar-icono]')) { ui.eligiendoIcono = !ui.eligiendoIcono; pintarGestor(); return }
  const ei = t.closest('[data-elegir-icono]');
  if (ei) { c.icono = ei.dataset.elegirIcono; ui.eligiendoIcono = false; Almacen.cambiado(); pintarGestor(); pintarCats(); return }
  const ns = t.closest('[data-nueva-sec]'); if (ns) { c.sections.push({ id: U.id(), name: 'Nueva sección', links: [] }); Almacen.cambiado(); pintarGestor(); $$('[data-sec-nombre]').pop().select(); return }
  const mover = (id, delta) => { const i = c.sections.findIndex(s => s.id === id); const [s] = c.sections.splice(i, 1); c.sections.splice(i + delta, 0, s); Almacen.cambiado(); pintarGestor() };
  const su = t.closest('[data-sec-subir]'); if (su) return mover(su.dataset.secSubir, -1);
  const ba = t.closest('[data-sec-bajar]'); if (ba) return mover(ba.dataset.secBajar, 1);
  const bs = t.closest('[data-borrar-sec]');
  if (bs) { const s = c.sections.find(x => x.id === bs.dataset.borrarSec); if (s.links.length && !confirm(`¿Eliminar la sección «${s.name}» y sus ${s.links.length} marcadores?`)) return; const deshacer = instantanea(); c.sections = c.sections.filter(x => x !== s); Almacen.cambiado(); pintarGestor(); aviso(`Sección «${s.name}» eliminada`, () => { deshacer(); pintarGestor() }); return }
  const bc = t.closest('[data-borrar-cat]');
  if (bc) { const n = c.sections.reduce((k, s) => k + s.links.length, 0); if (n && !confirm(`¿Eliminar la categoría «${c.name}» y sus ${n} marcadores?`)) return; const deshacer = instantanea(); d.cats = d.cats.filter(x => x !== c); ui.gestorCat = d.cats[0]?.id; Almacen.cambiado(); pintarGestor(); pintarCats(); aviso(`Categoría «${c.name}» eliminada`, () => { deshacer(); pintarGestor(); pintarCats() }) }
}
function cambioGestor(e) {
  const t = e.target, d = Estado.datos, c = d.cats.find(x => x.id === ui.gestorCat);
  if (t.dataset.catNombre) { c.name = t.value.trim() || 'Sin nombre' }
  else if (t.dataset.secNombre) { c.sections.find(s => s.id === t.dataset.secNombre).name = t.value.trim() || 'Sin nombre' }
  else return;
  Almacen.cambiado(); pintarGestor(); pintarCats();
}

/* =========================================================
   Ajustes
   ========================================================= */
let ciudadesEncontradas = [];
function abrirAjustes() {
  const f = $('#formAjustes'), g = GH.conf(), p = (Estado.datos || completar(datosVacios())).prefs;
  f.owner.value = g.owner || ''; f.repo.value = g.repo || ''; f.branch.value = g.branch || 'main'; f.token.value = g.token || '';
  f.pass.value = Local.get('inicio-pass') || Almacen.passSesion || '';
  $('#resProbarGh').textContent = '';
  f.ciudad.value = p.ciudad.nombre; $('#ciudadRes').innerHTML = '<option value="">— busca una ciudad —</option>'; ciudadesEncontradas = [];
  const fuentes = [...FUENTES_NOTICIAS, ...(p.fuentesExtra || [])];
  $('#casNoticias').innerHTML = fuentes.map(x => `<label><input type="checkbox" value="${esc(x.id)}" ${p.noticias.includes(x.id) ? 'checked' : ''}> ${esc(x.nombre)}${x.directa ? '' : ' <span class="nota" style="margin:0">(tarea)</span>'}</label>`).join('');
  $('#casLigas').innerHTML = LIGAS.map(x => `<label><input type="checkbox" value="${x.id}" ${p.ligas.includes(x.id) ? 'checked' : ''}> ${esc(x.nombre)}</label>`).join('');
  f.fondo.value = p.fondo; f.fondoUrl.value = p.fondoUrl || ''; $('#wFondoUrl').hidden = p.fondo !== 'url';
  f.w_tiempo.checked = p.widgets.tiempo; f.w_noticias.checked = p.widgets.noticias; f.w_deportes.checked = p.widgets.deportes;
  f.iconos.value = p.iconos || 'web';
  // Botón para la barra de marcadores: abre esta página con la web actual ya rellenada
  const base = location.origin + location.pathname;
  $('#bookmarklet').href = `javascript:(()=>{window.open('${base}?add='+encodeURIComponent(location.href)+'&t='+encodeURIComponent(document.title),'_blank')})()`;
  $('#dlgAjustes').showModal();
}
$('#btnAjustes').onclick = abrirAjustes;
$('#bookmarklet').onclick = e => { e.preventDefault(); aviso('Arrástralo a la barra de marcadores de Brave (no lo pulses aquí)') };
$('#formAjustes').fondo.onchange = e => $('#wFondoUrl').hidden = e.target.value !== 'url';
$('#btnProbarGh').onclick = async () => {
  const f = $('#formAjustes'); GH.guardarConf({ owner: f.owner.value.trim(), repo: f.repo.value.trim(), branch: f.branch.value.trim() || 'main', token: f.token.value.trim() });
  $('#resProbarGh').textContent = 'Probando…';
  try { $('#resProbarGh').textContent = await GH.probar() } catch { $('#resProbarGh').textContent = 'No se pudo conectar con GitHub.' }
};
// Búsqueda de ciudad (geocodificación de Open-Meteo)
let ciudadT;
$('#ciudadBusq').addEventListener('input', e => {
  clearTimeout(ciudadT); const q = e.target.value.trim(); if (q.length < 3) return;
  ciudadT = setTimeout(async () => {
    try {
      const r = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=es`)).json();
      ciudadesEncontradas = r.results || [];
      $('#ciudadRes').innerHTML = ciudadesEncontradas.map((c, i) => `<option value="${i}">${esc(c.name)}${c.admin1 ? ', ' + esc(c.admin1) : ''} (${esc(c.country_code || '')})</option>`).join('') || '<option value="">Sin resultados</option>';
    } catch { }
  }, 400);
});
$('#btnAnadirRss').onclick = () => {
  const n = $('#rssNombre').value.trim(), u = U.urlSegura($('#rssUrl').value.trim()); if (!n || !u) { aviso('Escribe un nombre y una dirección RSS válida'); return }
  if (!Estado.datos) Estado.datos = completar(datosVacios());
  const id = 'rss-' + U.id(); Estado.datos.prefs.fuentesExtra.push({ id, nombre: n, url: u }); Estado.datos.prefs.noticias.push(id);
  $('#casNoticias').insertAdjacentHTML('beforeend', `<label><input type="checkbox" value="${id}" checked> ${esc(n)}</label>`);
  $('#rssNombre').value = $('#rssUrl').value = '';
};
$('#dlgAjustes').addEventListener('close', async () => {
  if ($('#dlgAjustes').returnValue !== 'ok') return;
  const f = $('#formAjustes');
  const antes = GH.conf();
  GH.guardarConf({ owner: f.owner.value.trim(), repo: f.repo.value.trim(), branch: f.branch.value.trim() || 'main', token: f.token.value.trim() });
  const passAntes = Local.get('inicio-pass') || Almacen.passSesion || '', pass = f.pass.value;
  if (pass) Local.set('inicio-pass', pass); else Local.del('inicio-pass');
  Almacen.passSesion = pass || null;
  if (!Estado.datos) Estado.datos = completar(datosVacios());
  const p = Estado.datos.prefs;
  const notAntes = JSON.stringify(p.noticias);
  if (f.ciudad.value.trim() !== p.ciudad.nombre && ciudadesEncontradas.length) {
    const c = ciudadesEncontradas[+($('#ciudadRes').value || 0)]; if (c) p.ciudad = { nombre: c.name, lat: c.latitude, lon: c.longitude };
  }
  p.noticias = $$('#casNoticias input:checked').map(x => x.value);
  p.ligas = $$('#casLigas input:checked').map(x => x.value);
  p.fondo = f.fondo.value; p.fondoUrl = f.fondoUrl.value.trim();
  p.widgets = { tiempo: f.w_tiempo.checked, noticias: f.w_noticias.checked, deportes: f.w_deportes.checked };
  p.iconos = f.iconos.value;
  const ghNuevo = GH.listo() && (antes.token !== GH.conf().token || antes.repo !== GH.conf().repo || antes.owner !== GH.conf().owner);
  if (ghNuevo && !Estado.sha) {
    // Recién conectado: si el repositorio ya tiene marcadores, se cargan; si no, se suben los de este navegador
    try { const a = await GH.leer(GH.RUTA); if (a) { Estado.sha = a.sha; if (!confirm('Tu repositorio ya tiene marcadores guardados. ¿Quieres sustituirlos por los de este navegador?\n\nAceptar = subir los de aquí · Cancelar = cargar los del repositorio')) { await Almacen.cargar(pedirPass); pintarTodo(); return } } } catch { }
  }
  Almacen.cambiado();
  if (pass !== passAntes) aviso(pass ? 'Tus marcadores se guardarán cifrados' : 'Cifrado desactivado: el archivo se guardará sin cifrar');
  if (notAntes !== JSON.stringify(p.noticias) || ghNuevo) Almacen.subirConfigFeeds();
  Widgets.fondo(); pintarTodo();
});

/* ---------- Importar y exportar ---------- */
let modoImportar = 'sustituir';
document.addEventListener('click', e => { const b = e.target.closest('[data-importar]'); if (b) { modoImportar = b.dataset.importar; $('#archivoImportar').click() } });
$('#archivoImportar').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const texto = await f.text();
  let cats, dash = null, prefs = null;
  try {
    if (/^\s*\{/.test(texto)) { const j = completar(JSON.parse(texto)); cats = j.cats; dash = j.dashboard; prefs = j.prefs }
    else cats = importarNetscape(texto);
  } catch { aviso('No se pudo leer el archivo'); return }
  const n = cats.reduce((k, c) => k + c.sections.reduce((m, s) => m + s.links.length, 0), 0);
  if (!n) { aviso('El archivo no contiene marcadores'); return }
  const deshacer = Estado.datos ? instantanea() : null;
  if (!Estado.datos) Estado.datos = completar(datosVacios());
  if (modoImportar === 'sustituir') {
    Estado.datos.cats = cats;
    if (dash) Estado.datos.dashboard = dash; else if (!Estado.datos.dashboard.length) Estado.datos.dashboard = dashboardInicial(cats);
    if (prefs) Estado.datos.prefs = prefs;
  } else {
    // Añadir: se fusiona por nombre de categoría y sección, sin repetir direcciones
    const existentes = new Set(todosLosEnlaces().map(x => x.l.u));
    cats.forEach(c => {
      let dc = Estado.datos.cats.find(x => U.norm(x.name) === U.norm(c.name)); if (!dc) { Estado.datos.cats.push(c); return }
      c.sections.forEach(s => { let ds = dc.sections.find(x => U.norm(x.name) === U.norm(s.name)); if (!ds) { ds = { ...s, links: [] }; dc.sections.push(ds) } ds.links.push(...s.links.filter(l => !existentes.has(l.u))) });
    });
  }
  $('#dlgAjustes').open && $('#dlgAjustes').close('importado');
  Almacen.cambiado(); pintarTodo(); aviso(`${n} marcadores importados`, deshacer);
});
$('#btnExportarHtml').onclick = () => Estado.datos && descargar('marcadores-inicio.html', exportarNetscape(), 'text/html');
$('#btnExportarJson').onclick = () => Estado.datos && descargar('copia-inicio.json', JSON.stringify(Estado.datos, null, 1), 'application/json');

/* =========================================================
   Contraseña para abrir datos cifrados
   ========================================================= */
function pedirPass(error) {
  return new Promise(res => {
    const d = $('#dlgPass'), f = $('#formPass'); f.reset(); $('#passError').hidden = !error;
    d.onclose = () => { const p = f.pass.value; if (p && f.recordar.checked) Local.set('inicio-pass', p); res(p || null) };
    d.showModal(); f.pass.focus();
  });
}

/* =========================================================
   Arranque
   ========================================================= */
function pintarTodo() { pintarCats(); pintarMega(); pintarContenido(); pintarGestor() }
window.addEventListener('resize', () => document.documentElement.style.setProperty('--alto-barra', $('#barra').offsetHeight + 'px'));
let fondoPuesto = false;
Estado.alCambiar(() => { if (!fondoPuesto && Estado.datos) { fondoPuesto = true; Widgets.fondo() } });

(async function iniciar() {
  pintarIconosEstaticos();
  Widgets.reloj();
  Almacen.ponerEstado(GH.listo() ? 'pendiente' : 'local');
  let primera = true;
  Estado.alCambiar(() => { if (primera) { primera = false; pintarTodo() } else { pintarCats(); pintarMega(); if (!ui.editando && !document.activeElement?.closest('#contenido')) pintarContenido(); pintarGestor() } });
  await Almacen.cargar(pedirPass);
  if (!Estado.datos) { pintarTodo(); Widgets.fondo() }
  // ¿Venimos del botón "Guardar en mi inicio"? -> formulario relleno
  const q = new URLSearchParams(location.search);
  if (q.has('add')) {
    const titulo = (q.get('t') || '').split(/ [|\-–—·] /)[0].trim();
    abrirDialogoEnlace({ u: q.get('add'), t: titulo });
  }
})();
