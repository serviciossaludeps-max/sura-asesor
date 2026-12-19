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
  function tPAC()  { var e = tablas('PAC60_VIGENCIA'); return e ? { T: e.PAC60_TARIFAS, I: e.PAC60_IVA || IVA() } : null; }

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

  // Módulos del Plan Modular: B = básico (siempre), E = emergencia domiciliaria,
  // C = cirugía ambulatoria, A = alto costo, M = maternidad.
  // Claves antiguas: 'SIN' = B,E,C,A · 'CON' = B,E,C,A,M.
  function crudoPSM(t, b, mods) {
    var mapa = { B: 'basico', E: 'emd', C: 'cirugia', A: 'altoCosto', M: 'maternidad' };
    var codigos;
    if (mods === 'SIN') codigos = ['B', 'E', 'C', 'A'];
    else if (mods === 'CON') codigos = ['B', 'E', 'C', 'A', 'M'];
    else codigos = (mods || 'B,E,C,A').split(',');
    var sin = 0;
    codigos.forEach(function (c) {
      var campo = mapa[c];
      if (campo && t.T[campo] && t.T[campo][b] !== undefined) sin += t.T[campo][b];
    });
    return { sin: Math.round(sin), con: Math.round(sin * t.I), iva: true };
  }

  // Valor sin IVA y con IVA de una clave. PAC60 se guarda sin IVA: con IVA = base x PAC60_IVA.
  function crudo(clave) {
    var k = clave.split('|'), t, b;
    switch (k[0]) {
      case 'SPTI':
        t = tSPTI(); if (!t || !t[k[1]] || !t[k[1]][k[2]]) return null;
        var s = t[k[1]][k[2]].mensual;
        return { sin: s, con: Math.round(s * IVA()), iva: true };
      case 'SPD':
        t = tSPD(); if (!t) return null;
        return { sin: t.MENSUAL, con: Math.round(t.MENSUAL * IVA()), iva: true };
      case 'PSM':
        t = tPSM(); b = k[1];
        if (!t || t.T.basico[b] === undefined) return null;
        return crudoPSM(t, b, k[2]);
      case 'PAC60':
        t = tPAC(); if (!t || !t.T[k[1]]) return null;
        var v = t.T[k[1]][k[2] === 'CON' ? 'conAnexo' : 'sinAnexo'];
        return { sin: v, con: Math.round(v * t.I), iva: true };
    }
    return null;
  }

  function valor(clave) {
    if (clave.indexOf('DESDE|') === 0) return desde(clave.split('|')[1]);
    var c = crudo(clave);
    return c ? c.con : null;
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
  window.TarifasSS = { valor: valor, crudo: crudo, IVA: IVA };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintar);
  else pintar();
})();
