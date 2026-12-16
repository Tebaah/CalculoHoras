/**
 * test-feriados-chile.mjs - Pruebas del calendario de feriados nacionales de Chile
 * Ejecutar: node test-feriados-chile.mjs
 */

import { getFeriadoChile, esFeriadoNacionalChile } from './src/core/utils/feriadosChile.js';
import { getDayTypeFromDate, parseISODate } from './src/core/utils/dateUtils.js';
import { TIPOS_DIA } from './src/core/constants.js';
import { calculateDay } from './src/core/use-cases/calculateDay.js';

let ok = true;

function check(nombre, condicion, detalle) {
    console.log((condicion ? 'PASS' : 'FAIL') + ' | ' + nombre + (condicion ? '' : ' -> ' + detalle));
    if (!condicion) ok = false;
}

const feriados = [
    ['2026-12-08', 'Inmaculada Concepción'],
    ['2026-12-25', 'Navidad'],
    ['2027-01-01', 'Año Nuevo'],
    ['2026-04-03', 'Viernes Santo'],
    ['2026-04-04', 'Sábado Santo'],
    ['2026-06-21', 'Día Nacional de los Pueblos Indígenas'],
    ['2027-06-21', 'Día Nacional de los Pueblos Indígenas'],
    ['2028-06-20', 'Día Nacional de los Pueblos Indígenas'],
    ['2026-06-29', 'San Pedro y San Pablo'],
    ['2027-06-28', 'San Pedro y San Pablo'],
    ['2029-07-02', 'San Pedro y San Pablo'], // 29 jun 2029 es viernes
    ['2026-10-12', 'Encuentro de Dos Mundos'],
    ['2027-10-11', 'Encuentro de Dos Mundos'],
    ['2029-10-15', 'Encuentro de Dos Mundos'], // 12 oct 2029 es viernes
    ['2026-10-31', 'Día Nacional de las Iglesias Evangélicas y Protestantes'],
    ['2028-10-27', 'Día Nacional de las Iglesias Evangélicas y Protestantes'],
    ['2029-11-02', 'Día Nacional de las Iglesias Evangélicas y Protestantes'],
    ['2027-09-17', 'Feriado adicional de Fiestas Patrias'],
    ['2029-09-17', 'Feriado adicional de Fiestas Patrias'],
    ['2030-09-20', 'Feriado adicional de Fiestas Patrias'],
    ['2034-01-02', 'Feriado adicional de Año Nuevo'],
];

for (const [iso, nombre] of feriados) {
    const obtenido = getFeriadoChile(parseISODate(iso));
    check(`${iso} es feriado (${nombre})`, obtenido === nombre, 'obtenido: ' + obtenido);
}

const noFeriados = [
    '2027-06-29', // San Pedro trasladado al lunes 28
    '2029-06-29', // San Pedro trasladado al lunes 2 de julio
    '2027-10-12', // Encuentro trasladado al lunes 11
    '2029-10-12', // Encuentro trasladado al lunes 15
    '2028-10-31', // Iglesias trasladado al viernes 27
    '2029-10-31', // Iglesias trasladado al viernes 2
    '2027-01-02', // 1 de enero es viernes, no hay feriado adicional
    '2026-12-09',
    '2026-12-24',
    '2026-12-31', // feriado bancario, no nacional
];

for (const iso of noFeriados) {
    check(`${iso} no es feriado`, !esFeriadoNacionalChile(parseISODate(iso)), 'debería ser false');
}

const tipos = [
    ['2026-12-08', TIPOS_DIA.DOMINGO_FESTIVO], // martes feriado
    ['2026-12-25', TIPOS_DIA.DOMINGO_FESTIVO], // viernes feriado
    ['2027-01-01', TIPOS_DIA.DOMINGO_FESTIVO], // viernes feriado
    ['2026-12-09', TIPOS_DIA.NORMAL],          // miércoles normal
    ['2026-12-05', TIPOS_DIA.SABADO],          // sábado normal
    ['2026-12-06', TIPOS_DIA.DOMINGO_FESTIVO], // domingo normal
    ['2026-09-19', TIPOS_DIA.DOMINGO_FESTIVO], // sábado feriado
    ['2026-11-01', TIPOS_DIA.DOMINGO_FESTIVO], // domingo feriado
];

for (const [iso, esperado] of tipos) {
    const obtenido = getDayTypeFromDate(parseISODate(iso));
    check(`${iso}: tipo ${esperado}`, obtenido === esperado, 'obtenido: ' + obtenido);
}

// Integración: un feriado de diciembre se calcula con las reglas de festivo
const tipoNavidad = getDayTypeFromDate(parseISODate('2026-12-25'));
const resultadoNavidad = calculateDay({
    dia: 'viernes',
    tipoDia: tipoNavidad,
    horaInicio: '08:00',
    horaTermino: '17:00',
    colacion: 60,
    colacionTramo: 'conRecargo',
    horasMinimas: 0,
    recargoPorcentaje: 30,
}, 10000);

check('2026-12-25: servicio todo con recargo',
    resultadoNavidad.horasSinRecargo === 0 && resultadoNavidad.horasConRecargo === 8,
    JSON.stringify({ sin: resultadoNavidad.horasSinRecargo, con: resultadoNavidad.horasConRecargo }));
check('2026-12-25: operador todo doble',
    resultadoNavidad.horasNormalesOp === 8 && resultadoNavidad.horasDobles === 8,
    JSON.stringify({ normales: resultadoNavidad.horasNormalesOp, dobles: resultadoNavidad.horasDobles }));

console.log(ok ? '\nTODOS LOS TESTS PASARON' : '\nHUBO TESTS FALLIDOS');
process.exit(ok ? 0 : 1);
