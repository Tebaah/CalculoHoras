/**
 * feriadosChile.js - Feriados legales nacionales de Chile
 *
 * Calcula los feriados nacionales de un año sin dependencias externas:
 * - Fechas fijas (Ley 2.977 y modificaciones).
 * - Semana Santa: Viernes Santo y Sábado Santo (cálculo de Pascua).
 * - Feriados trasladables (Ley 19.668 y Ley 20.299).
 * - Día Nacional de los Pueblos Indígenas (solsticio de invierno, Ley 21.357).
 * - Feriados adicionales de Año Nuevo y Fiestas Patrias (Ley 20.983 y
 *   artículo 35 ter del Código del Trabajo).
 *
 * No incluye feriados regionales, comunales ni electorales.
 */

const FERIADOS_FIJOS = [
    { mes: 1, dia: 1, nombre: 'Año Nuevo' },
    { mes: 5, dia: 1, nombre: 'Día Nacional del Trabajo' },
    { mes: 5, dia: 21, nombre: 'Día de las Glorias Navales' },
    { mes: 7, dia: 16, nombre: 'Día de la Virgen del Carmen' },
    { mes: 8, dia: 15, nombre: 'Asunción de la Virgen' },
    { mes: 9, dia: 18, nombre: 'Independencia Nacional' },
    { mes: 9, dia: 19, nombre: 'Día de las Glorias del Ejército' },
    { mes: 11, dia: 1, nombre: 'Día de Todos los Santos' },
    { mes: 12, dia: 8, nombre: 'Inmaculada Concepción' },
    { mes: 12, dia: 25, nombre: 'Navidad' },
];

const cachePorAnio = new Map();

/**
 * Construye la clave YYYY-MM-DD de una fecha
 *
 * @param {number} year
 * @param {number} mes - 1 a 12
 * @param {number} dia
 * @returns {string}
 */
function clave(year, mes, dia) {
    return year + '-' + String(mes).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
}

/**
 * Día de la semana (0 = domingo, 6 = sábado)
 *
 * @param {number} year
 * @param {number} mes - 1 a 12
 * @param {number} dia
 * @returns {number}
 */
function diaSemana(year, mes, dia) {
    return new Date(year, mes - 1, dia).getDay();
}

/**
 * Suma días a una fecha sin modificar la original
 *
 * @param {Date} date
 * @param {number} dias
 * @returns {Date}
 */
function sumarDias(date, dias) {
    const resultado = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    resultado.setDate(resultado.getDate() + dias);
    return resultado;
}

/**
 * Calcula el domingo de Pascua con el algoritmo gregoriano anónimo
 *
 * @param {number} year
 * @returns {Date}
 */
function domingoPascua(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31);
    const dia = ((h + l - 7 * m + 114) % 31) + 1;

    return new Date(year, mes - 1, dia);
}

/**
 * Aplica la Ley 19.668 a San Pedro y San Pablo / Encuentro de Dos Mundos.
 * Martes, miércoles o jueves se trasladan al lunes anterior; viernes al lunes
 * siguiente. Sábado, domingo y lunes se mantienen.
 *
 * @param {number} year
 * @param {number} mes - 1 a 12
 * @param {number} dia
 * @returns {Date}
 */
function trasladarAlLunes(year, mes, dia) {
    const fecha = new Date(year, mes - 1, dia);
    const diaDeSemana = fecha.getDay();

    if (diaDeSemana >= 2 && diaDeSemana <= 4) {
        fecha.setDate(fecha.getDate() - (diaDeSemana - 1));
    } else if (diaDeSemana === 5) {
        fecha.setDate(fecha.getDate() + 3);
    }

    return fecha;
}

/**
 * Aplica la Ley 20.299 al 31 de octubre: si cae martes se traslada al viernes
 * anterior y si cae miércoles al viernes de la misma semana.
 *
 * @param {number} year
 * @returns {Date}
 */
function trasladarIglesiasEvangelicas(year) {
    const fecha = new Date(year, 9, 31); // 31 de octubre
    const diaDeSemana = fecha.getDay();

    if (diaDeSemana === 2) {
        fecha.setDate(fecha.getDate() - 4);
    } else if (diaDeSemana === 3) {
        fecha.setDate(fecha.getDate() + 2);
    }

    return fecha;
}

/**
 * Convierte un día juliano a fecha del calendario gregoriano (Meeus, cap. 7)
 *
 * @param {number} jd
 * @returns {{ mes: number, dia: number }}
 */
function jdAGregoriano(jd) {
    const z = Math.floor(jd + 0.5);
    const f = jd + 0.5 - z;
    let a = z;

    if (z >= 2299161) {
        const alpha = Math.floor((z - 1867216.25) / 36524.25);
        a = z + 1 + alpha - Math.floor(alpha / 4);
    }

    const b = a + 1524;
    const c = Math.floor((b - 122.1) / 365.25);
    const d = Math.floor(365.25 * c);
    const e = Math.floor((b - d) / 30.6001);
    const dia = Math.floor(b - d - Math.floor(30.6001 * e) + f);
    const mes = e < 14 ? e - 1 : e - 13;

    return { mes, dia };
}

