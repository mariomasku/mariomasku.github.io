/* =========================================================
   datos.js · Datos, almacenamiento y sincronización
   - Guarda los marcadores en data/bookmarks.json del repositorio
     de GitHub mediante la API (con un token personal).
   - Si hay contraseña, el archivo se guarda cifrado (AES-GCM).
   - Importa y exporta archivos de marcadores de Brave/Chrome/Firefox.
   ========================================================= */
'use strict';

/* ---------- Utilidades generales ---------- */
const U = {
  $: (s, r = document) => r.querySelector(s),
  $$: (s, r = document) => [...r.querySelectorAll(s)],
  esc: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  norm: s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
  id: () => Math.random().toString(36).slice(2, 10),
  host(u) { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return '' } },
  // Solo se permiten enlaces http(s): evita "javascript:" y similares
  urlSegura(u) { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null } catch { return null } },
  tono(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h },
  // Nombre legible a partir del dominio: "es.wallapop.com" -> "Wallapop"
  nombreDesdeHost(h) { const p = h.split('.'); const n = p.length > 1 ? p[p.length - 2] : p[0]; return n.charAt(0).toUpperCase() + n.slice(1) },
};

/* ---------- Almacenamiento local (protegido por si el navegador lo bloquea) ---------- */
const Local = {
  get(k, def = null) { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v) } catch { return def } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } },
  del(k) { try { localStorage.removeItem(k) } catch { } },
};

/* ---------- Preferencias por defecto ---------- */
const FUENTES_NOTICIAS = [
  // directa: true -> el navegador puede leerla sin intermediarios (permite CORS)
  { id: 'elpais', nombre: 'El País', url: 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada', directa: true },
  { id: 'elpais-tec', nombre: 'El País Tecnología', url: 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/tecnologia/portada', directa: true },
  { id: 'elpais-dep', nombre: 'El País Deportes', url: 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/deportes/portada', directa: true },
  { id: 'elmundo', nombre: 'El Mundo', url: 'https://e00-elmundo.uecdn.es/elmundo/rss/portada.xml' },
  { id: 'marca', nombre: 'Marca', url: 'https://e00-marca.uecdn.es/rss/portada.xml' },
  { id: 'xataka', nombre: 'Xataka', url: 'https://www.xataka.com/feedburner.xml' },
  { id: 'genbeta', nombre: 'Genbeta', url: 'https://www.genbeta.com/feedburner.xml' },
  { id: '20minutos', nombre: '20minutos', url: 'https://www.20minutos.es/rss/' },
];
const LIGAS = [
  { id: 'soccer/esp.1', nombre: 'LaLiga' },
  { id: 'soccer/esp.2', nombre: 'LaLiga Hypermotion' },
  { id: 'soccer/uefa.champions', nombre: 'Champions' },
  { id: 'soccer/uefa.europa', nombre: 'Europa League' },
  { id: 'soccer/eng.1', nombre: 'Premier League' },
  { id: 'soccer/ita.1', nombre: 'Serie A' },
  { id: 'basketball/nba', nombre: 'NBA' },
  { id: 'basketball/euroleague', nombre: 'Euroliga' },
];
function prefsPorDefecto() {
  return {
    ciudad: { nombre: 'Córdoba', lat: 37.8882, lon: -4.7794 },
    noticias: ['elpais', 'elpais-dep', 'xataka', 'marca'],
    fuentesExtra: [],
    ligas: ['soccer/esp.1', 'soccer/uefa.champions', 'basketball/nba'],
    fondo: 'wiki', fondoUrl: '',
    widgets: { tiempo: true, noticias: true, deportes: true },
    iconos: 'web',
  };
}

/* ---------- Estado de la aplicación ---------- */
const Estado = {
  datos: null,        // { version, cats:[...], dashboard:[...], prefs:{...} }
  sha: null,          // versión del archivo en GitHub (necesaria para sobrescribir)
  cifrado: false,
  oyentes: [],
  alCambiar(fn) { this.oyentes.push(fn) },
  avisar() { this.oyentes.forEach(fn => fn()) },
};

function datosVacios() {
  return { version: 1, cats: [], dashboard: [], prefs: prefsPorDefecto() };
}
// Asegura que los datos tienen todos los campos (por si vienen de una versión anterior)
function completar(d) {
  d = d || datosVacios();
  d.cats = d.cats || []; d.dashboard = d.dashboard || [];
  d.prefs = Object.assign(prefsPorDefecto(), d.prefs || {});
  d.prefs.widgets = Object.assign(prefsPorDefecto().widgets, d.prefs.widgets || {});
  // Sin emoticonos: las categorías usan un icono de línea y se limpian los nombres
  d.cats.forEach(c => {
    c.id ||= U.id(); c.sections ||= [];
    if (!c.icono) c.icono = iconoPara(c.name); delete c.emoji;
    c.name = sinEmojis(c.name) || 'Sin nombre';
    c.sections.forEach(s => { s.id ||= U.id(); s.links ||= []; s.name = sinEmojis(s.name) || 'General'; s.links.forEach(l => { l.id ||= U.id(); l.t = sinEmojis(l.t) || U.nombreDesdeHost(U.host(l.u)) }) });
  });
  d.dashboard.forEach(b => { b.id ||= U.id(); b.title = sinEmojis(b.title) || 'Accesos'; b.links ||= []; b.links.forEach(l => { l.id ||= U.id(); l.t = sinEmojis(l.t) || U.nombreDesdeHost(U.host(l.u)) }) });
  return d;
}
// Recorre todos los enlaces: devuelve [{l, c, s}]
function todosLosEnlaces() {
  const out = [];
  (Estado.datos?.cats || []).forEach(c => c.sections.forEach(s => s.links.forEach(l => out.push({ l, c, s }))));
  return out;
}

/* ---------- Cifrado (contraseña -> clave AES-GCM con PBKDF2) ---------- */
const Cripto = {
  b64(buf) { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s) },
  deb64(s) { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u },
  async clave(pass, sal) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async cifrar(texto, pass) {
    const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const k = await this.clave(pass, sal);
    const datos = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(texto));
    return JSON.stringify({ cifrado: 'aes-gcm-pbkdf2', sal: this.b64(sal), iv: this.b64(iv), datos: this.b64(datos) });
  },
  async descifrar(obj, pass) {
    const k = await this.clave(pass, this.deb64(obj.sal));
    const plano = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this.deb64(obj.iv) }, k, this.deb64(obj.datos));
    return new TextDecoder().decode(plano);
  },
};

