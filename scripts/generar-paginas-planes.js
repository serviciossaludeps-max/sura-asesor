#!/usr/bin/env node
/*
 * Genera las páginas de producto de /planes a partir de planes.html.
 *
 * - Los precios se calculan con business-config/pricing.js y assets/js/tarifas.js,
 *   es decir, con la misma lógica que usa la página de planes (fuente real de tarifas).
 * - Cada página queda como HTML estático, para que los buscadores vean los precios
 *   sin ejecutar JavaScript.
 * - Vuelve a ejecutarlo después de cambiar pricing.js o planes.html:
 *       cd scripts && npm install && node generar-paginas-planes.js
 *
 * Si una tabla de precios ya no está vigente, tarifas.js deja "Consultar" en lugar de
 * una cifra vencida, y esa regla también se aplica aquí.
 */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://serviciosseguros.co';
const WA = 'https://wa.me/573008514699?text=Hola%20Fran%2C%20quiero%20informaci%C3%B3n%20del%20';

// Cada producto corresponde a un bloque de planes.html. El slug es la URL pública.
const PRODUCTOS = [
  { slug: 'salud-para-todos',             block: 'plan-spti-clasico',      h1: 'Plan Salud para Todos SURA · Clásico',      title: 'Plan Salud para Todos SURA Clásico: tarifas por edad y coberturas', wa: 'Plan%20Salud%20para%20Todos%20Cl%C3%A1sico' },
  { slug: 'salud-para-todos-preferencial', block: 'plan-spti-preferencial', h1: 'Plan Salud para Todos SURA · Preferencial', title: 'Plan Salud para Todos SURA Preferencial: tarifas por edad y coberturas', wa: 'Plan%20Salud%20para%20Todos%20Preferencial' },
  { slug: 'salud-para-dos',               block: 'plan-spd-plus',          h1: 'Plan Salud para Dos SURA',                  title: 'Plan Salud para Dos SURA: tarifa única para dos personas', wa: 'Plan%20Salud%20para%20Dos%20SURA' },
  { slug: 'plan-modular',                 block: 'plan-plan-modular',      h1: 'Plan Modular SURA',                         title: 'Plan Modular SURA: arma tu plan por módulos y tarifas', wa: 'Plan%20Modular%20SURA' },
  { slug: 'complementario-60',            block: 'plan-plan-60-mas',            h1: 'Plan Complementario 60+ SURA',              title: 'Plan Complementario 60+ SURA: bienestar para mayores de 60', wa: 'Plan%20Complementario%2060%2B' },
];

