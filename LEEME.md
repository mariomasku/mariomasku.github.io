# Página de inicio con megamenú

Página de inicio para Brave (o cualquier navegador) publicada en GitHub Pages:

- **Megamenú** animado: secciones en pestañas, tarjetas con favicon y descripción, y tus más visitados (pasa el ratón por la barra superior).
- **Bloques de accesos directos** en filas (IA, redes sociales, prensa…), editables con el botón del lápiz.
- **Gestor de marcadores**: crear, editar, borrar y reordenar arrastrando.
- **Botón «Guardar en mi inicio»** para guardar la web en la que estás mientras navegas.
- **Widgets en columnas**: tiempo, noticias y resultados deportivos, con la foto del día de fondo.
- Los cambios se guardan en `data/bookmarks.json` de tu repositorio, **cifrados** si pones una contraseña.

## Puesta en marcha (una sola vez)

### 1. Crear el repositorio y subir la web

Repositorio: **`mariomasku/mariomasku.github.io`** → la web quedará en **https://mariomasku.github.io/**.

1. Ese repositorio ya tiene un `index.html` (AI Hub OS). Si quieres conservarlo, muévelo antes a una subcarpeta
   (por ejemplo `ai-hub/index.html`, que quedaría en `https://mariomasku.github.io/ai-hub/`).
2. Sube **todo** el contenido de esta carpeta, incluidas las carpetas ocultas `.github` y el archivo `.nojekyll`.
   - En el Finder, pulsa `Cmd + Mayús + .` para ver los archivos ocultos antes de arrastrarlos.
   - O desde Terminal, dentro de esta carpeta:
     ```bash
     git init -b main && git add -A && git commit -m "Página de inicio"
     git remote add origin https://github.com/mariomasku/mariomasku.github.io.git
     git push -u origin main
     ```

### 2. Activar GitHub Pages

En el repositorio: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
En uno o dos minutos la web estará en `https://mariomasku.github.io/`.

La tarea automática (`.github/workflows/pagina.yml`) publica la web cada vez que guardas un cambio
y, cada 30 minutos, descarga las noticias de los periódicos que no se pueden leer directamente
desde el navegador (Marca, Xataka, El Mundo…) y la foto del día de Bing.

### 3. Crear el token para guardar cambios

1. GitHub → foto de perfil → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. **Repository access**: *Only select repositories* → elige `mariomasku.github.io`.
3. **Permissions → Repository permissions → Contents: Read and write**.
4. Elige una caducidad (por ejemplo, 1 año) y copia el token (`github_pat_…`).

> El token solo se guarda en tu navegador. Con estos permisos únicamente puede tocar este repositorio.

### 4. Configurar la página

1. Abre tu web → botón de **Ajustes** (arriba a la derecha).
2. Usuario (`mariomasku`) y repositorio (`mariomasku.github.io`) se rellenan solos; pega el token → **Probar conexión**.
3. **Recomendado**: escribe una **contraseña de cifrado**. Las webs de GitHub Pages son públicas
   y tus marcadores incluyen paneles de clientes, hostings, etc. Con contraseña, el archivo se guarda
   cifrado y nadie más puede leerlo.
4. **Guardar ajustes**.
5. Pulsa **Importar marcadores de Brave** y elige el archivo exportado
   (`bookmarks_19_12_26-brave-ordenados.html`). Se subirán a GitHub automáticamente (cifrados si pusiste contraseña).
6. Arrastra el botón **Guardar en mi inicio** (en Ajustes) a la barra de marcadores de Brave.

### 5. Ponerla como página de inicio en Brave

**Ajustes de Brave → Al iniciar → Abrir una página específica** y pega tu dirección.
Para la pestaña nueva, Brave no permite elegir una web; puedes usar una extensión de «Custom New Tab URL»
o activar **Mostrar el botón de inicio** y apuntarlo a tu web.

## Uso diario

| Quiero… | Cómo |
|---|---|
| Abrir un marcador | Pasa el ratón por una categoría de la barra superior, o escribe en el buscador (`/` para ir a él). |
| Buscar en internet | Escribe y pulsa Intro: busca en Brave Search. |
| Guardar la web en la que estoy | Pulsa **Guardar en mi inicio** en la barra de Brave, elige categoría y sección, y guarda. |
| Personalizar los bloques de accesos | Botón del **lápiz**: arrastra accesos y filas (desde el asa de puntos), renombra, añade o quita. Pulsa el lápiz otra vez para terminar. |
| Editar, mover o borrar marcadores | Botón de **lista** (Gestionar marcadores), o «Editar» dentro del megamenú. Al pulsar el icono de una categoría puedes cambiarlo. |
| Cambiar ciudad, noticias, ligas o fondo | Botón de **ajustes** (deslizadores). |

El punto de color de la barra indica el estado: verde = guardado en GitHub, amarillo = guardando, rojo = error, gris = solo en este navegador.

## Sobre los widgets de Brave

Los widgets de la pestaña nueva de Brave (Brave News, tiempo, fondos) son internos del navegador y
**no se pueden incrustar** en una web. Esta página los reproduce con servicios públicos equivalentes:

- **Tiempo**: [Open-Meteo](https://open-meteo.com), gratuito y sin registro.
- **Resultados**: marcadores públicos de ESPN (LaLiga, Champions, NBA…).
- **Noticias**: RSS de los periódicos. El País se lee directamente; el resto llega mediante la tarea automática.
- **Fondo**: foto del día de Wikimedia Commons o de Bing.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html`, `assets/` | La página. |
| `data/bookmarks.json` | Tus marcadores, dashboard y preferencias (lo crea la página al guardar). |
| `data/feeds-config.json` | Lista de periódicos para la tarea automática (no contiene datos personales). |
| `scripts/actualizar_feeds.py` | Descarga noticias y la foto de Bing en `data/feeds.json`. |
| `.github/workflows/pagina.yml` | Publica la web y refresca las noticias cada 30 minutos. |
