/* =========================================================
   iconos.js · Iconos de línea (SVG) usados en toda la página
   Sustituyen a los emoticonos. Todos se dibujan sobre una
   cuadrícula de 24x24 con trazo, para que se vean nítidos a
   cualquier tamaño y tomen el color del texto.
   ========================================================= */
'use strict';

const ICONOS = {
  // Interfaz
  mas: '<path d="M12 5v14M5 12h14"/>',
  lapiz: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  ajustes: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  cerrar: '<path d="M18 6 6 18M6 6l12 12"/>',
  papelera: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
  abrir: '<path d="M7 17 17 7M8 7h9v9"/>',
  arriba: '<path d="m18 15-6-6-6 6"/>',
  abajo: '<path d="m6 9 6 6 6-6"/>',
  derecha: '<path d="m9 18 6-6-6-6"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  asa: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  marcador: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  candado: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  camara: '<path d="M3 8a2 2 0 0 1 2-2h2l2-3h6l2 3h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/>',
  rayo: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bloques: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/>',
  // Categorías
  ia: '<rect x="5" y="7" width="14" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9.5 16h5M2 12h3M19 12h3"/>',
  musica: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  carrito: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.5L22 8H6.2"/>',
  diseno: '<path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4 4h-2.5a1.5 1.5 0 0 0-1 2.6c.6.6.5 1.4.2 2A2 2 0 0 1 12 22z"/><circle cx="7.5" cy="11" r="1"/><circle cx="11" cy="7" r="1"/><circle cx="16" cy="8" r="1"/>',
  codigo: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
  carpeta: '<path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  noticias: '<path d="M4 4h13v16H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3"/>',
  formacion: '<path d="M22 10 12 5 2 10l10 5z"/><path d="M6 12v5c3 2.5 9 2.5 12 0v-5M22 10v6"/>',
  nube: '<path d="M17.5 19a4.5 4.5 0 1 0-1.3-8.8A6 6 0 0 0 4.5 12 3.5 3.5 0 0 0 6 19z"/>',
  descarga: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  avion: '<path d="M17.8 19.2 16 11l3.5-3.5c1.5-1.5 2-3.5 1.5-4.5-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  maletin: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>',
  edificio: '<path d="M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10l10-6 10 6"/>',
  ocio: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="m2 6 4-4M8 6l4-4M14 6l4-4M2 11h20"/>',
  estrella: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  corazon: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
  casa: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  libro: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  juego: '<rect x="2" y="7" width="20" height="12" rx="4"/><path d="M7 11v4M5 13h4M15 12h.01M18 14h.01"/>',
  deporte: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  // Tiempo
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  solnube: '<path d="M12 2v2M4.9 4.9l1.4 1.4M2 12h2M19.1 4.9l-1.4 1.4"/><path d="M15.9 13A4 4 0 0 0 8 12"/><path d="M17 20H9a4 4 0 1 1 .9-7.9A5 5 0 0 1 19.6 14 3 3 0 0 1 17 20z"/>',
  nublado: '<path d="M17.5 19a4.5 4.5 0 1 0-1.3-8.8A6 6 0 0 0 4.5 12 3.5 3.5 0 0 0 6 19z"/>',
  niebla: '<path d="M4 8h16M2 12h20M5 16h14M8 20h8"/>',
  llovizna: '<path d="M17.5 15a4.5 4.5 0 1 0-1.3-8.8A6 6 0 0 0 4.5 8 3.5 3.5 0 0 0 6 15"/><path d="M8 19v1M12 18v1M16 19v1"/>',
  lluvia: '<path d="M17.5 15a4.5 4.5 0 1 0-1.3-8.8A6 6 0 0 0 4.5 8 3.5 3.5 0 0 0 6 15"/><path d="m8 17-1 4M12 17l-1 4M16 17l-1 4"/>',
  nieve: '<path d="M17.5 15a4.5 4.5 0 1 0-1.3-8.8A6 6 0 0 0 4.5 8 3.5 3.5 0 0 0 6 15"/><path d="M8 18h.01M12 20h.01M16 18h.01M10 22h.01M14 22h.01"/>',
  tormenta: '<path d="M17.5 15a4.5 4.5 0 1 0-1.3-8.8A6 6 0 0 0 4.5 8 3.5 3.5 0 0 0 6 15"/><path d="m13 12-3 5h4l-3 5"/>',
  gota: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  termometro: '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',
  viento: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>',
};

// Iconos que se pueden elegir para una categoría (nombre visible -> clave)
const ICONOS_CATEGORIA = {
  ia: 'Inteligencia artificial', musica: 'Música', carrito: 'Compras', diseno: 'Diseño', codigo: 'Código',
  carpeta: 'Carpeta', noticias: 'Noticias', formacion: 'Formación', nube: 'Nube', descarga: 'Descargas',
  avion: 'Viajes', maletin: 'Trabajo', edificio: 'Trámites', ocio: 'Ocio', juego: 'Juegos', deporte: 'Deporte',
  chat: 'Redes', libro: 'Lectura', casa: 'Hogar', corazon: 'Favoritos', estrella: 'Destacados', globo: 'Web',
};

// Devuelve el SVG de un icono. "t" = tamaño en píxeles
function icono(nombre, t = 18, extra = '') {
  const d = ICONOS[nombre] || ICONOS.carpeta;
  return `<svg class="ico ${extra}" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}

// Quita emoticonos de un texto (y los espacios que dejan)
function sinEmojis(t) {
  return String(t || '').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D\u20E3【】]/gu, '').replace(/\s{2,}/g, ' ').trim();
}

// Rellena los elementos con data-ico="nombre" (botones fijos del HTML)
function pintarIconosEstaticos(raiz = document) {
  raiz.querySelectorAll('[data-ico]').forEach(el => { el.innerHTML = icono(el.dataset.ico, +(el.dataset.t || 18)) + el.innerHTML });
}
