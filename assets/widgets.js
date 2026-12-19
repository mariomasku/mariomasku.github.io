/* =========================================================
   widgets.js · Reloj, tiempo, noticias, deportes y fondo
   Todo se carga desde servicios públicos y gratuitos que
   permiten leerse desde el navegador:
   - Tiempo: Open-Meteo (sin clave)
   - Deportes: marcadores públicos de ESPN
   - Noticias: RSS directos (El País, AS) o data/feeds.json,
     que genera la tarea automática de GitHub para el resto
   - Fondo: foto del día de Wikimedia o de Bing
   ========================================================= */
'use strict';

const Widgets = {
  /* ---------- Reloj y fecha ---------- */
  reloj() {
    const pintar = () => {
      const d = new Date();
      U.$('#reloj').textContent = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
      const f = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
      const h = d.getHours(), saludo = h < 6 ? 'Buenas noches' : h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
      U.$('#fecha').textContent = `${saludo} · ${f.charAt(0).toUpperCase() + f.slice(1)}`;
    };
    pintar(); setInterval(pintar, 10000);
  },

  /* Lectura con caché local: evita repetir peticiones durante "minutos" */
  async conCache(clave, minutos, cargar) {
    const c = Local.get('w-' + clave);
    if (c && Date.now() - c.t < minutos * 60000) return c.v;
    try { const v = await cargar(); Local.set('w-' + clave, { t: Date.now(), v }); return v }
    catch (e) { if (c) return c.v; throw e }
  },

  // data/feeds.json lo genera la tarea automática (si está activada)
  async feedsJson() {
    return this.conCache('feedsjson', 20, async () => {
      const r = await fetch(`data/feeds.json?t=${Math.floor(Date.now() / 600000)}`);
      if (!r.ok) throw new Error('sin feeds.json');
      return r.json();
    }).catch(() => null);
  },

  /* ---------- Tiempo ---------- */
  // Código de tiempo de Open-Meteo -> [icono, descripción]
  ICONOS_TIEMPO: { 0: ['sol', 'Despejado'], 1: ['solnube', 'Casi despejado'], 2: ['solnube', 'Parcialmente nuboso'], 3: ['nublado', 'Nublado'], 45: ['niebla', 'Niebla'], 48: ['niebla', 'Niebla'], 51: ['llovizna', 'Llovizna'], 53: ['llovizna', 'Llovizna'], 55: ['llovizna', 'Llovizna'], 61: ['lluvia', 'Lluvia débil'], 63: ['lluvia', 'Lluvia'], 65: ['lluvia', 'Lluvia fuerte'], 71: ['nieve', 'Nieve'], 73: ['nieve', 'Nieve'], 75: ['nieve', 'Nevada'], 80: ['llovizna', 'Chubascos'], 81: ['lluvia', 'Chubascos'], 82: ['tormenta', 'Chubascos fuertes'], 95: ['tormenta', 'Tormenta'], 96: ['tormenta', 'Tormenta con granizo'], 99: ['tormenta', 'Tormenta con granizo'] },
  async tiempo(caja) {
    const p = Estado.datos.prefs.ciudad;
    caja.innerHTML = `<div class="w-cab">${icono('termometro')} Tiempo en ${U.esc(p.nombre)}</div><div class="cargando">Cargando…</div>`;
    try {
      const d = await this.conCache(`tiempo-${p.lat},${p.lon}`, 20, async () => {
        const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5`);
        if (!r.ok) throw new Error('tiempo'); return r.json();
      });
      const ic = c => this.ICONOS_TIEMPO[c] || ['nublado', ''];
      const [em, txt] = ic(d.current.weather_code);
      const dias = d.daily.time.map((t, i) => {
        const nombre = i === 0 ? 'Hoy' : new Date(t + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short' });
        return `<div>${nombre}${icono(ic(d.daily.weather_code[i])[0], 22)}<b>${Math.round(d.daily.temperature_2m_max[i])}°</b>${Math.round(d.daily.temperature_2m_min[i])}°<br><small title="Probabilidad de lluvia">${icono('gota', 11)}${d.daily.precipitation_probability_max[i] ?? 0}%</small></div>`;
      }).join('');
      caja.innerHTML = `<div class="w-cab">${icono('termometro')} Tiempo en ${U.esc(p.nombre)}</div>
        <div class="tiempo-ahora">${icono(em, 44)}<span class="temp">${Math.round(d.current.temperature_2m)}°</span>
        <span class="det">${txt}<br>Sensación ${Math.round(d.current.apparent_temperature)}° · Viento ${Math.round(d.current.wind_speed_10m)} km/h<br>Humedad ${d.current.relative_humidity_2m}%</span></div>
        <div class="tiempo-dias">${dias}</div>`;
    } catch { caja.innerHTML = `<div class="w-cab">${icono('termometro')} Tiempo</div><div class="cargando">No se pudo cargar el tiempo.</div>` }
  },

  /* ---------- Noticias ---------- */
  fuentesActivas() {
    const p = Estado.datos.prefs;
    return [...FUENTES_NOTICIAS, ...(p.fuentesExtra || [])].filter(f => p.noticias.includes(f.id));
  },
  // Lee un RSS/Atom y devuelve [{t, u, fecha, img}]
  leerRss(xml) {
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    const items = [...doc.querySelectorAll('item, entry')];
    return items.slice(0, 15).map(it => {
      const txt = sel => it.querySelector(sel)?.textContent?.trim() || '';
      const enlace = it.querySelector('link')?.getAttribute('href') || txt('link');
      let img = '';
      const media = it.getElementsByTagNameNS('*', 'content')[0] || it.getElementsByTagNameNS('*', 'thumbnail')[0];
      if (media && media.getAttribute('url')) img = media.getAttribute('url');
      const enc = it.querySelector('enclosure[type^="image"]'); if (!img && enc) img = enc.getAttribute('url');
      if (!img) { const m = (txt('description') || txt('encoded')).match(/<img[^>]+src=["']([^"']+)/i); if (m) img = m[1] }
      return { t: txt('title'), u: enlace, fecha: txt('pubDate') || txt('published') || txt('updated'), img };
    }).filter(x => x.t && U.urlSegura(x.u));
  },
  async noticiasDe(f) {
    return this.conCache('rss-' + f.id, 15, async () => {
      // 1) Primero el archivo generado por la tarea automática  2) si no, lectura directa
      const fj = await this.feedsJson();
      if (fj && fj.noticias && fj.noticias[f.id]) return fj.noticias[f.id];
      const r = await fetch(f.url); if (!r.ok) throw new Error('rss');
      return this.leerRss(await r.text());
    });
  },
  haceCuanto(fecha) {
    const t = Date.parse(fecha); if (!t) return '';
    const m = Math.round((Date.now() - t) / 60000);
    return m < 60 ? `hace ${Math.max(m, 1)} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`;
  },
  async noticias(caja, fuente) {
    const fuentes = this.fuentesActivas();
    if (!fuentes.length) { caja.innerHTML = `<div class="w-cab">${icono('noticias')} Noticias</div><div class="cargando">Elige fuentes en Ajustes.</div>`; return }
    const actual = fuentes.find(f => f.id === fuente) ? fuente : 'todas';
    const pest = `<div class="pestanas"><button data-fuente="todas" class="${actual === 'todas' ? 'on' : ''}">Todas</button>${fuentes.map(f => `<button data-fuente="${U.esc(f.id)}" class="${actual === f.id ? 'on' : ''}">${U.esc(f.nombre)}</button>`).join('')}</div>`;
    caja.innerHTML = `<div class="w-cab">${icono('noticias')} Noticias</div>${pest}<div class="cargando">Cargando…</div>`;
    const elegidas = actual === 'todas' ? fuentes : fuentes.filter(f => f.id === actual);
    const res = await Promise.all(elegidas.map(f => this.noticiasDe(f).then(l => l.map(x => ({ ...x, fuente: f.nombre }))).catch(() => [])));
    let lista = res.flat().sort((a, b) => (Date.parse(b.fecha) || 0) - (Date.parse(a.fecha) || 0)).slice(0, 9);
    const fallidas = elegidas.filter((f, i) => !res[i].length).map(f => f.nombre);
    const html = lista.map(n => `<a class="noticia" href="${U.esc(n.u)}" target="_blank" rel="noopener">
        ${n.img && U.urlSegura(n.img) ? `<img src="${U.esc(n.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
        <span><span class="t">${U.esc(n.t)}</span><small>${U.esc(n.fuente)} · ${this.haceCuanto(n.fecha)}</small></span></a>`).join('');
    const aviso = fallidas.length ? `<p class="nota">Sin datos de ${U.esc(fallidas.join(', '))}: estas fuentes necesitan la tarea automática de GitHub (ver LEEME).</p>` : '';
    caja.innerHTML = `<div class="w-cab">${icono('noticias')} Noticias</div>${pest}${html || '<div class="cargando">No hay noticias disponibles.</div>'}${aviso}`;
    caja.onclick = e => { const b = e.target.closest('[data-fuente]'); if (b) this.noticias(caja, b.dataset.fuente) };
  },

  /* ---------- Deportes ---------- */
  async deportes(caja, liga) {
    const ligas = LIGAS.filter(l => Estado.datos.prefs.ligas.includes(l.id));
    if (!ligas.length) { caja.innerHTML = `<div class="w-cab">${icono('deporte')} Resultados</div><div class="cargando">Elige competiciones en Ajustes.</div>`; return }
    const actual = ligas.find(l => l.id === liga) || ligas[0];
    const pest = `<div class="pestanas">${ligas.map(l => `<button data-liga="${l.id}" class="${l.id === actual.id ? 'on' : ''}">${U.esc(l.nombre)}</button>`).join('')}</div>`;
    caja.innerHTML = `<div class="w-cab">${icono('deporte')} Resultados</div>${pest}<div class="cargando">Cargando…</div>`;
    try {
      const d = await this.conCache('espn-' + actual.id, 5, async () => {
        const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${actual.id}/scoreboard`);
        if (!r.ok) throw new Error('espn'); return r.json();
      });
      const evs = (d.events || []).slice(0, 10);
      const partidos = evs.map(ev => {
        const comp = ev.competitions[0], cs = comp.competitors;
        const local = cs.find(c => c.homeAway === 'home') || cs[0], visit = cs.find(c => c.homeAway === 'away') || cs[1];
        const st = ev.status.type, vivo = st.state === 'in', jugado = st.state !== 'pre';
        const hora = new Date(ev.date).toLocaleString('es-ES', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
        const equipo = (c, der) => `<span class="equipo ${der ? 'der' : ''}">${der ? '' : logo(c)}<span>${U.esc(c.team.shortDisplayName || c.team.displayName)}</span>${der ? logo(c) : ''}</span>`;
        const logo = c => c.team.logo ? `<img src="${U.esc(c.team.logo)}" alt="" loading="lazy">` : '';
        return `<div class="partido">${equipo(local)}<span class="marcador ${vivo ? 'vivo' : ''}">${jugado ? `${local.score} - ${visit.score}` : '–'}<small>${vivo ? U.esc(st.shortDetail) : jugado ? 'Final' : hora}</small></span>${equipo(visit, true)}</div>`;
      }).join('');
      caja.innerHTML = `<div class="w-cab">${icono('deporte')} Resultados</div>${pest}${partidos || '<div class="cargando">No hay partidos en esta jornada.</div>'}`;
    } catch { caja.innerHTML = `<div class="w-cab">${icono('deporte')} Resultados</div>${pest}<div class="cargando">No se pudieron cargar los resultados.</div>` }
    caja.onclick = e => { const b = e.target.closest('[data-liga]'); if (b) this.deportes(caja, b.dataset.liga) };
  },

  /* ---------- Fondo ---------- */
  async fondo() {
    const p = Estado.datos?.prefs || prefsPorDefecto();
    const f = U.$('#fondo'), cred = U.$('#credito');
    // Acepta una dirección o una lista: si una falla, prueba la siguiente
    const poner = (urls, credito) => {
      const lista = [].concat(urls).filter(Boolean); if (!lista.length) return;
      const img = new Image();
      img.onload = () => { f.style.backgroundImage = `url("${img.src.replace(/"/g, '%22')}")`; cred.innerHTML = credito || '' };
      img.onerror = () => { if (lista.length > 1) poner(lista.slice(1), credito) };
      img.src = lista[0];
    };
    cred.innerHTML = '';
    if (p.fondo === 'color') { f.style.backgroundImage = 'radial-gradient(1200px 700px at 20% 10%, #3b2a6b 0%, transparent 60%), radial-gradient(1000px 600px at 90% 90%, #12455a 0%, transparent 55%), linear-gradient(135deg,#14141c,#0d0d12)'; return }
    if (p.fondo === 'url' && U.urlSegura(p.fondoUrl)) { poner(p.fondoUrl, ''); return }
    if (p.fondo === 'bing') {
      const fj = await this.feedsJson();
      if (fj && fj.bing && fj.bing.url) { poner(fj.bing.url, `${icono('camara', 13)} ${U.esc(fj.bing.titulo || '')} <a href="${U.esc(fj.bing.enlace || 'https://www.bing.com')}" target="_blank" rel="noopener">Bing</a>`); return }
    }
    // Por defecto: foto del día de Wikimedia Commons
    try {
      const d = new Date(), ruta = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
      const j = await this.conCache('wiki-' + ruta, 720, async () => {
        const r = await fetch(`https://api.wikimedia.org/feed/v1/wikipedia/es/featured/${ruta}`); if (!r.ok) throw new Error('wiki'); return r.json();
      });
      const im = j.image; if (!im) throw new Error('sin imagen');
      // Wikimedia solo sirve tamaños estándar: se pide la versión de 1920 px
      // (pesa mucho menos que el original) y, si falla, el original
      const urls = [];
      if (im.thumbnail?.source && im.image?.width > 1920) urls.push(im.thumbnail.source.replace(/\/\d+px-/, '/1920px-'));
      urls.push(im.image?.source || im.thumbnail?.source);
      const autor = (im.artist?.text || '').replace(/\s+/g, ' ').slice(0, 60);
      poner(urls, `${icono('camara', 13)} ${U.esc(im.description?.text?.slice(0, 90) || 'Foto del día')}${autor ? ' · ' + U.esc(autor) : ''} · <a href="${U.esc(im.file_page || 'https://commons.wikimedia.org')}" target="_blank" rel="noopener">Wikimedia Commons</a>`);
    } catch { f.style.backgroundImage = 'linear-gradient(135deg,#1d1b3a,#0f2a33)' }
  },
};