/* ---------- Conexión con GitHub ---------- */
const GH = {
  RUTA: 'data/bookmarks.json',
  RUTA_FEEDS: 'data/feeds-config.json',
  // Configuración guardada solo en este navegador
  conf() {
    const c = Local.get('inicio-gh', {}) || {};
    // Si la web está en usuario.github.io/repo, se deduce sola
    if (!c.owner && /\.github\.io$/.test(location.hostname)) c.owner = location.hostname.split('.')[0];
    if (!c.repo && /\.github\.io$/.test(location.hostname)) c.repo = location.pathname.split('/').filter(Boolean)[0] || location.hostname;
    c.branch ||= 'main';
    return c;
  },
  guardarConf(c) { Local.set('inicio-gh', c) },
  listo() { const c = this.conf(); return !!(c.owner && c.repo && c.token) },
  async api(ruta, opts = {}) {
    const c = this.conf();
    const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}${ruta}`, {
      ...opts,
      headers: { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${c.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.headers || {}) },
      cache: 'no-store',
    });
    return r;
  },
  // Lee un archivo del repositorio. Devuelve {texto, sha} o null si no existe
  async leer(ruta) {
    const c = this.conf();
    const r = await this.api(`/contents/${ruta}?ref=${encodeURIComponent(c.branch)}&t=${Date.now()}`);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`GitHub respondió ${r.status}`);
    const j = await r.json();
    const bytes = Cripto.deb64(j.content.replace(/\n/g, ''));
    return { texto: new TextDecoder().decode(bytes), sha: j.sha };
  },
  // Escribe (crea o actualiza) un archivo con un commit
  async escribir(ruta, texto, sha, mensaje) {
    const c = this.conf();
    const cuerpo = { message: mensaje, content: Cripto.b64(new TextEncoder().encode(texto)), branch: c.branch };
    if (sha) cuerpo.sha = sha;
    const r = await this.api(`/contents/${ruta}`, { method: 'PUT', body: JSON.stringify(cuerpo), headers: { 'Content-Type': 'application/json' } });
    if (!r.ok) { const e = new Error(`GitHub respondió ${r.status}`); e.status = r.status; throw e }
    return (await r.json()).content.sha;
  },
  async probar() {
    const r = await this.api('');
    if (r.status === 401) return 'El token no es válido o ha caducado.';
    if (r.status === 404) return 'No encuentro el repositorio (revisa el nombre y que el token tenga acceso a él).';
    if (!r.ok) return `Error ${r.status}.`;
    const j = await r.json();
    return j.permissions && j.permissions.push === false ? 'Conectado, pero el token no tiene permiso de escritura.' : 'Conectado correctamente.';
  },
};

/* ---------- Carga y guardado de los marcadores ---------- */
const Almacen = {
  estado: 'local', // local | ok | guardando | pendiente | error
  temporizador: null,
  alEstado: () => { },
  ponerEstado(e, txt) { this.estado = e; this.alEstado(e, txt) },

  // Convierte el texto del archivo en datos (descifrando si hace falta)
  async interpretar(texto, pedirPass) {
    let obj = JSON.parse(texto);
    if (obj && obj.cifrado) {
      Estado.cifrado = true;
      let pass = Local.get('inicio-pass');
      for (let intento = 0; intento < 5; intento++) {
        if (!pass) pass = await pedirPass(intento > 0);
        if (!pass) throw new Error('Sin contraseña');
        try { const plano = await Cripto.descifrar(obj, pass); Almacen.passSesion = pass; return completar(JSON.parse(plano)) }
        catch { pass = null; Local.del('inicio-pass') }
      }
      throw new Error('Contraseña incorrecta');
    }
    Estado.cifrado = false;
    return completar(obj);
  },

  // 1) Muestra al instante la copia local  2) Trae la versión más reciente
  async cargar(pedirPass) {
    const cache = Local.get('inicio-cache');
    if (cache) { Estado.datos = completar(cache); Estado.avisar() }
    try {
      let archivo = null;
      if (GH.listo()) archivo = await GH.leer(GH.RUTA);
      else {
        // Sin token: se lee el archivo publicado en GitHub Pages
        const r = await fetch(`${GH.RUTA}?t=${Date.now()}`, { cache: 'no-store' });
        if (r.ok) archivo = { texto: await r.text(), sha: null };
      }
      if (archivo) {
        Estado.datos = await this.interpretar(archivo.texto, pedirPass);
        Estado.sha = archivo.sha;
        if (Local.get('inicio-pendiente')) {
          // Hay cambios hechos sin conexión: se conservan los locales y se suben
          Estado.datos = completar(cache); this.programar(0);
        } else Local.set('inicio-cache', Estado.datos);
        this.ponerEstado(GH.listo() ? 'ok' : 'local');
      } else if (!cache) Estado.datos = null; // primera vez: no hay nada
      Estado.avisar();
    } catch (e) {
      console.warn('No se pudo cargar desde GitHub:', e);
      this.ponerEstado('error', 'Sin conexión con GitHub');
      if (!Estado.datos) Estado.avisar();
    }
  },

  // Guarda en local al instante y en GitHub tras una pausa (agrupa varios cambios)
  cambiado() {
    Local.set('inicio-cache', Estado.datos);
    Local.set('inicio-pendiente', true);
    // (no se repinta aquí: quien hace el cambio ya actualiza lo que toca)
    this.programar(1500);
  },
  programar(ms) {
    clearTimeout(this.temporizador);
    if (!GH.listo()) { this.ponerEstado('local'); return }
    this.ponerEstado('pendiente');
    this.temporizador = setTimeout(() => this.subir(), ms);
  },
  async subir(reintento = false) {
    if (!GH.listo() || !Estado.datos) return;
    this.ponerEstado('guardando');
    try {
      let texto = JSON.stringify(Estado.datos, null, 1);
      const pass = Local.get('inicio-pass') || this.passSesion;
      if (pass) { texto = await Cripto.cifrar(texto, pass); Estado.cifrado = true } else Estado.cifrado = false;
      Estado.sha = await GH.escribir(GH.RUTA, texto, Estado.sha, 'Actualiza marcadores desde la página de inicio');
      Local.del('inicio-pendiente');
      this.ponerEstado('ok');
    } catch (e) {
      // 409/422: el archivo cambió en otro sitio -> se toma el sha nuevo y se reintenta una vez
      if (!reintento && (e.status === 409 || e.status === 422)) {
        try { const a = await GH.leer(GH.RUTA); Estado.sha = a ? a.sha : null; return this.subir(true) } catch { }
      }
      console.warn('No se pudo guardar en GitHub:', e);
      this.ponerEstado('error', 'No se pudo guardar');
    }
  },
  // Lista de fuentes RSS para la tarea automática de GitHub (archivo público, sin datos personales)
  async subirConfigFeeds() {
    if (!GH.listo()) return;
    const p = Estado.datos.prefs;
    const todas = [...FUENTES_NOTICIAS, ...(p.fuentesExtra || [])].filter(f => p.noticias.includes(f.id));
    const texto = JSON.stringify({ fuentes: todas.map(f => ({ id: f.id, nombre: f.nombre, url: f.url })) }, null, 2);
    try { const a = await GH.leer(GH.RUTA_FEEDS); if (!a || a.texto.trim() !== texto.trim()) await GH.escribir(GH.RUTA_FEEDS, texto, a && a.sha, 'Actualiza fuentes de noticias') }
    catch (e) { console.warn('No se pudo guardar la lista de fuentes:', e) }
  },
};

/* ---------- Importar archivos de marcadores (formato Netscape) ---------- */
// Icono de línea que corresponde a cada categoría según su nombre
const ICONO_POR_NOMBRE = [
  [/\bia\b|intelig/i, 'ia'], [/m[uú]sic/i, 'musica'], [/compra|tienda/i, 'carrito'], [/dise[ñn]o/i, 'diseno'], [/dev|desarroll|program|c[oó]digo/i, 'codigo'],
  [/proyect/i, 'carpeta'], [/news|noticia|rrss|prensa/i, 'noticias'], [/formaci|estudi|curso/i, 'formacion'], [/cloud|nube|google/i, 'nube'],
  [/descarg|tools|software/i, 'descarga'], [/viaj/i, 'avion'], [/emple|trabaj/i, 'maletin'], [/tr[aá]mit|hogar|finanz/i, 'edificio'], [/ocio|cine|serie/i, 'ocio'],
  [/juego/i, 'juego'], [/deport/i, 'deporte'], [/red(es)? social/i, 'chat'],
];
function iconoPara(nombre) { for (const [re, i] of ICONO_POR_NOMBRE) if (re.test(nombre)) return i; return 'carpeta' }

// Algunos archivos traen texto escapado dos veces ("Spinnin&#x27;s"): se decodifica
function deshacerEntidades(t) {
  if (!/&(#x?[0-9a-f]+|[a-z]+);/i.test(t)) return t;
  const el = document.createElement('textarea'); el.innerHTML = t; return el.value;
}
function importarNetscape(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const cats = [];
  // Lee una lista <DL> y devuelve [{tipo:'carpeta',nombre,hijos} | {tipo:'enlace',...}]
  const leerDL = dl => {
    const out = [];
    for (const dt of dl.children) {
      if (dt.tagName !== 'DT') continue;
      const h3 = dt.querySelector(':scope > h3'), a = dt.querySelector(':scope > a');
      if (h3) { const sub = dt.querySelector(':scope > dl'); out.push({ tipo: 'carpeta', nombre: h3.textContent.trim(), hijos: sub ? leerDL(sub) : [] }) }
      else if (a) out.push({ tipo: 'enlace', u: a.getAttribute('href'), t: sinEmojis(deshacerEntidades(a.textContent.trim())), ic: a.getAttribute('icon') || '' });
    }
    return out;
  };
  const raiz = doc.querySelector('dl');
  if (!raiz) return cats;
  let nivel = leerDL(raiz);
  // Si todo está dentro de "Barra de marcadores" (o similar), se entra en ella
  while (nivel.length === 1 && nivel[0].tipo === 'carpeta') nivel = nivel[0].hijos;
  // Convierte un elemento enlace al formato interno (separando "Nombre — descripción")
  const enlace = x => {
    const u = U.urlSegura(x.u); if (!u) return null;
    let [t, ...resto] = x.t.split(' — ');
    const l = { id: U.id(), t: (t || U.nombreDesdeHost(U.host(u))).trim(), de: resto.join(' — ').trim(), u };
    if (/^data:image\//.test(x.ic) && x.ic.length < 12000) l.ic = x.ic;
    return l;
  };
  // Aplana subcarpetas profundas: "Utilidades › Paletas de color"
  const recoger = (hijos, prefijo, cat) => {
    const sueltos = hijos.filter(h => h.tipo === 'enlace').map(enlace).filter(Boolean);
    if (sueltos.length) {
      const nombre = prefijo || 'General';
      let s = cat.sections.find(x => x.name === nombre);
      if (!s) { s = { id: U.id(), name: nombre, links: [] }; cat.sections.push(s) }
      s.links.push(...sueltos);
    }
    hijos.filter(h => h.tipo === 'carpeta').forEach(h => recoger(h.hijos, prefijo ? `${prefijo} › ${sinEmojis(h.nombre)}` : sinEmojis(h.nombre), cat));
  };
  const sueltosRaiz = nivel.filter(h => h.tipo === 'enlace');
  if (sueltosRaiz.length) { const c = { id: U.id(), name: 'Barra', icono: 'estrella', sections: [] }; recoger(sueltosRaiz, '', c); cats.push(c) }
  nivel.filter(h => h.tipo === 'carpeta').forEach(h => {
    const nombre = sinEmojis(h.nombre) || 'Carpeta';
    const c = { id: U.id(), name: nombre, icono: iconoPara(nombre), sections: [] };
    recoger(h.hijos, '', c);
    // "General" (enlaces sueltos de la categoría) va primero
    c.sections.sort((a, b) => (a.name === 'General' ? -1 : 0) - (b.name === 'General' ? -1 : 0));
    if (c.sections.length) cats.push(c);
  });
  return cats;
}

// Dashboard inicial: IA, redes sociales y prensa, a partir de las secciones importadas
function dashboardInicial(cats) {
  const buscarSec = re => { for (const c of cats) for (const s of c.sections) if (re.test(s.name)) return s; return null };
  const copia = l => ({ id: U.id(), t: l.t, u: l.u, ...(l.ic ? { ic: l.ic } : {}) });
  const bloques = [];
  const ia = buscarSec(/chats|asistentes/i);
  if (ia) bloques.push({ id: U.id(), title: 'Inteligencia artificial', links: ia.links.slice(0, 8).map(copia) });
  const rrss = buscarSec(/redes sociales/i);
  if (rrss) bloques.push({ id: U.id(), title: 'Redes sociales', links: rrss.links.slice(0, 8).map(copia) });
  const prensa = [...(buscarSec(/noticias/i)?.links || []), ...(buscarSec(/deportes/i)?.links || [])];
  if (prensa.length) bloques.push({ id: U.id(), title: 'Prensa', links: prensa.slice(0, 10).map(copia) });
  return bloques;
}

/* ---------- Exportar ---------- */
function exportarNetscape() {
  const ahora = Math.floor(Date.now() / 1000), e = U.esc;
  let h = `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Bookmarks</TITLE>\n<H1>Marcadores</H1>\n<DL><p>\n`;
  Estado.datos.cats.forEach(c => {
    h += `    <DT><H3 ADD_DATE="${ahora}">${e(c.name)}</H3>\n    <DL><p>\n`;
    c.sections.forEach(s => {
      h += `        <DT><H3 ADD_DATE="${ahora}">${e(s.name)}</H3>\n        <DL><p>\n`;
      s.links.forEach(l => h += `            <DT><A HREF="${e(l.u)}" ADD_DATE="${ahora}"${l.ic ? ` ICON="${e(l.ic)}"` : ''}>${e(l.t + (l.de ? ' — ' + l.de : ''))}</A>\n`);
      h += `        </DL><p>\n`;
    });
    h += `    </DL><p>\n`;
  });
  return h + '</DL><p>\n';
}
function descargar(nombre, texto, tipo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nombre; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 1000);
}
