# Roadmap SEO local · serviciosseguros.co

Objetivo: que la web aparezca en Google cuando alguien busque planes de salud SURA, traslados de EPS o precios.
Alcance de este roadmap: **solo la web pública**. El CRM (`crm.html`, `cotizar.html` y el código asociado) queda fuera.

## Estado por punto

| # | Tarea | Estado | Notas |
|---|-------|--------|-------|
| 1 | Páginas individuales por servicio | Hecho en estructura, pendiente de revisión visual | Las seis páginas existen, tienen `<title>` y H1 únicos, botón de WhatsApp y están en `sitemap.xml`. Se añadió `assets/css/footer.css` porque el pie de página solo tenía estilos en el `<style>` de `index.html`. |
| 2 | H1/H2/title de la home | Hecho | El `<title>` ya es "Planes de Salud SURA \| Precios y Coberturas 2026 \| Fran Viloria" y el H2 ya contiene "Planes de salud SURA, traslados de EPS y pólizas empresariales en Colombia". |
| 3 | Botón flotante de WhatsApp con tooltip "¿Hablamos?" | Hecho en home, planes y detalle | Revisar que aparezca en `traslado.html`, `empresa.html`, `blog.html` y las páginas de servicios. |
| 4 | Sección de casos de éxito | Plantilla preparada, sin publicar | Ver `docs/casos-exito-plantilla.html`. Se requieren casos reales (ver sección de requisitos). |
| 5 | Calendario editorial (blog) | Documentado abajo | 12 artículos, uno por semana. |

## Pendientes de la estructura de planes y servicios

- Cada página debe mostrar un precio destacado o un "desde" cuando aplique. Hoy tienen precio `salud-para-dos`, `plan-modular`, `salud-para-todos` y `complementario-60`. `traslado-eps` y `polizas-empresariales` no tienen precio: definir si conviene un "desde" o dejar la cotización por WhatsApp.
- Hecho en las seis subpáginas (planes y servicios): enlaces a anclas inexistentes corregidos (ahora apuntan a páginas reales o a `id` creados en `#faq` y `#contacto`), menú móvil con `assets/js/nav-toggle.js` y layout del menú en `assets/css/nav-compartido.css`. Pendiente: `#comparador` no existe en ninguna página, así que hoy apunta a `planes.html`. Decidir si se crea una comparativa de planes.
- Resuelto: la sección "Conoce cada plan en detalle" se eliminó de `planes.html`.
- Resuelto: las páginas de producto se generan desde `planes.html` (mismo diseño de las pestañas) con precios calculados por `business-config/pricing.js` y `assets/js/tarifas.js`.
  Para regenerarlas después de cambiar tarifas o coberturas: `cd scripts && npm install && node generar-paginas-planes.js`.
  El generador sigue la vigencia de cada tabla: si no hay tabla vigente, muestra "Consultar" en lugar de una cifra vencida.
  Páginas: `/planes/salud-para-todos/` (SPTI Clásico), `/planes/salud-para-todos-preferencial/`, `/planes/salud-para-dos/` (SPD Plus), `/planes/plan-modular/`, `/planes/complementario-60/` (Plan 60+).
- Pendiente de decisión: sin la sección de enlaces, las páginas de producto solo se encuentran por el sitemap y la búsqueda. Conviene enlazarlas desde la home o desde otro contenido para que Google las encuentre por enlaces internos.
- Las cuatro subpáginas de planes ya se revisaron en Chromium (escritorio 1280 px y móvil 390 px): sin desbordamiento horizontal ni errores de JavaScript. Las páginas de servicios `traslado-eps` y `polizas-empresariales` tienen las mismas correcciones y también se revisaron en Chromium (1280 px y 390 px).

## Requisitos para los casos de éxito (punto 4)

Los casos deben ser reales. No publicar testimonios inventados ni compuestos.

