/* Parallax suave para las tarjetas de coberturas: cada tarjeta se desplaza un poco
   distinto según su posición en la pantalla, alternando el sentido. */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var items = Array.prototype.slice.call(document.querySelectorAll('.cob-grid .cob-item'));
  if (!items.length) return;
  var ticking = false;
  function actualizar() {
    ticking = false;
    var vh = window.innerHeight || 1;
    items.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      var centro = r.top + r.height / 2;
      var cercania = (centro - vh / 2) / vh;
      var sentido = i % 2 === 0 ? 1 : -1;
      var py = Math.max(-10, Math.min(10, cercania * -14 * sentido));
      el.style.setProperty('--py', py.toFixed(2) + 'px');
    });
  }
  function pedirActualizacion() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(actualizar); }
  }
  window.addEventListener('scroll', pedirActualizacion, { passive: true });
  window.addEventListener('resize', pedirActualizacion);
  actualizar();
})();