/**
 * Fecha local en Chile del solsticio de invierno austral (Ley 21.357).
 * Junio corresponde al horario de invierno chileno (UTC-4).
 *
 * @param {number} year
 * @returns {{ mes: number, dia: number }}
 */
function fechaPueblosIndigenas(year) {
    const Y = (year - 2000) / 1000;
    const jde = 2451716.56767 +
        365241.62603 * Y +
        0.00325 * Math.pow(Y, 2) +
        0.00888 * Math.pow(Y, 3) -
        0.00030 * Math.pow(Y, 4);
    const deltaT = 69.2 + 0.1 * (year - 2020); // segundos
    const jdChile = jde - deltaT / 86400 - 4 / 24;

    return jdAGregoriano(jdChile);
}

/**
 * Obtiene los feriados nacionales de Chile de un año
 *
 * @param {number} year
 * @returns {Map<string, string>} Clave YYYY-MM-DD -> nombre del feriado
 */
function getFeriadosChile(year) {
    if (cachePorAnio.has(year)) {
        return cachePorAnio.get(year);
    }

    const feriados = new Map();
    const agregar = (mes, dia, nombre) => {
        const claveFecha = clave(year, mes, dia);
        if (!feriados.has(claveFecha)) {
            feriados.set(claveFecha, nombre);
        }
    };

    // Fechas fijas
    FERIADOS_FIJOS.forEach(({ mes, dia, nombre }) => {
        agregar(mes, dia, nombre);
    });

    // Semana Santa
    const pascua = domingoPascua(year);
    const viernesSanto = sumarDias(pascua, -2);
    const sabadoSanto = sumarDias(pascua, -1);
    agregar(viernesSanto.getMonth() + 1, viernesSanto.getDate(), 'Viernes Santo');
    agregar(sabadoSanto.getMonth() + 1, sabadoSanto.getDate(), 'Sábado Santo');

    // Feriados trasladables
    const sanPedro = trasladarAlLunes(year, 6, 29);
    agregar(sanPedro.getMonth() + 1, sanPedro.getDate(), 'San Pedro y San Pablo');

    const dosMundos = trasladarAlLunes(year, 10, 12);
    agregar(dosMundos.getMonth() + 1, dosMundos.getDate(), 'Encuentro de Dos Mundos');

    const iglesias = trasladarIglesiasEvangelicas(year);
    agregar(iglesias.getMonth() + 1, iglesias.getDate(), 'Día Nacional de las Iglesias Evangélicas y Protestantes');

    // Día Nacional de los Pueblos Indígenas (solsticio de invierno)
    const pueblosIndigenas = fechaPueblosIndigenas(year);
    agregar(pueblosIndigenas.mes, pueblosIndigenas.dia, 'Día Nacional de los Pueblos Indígenas');

    // Ley 20.983: si el 1 de enero cae domingo, el lunes 2 de enero es feriado
    if (diaSemana(year, 1, 1) === 0) {
        agregar(1, 2, 'Feriado adicional de Año Nuevo');
    }

    // Fiestas Patrias: Ley 20.983 y artículo 35 ter del Código del Trabajo
    const dia18 = diaSemana(year, 9, 18);
    const dia19 = diaSemana(year, 9, 19);

    if (dia18 === 6 && dia19 === 0) {
        // 18 y 19 caen sábado y domingo
        agregar(9, 17, 'Feriado adicional de Fiestas Patrias');
    } else if (dia18 === 2 && dia19 === 3) {
        // 18 y 19 caen martes y miércoles
        agregar(9, 17, 'Feriado adicional de Fiestas Patrias');
    } else if (dia18 === 3 && dia19 === 4) {
        // 18 y 19 caen miércoles y jueves
        agregar(9, 20, 'Feriado adicional de Fiestas Patrias');
    }

    cachePorAnio.set(year, feriados);
    return feriados;
}

/**
 * Obtiene el nombre del feriado nacional de Chile para una fecha, o null si
 * no es feriado.
 *
 * @param {Date} date
 * @returns {string|null}
 */
export function getFeriadoChile(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
        return null;
    }

    const year = date.getFullYear();
    const claveFecha = clave(year, date.getMonth() + 1, date.getDate());

    return getFeriadosChile(year).get(claveFecha) || null;
}

/**
 * Indica si una fecha es feriado legal nacional en Chile
 *
 * @param {Date} date
 * @returns {boolean}
 */
export function esFeriadoNacionalChile(date) {
    return getFeriadoChile(date) !== null;
}
