/**
 * Business Configuration Module — Tarifas por producto
 * EPIC-002 · Sprint 0.3 (BR-014)
 *
 * SPTI_SIN_IVA: fuente única (crm.html L16687-16697, verificada idéntica
 * en su forma "sin IVA" contra el resto del sistema).
 *
 * computeSPTIConIVA(): deriva la tabla "con IVA" (antes duplicada como
 * literal independiente en crm.html L13549 -"SPTI_TARIFAS"- y en
 * cotizar.html) a partir de SPTI_SIN_IVA × IVA_FACTOR. Fórmula verificada
 * campo por campo contra los 3 literales originales: mensual/trimestre/
 * semestre/anual se redondean tras multiplicar por IVA_FACTOR; los
 * descuentos (dctoTrim/dctoSem/dctoAnual) son montos fijos en pesos y
 * NO se escalan por IVA — así estaban en las 3 copias originales.
 *
 * PSM_TARIFAS / PSM_IVA: fuente única (crm.html L14102-14109), verificada
 * idéntica en cotizar.html.
 *
 * PAC60_TARIFAS: fuente única (crm.html L14252-14258), 4 rangos de edad.
 * BR-015: solo 60-69 y 70-79 son comercialmente vendibles como venta
 * nueva — 80-89 y 90+ existen aquí con fines administrativos/informativos
 * (cartera existente, referencia en Portal). Cada consumidor decide qué
 * rangos usa; este módulo expone la tabla completa como fuente única.
 */
window.BusinessConfig = window.BusinessConfig || {};

