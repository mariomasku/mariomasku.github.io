"""
Descarga las noticias (RSS) y la foto del día de Bing y las guarda en
data/feeds.json para que la página de inicio pueda mostrarlas.

Hace falta porque muchos periódicos no dejan que un navegador lea su RSS
desde otra web (bloqueo CORS). Aquí lo lee el servidor de GitHub, que no
tiene esa limitación.

Las fuentes se leen de data/feeds-config.json, que la propia página
actualiza al cambiar las noticias en Ajustes.
"""
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CONFIG = RAIZ / "data" / "feeds-config.json"
SALIDA = RAIZ / "data" / "feeds.json"
AGENTE = "Mozilla/5.0 (pagina-de-inicio; +https://pages.github.com)"

# Fuentes por defecto si todavía no existe data/feeds-config.json
POR_DEFECTO = [
    {"id": "elpais", "nombre": "El País", "url": "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada"},
    {"id": "elpais-dep", "nombre": "El País Deportes", "url": "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/deportes/portada"},
    {"id": "xataka", "nombre": "Xataka", "url": "https://www.xataka.com/feedburner.xml"},
    {"id": "marca", "nombre": "Marca", "url": "https://e00-marca.uecdn.es/rss/portada.xml"},
    {"id": "elmundo", "nombre": "El Mundo", "url": "https://e00-elmundo.uecdn.es/elmundo/rss/portada.xml"},
    {"id": "genbeta", "nombre": "Genbeta", "url": "https://www.genbeta.com/feedburner.xml"},
    {"id": "20minutos", "nombre": "20minutos", "url": "https://www.20minutos.es/rss/"},
]


def descargar(url: str) -> bytes:
    """Descarga una dirección siguiendo redirecciones, con un límite de tiempo."""
    peticion = urllib.request.Request(url, headers={"User-Agent": AGENTE})
    with urllib.request.urlopen(peticion, timeout=20) as respuesta:
        return respuesta.read()


def sin_espacio(etiqueta: str) -> str:
    """Quita el espacio de nombres XML: '{http://...}title' -> 'title'."""
    return etiqueta.rsplit("}", 1)[-1]


def leer_rss(xml: bytes) -> list[dict]:
    """Convierte un RSS o Atom en una lista de noticias {t, u, fecha, img}."""
    raiz = ET.fromstring(xml)
    noticias = []
    for item in raiz.iter():
        if sin_espacio(item.tag) not in ("item", "entry"):
            continue
        datos = {"t": "", "u": "", "fecha": "", "img": ""}
        for hijo in item:
            nombre = sin_espacio(hijo.tag)
            texto = (hijo.text or "").strip()
            if nombre == "title":
                datos["t"] = texto
            elif nombre == "link":
                datos["u"] = hijo.get("href") or texto
            elif nombre in ("pubDate", "published", "updated") and not datos["fecha"]:
                datos["fecha"] = texto
            elif nombre in ("content", "thumbnail") and hijo.get("url") and not datos["img"]:
                datos["img"] = hijo.get("url")
            elif nombre == "enclosure" and (hijo.get("type") or "").startswith("image") and not datos["img"]:
                datos["img"] = hijo.get("url")
            elif nombre in ("description", "encoded") and not datos["img"]:
                encontrada = re.search(r'<img[^>]+src=["\']([^"\']+)', texto)
                if encontrada:
                    datos["img"] = encontrada.group(1)
        if datos["t"] and datos["u"].startswith("http"):
            noticias.append(datos)
        if len(noticias) >= 15:
            break
    return noticias


def foto_bing() -> dict | None:
    """Foto del día de Bing (la misma que usa su portada)."""
    datos = json.loads(descargar("https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=es-ES"))
    imagen = datos["images"][0]
    return {
        "url": "https://www.bing.com" + imagen["urlbase"] + "_UHD.jpg",
        "titulo": imagen.get("title") or imagen.get("copyright", ""),
        "enlace": imagen.get("copyrightlink") or "https://www.bing.com",
    }


def main() -> None:
    fuentes = POR_DEFECTO
    if CONFIG.exists():
        fuentes = json.loads(CONFIG.read_text(encoding="utf-8")).get("fuentes") or POR_DEFECTO

    resultado = {"actualizado": datetime.now(timezone.utc).isoformat(), "noticias": {}, "bing": None}
    for fuente in fuentes:
        try:
            resultado["noticias"][fuente["id"]] = leer_rss(descargar(fuente["url"]))
            print(f"✓ {fuente['nombre']}: {len(resultado['noticias'][fuente['id']])} noticias")
        except Exception as error:  # una fuente caída no debe parar el resto
            print(f"✗ {fuente['nombre']}: {error}")
    try:
        resultado["bing"] = foto_bing()
        print("✓ Foto de Bing")
    except Exception as error:
        print(f"✗ Foto de Bing: {error}")

    SALIDA.write_text(json.dumps(resultado, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
