#!/usr/bin/env node
/*
 * Genera una página de compartir por artículo del blog: compartir/<slug>.html
 *
 * Cada página tiene sus propias metaetiquetas (título, descripción e imagen) para que
 * Facebook, WhatsApp e Instagram muestren la vista previa correcta del artículo.
 * El blog pinta los artículos con JavaScript, así que sin esta página todos los
 * enlaces mostrarían la misma vista previa genérica.
 *
 * Los datos salen del objeto ARTICULOS de blog.html (fuente única).
 * Uso:  cd scripts && npm install && node generar-compartir.js
 */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://serviciosseguros.co';

function escapar(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
// Imagen de vista previa específica cuando ya existe una optimizada para redes.
const IMAGEN_PREVIEW = { 'upc-2027-impacto-afiliados-eps': 'og-upc-2027.jpg' };
function imagenValida(art, slug) {
  for (const c of [IMAGEN_PREVIEW[slug], art.ogImage, art.imagen]) {
    if (c && fs.existsSync(path.join(ROOT, c))) return c;
  }
  return 'favicon-512.png';
}

async function main() {
  const html = fs.readFileSync(path.join(ROOT, 'blog.html'), 'utf8');
  const dom = new JSDOM(html, { url: SITE + '/blog.html', runScripts: 'outside-only' });
  const w = dom.window;
  for (const s of dom.window.document.querySelectorAll('script:not([src])')) {
    // `const` dentro de eval no queda global: se copia ARTICULOS a window al final del bloque.
    try { w.eval(s.textContent + '\n;window.ARTICULOS = (typeof ARTICULOS !== "undefined") ? ARTICULOS : window.ARTICULOS;'); } catch (e) { /* código de página que no aplica aquí */ }
  }
  const slugs = w.eval('Object.keys(ARTICULOS)');
  fs.mkdirSync(path.join(ROOT, 'compartir'), { recursive: true });

  for (const slug of slugs) {
    const art = w.eval(`ARTICULOS[${JSON.stringify(slug)}]`);
    const titulo = art.metaTitle || art.titulo;
    const desc = art.metaDescription || art.titulo;
    const img = imagenValida(art, slug);
    const url = `${SITE}/compartir/${slug}.html`;
    const destino = `../blog.html?a=${slug}`;
    const page = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapar(titulo)} | Servicios Seguros</title>
<meta name="description" content="${escapar(desc)}">
<link rel="canonical" href="${SITE}/blog.html?a=${slug}">
<link rel="icon" type="image/png" sizes="192x192" href="../assets/brand/favicon-192.png">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Servicios Seguros">
<meta property="og:locale" content="es_CO">
<meta property="og:title" content="${escapar(titulo)}">
<meta property="og:description" content="${escapar(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/${img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapar(titulo)}">
<meta name="twitter:description" content="${escapar(desc)}">
<meta name="twitter:image" content="${SITE}/${img}">
<meta http-equiv="refresh" content="0; url=${destino}">
<script>location.replace(${JSON.stringify(destino)});</script>
</head>
<body style="font-family:system-ui,sans-serif;max-width:640px;margin:3rem auto;padding:0 1.25rem;color:#0A1628">
<h1 style="font-size:1.5rem;line-height:1.3">${escapar(titulo)}</h1>
<p>${escapar(desc)}</p>
<p><a href="${destino}" style="color:#0047BB;font-weight:600">Leer el artículo completo</a></p>
</body>
</html>
`;
    fs.writeFileSync(path.join(ROOT, 'compartir', `${slug}.html`), page, 'utf8');
    console.log(`compartir/${slug}.html  ·  imagen: ${img}`);
  }
  console.log(`${slugs.length} páginas de compartir generadas.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