function leer(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

function resumirDescripcion(texto, max = 155) {
  const t = texto.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const corte = t.lastIndexOf(' ', max - 1);
  return t.slice(0, corte) + '…';
}

function ponerMeta(doc, selector, attrs, contenido) {
  let el = doc.querySelector(selector);
  if (!el) { el = doc.createElement(attrs.tag || 'meta'); doc.head.appendChild(el); }
  for (const [k, v] of Object.entries(attrs.set)) el.setAttribute(k, v);
  if (contenido !== undefined) el.setAttribute('content', contenido);
  return el;
}

async function main() {
  // 1) Cargar planes.html y ejecutar la misma lógica de tarifas que usa la web.
  const dom = new JSDOM(leer('scripts/fuente/planes-fichas.html'), { url: SITE + '/planes.html', runScripts: 'outside-only' });
  const w = dom.window;
  for (const f of ['business-config/index.js', 'business-config/constants.js', 'business-config/pricing.js', 'assets/js/tarifas.js']) {
    w.eval(leer(f));
  }
  await new Promise((res) => {
    if (w.document.readyState !== 'loading') res();
    else w.document.addEventListener('DOMContentLoaded', res);
  });
  // Página ya con precios calculados.
  const base = '<!doctype html>\n' + w.document.documentElement.outerHTML;

  const resumen = [];
  for (const p of PRODUCTOS) {
    const d = new JSDOM(base, { url: `${SITE}/planes/${p.slug}/`, runScripts: 'outside-only' }).window.document;

    const bloque = d.getElementById(p.block);
    if (!bloque) throw new Error(`No existe el bloque #${p.block} en planes.html`);
    const subtitulo = bloque.querySelector('.ph-sub, .plan-sub, .plan-hero p');
    const descripcion = resumirDescripcion(subtitulo ? subtitulo.textContent : p.title);

    // El enlace 'Ver ficha completa' de planes.html no aparece en la propia ficha.
    d.querySelectorAll('.ver-ficha').forEach((el) => el.remove());

    // El bloque se muestra con la clase 'show' (en planes.html la agrega mostrarPlan()).
    bloque.classList.add('show');

    // 2) Quitar del producto todo lo que no sea su bloque: filtro, hero general, otros planes y cobertura por ciudad.
    d.querySelectorAll('.plan-filter, .hero-planes').forEach((el) => el.remove());
    const wrap = d.querySelector('.planes-wrap');
    for (const hijo of [...wrap.children]) { if (hijo !== bloque) hijo.remove(); }
    const cov = d.getElementById('cov-tabs');
    if (cov) {
      const contenedor = cov.closest('section') || cov.parentElement;
      contenedor.remove();
    }

    // 3) Migas de pan y enlace de regreso al comparador.
    const migas = d.createElement('nav');
    migas.setAttribute('aria-label', 'Migas de pan');
    migas.setAttribute('style', 'max-width:1040px;margin:1.5rem auto 0;padding:0 1.25rem;font-size:.85rem;color:#5B6A80');
    migas.innerHTML = `<a href="/" style="color:#0047BB;text-decoration:none">Inicio</a> / <a href="/planes.html" style="color:#0047BB;text-decoration:none">Planes</a> / <span>${p.h1}</span>`;
    wrap.parentElement.insertBefore(migas, wrap);

    // 4) Un solo H1 por página, con el nombre del producto.
    const titulo = bloque.querySelector('.ph-title, .plan-titulo');
    if (!titulo) throw new Error(`El bloque #${p.block} no tiene título de plan`);
    const h1 = d.createElement('h1');
    h1.className = titulo.className;
    if (titulo.getAttribute('style')) h1.setAttribute('style', titulo.getAttribute('style'));
    h1.textContent = p.h1;
    titulo.replaceWith(h1);

    // 5) Metadatos y datos estructurados.
    d.title = p.title + ' | Fran Viloria';
    ponerMeta(d, 'meta[name="description"]', { tag: 'meta', set: { name: 'description' } }, descripcion);
    ponerMeta(d, 'meta[name="robots"]', { tag: 'meta', set: { name: 'robots' } }, 'index, follow');
    ponerMeta(d, 'meta[property="og:title"]', { tag: 'meta', set: { property: 'og:title' } }, p.title);
    ponerMeta(d, 'meta[property="og:description"]', { tag: 'meta', set: { property: 'og:description' } }, descripcion);
    ponerMeta(d, 'meta[property="og:url"]', { tag: 'meta', set: { property: 'og:url' } }, `${SITE}/planes/${p.slug}/`);
    let canon = d.querySelector('link[rel="canonical"]');
    if (!canon) { canon = d.createElement('link'); canon.setAttribute('rel', 'canonical'); d.head.appendChild(canon); }
    canon.setAttribute('href', `${SITE}/planes/${p.slug}/`);
    const ld = d.createElement('script');
    ld.setAttribute('type', 'application/ld+json');
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'Service',
      name: p.h1, description: descripcion,
      provider: { '@type': 'Organization', name: 'Servicios Seguros · Fran Viloria' },
      areaServed: 'CO',
    });
    d.head.appendChild(ld);

    // 6) Botones de WhatsApp con el nombre del producto. La página de producto no tiene
    //    el formulario de planes.html, así que "Cotizar gratis" también abre WhatsApp.
    d.querySelectorAll('a.wa').forEach((a) => a.setAttribute('href', WA + p.wa));
    const cotizar = d.querySelector('nav .nav-btn');
    if (cotizar) {
      cotizar.setAttribute('href', WA + p.wa);
      cotizar.setAttribute('target', '_blank');
      cotizar.setAttribute('rel', 'noopener');
      cotizar.removeAttribute('onclick');
    }

    // 6a) Enlaces que antes abrían una pestaña de planes.html ahora abren la ficha.
    const FICHAS = {
      '#spti-clasico': 'planes/salud-para-todos/',
      '#spti-preferencial': 'planes/salud-para-todos-preferencial/',
      '#spd-plus': 'planes/salud-para-dos/',
      '#plan-modular': 'planes/plan-modular/',
      '#plan-60-mas': 'planes/complementario-60/',
    };
    d.querySelectorAll('a[href]').forEach((a) => {
      const v = a.getAttribute('href');
      if (v.startsWith('planes.html#') && FICHAS[v.slice('planes.html'.length)]) {
        a.setAttribute('href', '/' + FICHAS[v.slice('planes.html'.length)]);
      }
    });

    // 6b) Rutas relativas: estas páginas están dos carpetas más abajo que planes.html,
    //     así que cada href/src relativo recibe el prefijo ../../
    const esRelativa = (v) => v !== '' && !/^(https?:|\/\/|#|mailto:|tel:|data:|\/)/.test(v);
    d.querySelectorAll('[href],[src]').forEach((el) => {
      for (const attr of ['href', 'src']) {
        const v = el.getAttribute(attr);
        if (v !== null && esRelativa(v)) el.setAttribute(attr, '../../' + v);
      }
    });

    // 7) Escribir la página.
    const salida = path.join(ROOT, 'planes', p.slug, 'index.html');
    fs.mkdirSync(path.dirname(salida), { recursive: true });
    fs.writeFileSync(salida, '<!doctype html>\n' + d.documentElement.outerHTML, 'utf8');

    const precios = [...bloque.querySelectorAll('[data-tar]')];
    const sinTabla = precios.filter((e) => e.textContent.trim() === 'Consultar').length;
    resumen.push(`${p.slug}: ${precios.length} precios (${sinTabla} sin tabla vigente), H1 = "${p.h1}"`);
  }
  // 8) planes.html: resumen con tarjetas. Se generan los precios igual que en las fichas.
  const hub = new JSDOM(leer('scripts/fuente/planes-hub.html'), { url: SITE + '/planes.html', runScripts: 'outside-only' }).window;
  for (const f of ['business-config/index.js', 'business-config/constants.js', 'business-config/pricing.js', 'assets/js/tarifas.js']) {
    hub.eval(leer(f));
  }
  await new Promise((res) => {
    if (hub.document.readyState !== 'loading') res();
    else hub.document.addEventListener('DOMContentLoaded', res);
  });
  // Listas de cada tarjeta: tres ventajas y una consideración, tomadas de la ficha del mismo plan.
  const fichas = new JSDOM(leer('scripts/fuente/planes-fichas.html'), { url: SITE + '/planes.html' }).window.document;
  for (const ul of [...hub.document.querySelectorAll('ul.pc-list[data-ficha]')]) {
    const bloque = fichas.getElementById(ul.dataset.ficha);
    if (!bloque) throw new Error(`No existe la ficha #${ul.dataset.ficha}`);
    const cajas = bloque.querySelectorAll('.vc-box');
    const limpiar = (el) => el.textContent.replace(/\s+/g, ' ').trim();
    for (const li of [...cajas[0].querySelectorAll('li')].slice(0, 3)) {
      const item = hub.document.createElement('li');
      item.textContent = limpiar(li);
      ul.appendChild(item);
    }
    const aviso = hub.document.querySelector(`p.pc-warn[data-ficha-warn="${ul.dataset.ficha}"]`);
    const consideracion = cajas[1] && cajas[1].querySelector('li');
    if (aviso && consideracion) aviso.textContent = 'Ten en cuenta: ' + limpiar(consideracion);
  }
  const sinPrecio = [...hub.document.querySelectorAll('.pc-card [data-tar]')].filter((e) => e.textContent.trim() === 'Consultar').length;
  fs.writeFileSync(path.join(ROOT, 'planes.html'), '<!doctype html>\n' + hub.document.documentElement.outerHTML, 'utf8');
  resumen.push(`planes.html: resumen con ${hub.document.querySelectorAll('.pc-card').length} tarjetas (${sinPrecio} sin tabla vigente)`);

  console.log(resumen.join('\n'));
  console.log('Páginas generadas. Revisa el resultado antes de subir.');
}

main().catch((e) => { console.error(e); process.exit(1); });