window.BusinessConfig.pricing = {
  SPTI_SIN_IVA: {
    PREFERENCIAL: {
      '0-40':  { mensual:159120, trimestre:465441, dctoTrim:11919, semestre:908871,  dctoSem:45849,  anual:1737305, dctoAnual:172135 },
      '41-50': { mensual:171167, trimestre:500681, dctoTrim:12820, semestre:977684,  dctoSem:49318,  anual:1868842, dctoAnual:185162 },
      '51-59': { mensual:212095, trimestre:620398, dctoTrim:15887, semestre:1211456, dctoSem:61114,  anual:2315696, dctoAnual:229444 },
      // Continuidad por edad (fuera de venta nueva) — matriz 2026, autorizado por el PO
      '60-70': { mensual:283676, trimestre:829782, dctoTrim:21246, semestre:1620322, dctoSem:81734,  anual:3097241, dctoAnual:306871 },
      '71+':   { mensual:426190, trimestre:1246650, dctoTrim:31920, semestre:2434343, dctoSem:122797, anual:4653241, dctoAnual:461039 }
    },
    CLASICO: {
      '0-40':  { mensual:140457, trimestre:410852, dctoTrim:10519, semestre:802274,  dctoSem:40468,  anual:1533544, dctoAnual:151940 },
      '41-50': { mensual:153628, trimestre:449379, dctoTrim:11505, semestre:877506,  dctoSem:44262,  anual:1677351, dctoAnual:166185 },
      '51-59': { mensual:192544, trimestre:563211, dctoTrim:14421, semestre:1099786, dctoSem:55478,  anual:2102238, dctoAnual:208290 },
      // Continuidad por edad (fuera de venta nueva) — matriz 2026, autorizado por el PO
      '60-70': { mensual:262644, trimestre:768261, dctoTrim:19671, semestre:1500189, dctoSem:75675,  anual:2867608, dctoAnual:284120 },
      '71+':   { mensual:411446, trimestre:1203521, dctoTrim:30817, semestre:2350126, dctoSem:118550, anual:4492260, dctoAnual:445092 }
    }
  },

  computeSPTIConIVA(sinIva, ivaFactor) {
    const out = {};
    for (const plan in sinIva) {
      out[plan] = {};
      for (const rango in sinIva[plan]) {
        const t = sinIva[plan][rango];
        out[plan][rango] = {
          mensual: t.mensual === undefined ? undefined : Math.round(t.mensual * ivaFactor),
          trimestre: t.trimestre === undefined ? undefined : Math.round(t.trimestre * ivaFactor),
          dctoTrim: t.dctoTrim,
          semestre: t.semestre === undefined ? undefined : Math.round(t.semestre * ivaFactor),
          dctoSem: t.dctoSem,
          anual: t.anual === undefined ? undefined : Math.round(t.anual * ivaFactor),
          dctoAnual: t.dctoAnual
        };
      }
    }
    return out;
  },

  PSM_TARIFAS: {
    basico:      { '0-14':229847,'15-20':229847,'21-25':229847,'26-30':246326,'31-40':256144,'41-45':301955,'46-50':317840,'51-55':404786,'56-59':404786,'60-65':525726,'66-70':672240,'71+':1038175 },
    emd:         { '0-14':21771,'15-20':21771,'21-25':21771,'26-30':21771,'31-40':21771,'41-45':21771,'46-50':21771,'51-55':21771,'56-59':21771,'60-65':21771,'66-70':21771,'71+':21771 },
    cirugia:     { '0-14':8785,'15-20':25078,'21-25':25078,'26-30':25078,'31-40':31514,'41-45':42708,'46-50':54378,'51-55':66663,'56-59':66663,'60-65':86719,'66-70':99809,'71+':99809 },
    maternidad:  { '0-14':0,'15-20':73462,'21-25':73462,'26-30':73462,'31-40':73462,'41-45':73462,'46-50':0,'51-55':0,'56-59':0,'60-65':0,'66-70':0,'71+':0 },
    altoCosto:   { '0-14':17477,'15-20':17477,'21-25':17477,'26-30':30726,'31-40':47346,'41-45':76533,'46-50':126374,'51-55':201996,'56-59':201996,'60-65':350150,'66-70':577547,'71+':602205 }
  },
  PSM_IVA: 1.05,

  // Base SIN IVA (corregido: antes estaba con IVA). Con IVA = base x PAC60_IVA (ver motor de producto y tarifas.js).
  // conAnexo = sinAnexo + anexo (cardiología y dermatología), como se usa hoy.
  PAC60_TARIFAS: {
    '60-69': { sinAnexo: 341331, conAnexo: 368757 },
    '70-79': { sinAnexo: 396264, conAnexo: 425552 },
    // 80+ solo aplica para renovaciones (no venta nueva) — BR-015
    '80-89': { sinAnexo: 516072, conAnexo: 554270 },
    '90+':   { sinAnexo: 660621, conAnexo: 703719 }
  },

  // Descuentos por periodicidad — duplicados idénticos en crm.html y
  // cotizar.html, consolidados junto con las tarifas del mismo producto.
  PSM_DCTOS: { MENSUAL: 0, TRIMESTRAL: 0.0197, SEMESTRAL: 0.0452, ANUAL: 0.0901 },
  PAC60_IVA: 1.05,
  PAC60_DCTOS: { MENSUAL: 0, TRIMESTRAL: 0.025, SEMESTRAL: 0.048, ANUAL: 0.0901 }
};

/**
 * OT-2026-TARIFAS-ANIVERSARIO · Fase 3b — Tablas autorizadas por año.
 * MotorProducto.tablasDelAnio(anio) lee este registro. Un año que no esté aquí NO tiene tablas: no hay valor por defecto.
 * 2026 apunta a las MISMAS tablas de arriba (no son copias): así el SPTI de 2026 sigue reflejando la configuración
 * de Firestore que el CRM carga al iniciar. No se define ningún año posterior: las tarifas de 2027 las entrega SURA
 * y se agregan aquí cuando existan.
 * SPD 2026 (aprobado por el PO): tarifa familiar fija sin IVA, vigencia del 1-abr al 31-dic-2026.
 */
