/**
 * MotorComisionesTradicional — canal tradicional (SURA), 2 rangos
 * src/business-core/motors/comisiones-tradicional/index.js
 *
 * Funciones puras: sin DOM, sin Firestore, sin estado.
 * Reglas confirmadas por el PO (5-dic-2026) y TABLAS_COMISION_2026_v2.md.
 *
 * Conteo de cotizantes: los compensados del asesor en el mes de liquidación (todas las empresas),
 * igual que hoy en el CRM (getPbsCotizantes). Lo recibe el módulo ya contado.
 *
 * Supuestos que siguen vigentes:
 *  S1. Siniestralidad > 75 % y < 91 % es banda 76–90 %.
 *  S3. La campaña de beneficiarios aplica igual en el tradicional.
 */
(function (global) {
  'use strict';

  const TABLA_TRADICIONAL_2026 = {
    rangos: [
      { id: 'R1', min: 1, max: 26 },
      { id: 'R2', min: 27, max: Infinity }
    ],
    filas: {
      SIN_75:        { R1: 26500, R2: 43000 },
      SIN_76_90:     { R1: 18550, R2: 30100 },
      INDEPENDIENTE: { R1: 18550, R2: 30100 }
    }
  };

  const CAMPANA = {
    edadMin: 2,
    edadMax: 15,
    fechaInicio: '2025-06-01',
    canalesElegibles: ['SAT', 'FORMULARIO DIGITAL', 'FIRMA VIRTUAL'],
    canalesExcluidos: ['TRAMITE ADMINISTRATIVO']
  };

  const BENEFICIARIO_BASE = 10000;
  const EDAD_MAX_BASE_BENEFICIARIO = 59;
  const EDAD_MAX_AGIL = 40;

  const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

  /** Rango por cotizantes compensados del asesor en el mes. null si no es válido. */
  function rangoPorCotizantes(n) {
    if (!Number.isInteger(n) || n < 1) return null;
    return TABLA_TRADICIONAL_2026.rangos.find(r => n >= r.min && n <= r.max) || null;
  }

  /** Banda de siniestralidad (porcentaje, 42.58 = 42,58 %). null si no es un número. */
  function bandaSiniestralidad(pct) {
    if (typeof pct !== 'number' || !isFinite(pct) || pct < 0) return null;
    if (pct >= 91) return 'SIN_91_MAS';
    if (pct <= 75) return 'SIN_75';
    return 'SIN_76_90'; // S1
  }

  /** Banda desde el criterio del selector del formulario. null si no es una banda. */
  function bandaDesdeCriterio(criterio) {
    const c = norm(criterio);
    if (/^(<=|≤)\s?75/.test(c)) return 'SIN_75';
    if (/^76/.test(c)) return 'SIN_76_90';
    if (/^(>=|≥)\s?91/.test(c)) return 'SIN_91_MAS';
    return null;
  }

  /**
   * Grupo de cálculo según el criterio del formulario:
   *  bandas · 'POLIZA_SURA' · 'AGIL' (Independiente PS) · 'NO_APLICA' (PAC, BD PAC) · 'BENEFICIARIO'
   * Sin criterio, se infiere de polizaSura / categoria / siniestralidad (compatibilidad).
   */
  function resolverGrupo(p, bandaSin) {
    if (p.criterio) {
      const c = norm(p.criterio);
      const banda = bandaDesdeCriterio(p.criterio);
      if (banda) return banda;
      if (c === 'BENEFICIARIO') return 'BENEFICIARIO';
      if (/POLIZA SURA/.test(c)) return 'POLIZA_SURA';
      if (/INDEPENDIENTE PS/.test(c)) return 'AGIL';
      if (/\bPAC\b/.test(c)) return 'NO_APLICA';
      return null;
    }
    if (p.polizaSura === true) return 'POLIZA_SURA';
    if (p.categoria === 'INDEPENDIENTE_AGIL') return 'AGIL';
    return bandaSin;
  }

  /** Beneficiario: base + campaña. Requiere tipo 'BENEFICIARIO' y criterio 'Beneficiario'. */
  function calcularBeneficiario(p) {
    if (p.criterio && norm(p.criterio) !== 'BENEFICIARIO') {
      return { estado: 'BLOQUEADO', motivo: 'TIPO_CRITERIO_NO_COINCIDE', comision: null };
    }
    const bandaSin = (p.criterio && bandaDesdeCriterio(p.criterio)) || bandaSiniestralidad(p.siniestralidad);
    if (bandaSin === null) return { estado: 'BLOQUEADO', motivo: 'SIN_DATO_SINIESTRALIDAD', comision: null };
    if (!(p.edadRadicacion >= 0)) return { estado: 'BLOQUEADO', motivo: 'SIN_EDAD_RADICACION', comision: null };
    const base = (bandaSin !== 'SIN_91_MAS' && p.edadRadicacion <= EDAD_MAX_BASE_BENEFICIARIO) ? BENEFICIARIO_BASE : 0;
    const camp = campanaBeneficiario({ edad: p.edadRadicacion, fechaRad: p.fechaRadicacion, tramite: p.tramite, bandaSin });
    return {
      estado: 'OK', motivo: null, comision: base + camp.valor,
      desglose: { base, campana: camp.valor, razonCampana: camp.razon }
    };
  }

  /** Campaña de beneficiarios (§4.2). Devuelve 10.000 o 0, con la razón. */
  function campanaBeneficiario({ edad, fechaRad, tramite, bandaSin }) {
    if (bandaSin === 'SIN_91_MAS') return { valor: 0, razon: 'SINIESTRALIDAD_91_MAS' };
    if (!(edad >= CAMPANA.edadMin && edad <= CAMPANA.edadMax)) return { valor: 0, razon: 'EDAD_FUERA_CAMPANA' };
    if (!fechaRad || fechaRad < CAMPANA.fechaInicio) return { valor: 0, razon: 'FECHA_ANTERIOR_CAMPANA' };
    const t = norm(tramite);
    if (CAMPANA.canalesExcluidos.includes(t)) return { valor: 0, razon: 'CANAL_EXCLUIDO' };
    if (!CAMPANA.canalesElegibles.includes(t)) return { valor: 0, razon: 'CANAL_NO_ELEGIBLE' };
    return { valor: 10000, razon: 'OK' };
  }

  /**
   * Cotizante. Reglas:
   *  - ≥ 91 % (excepcionada o no ágil): 0, con o sin póliza SURA.
   *  - PAC y BD PAC: no generan comisión en el tradicional (0).
   *  - Póliza SURA (dependiente o independiente): fila de independientes, sin límite de edad.
   *  - Independiente ágil (PS): fila de independientes hasta 40 años. Mayor de 40: 0.
   *  - Dependiente sin póliza SURA: fila por siniestralidad. Mayor de 59: 0.
   */
  function calcularCotizante(p) {
    if (p.criterio && norm(p.criterio) === 'BENEFICIARIO') {
      return { estado: 'BLOQUEADO', motivo: 'TIPO_CRITERIO_NO_COINCIDE', comision: null };
    }
    const bandaSin = (p.criterio && bandaDesdeCriterio(p.criterio)) || bandaSiniestralidad(p.siniestralidad);
    const grupo = resolverGrupo(p, bandaSin);
    if (grupo === 'NO_APLICA') return { estado: 'OK', motivo: 'CRITERIO_NO_APLICA_TRADICIONAL', comision: 0, desglose: { fila: 'NO_APLICA' } };
    if (grupo === null) return { estado: 'BLOQUEADO', motivo: p.criterio ? 'CRITERIO_NO_RECONOCIDO' : 'SIN_DATO_SINIESTRALIDAD', comision: null };
    if (bandaSin === null) return { estado: 'BLOQUEADO', motivo: 'SIN_DATO_SINIESTRALIDAD', comision: null };
    const rango = rangoPorCotizantes(p.cotizantesCompensados);
    if (!rango) return { estado: 'BLOQUEADO', motivo: 'SIN_COTIZANTES_COMPENSADOS', comision: null };
    if (!(p.edadRadicacion >= 0)) return { estado: 'BLOQUEADO', motivo: 'SIN_EDAD_RADICACION', comision: null };
    if (bandaSin === 'SIN_91_MAS' || grupo === 'SIN_91_MAS') {
      return { estado: 'OK', motivo: null, comision: 0, desglose: { fila: 'SIN_91_MAS', rango: rango.id, valor: 0 } };
    }
    if (grupo === 'POLIZA_SURA') {
      const valor = TABLA_TRADICIONAL_2026.filas.INDEPENDIENTE[rango.id];
      return { estado: 'OK', motivo: null, comision: valor, desglose: { fila: 'POLIZA_SURA', rango: rango.id, valor } };
    }
    if (grupo === 'AGIL') {
      if (p.edadRadicacion > EDAD_MAX_AGIL) return { estado: 'OK', motivo: null, comision: 0, desglose: { fila: 'EDAD_AGIL', rango: rango.id, valor: 0 } };
      const valor = TABLA_TRADICIONAL_2026.filas.INDEPENDIENTE[rango.id];
      return { estado: 'OK', motivo: null, comision: valor, desglose: { fila: 'AGIL', rango: rango.id, valor } };
    }
    if (p.polizaSura !== true && p.edadRadicacion > EDAD_MAX_BASE_BENEFICIARIO) {
      return { estado: 'OK', motivo: null, comision: 0, desglose: { fila: 'EDAD_SIN_POLIZA_SURA', rango: rango.id, valor: 0 } };
    }
    const valor = TABLA_TRADICIONAL_2026.filas[grupo][rango.id];
    return { estado: 'OK', motivo: null, comision: valor, desglose: { fila: grupo, rango: rango.id, valor } };
  }

  /**
   * Punto de entrada: comisión de UNA persona de una póliza tradicional.
   * @param {object} p
   * @param {'COTIZANTE'|'BENEFICIARIO'} p.tipo        tipo de afiliado del formulario
   * @param {string} [p.criterio]                       criterio del selector de siniestralidad
   * @param {'DEPENDIENTE'|'INDEPENDIENTE'|'INDEPENDIENTE_AGIL'} [p.categoria]
   * @param {boolean} [p.polizaSura]
   * @param {number} [p.siniestralidad]                 porcentaje de la empresa (si no viene criterio)
   * @param {number} [p.cotizantesCompensados]          del asesor en el mes de liquidación
   * @param {number} p.edadRadicacion                   edad del campo "edad" a la fecha de radicación
   * @param {string} p.fechaRadicacion                  'YYYY-MM-DD'
   * @param {string} p.tramite                          canal de la venta
   * @param {string} p.mesLiquidacion                   'YYYY-MM' del mes en que SURA liquida
   */
  function calcularComisionTradicional(p) {
    if (!p || (p.tipo !== 'COTIZANTE' && p.tipo !== 'BENEFICIARIO')) {
      return { estado: 'BLOQUEADO', motivo: 'TIPO_NO_VALIDO', comision: null };
    }
    if (!p.mesLiquidacion || !/^\d{4}-\d{2}$/.test(p.mesLiquidacion)) {
      return { estado: 'BLOQUEADO', motivo: 'SIN_MES_LIQUIDACION', comision: null };
    }
    if (p.mesLiquidacion < VIGENCIA_TRADICIONAL.desde || (VIGENCIA_TRADICIONAL.hasta && p.mesLiquidacion > VIGENCIA_TRADICIONAL.hasta)) {
      return { estado: 'BLOQUEADO', motivo: 'TABLA_NO_VIGENTE', comision: null, tabla: p.mesLiquidacion };
    }
    if (p.tipo === 'BENEFICIARIO') return calcularBeneficiario(p);
    return calcularCotizante(p);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // OP Motor tradicional PBS · canal, ventana de compensación y configuración por canal
  // Decisiones del PO (9-dic-2026): el canal lo define la ventana de compensación de la venta
  // (ventanas hasta DICIEMBRE 2026 = ESPECIALIZADO; desde ENERO 2027 = TRADICIONAL) y el mes de
  // liquidación es el de la ventana + 3 meses. La tabla la define el mes de liquidación.
  // Funciones puras: reciben la etiqueta de ventana del CRM ('ENERO.2027') y no usan fechas del sistema.
  // ═══════════════════════════════════════════════════════════════════════════

  // Vigencia de la tabla tradicional por mes de liquidación ('AAAA-MM').
  // hasta = null: SURA indicó (confirmación verbal, 9-dic-2026) que la tabla 2026 sigue vigente
  // hasta nueva confirmación. Si SURA publica otra, se cierra aquí con la fecha y se carga la nueva.
  const VIGENCIA_TRADICIONAL = { desde: '2026-04', hasta: null };
  const PRIMERA_VENTANA_TRADICIONAL = '2027-01';
  const CANALES_PBS = ['ESPECIALIZADO', 'TRADICIONAL'];
  const MESES_VENTANA = { ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4, MAYO: 5, JUNIO: 6, JULIO: 7, AGOSTO: 8, SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12 };

  /** 'ENERO.2027' → '2027-01'. null si la etiqueta no es válida. */
  function claveDeVentana(etiqueta) {
    if (typeof etiqueta !== 'string') return null;
    const partes = etiqueta.split('.');
    if (partes.length !== 2) return null;
    const mes = MESES_VENTANA[norm(partes[0])];
    const anio = partes[1].trim();
    if (!mes || !/^\d{4}$/.test(anio)) return null;
    return anio + '-' + String(mes).padStart(2, '0');
  }

  /** Canal de una ventana: ESPECIALIZADO hasta 2026-12, TRADICIONAL desde 2027-01. null si no es válida. */
  function canalDeVentana(etiqueta) {
    const clave = claveDeVentana(etiqueta);
    if (!clave) return null;
    return clave >= PRIMERA_VENTANA_TRADICIONAL ? 'TRADICIONAL' : 'ESPECIALIZADO';
  }

  /** Mes de liquidación = ventana + 3 meses ('ENERO.2027' → '2027-04'). null si no es válida. */
  function mesLiquidacionDeVentana(etiqueta) {
    const clave = claveDeVentana(etiqueta);
    if (!clave) return null;
    const [a, m] = clave.split('-').map(Number);
    const total = a * 12 + (m - 1) + 3;
    return Math.floor(total / 12) + '-' + String((total % 12) + 1).padStart(2, '0');
  }

  /**
   * Canal de una venta según su ventana y los canales a los que el asesor tiene acceso.
   * Si el asesor tiene habilitado un solo canal, ese es el canal de todas sus ventas.
   * Con ambos (o sin dato), decide la ventana.
   */
  function resolverCanalPBS(etiquetaVentana, canalesHabilitados) {
    const hab = Array.isArray(canalesHabilitados) ? [...new Set(canalesHabilitados.filter(c => CANALES_PBS.includes(c)))] : [];
    if (hab.length === 1) return hab[0];
    return canalDeVentana(etiquetaVentana);
  }

  /** Configuración de PBS de un canal. El canal especializado se configura en el CRM (sin tabla aquí). */
  function configCanalPBS(canal) {
    if (canal === 'TRADICIONAL') {
      return { id: 'TRADICIONAL', nombre: 'Canal Tradicional', tabla: TABLA_TRADICIONAL_2026, campana: CAMPANA, vigencia: { ...VIGENCIA_TRADICIONAL }, primeraVentana: PRIMERA_VENTANA_TRADICIONAL };
    }
    if (canal === 'ESPECIALIZADO') {
      return { id: 'ESPECIALIZADO', nombre: 'Canal Especializado en Salud', tabla: null, campana: null, vigencia: null, primeraVentana: null };
    }
    return null;
  }

  /**
   * Siniestralidad representativa de una banda del criterio ('<=75%' → 50, '76% - 90%' → 80, '>=91%' → 95).
   * Permite calcular un beneficiario cuyo criterio es el de la empresa. null si el criterio no es una banda.
   */
  function siniestralidadRepresentativa(criterio) {
    const banda = bandaDesdeCriterio(criterio);
    return banda === 'SIN_75' ? 50 : banda === 'SIN_76_90' ? 80 : banda === 'SIN_91_MAS' ? 95 : null;
  }

  const API = {
    calcularComisionTradicional,
    rangoPorCotizantes,
    bandaSiniestralidad,
    campanaBeneficiario,
    claveDeVentana,
    canalDeVentana,
    mesLiquidacionDeVentana,
    resolverCanalPBS,
    configCanalPBS,
    siniestralidadRepresentativa,
    TABLA_TRADICIONAL_2026,
    CAMPANA,
    VIGENCIA_TRADICIONAL,
    PRIMERA_VENTANA_TRADICIONAL
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.MotorComisionesTradicional = API;
})(typeof window !== 'undefined' ? window : globalThis);
