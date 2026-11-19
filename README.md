# Portfolio — Mateo Drault

Sitio estático (HTML + CSS + JavaScript), sin build ni dependencias que instalar.

## Ver en tu compu

Abrí una terminal dentro de esta carpeta y corré uno de estos:

```bash
python -m http.server 5173
```

```bash
npx serve .
```

Después entrá a http://localhost:5173. (No lo abras con doble clic en `index.html`: anda mejor con un servidor.)

## Subir a Vercel

Esta carpeta ya es un repositorio de git con su primer commit.

1. **Publicalo en GitHub.** Con GitHub Desktop: *File → Add local repository* → elegí esta carpeta → *Publish repository* (nombre sugerido: `portfolio`).
2. **Importalo en Vercel.** En vercel.com → *Add New → Project* → elegí el repositorio. Framework Preset: **Other**. No hace falta Build Command ni Output Directory. → **Deploy**.
3. **Cada cambio nuevo**: hacés commit y push desde GitHub Desktop y Vercel lo publica solo.

Alternativa sin GitHub: `npx vercel` dentro de la carpeta (te pide iniciar sesión) y `npx vercel --prod` para publicar.

Después podés ponerle tu propio dominio en *Settings → Domains* del proyecto en Vercel.

## Qué editar

- **Mail y links**: sección `#contacto` en `index.html` (mail, GitHub, LinkedIn e Instagram ya están cargados).
- **Textos de cada proyecto**: bloques "El proyecto", "Mi parte" y las tarjetas, en `index.html`.
- **Números** (scripts, líneas, precisión de los modelos): atributos `data-count` en `index.html`. Salen de los repositorios y de los resultados de evaluación; actualizalos si cambian.
- **Link de Horus AI**: verificá que `https://landing-horusai.vercel.app/` sea el correcto.
- **Palabras que rotan** (curioso, técnico, competitivo): array `words` en `js/main.js`, y la frase oculta para lectores de pantalla en `index.html`.
- **Colores**: variables al principio de `css/styles.css`.
- **Imágenes**: carpeta `assets/img`. `mateo.jpg` es la foto de "Sobre mí" (recortada y reducida; para cambiarla, reemplazá el archivo).

## Cómo está armado

- **Inicio, sobre mí y contacto**: fondo blanco, botones turquesa y telarañas suaves. Las telarañas se dibujan en canvas (`drawLattice` en `js/main.js`): óvalos que no se solapan dentro de una forma orgánica, con luz y sombra en el borde.
- **Capítulos de proyecto** (Nindō y Horus AI): estética Hextech, con esquinas cortadas, bordes dorados diagonales y una escena de entrada pegajosa. Las galerías avanzan hacia el costado mientras se hace scroll.
- **Animaciones**: letras y palabras que suben, frase que se enciende con el scroll, contadores, cursor propio, botones magnéticos, parallax y una barra de progreso.
- **Scroll suave**: usa Lenis desde un CDN (jsDelivr). Si no carga, el sitio funciona igual con el scroll normal.
- Respeta `prefers-reduced-motion`: sin animaciones para quien las desactiva en su sistema.
- Las tipografías vienen de Google Fonts (necesitan internet).

## Tierra del Fuego y aves

- Las fotos de `assets/img/aves` salen de las portadas de https://www.instagram.com/mateodrault_/ (copias de 640 px). Para cambiarlas o sumar más, reemplazá los archivos y editá los botones `.bird` en `index.html` (con sus textos `alt`).
- El mapa usa Leaflet con mosaicos de Esri (mapa gris claro, sin clave) y un tinte turquesa por CSS. Viaja de Sudamérica a Tierra del Fuego cuando la sección aparece. La marca está en `initMap` de `js/main.js` (`spot`); si querés una ciudad exacta (Ushuaia, Río Grande, Tolhuin), cambiá las coordenadas.
- Los mapas necesitan internet y muestran su atribución (obligatoria).

## Estructura

```
portfolio/
├─ index.html
├─ favicon.svg
├─ css/styles.css
├─ js/main.js
└─ assets/img/
```
