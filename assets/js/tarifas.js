/* Tarifas · sincronizadas con business-config/pricing.js (fuente única).
 * Cada precio marcado con data-tar se calcula al cargar la página, usando la tabla
 * VIGENTE HOY. Si no hay tabla vigente para un producto, muestra "Consultar".
 * Nunca muestra cifras de un período vencido.
 * Claves: SPTI|PLAN|RANGO · SPD|UNICA · PSM|RANGO|SIN|CON · PAC60|RANGO|SIN|CON · DESDE|PLAN
 */
(function () {
  var BC = window.BusinessConfig;
  var fmt = new Intl.NumberFormat('es-CO');

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var d = new Date();
  var hoy = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  function vig(v) {
    return !!(v && v.vigenciaDesde && v.vigenciaHasta && hoy >= v.vigenciaDesde && hoy <= v.vigenciaHasta);
  }
  function tablas(campo) {
    if (!BC || !BC.pricing || !BC.pricing.TARIFAS_POR_ANIO) return null;
    var anios = BC.pricing.TARIFAS_POR_ANIO;
    var keys = Object.keys(anios).sort().reverse();
    for (var i = 0; i < keys.length; i++) {
      var e = anios[keys[i]];
      if (campo === 'SPD' ? vig(e.SPD) : vig(e[campo])) return e;
    }
    return null;
  }
  function IVA() { return (BC && BC.constants && BC.constants.IVA_FACTOR) || 1.05; }

  function tSPTI() { var e = tablas('SPTI_VIGENCIA'); return e ? e.SPTI_SIN_IVA : null; }
  function tSPD()  { var e = tablas('SPD');           return e ? e.SPD.sinIVA : null; }
  function tPSM()  { var e = tablas('PSM_VIGENCIA');  return e ? { T: e.PSM_TARIFAS, I: e.PSM_IVA || IVA() } : null; }
  function tPAC()  { var e = tablas('PAC60_VIGENCIA'); return e ? e.PAC60_TARIFAS : null; }

  function desde(plan) {
    var v;
    if (plan === 'SPD') { var s = tSPD(); return s ? Math.round(s.MENSUAL * IVA()) : null; }
    if (plan === 'PSM') {
      var p = tPSM(); if (!p) return null;
      var min = null;
      for (var b in p.T.basico) { var x = p.T.basico[b] * p.I; if (min === null || x < min) min = x; }
      return min === null ? null : Math.round(min);
    }
    var t = tSPTI(); if (!t || !t[plan]) return null;
    min = null;
    for (var r in t[plan]) { v = t[plan][r].mensual * IVA(); if (min === null || v < min) min = v; }
    return min === null ? null : Math.round(min);
  }

  function valor(clave) {
    var k = clave.split('|'), t, b;
    switch (k[0]) {
      case 'SPTI':
        t = tSPTI();
        return (t && t[k[1]] && t[k[1]][k[2]]) ? Math.round(t[k[1]][k[2]].mensual * IVA()) : null;
      case 'SPD':
        t = tSPD(); return t ? Math.round(t.MENSUAL * IVA()) : null;
      case 'PSM':
        t = tPSM(); b = k[1];
        if (!t || t.T.basico[b] === undefined) return null;
        var tot = t.T.basico[b] * t.I + t.T.emd[b] * t.I + t.T.cirugia[b] * t.I + t.T.altoCosto[b] * t.I;
        if (k[2] === 'CON') tot += t.T.maternidad[b] * t.I;
        return Math.round(tot);
      case 'PAC60':
        t = tPAC(); if (!t || !t[k[1]]) return null;
        return t[k[1]][k[2] === 'CON' ? 'conAnexo' : 'sinAnexo'];
      case 'DESDE':
        return desde(k[1]);
    }
    return null;
  }

  function pintar() {
    var sin = 0;
    document.querySelectorAll('[data-tar]').forEach(function (el) {
      var v = valor(el.getAttribute('data-tar'));
      if (v === null || v === undefined || isNaN(v)) { el.textContent = 'Consultar'; sin++; }
      else { el.textContent = '$' + fmt.format(v); }
    });
    document.querySelectorAll('[data-tar-aviso]').forEach(function (el) {
      el.style.display = sin ? '' : 'none';
    });
  }

  // Expuesto para el simulador de la portada (misma fuente de precios que el resto del sitio).
  window.TarifasSS = { valor: valor };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintar);
  else pintar();
})();