- Consentimiento escrito de cada cliente para usar su historia, aunque venga anonimizada.
- Anonimizar: solo iniciales, edad aproximada, ciudad general y tipo de plan. Sin nombres, documentos, teléfonos ni datos de salud que permitan identificar a la persona.
- Datos de salud: la historia puede describir una necesidad sin diagnósticos específicos (por ejemplo "necesitaba atención especializada sin remisión", no el nombre de una enfermedad).
- Foto: solo si el cliente la autoriza; si no, usar iniciales.
- Revisar el texto con el área de cumplimiento o con la aseguradora antes de publicar, porque la publicidad de seguros tiene reglas propias.

## Calendario editorial · 3 meses (12 artículos)

Inicio propuesto: lunes 21 de diciembre de 2026, un artículo por semana. Ajustar si hay festivos.

Antes de escribir, revisar `blog.html`: ya existen piezas sobre cómo elegir plan, cobertura de EPS, planes frente a complementario, empresas, traslado de EPS y UPC 2027. Actualizar esas piezas en lugar de duplicarlas cuando el tema coincida.

| Semana | Fecha | Título de trabajo | Búsqueda objetivo |
|---|---|---|---|
| 1 | 21 dic 2026 | Cómo trasladar mi EPS a SURA: requisitos y tiempos | cómo trasladar mi EPS |
| 2 | 28 dic 2026 | Qué es el PBS y qué cubre | qué es el PBS |
| 3 | 4 ene 2027 | Plan Complementario 60+ SURA: qué cubre y para quién es | plan complementario 60+ |
| 4 | 11 ene 2027 | Plan Salud para Dos SURA: precio, coberturas y preguntas frecuentes | plan salud para dos precio |
| 5 | 18 ene 2027 | Plan Modular SURA: cómo armar tu plan por módulos | plan modular SURA |
| 6 | 25 ene 2027 | Plan Salud para Todos SURA: Clásico o Preferencial | salud para todos SURA precio |
| 7 | 1 feb 2027 | Póliza de salud empresarial desde 10 empleados | póliza salud empresarial Colombia |
| 8 | 8 feb 2027 | Planes de salud complementarios: diferencias con la EPS | complementario EPS diferencia |
| 9 | 15 feb 2027 | Cuánto cuesta un plan de salud SURA en 2027 | precio plan salud SURA 2027 |
| 10 | 22 feb 2027 | Barreras de acceso en la EPS: qué opciones tienes | barreras de acceso EPS |
| 11 | 1 mar 2027 | Tiempo de permanencia para trasladar la EPS: qué debes saber | tiempo permanencia traslado EPS |
| 12 | 8 mar 2027 | Preguntas frecuentes antes de contratar un plan de salud | preguntas plan de salud SURA |

Criterios para cada artículo:
- Responder la búsqueda en los primeros 100 palabras.
- Enlazar a la página de servicio o plan correspondiente.
- Un llamado a WhatsApp, sin presión.
- Fecha de última actualización visible, sobre todo en precios y normas.
- Incluir en `sitemap.xml` al publicarlo.

## Seguimiento

- Google Search Console: verificar que cada página nueva se indexe y revisar consultas por página cada mes.
- Revisar precios y vigencias cada vez que SURA publique tarifas 2027.

## Rediseño de /planes (resumen con tarjetas)

- `planes.html` es ahora un resumen general: conserva el hero y muestra una tarjeta por plan. Cada tarjeta lleva a la ficha de ese plan.
- Se eliminaron las pestañas de planes, el filtro y la cobertura por ciudad de `planes.html`.
- Los enlaces del index que abrían una pestaña (`planes.html#spti-clasico`, etc.) ahora abren la ficha del plan.
- Fuentes: `scripts/fuente/planes-fichas.html` (contenido completo de cada ficha) y `scripts/fuente/planes-hub.html` (plantilla del resumen).
  El generador produce `planes.html` y las fichas con los precios de `business-config/pricing.js`.