window.BusinessConfig.pricing.TARIFAS_POR_ANIO = {
  // 2024 · SPTI. Fuente: tabla TOTAL con IVA 2024 (imagen SURA), convertida a sin IVA (÷ 1,05).
  // Descuentos = meses x mensual - valor del periodo (sin IVA). Patrón verificado: trimestral 2,5 %, semestral 4,8 %, anual 9 %.
  // Rangos disponibles: 0-40, 41-50, 51-59. CONFIRMADO POR PO: no existen tarifas 60+ en 2024.
  // Vigencia asumida 01-ene a 31-dic-2024 (pendiente de confirmar por el PO). CONFIRMADO POR PO: en 2024 no existían SPD, PSM ni PAC60.
  2024: {
    SPTI_VIGENCIA: { vigenciaDesde: '2024-01-01', vigenciaHasta: '2024-12-31' },
    SPTI_SIN_IVA: {
      PREFERENCIAL: {
        '0-40': { mensual:143265, trimestre:419065, dctoTrim:10730, semestre:818310, dctoSem:41280, anual:1564199, dctoAnual:154981 },
        '41-50': { mensual:154112, trimestre:450793, dctoTrim:11543, semestre:880268, dctoSem:44404, anual:1682629, dctoAnual:166715 },
        '51-59': { mensual:190961, trimestre:558581, dctoTrim:14302, semestre:1090746, dctoSem:55020, anual:2084958, dctoAnual:206574 }
      },
      CLASICO: {
        '0-40': { mensual:127109, trimestre:371805, dctoTrim:9522, semestre:726027, dctoSem:36627, anual:1387798, dctoAnual:137510 },
        '41-50': { mensual:139028, trimestre:406670, dctoTrim:10414, semestre:794109, dctoSem:40059, anual:1517936, dctoAnual:150400 },
        '51-59': { mensual:174245, trimestre:509684, dctoTrim:13051, semestre:995264, dctoSem:50206, anual:1902444, dctoAnual:188496 }
      }
    }
  },
  // 2025 · SPTI. Fuente: tabla oficial SURA 2025 con IVA, convertida a sin IVA (÷ 1,05).
  // Completa: 5 rangos x 4 periodicidades x 2 planes. Actualizado 16-nov-2026 (PO).
  // Vigencia: 01-ene-2025 a 31-dic-2025. Sin SPD ni PSM/PAC60.
  // PREFERENCIAL 0-40 mensual = 153154 (confirmado por PO: cartera SURA cobra 160.812 con IVA).
  //   La tabla impresa de SURA muestra 160.811 en esa celda; se usa el valor de cartera.
  // Pendiente de confirmar con cartera (seis celdas): SURA trunca el IVA en estas celdas y el CRM redondea,
  //   así que el CRM puede cobrar 1 peso más que la tabla impresa:
  //   SEMESTRAL PREFERENCIAL 71+; TRIMESTRAL CLASICO 51-59; TRIMESTRAL PREFERENCIAL 0-40 y 60-70;
  //   MENSUAL CLASICO 41-50. (MENSUAL PREFERENCIAL 41-50 confirmado por cartera SURA: 164.749.)
  //   PREFERENCIAL 41-50 confirmado en cartera (cobro real, Carlos Bogotá): 164.749 sin IVA. Trimestral, semestral y anual recalculados con los descuentos vigentes (12.341 / 47.473 / 178.229).
  // Descuentos: meses x mensual - valor (regla verificada en 2026).
  2025: {
    SPTI_VIGENCIA: { vigenciaDesde: '2025-01-01', vigenciaHasta: '2025-12-31' },
    // SPD 2025 (confirmado por el PO el 20-nov-2026). Vigencia comercial: 1-ene-2025 a 31-dic-2025.
    SPD: {
      // Confirmado por el PO (24-nov-2026): la tarifa 2025 siguió vigente hasta marzo de 2026.
      vigenciaDesde: '2025-01-01',
      vigenciaHasta: '2026-03-31',
      sinIVA: { MENSUAL: 87603, TRIMESTRAL: 257633, SEMESTRAL: 501848, ANUAL: 956465 }
    },
    SPTI_SIN_IVA: {
      PREFERENCIAL: {
        '0-40': { mensual:153154, trimestre:447990, dctoTrim:11472, semestre:874793, dctoSem:44131, anual:1672166, dctoAnual:165682 },
        '41-50': { mensual:164749, trimestre:481906, dctoTrim:12341, semestre:941021, dctoSem:47473, anual:1798759, dctoAnual:178229 },
        '51-59': { mensual:204142, trimestre:597136, dctoTrim:15290, semestre:1166033, dctoSem:58819, anual:2228870, dctoAnual:220834 },
        '60-70': { mensual:273040, trimestre:798670, dctoTrim:20450, semestre:1559569, dctoSem:78671, anual:2981112, dctoAnual:295368 },
        '71+': { mensual:410210, trimestre:1199908, dctoTrim:30722, semestre:2343070, dctoSem:118190, anual:4478772, dctoAnual:443748 }
      },
      CLASICO: {
        '0-40': { mensual:134826, trimestre:394380, dctoTrim:10098, semestre:770109, dctoSem:38847, anual:1472060, dctoAnual:145852 },
        '41-50': { mensual:147470, trimestre:431362, dctoTrim:11048, semestre:842324, dctoSem:42496, anual:1610100, dctoAnual:159540 },
        '51-59': { mensual:184825, trimestre:540630, dctoTrim:13845, semestre:1055692, dctoSem:53258, anual:2017953, dctoAnual:199947 },
        '60-70': { mensual:252114, trimestre:737459, dctoTrim:18883, semestre:1440042, dctoSem:72642, anual:2752637, dctoAnual:272731 },
        '71+': { mensual:394950, trimestre:1155269, dctoTrim:29581, semestre:2255902, dctoSem:113798, anual:4312152, dctoAnual:427248 }
      }
    }
  },
  2026: {
    SPTI_VIGENCIA: { vigenciaDesde: '2026-01-01', vigenciaHasta: '2026-12-31' },
    PSM_VIGENCIA: { vigenciaDesde: '2026-01-01', vigenciaHasta: '2026-12-31' },
    PAC60_VIGENCIA: { vigenciaDesde: '2026-01-01', vigenciaHasta: '2026-12-31' },
    SPTI_SIN_IVA: window.BusinessConfig.pricing.SPTI_SIN_IVA,
    PSM_TARIFAS: window.BusinessConfig.pricing.PSM_TARIFAS,
    PSM_IVA: window.BusinessConfig.pricing.PSM_IVA,
    PSM_DCTOS: window.BusinessConfig.pricing.PSM_DCTOS,
    PAC60_TARIFAS: window.BusinessConfig.pricing.PAC60_TARIFAS,
    PAC60_DCTOS: window.BusinessConfig.pricing.PAC60_DCTOS,
    PAC60_IVA: window.BusinessConfig.pricing.PAC60_IVA,
    SPD: {
      vigenciaDesde: '2026-04-01',
      vigenciaHasta: '2026-12-31',
      sinIVA: { MENSUAL: 92070, TRIMESTRAL: 270773, SEMESTRAL: 527442, ANUAL: 1005245 }
    }
  },
  // 2027 · Tarifas confirmadas por SURA (archivos Tarifas_2027). Base SIN IVA = tabla con IVA ÷ 1,05.
  // Descuentos en pesos = meses x mensual - valor del periodo (patrón 2,5 % / 4,8 % / 9,0 %, igual que 2026).
  // Plan Básico NO se comercializa: se conserva solo como referencia para clientes que aún lo tienen (SPTI_REFERENCIA_BASICO).
  // SPD y PSM mantienen la tarifa vigente (SURA confirmó, hasta nueva orden).
  // PAC60 con anexo = sin anexo + anexo (como se usa hoy). Mensual publicado con anexo no cuadra con la suma: se usa la suma (decisión PO).
  2027: {
    SPTI_VIGENCIA: { vigenciaDesde: '2027-01-01', vigenciaHasta: '2027-12-31' },
    PSM_VIGENCIA: { vigenciaDesde: '2027-01-01', vigenciaHasta: '2027-12-31' },
    PAC60_VIGENCIA: { vigenciaDesde: '2027-01-01', vigenciaHasta: '2027-12-31' },
    SPTI_SIN_IVA: {
      PREFERENCIAL: {
      '0-40': { mensual:165312, trimestre:483555, dctoTrim:12381, semestre:944242, dctoSem:47630, anual:1804916, dctoAnual:178828 },
      '41-50': { mensual:178147, trimestre:521096, dctoTrim:13345, semestre:1017549, dctoSem:51333, anual:1945042, dctoAnual:192722 },
      '51-59': { mensual:219724, trimestre:642715, dctoTrim:16457, semestre:1255035, dctoSem:63309, anual:2398997, dctoAnual:237691 },
      '60-70': { mensual:291918, trimestre:853890, dctoTrim:21864, semestre:1667399, dctoSem:84109, anual:3187230, dctoAnual:315786 },
      '71+': { mensual:437413, trimestre:1279479, dctoTrim:32760, semestre:2498448, dctoSem:126030, anual:4775777, dctoAnual:473179 }
      },
      CLASICO: {
      '0-40': { mensual:162862, trimestre:476388, dctoTrim:12198, semestre:930246, dctoSem:46926, anual:1778164, dctoAnual:176180 },
      '41-50': { mensual:174971, trimestre:511809, dctoTrim:13104, semestre:999413, dctoSem:50413, anual:1910376, dctoAnual:189276 },
      '51-59': { mensual:216470, trimestre:633198, dctoTrim:16212, semestre:1236451, dctoSem:62369, anual:2363474, dctoAnual:234166 },
      '60-70': { mensual:288766, trimestre:844670, dctoTrim:21628, semestre:1649394, dctoSem:83202, anual:3152813, dctoAnual:312379 },
      '71+': { mensual:436129, trimestre:1275720, dctoTrim:32667, semestre:2491110, dctoSem:125664, anual:4761750, dctoAnual:471798 }
      }
    },
    // Referencia para clientes con Plan Básico (fuera de venta nueva). No es un plan seleccionable.
    SPTI_REFERENCIA_BASICO: {
      '0-40': { mensual:119145, trimestre:348510, dctoTrim:8925, semestre:680537, dctoSem:34333, anual:1300846, dctoAnual:128894 },
      '41-50': { mensual:136076, trimestre:398038, dctoTrim:10190, semestre:777251, dctoSem:39205, anual:1485714, dctoAnual:147198 },
      '51-59': { mensual:177135, trimestre:518139, dctoTrim:13266, semestre:1011774, dctoSem:51036, anual:1934004, dctoAnual:191616 },
      '60-70': { mensual:247550, trimestre:724110, dctoTrim:18540, semestre:1413975, dctoSem:71325, anual:2702811, dctoAnual:267789 },
      '71+': { mensual:413210, trimestre:1208683, dctoTrim:30947, semestre:2360206, dctoSem:119054, anual:4511528, dctoAnual:446992 }
    },
    PSM_TARIFAS: window.BusinessConfig.pricing.PSM_TARIFAS,
    PSM_IVA: window.BusinessConfig.pricing.PSM_IVA,
    PSM_DCTOS: window.BusinessConfig.pricing.PSM_DCTOS,
    PAC60_TARIFAS: {
    '60-69': { sinAnexo: 362799, conAnexo: 390226 },
    '70-79': { sinAnexo: 421188, conAnexo: 450477 },
    '80-89': { sinAnexo: 548530, conAnexo: 586727 },
    '90+': { sinAnexo: 702171, conAnexo: 745269 }
    },
    PAC60_IVA: 1.05,
    PAC60_DCTOS: window.BusinessConfig.pricing.PAC60_DCTOS,
    SPD: {
      vigenciaDesde: '2027-01-01',
      vigenciaHasta: '2027-12-31',
      sinIVA: { MENSUAL: 92070, TRIMESTRAL: 270773, SEMESTRAL: 527442, ANUAL: 1005245 }
    }
  }
};
