// Estimación pública de la calculadora. Trabaja solo con las tablas resumidas de calculadora/tablas/<ISO>.json
// (multiplicadores por salario de referencia): interpola entre puntos, calcula un valor central y lo
// convierte en un RANGO. La cifra exacta y el desglose no se muestran en ningún sitio.
// Se usa igual en la página, en el PDF y en el generador de páginas por país (Node).

const COLS = { salario: 0, multiplicador: 1, remuneracion: 2, aportes: 3, otros: 4, neto: 5, desv1: 6, desv3: 7, desv5: 8 };

// Clave de la variante de la tabla (solo Chile tiene variantes: tipo de contrato y gratificación).
export function claveVariante(tabla, { contrato = 'indefinido', gratificacion = true } = {}) {
  const k = `${contrato}|${gratificacion ? 1 : 0}`;
  return tabla.variantes[k] ? k : Object.keys(tabla.variantes)[0];
}

// Interpolación lineal sobre el logaritmo del salario. Fuera de la tabla se usa el extremo más cercano.
export function estimar(tabla, salario, entradas = {}) {
  const filas = tabla.variantes[claveVariante(tabla, entradas)];
  const s = Math.max(salario, 1);
  let a = filas[0], b = filas[0], t = 0;
  if (s >= filas[filas.length - 1][0]) { a = b = filas[filas.length - 1]; }
  else if (s > filas[0][0]) {
    const i = filas.findIndex((f) => f[0] >= s);
    a = filas[i - 1]; b = filas[i];
    t = (Math.log(s) - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0]));
  }
  const col = (c) => a[COLS[c]] + (b[COLS[c]] - a[COLS[c]]) * t;
  const m = col('multiplicador');
  const anual = s * 12;
  return {
    costoTotal: anual * m,
    multiplicador: m,
    bloques: [col('remuneracion'), col('aportes'), col('otros')],
    netoMensual: s * col('neto'),
    desvinculacion: [[1, col('desv1')], [3, col('desv3')], [5, col('desv5')]].map(([anios, f]) => ({ anios, monto: s * f })),
  };
}

// Rango: valor central ±3%, redondeado hacia fuera a un paso que es la mitad de 10^(dígitos − 2).
// 144.853 → entre 140.000 y 150.000.
export function rango(valor, margen = 0.03) {
  if (!(valor > 0)) return [0, 0];
  const digitos = Math.floor(Math.log10(valor)) + 1;
  const paso = Math.max(Math.pow(10, digitos - 2) / 2, 1);
  const bajo = Math.floor((valor * (1 - margen)) / paso) * paso;
  const alto = Math.ceil((valor * (1 + margen)) / paso) * paso;
  return [Math.max(bajo, 0), alto];
}

// Porcentaje aproximado de un bloque (fracción 0–1), redondeado a múltiplos de 5.
export function porcentajeAproximado(f) {
  const pct = f * 100;
  if (!(pct >= 0.1)) return 'no aplica';
  if (pct < 5) return 'menos del 5%';
  return `alrededor del ${Math.round(pct / 5) * 5}%`;
}

// ---- Monedas: los importes se calculan en la moneda local y se convierten con el archivo de tipos de cambio.
// tipos.tasas: unidades de cada moneda por 1 USD.
export function convertir(valor, de, a, tipos) {
  if (de === a) return valor;
  const t = tipos && tipos.tasas;
  if (!t || !t[de] || !t[a]) return NaN;
  return (valor / t[de]) * t[a];
}

// Importe con el formato del país. USD y EUR llevan el código delante para no confundirse con el peso.
export function dinero(locale, moneda, valor, monedaLocal) {
  const n = Math.round(valor);
  // Prefijo inequívoco: CAD y HKD siempre; el resto, cuando no es la moneda del país (para no confundir los pesos).
  const SIMBOLO = { USD: 'US$', EUR: '€', BRL: 'R$', MXN: 'MX$', CLP: 'CLP$', COP: 'COL$', PEN: 'S/', UYU: '$U', CRC: '₡', CAD: 'CA$', HKD: 'HK$' };
  const numero = () => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);
  if (moneda === 'CAD' || moneda === 'HKD' || (moneda !== monedaLocal && SIMBOLO[moneda])) return `${SIMBOLO[moneda]} ${numero()}`;
  return new Intl.NumberFormat(locale, { style: 'currency', currency: moneda, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 })
    .format(n).replace(/[   ]/g, ' ');
}

// «entre R$ 140.000 y R$ 150.000», en la moneda elegida.
export function rangoDinero(tabla, valorLocal, moneda = tabla.moneda, tipos = null) {
  const v = convertir(valorLocal, tabla.moneda, moneda, tipos);
  const [lo, hi] = rango(v);
  return `entre ${dinero(tabla.locale, moneda, lo, tabla.moneda)} y ${dinero(tabla.locale, moneda, hi, tabla.moneda)}`;
}

// «Por cada 100 que recibe la persona, la empresa paga entre X y Y.»
export function rangoPorCien(multiplicador) {
  const v = multiplicador * 100;
  const bajo = Math.floor((v * 0.97) / 5) * 5;
  const alto = Math.ceil((v * 1.03) / 5) * 5;
  return `entre ${bajo} y ${alto}`;
}

export const BLOQUES = ['Remuneración y beneficios obligatorios', 'Aportes a la seguridad social', 'Otros costos'];

export const fechaLarga = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('es-419', { day: 'numeric', month: 'long', year: 'numeric' });

export function nombrePais(tabla) {
  return tabla.region ? `${tabla.pais} (${tabla.region})` : tabla.pais;
}