- Pendiente de decisión: el hero dice "cuatro planes voluntarios" pero hay cinco tarjetas (SPTI Clásico y Preferencial cuentan por separado).
- Pendiente de decisión: el formulario de cotización que tenía `planes.html` se retiró con las pestañas. Hoy el botón "Cotizar gratis" abre WhatsApp.

- Tarjetas de planes: cada tarjeta tiene icono, borde superior azul, etiqueta, descripción y un panel de precio con fondo azul suave. Sin listas ni textos adicionales, para no recargarlas.
- Hero de la portada: los controles del slider (flechas y puntos) estaban centrados en toda la pantalla y en anchos grandes caían sobre la tarjeta "¿Qué estás buscando hoy?". Ahora se alinean con el borde izquierdo del contenido (`.hs-controls` en `index.html`). Verificado de 390 a 1870 px sin solapamiento.

## Consolidación de traslado a EPS

- URL principal: `/servicios/traslado-eps/`. Contiene el contenido completo de la página original de traslado (pasos, "No es lo mismo hacerlo solo", "¿Cuándo no puedes trasladarte?").
- `traslado.html` quedó como redirección (meta refresh y canónica hacia `/servicios/traslado-eps/`). Se mantiene para no perder los enlaces que ya existen.
- Enlaces internos actualizados: index (5), blog (2) y páginas de servicios. `traslado.html` salió del sitemap.
- Search Console: pedir indexación de `/servicios/traslado-eps/` e inspeccionar `/traslado` y `/traslado.html` para confirmar que apuntan a la nueva URL.
- Pendiente: la plantilla anterior de `servicios/traslado-eps` tenía un bloque de preguntas frecuentes y el botón "¿Quieres saber tu valor exacto?". Se reemplazó por el contenido original. Si se quiere recuperar, está en el historial de git.

## Icono e identidad en Google

- Icono de la marca: `assets/brand/favicon-48.png`, `favicon-96.png`, `favicon-192.png` (generados desde `favicon-512.png`, el logo de Servicios Seguros). Enlazados en todas las páginas públicas.
- Google guarda el favicon en caché: el resultado y la propiedad de Search Console pueden seguir mostrando el icono anterior durante días o semanas. No hay herramienta para forzar la actualización. Pedir indexación de la portada ayuda.
- Datos estructurados `Organization` en la portada, con el logo de Servicios Seguros y la descripción de la oficina.
- Sitemap: la fecha de la portada se actualizó a 2026-12-14. Actualizar `lastmod` cada vez que cambie una página importante.

## Compartir artículos del blog

- Cada artículo tiene una página de compartir en `compartir/<slug>.html` con sus propias metaetiquetas (título, descripción e imagen). Así Facebook, WhatsApp e Instagram muestran la vista previa correcta.
- Generador: `scripts/generar-compartir.js` (lee los datos de `ARTICULOS` en `blog.html`). Regenerar cada vez que se publique o cambie un artículo: `cd scripts && node generar-compartir.js`.
- La vista de artículo tiene una barra de compartir con WhatsApp, Facebook, "Copiar enlace", "Copiar texto para Instagram" y, en celulares, "Más opciones" (menú nativo).
- Instagram no tiene enlace web para publicar. Por eso el botón copia el título, el resumen y el enlace para pegarlos en la publicación.
- `compartir/upc-2027.html` se conserva porque ya pudo compartirse; redirige al artículo.
- Corrección: el artículo "¿Cómo elegir plan?" apuntaba a una imagen de vista previa inexistente; se quitó.

## Regla de sincronización con GitHub (leads y CRM)

- El formulario de leads de `empresa.html` y de las fichas de planes tiene validación (`_lValidar`) que vive en GitHub. Antes de generar páginas, `scripts/fuente/planes-fichas.html` debe tener esa misma validación. Ya se incorporó; si se cambia el formulario en GitHub, cambiar también la fuente.
- Antes de subir un zip, comparar cada archivo con `origin/main` (`git fetch` y `git diff origin/main -- <archivo>`). Nunca reemplazar un archivo de la raíz con una copia local que sea más antigua que GitHub.
