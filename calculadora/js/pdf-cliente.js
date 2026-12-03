// Genera el PDF de la estimación en el navegador con jsPDF. Recibe el constructor jsPDF para poder
// usarse igual en la página (window.jspdf.jsPDF) y en las pruebas de Node.
// Lleva exactamente el mismo nivel de detalle que la web: rangos y bloques aproximados, sin tasas ni líneas.
import { rangoDinero, rangoPorCien, porcentajeAproximado, BLOQUES, fechaLarga, nombrePais, dinero } from './estimacion.js';

const ROJO = '#d92c2c';
const NEGRO = '#1a1a1a';
const GRIS = '#454545';
const LINEA = '#e6e6e6';
const M = 48;

export function crearPdfCliente(jsPDF, { tabla, estimacion, entradas, moneda = tabla.moneda, tipos = null, lead, logo, comprimir = true }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: comprimir });
  const anchoPagina = doc.internal.pageSize.getWidth();
  const altoPagina = doc.internal.pageSize.getHeight();
  const ancho = anchoPagina - M * 2;
  const limiteY = altoPagina - M - 30;
  const $r = (v) => rangoDinero(tabla, v, moneda, tipos);
  const n = Math.max(1, Math.round(Number(entradas.personas) || 1));
  const porPersona = n > 1 ? ' por persona' : '';
  const est = estimacion;

  doc.setProperties({ title: `Estimación de costo de contratación en ${tabla.pais}`, author: 'Intermediano' });

  let y = M;
  const asegurar = (alto) => { if (y + alto > limiteY) { doc.addPage(); y = M; } };
  const texto = (t, x, yy, { size = 10, bold = false, color = NEGRO, align = 'left', width = ancho } = {}) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(color);
    const lineas = doc.splitTextToSize(String(t), width);
    doc.text(lineas, x, yy, { baseline: 'top', align });
    return lineas.length * size * 1.2;
  };
  const regla = (yy, grosor, color) => { doc.setDrawColor(color).setLineWidth(grosor).line(M, yy, M + ancho, yy); };
  const hoy = new Date().toLocaleDateString('es-419', { day: 'numeric', month: 'long', year: 'numeric' });

  // Cabecera
  if (logo) doc.addImage(logo.dataUrl, 'PNG', M, M, 120, 120 * (logo.alto / logo.ancho));
  texto(hoy, M + ancho, M + 6, { size: 9, color: GRIS, align: 'right', width: 200 });
  y = M + 52;
  y += texto('Estimación de costo de contratación', M, y, { size: 20, bold: true }) + 6;
  // Si el salario se escribió en otra moneda, se muestra tal cual y con su equivalente en la moneda del país.
  const enOtra = entradas.monedaSalario && entradas.monedaSalario !== tabla.moneda && entradas.salarioIngresado;
  const sueldo = enOtra
    ? `${dinero(tabla.locale, entradas.monedaSalario, entradas.salarioIngresado, tabla.moneda)} (unos ${dinero(tabla.locale, tabla.moneda, entradas.salario, tabla.moneda)})`
    : dinero(tabla.locale, tabla.moneda, entradas.salario, tabla.moneda);
  y += texto(`${nombrePais(tabla)}  ·  Salario mensual bruto: ${sueldo}${n > 1 ? `  ·  Personas: ${n}` : ''}${moneda !== tabla.moneda ? `  ·  Importes en ${moneda}` : ''}`, M, y, { size: 10, color: GRIS }) + 2;
  if (n > 1) y += texto('Calculado con el mismo salario para todas las personas.', M, y, { size: 9, color: GRIS }) + 2;
  if (tabla.iso === 'CL') {
    y += texto(`Contrato ${entradas.contrato === 'plazo_fijo' ? 'a plazo fijo' : 'indefinido'}. Gratificación legal: ${entradas.gratificacion ? 'sí' : 'no'}.`, M, y, { size: 10, color: GRIS }) + 2;
  }
  if (lead) y += texto(`Preparada para ${lead.nombre}, ${lead.empresa}`, M, y, { size: 10, color: GRIS }) + 2;
  y += 16;

  // Total
  doc.setFillColor(ROJO).roundedRect(M, y, ancho, 92, 10, 10, 'F');
  texto(n > 1 ? `Costo total anual para la empresa · ${n} personas` : 'Costo total anual para la empresa', M + 18, y + 14, { size: 10, color: '#ffffff' });
  texto($r(est.costoTotal * n), M + 18, y + 30, { size: 22, bold: true, color: '#ffffff', width: ancho - 36 });
  texto(n > 1 ? `${$r(est.costoTotal)} por persona. Por cada 100 que recibe cada persona, la empresa paga ${rangoPorCien(est.multiplicador)}.`
    : `Por cada 100 que recibe la persona, la empresa paga ${rangoPorCien(est.multiplicador)}.`, M + 18, y + 64, { size: 10, color: '#ffffff', width: ancho - 36 });
  y += 92 + 24;

  // Cómo se reparte el costo
  y += texto('Cómo se reparte el costo', M, y, { size: 13, bold: true }) + 8;
  regla(y, 0.8, NEGRO); y += 7;
  BLOQUES.forEach((b, i) => {
    texto(b, M, y, { size: 10, width: ancho - 160 });
    texto(porcentajeAproximado(est.bloques[i]), M + ancho, y, { size: 10, color: GRIS, align: 'right', width: 160 });
    y += 16; regla(y, 0.5, LINEA); y += 7;
  });
  y += texto('El desglose completo lo prepara un especialista de Intermediano.', M, y, { size: 9, bold: true }) + 18;

  // Neto
  asegurar(70);
  y += texto('Lo que recibe la persona' + porPersona, M, y, { size: 13, bold: true }) + 6;
  y += texto(`${$r(est.netoMensual)} al mes`, M, y, { size: 12, bold: true }) + 4;
  y += texto('Salario neto mensual aproximado, después de sus aportes a la seguridad social y del impuesto sobre la renta. Puede variar según su situación familiar y sus deducciones.', M, y, { size: 8.5, color: GRIS }) + 18;

  // Desvinculación
  asegurar(110);
  y += texto('Costo de una desvinculación sin causa' + porPersona, M, y, { size: 13, bold: true }) + 6;
  y += texto('Pagos legales por terminar el contrato según los años de servicio. No incluye juicios ni recargos.', M, y, { size: 8.5, color: GRIS }) + 10;
  for (const x of est.desvinculacion) {
    texto(x.anios === 1 ? 'Con 1 año de servicio' : `Con ${x.anios} años de servicio`, M, y, { size: 9.5, bold: true, width: 200 });
    texto(x.monto > 0 ? $r(x.monto) : 'Sin pago obligatorio', M + ancho, y, { size: 9.5, align: 'right', width: ancho - 200 });
    y += 16; regla(y, 0.5, LINEA); y += 7;
  }
  y += 12;

  // Límites y aviso
  asegurar(150);
  y += texto('Qué no incluye esta estimación', M, y, { size: 13, bold: true }) + 8;
  for (const l of tabla.limites) y += texto(`•  ${l}`, M, y, { size: 9, color: GRIS }) + 3;
  y += 10;
  if (!tabla.validado) y += texto(`Valores de ${tabla.pais} en revisión por el equipo local de Intermediano.`, M, y, { size: 9, bold: true }) + 4;
  if (tabla.actualizado) y += texto(`Datos actualizados al ${fechaLarga(tabla.actualizado)}.`, M, y, { size: 8.5, color: GRIS }) + 4;
  if (moneda !== tabla.moneda && tipos) {
    const f = tipos.fuentes?.[tabla.moneda]?.fecha || tipos.fecha;
    const noOficial = [tabla.moneda, moneda].some((m) => /no oficial/.test(tipos.fuentes?.[m]?.fuente || ''));
    y += texto(`Tipo de cambio orientativo del ${fechaLarga(f)}.${noOficial ? ' El del colón es de ExchangeRate-API (exchangerate-api.com), una fuente no oficial.' : ''}`, M, y, { size: 8.5, color: GRIS }) + 4;
  }
  y += texto(`Estimación aproximada basada en la normativa vigente desde el ${fechaLarga(tabla.vigencia)}. No sustituye el asesoramiento legal ni fiscal de un profesional local.`, M, y, { size: 8.5, color: GRIS }) + 12;
  texto('Para una propuesta a tu medida: info@intermediano.com', M, y, { size: 9, bold: true, color: ROJO });

  return doc;
}
