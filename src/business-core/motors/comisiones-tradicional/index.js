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
    if (p.mesLiquidacion < '2026-04' || p.mesLiquidacion > '2027-03') {
      return { estado: 'BLOQUEADO', motivo: 'TABLA_NO_VIGENTE', comision: null, tabla: p.mesLiquidacion };
    }
    if (p.tipo === 'BENEFICIARIO') return calcularBeneficiario(p);
    return calcularCotizante(p);
  }

  const API = {
    calcularComisionTradicional,
    rangoPorCotizantes,
    bandaSiniestralidad,
    campanaBeneficiario,
    TABLA_TRADICIONAL_2026,
    CAMPANA
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.MotorComisionesTradicional = API;
})(typeof window !== 'undefined' ? window : globalThis);
