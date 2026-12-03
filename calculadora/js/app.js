import { estimar, rangoDinero, rangoPorCien, porcentajeAproximado, BLOQUES, fechaLarga, nombrePais, dinero, convertir } from './estimacion.js';
import { crearPdfCliente } from './pdf-cliente.js';

// La página trabaja solo con las tablas públicas resumidas (calculadora/tablas/<ISO>.json): muestra rangos,
// nunca la cifra exacta ni el desglose por carga. El cálculo detallado está en el proyecto privado.

// Mientras esté en false se muestran también los países con datos pendientes de validación, con un aviso.
// Para publicar, ponerlo en true: solo saldrán los países que un responsable local haya validado.
const SOLO_VALIDADOS = false;

// Dirección del webhook de n8n que recibe los datos y el PDF (se define en calculadora.html con
// window.CALCULADORA_WEBHOOK). Sin definirla, la página solo descarga el PDF.
const WEBHOOK_URL = window.CALCULADORA_WEBHOOK || '';

const RUTA = 'calculadora';
const NOMBRE_MONEDA = { USD: 'Dólar estadounidense', EUR: 'Euro', BRL: 'Real brasileño', MXN: 'Peso mexicano', CLP: 'Peso chileno', COP: 'Peso colombiano', PEN: 'Sol peruano', UYU: 'Peso uruguayo', CRC: 'Colón costarricense', CAD: 'Dólar canadiense', HKD: 'Dólar de Hong Kong' };

// Todos los ids de la calculadora llevan el prefijo cc- (ver calculadora.html).
const $ = (id) => document.getElementById('cc-' + id);
const tablas = {};
let indice = [];
let tipos = null;

const tablaActual = () => tablas[$('pais').value];

function leerPersonas() {
  const n = parseInt($('personas').value.replace(/[^\d]/g, ''), 10);
  return n > 0 ? Math.min(n, 9999) : 1;
}
// El salario se puede escribir en cualquier moneda con tipo de cambio (por ejemplo, en dólares para contratar en Brasil).
// El cálculo siempre se hace con su equivalente en la moneda del país.
function leerSalario() {
  const limpio = $('salario').value.replace(/[^\d]/g, '');
  return limpio ? parseInt(limpio, 10) : 0;
}
const monedaSalario = () => $('moneda-salario').value || tablaActual().moneda;
let monedaSalarioPrevia = '';   // la moneda en que está escrito el importe antes de cambiarla
function salarioLocal() {
  const v = convertir(leerSalario(), monedaSalario(), tablaActual().moneda, tipos);
  return Number.isFinite(v) ? v : 0;
}
function formatearEntrada() {
  const n = leerSalario();
  $('salario').value = n ? new Intl.NumberFormat(tablaActual().locale).format(n) : '';
}
// Al cambiar de moneda, el importe escrito se convierte para que la estimación no cambie.
function ponerSalario(valorLocal) {
  const v = convertir(valorLocal, tablaActual().moneda, monedaSalario(), tipos);
  $('salario').value = String(Number.isFinite(v) ? Math.round(v) : Math.round(valorLocal));
  formatearEntrada();
}
const texto = (id, t) => { const b = $(id); (b.querySelector('.cc-btn-t') || b).textContent = t; };
function el(tag, clase, contenido) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (contenido !== undefined) e.textContent = contenido;
  return e;
}
const entradas = () => ({ salario: salarioLocal(), salarioIngresado: leerSalario(), monedaSalario: monedaSalario(),
  personas: leerPersonas(), contrato: $('contrato').value, gratificacion: $('gratificacion').checked });

// Monedas: en cualquier país se puede elegir cualquiera de las monedas de la calculadora, además de USD y EUR.
// Primero la local, luego USD y EUR, y después el resto por orden alfabético. Las que aún no tienen tipo de cambio
// salen desactivadas («tipo de cambio pendiente») y se activan solas cuando el archivo de tipos de cambio las incluye.
const disponible = (m) => !!(tipos && tipos.tasas && tipos.tasas[m]);
function pintarMonedas() {
  const t = tablaActual();
  const anterior = $('moneda').value;
  const resto = Object.keys(NOMBRE_MONEDA).filter((m) => ![t.moneda, 'USD', 'EUR'].includes(m))
    .sort((a, b) => NOMBRE_MONEDA[a].localeCompare(NOMBRE_MONEDA[b], 'es'));
  const lista = [...new Set([t.moneda, 'USD', 'EUR', ...resto])];
  const localConCambio = disponible(t.moneda);
  const usable = (m) => m === t.moneda || (localConCambio && disponible(m));
  $('moneda').replaceChildren(...lista.map((m) => {
    const ok = usable(m);
    const o = el('option', null, `${NOMBRE_MONEDA[m] || m} (${m})${ok ? '' : ' · tipo de cambio pendiente'}`);
    o.value = m; o.disabled = !ok;
    return o;
  }));
  const valida = lista.includes(anterior) && !$('moneda').querySelector(`option[value="${anterior}"]`).disabled;
  $('moneda').value = valida ? anterior : t.moneda;
  // Moneda del salario: las mismas, solo las que tienen tipo de cambio. Se mantiene la elegida al cambiar de país.
  const antesSalario = $('moneda-salario').value;
  const conCambio = lista.filter(usable);
  $('moneda-salario').replaceChildren(...conCambio.map((m) => { const o = el('option', null, m); o.value = m; o.title = NOMBRE_MONEDA[m] || m; return o; }));
  $('moneda-salario').value = conCambio.includes(antesSalario) ? antesSalario : t.moneda;
  const nota = $('cambio-nota');
  if (!localConCambio) { nota.hidden = false; nota.textContent = `Por ahora los importes de ${t.pais} solo se muestran en ${t.moneda}: falta su tipo de cambio.`; }
  else nota.hidden = true;
}

function pintar() {
  const t = tablaActual();
  const e = entradas();
  const moneda = $('moneda').value || t.moneda;
  const varias = e.personas > 1;
  const esCL = t.iso === 'CL';
  document.querySelectorAll('.cc-pp').forEach((n) => { n.textContent = varias ? ' por persona' : ''; });
  $('personas-nota').hidden = !varias;
  $('total-etiqueta').textContent = varias ? `Costo total anual para la empresa · ${e.personas} personas` : 'Costo total anual para la empresa';
  document.querySelectorAll('.cc-solo-cl').forEach((n) => { n.hidden = !esCL; });
  const notaSalario = $('salario-nota');
  notaSalario.hidden = !(e.monedaSalario !== t.moneda && e.salario);
  if (!notaSalario.hidden) notaSalario.textContent = `Equivale a unos ${dinero(t.locale, t.moneda, e.salario, t.moneda)} al mes. El cálculo se hace en ${t.moneda}, la moneda de ${t.pais}.`;

  const aviso = $('aviso');
  if (!t.validado) {
    aviso.hidden = false;
    aviso.replaceChildren(el('strong', null, 'Valores en revisión. '), `Los valores de ${t.pais} aún no los validó el responsable local de Intermediano.`);
  } else aviso.hidden = true;

  $('actualizado').textContent = t.actualizado ? `Datos de ${nombrePais(t)} actualizados al ${fechaLarga(t.actualizado)}.` : '';
  const ayuda = [];
  if (t.region) ayuda.push(`Calculado para ${t.region}. Las cargas cambian en otras provincias.`);
  const otraMoneda = moneda !== t.moneda || e.monedaSalario !== t.moneda;
  if (otraMoneda && tipos) ayuda.push(`${moneda !== t.moneda ? `Importes en ${moneda}` : `Salario en ${e.monedaSalario}`} con un tipo de cambio orientativo del ${fechaLarga(tipos.fuentes[t.moneda]?.fecha || tipos.fecha)}.`);
  if (otraMoneda && tipos && [t.moneda, moneda, e.monedaSalario].some((m) => /no oficial/.test(tipos.fuentes?.[m]?.fuente || ''))) ayuda.push('El tipo de cambio del colón es de ExchangeRate-API (exchangerate-api.com), una fuente no oficial.');
  $('ayuda-pais').textContent = ayuda.join(' ');

  if (!e.salario) {
    $('salida').classList.add('cc-vacio');
    $('total').textContent = '—';
    $('total-sub').textContent = 'Escribe un salario mensual bruto para ver la estimación.';
    $('bloques').replaceChildren();
    $('neto').textContent = '—';
    $('desvinculacion').replaceChildren();
  } else {
    $('salida').classList.remove('cc-vacio');
    const est = estimar(t, e.salario, e);
    const $r = (v) => rangoDinero(t, v, moneda, tipos);
    $('total').textContent = $r(est.costoTotal * e.personas);
    $('total-sub').textContent = varias
      ? `${$r(est.costoTotal)} por persona. Por cada 100 que recibe cada persona, la empresa paga ${rangoPorCien(est.multiplicador)}.`
      : `Por cada 100 que recibe la persona, la empresa paga ${rangoPorCien(est.multiplicador)}.`;

    $('bloques').replaceChildren(...BLOQUES.map((nombre, i) => {
      const f = el('div', 'cc-bloque');
      f.append(el('span', null, nombre), el('span', null, porcentajeAproximado(est.bloques[i])));
      return f;
    }));
    $('neto').textContent = `${$r(est.netoMensual)} al mes`;

    const tabla = el('div', 'cc-tabla-desv');
    for (const x of est.desvinculacion) {
      const c = el('div', 'cc-desv');
      c.append(el('p', 'cc-desv-anios', x.anios === 1 ? 'Con 1 año de servicio' : `Con ${x.anios} años de servicio`),
        el('p', 'cc-desv-monto', x.monto > 0 ? $r(x.monto) : 'Sin pago obligatorio'));
      tabla.append(c);
    }
    $('desvinculacion').replaceChildren(tabla);
  }

  $('limites').replaceChildren(...t.limites.map((l) => el('li', null, l)));
  $('vigencia').textContent = `Valores vigentes desde el ${fechaLarga(t.vigencia)}. Estimación aproximada: el desglose completo lo prepara un especialista de Intermediano.`;

  // «Pedir una propuesta» abre contacto.html con el mensaje ya escrito (?m=, máximo 180 caracteres).
  const quien = e.personas === 1 ? 'a 1 persona' : `a ${e.personas} personas`;
  const sueldo = e.salario ? ` con un salario mensual bruto de ${dinero(t.locale, e.monedaSalario, e.salarioIngresado, t.moneda)}` : '';
  const mensaje = `Quiero una propuesta para contratar ${quien} en ${t.pais}${sueldo}.`.slice(0, 180);
  document.querySelectorAll('.cc-js-contacto').forEach((a) => { a.href = `contacto.html?m=${encodeURIComponent(mensaje)}`; });
}

async function cargarTabla(iso) {
  if (!tablas[iso]) tablas[iso] = await fetch(`${RUTA}/tablas/${iso}.json`, { cache: 'no-cache' }).then((r) => r.json());
  return tablas[iso];
}

async function iniciar() {
  [indice, tipos] = await Promise.all([
    fetch(`${RUTA}/tablas/indice.json`, { cache: 'no-cache' }).then((r) => r.json()),
    fetch(`${RUTA}/tipos-cambio.json`, { cache: 'no-cache' }).then((r) => r.json()).catch(() => null),
  ]);
  const visibles = indice.filter((p) => !SOLO_VALIDADOS || p.validado)
    .sort((a, b) => a.pais.localeCompare(b.pais, 'es'));
  const select = $('pais');
  select.replaceChildren(...visibles.map((p) => { const o = el('option', null, p.pais); o.value = p.iso; return o; }));
  const inicial = new URLSearchParams(location.search).get('pais');
  select.value = visibles.some((p) => p.iso === inicial) ? inicial : (visibles.find((p) => p.iso === 'BR') || visibles[0]).iso;

  const cambiarPais = async () => {
    const t = await cargarTabla(select.value);
    pintarMonedas();
    monedaSalarioPrevia = monedaSalario();
    ponerSalario(t.salario_ejemplo);   // el ejemplo del país, en la moneda del salario elegida
    pintar();
  };
  select.addEventListener('change', cambiarPais);
  $('salario').addEventListener('input', () => { formatearEntrada(); pintar(); });
  // Al cambiar la moneda del salario, el importe se convierte y los resultados pasan a esa misma moneda.
  $('moneda-salario').addEventListener('change', () => {
    const local = convertir(leerSalario(), monedaSalarioPrevia, tablaActual().moneda, tipos);
    ponerSalario(Number.isFinite(local) ? local : 0);
    monedaSalarioPrevia = monedaSalario();
    $('moneda').value = monedaSalario();
    pintar();
  });
  $('personas').addEventListener('input', () => { const v = $('personas').value.replace(/[^\d]/g, '').slice(0, 4); if ($('personas').value !== v) $('personas').value = v; pintar(); });
  $('personas').addEventListener('blur', () => { $('personas').value = String(leerPersonas()); pintar(); });
  $('moneda').addEventListener('change', pintar);
  $('contrato').addEventListener('change', pintar);
  $('gratificacion').addEventListener('change', pintar);
  document.querySelectorAll('.cc-js-imprimir').forEach((b) => b.addEventListener('click', abrirModal));
  $('modal-cerrar').addEventListener('click', () => $('modal-pdf').close());
  $('form-pdf').addEventListener('submit', enviarFormulario);
  await cambiarPais();
}

// ---- Descarga del PDF con captura de datos
function abrirModal() {
  if (!leerSalario()) { $('salario').focus(); return; }
  $('modal-error').hidden = true;
  $('modal-exito').hidden = true;
  $('modal-enviar').disabled = false;
  $('modal-enviar').hidden = false;
  texto('modal-enviar', 'Descargar y enviar por correo');
  texto('modal-cerrar', 'Cancelar');
  $('modal-pdf').showModal();
  $('f-nombre').focus();
}

async function logoParaPdf() {
  const blob = await (await fetch(`${RUTA}/img/logo-pdf.png`)).blob();
  const dataUrl = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(blob); });
  const dim = await new Promise((ok) => { const i = new Image(); i.onload = () => ok({ ancho: i.naturalWidth, alto: i.naturalHeight }); i.onerror = () => ok(null); i.src = dataUrl; });
  return dim ? { dataUrl, ...dim } : null;
}

async function enviarFormulario(ev) {
  ev.preventDefault();
  const error = $('modal-error'), exito = $('modal-exito'), boton = $('modal-enviar');
  error.hidden = true; exito.hidden = true;
  const nombre = $('f-nombre').value.trim();
  const empresa = $('f-empresa').value.trim();
  const correo = $('f-correo').value.trim();
  const falla = (t) => { error.textContent = t; error.hidden = false; };
  if (nombre.length < 2) return falla('Escribe tu nombre.');
  if (empresa.length < 2) return falla('Escribe el nombre de tu empresa.');
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(correo)) return falla('Escribe un correo válido.');
  if (window.intermediano && window.intermediano.esCorreoPersonal(correo)) return falla(window.intermediano.MENSAJE_CORREO_EMPRESA);   // correo-empresa.js
  if (!$('f-consent').checked) return falla('Para descargar el PDF tienes que marcar la casilla de autorización.');

  const t = tablaActual();
  const e = entradas();
  const moneda = $('moneda').value || t.moneda;
  boton.disabled = true;
  texto('modal-enviar', 'Preparando el PDF…');
  try {
    const est = estimar(t, e.salario, e);
    const logo = await logoParaPdf().catch(() => null);
    const doc = crearPdfCliente(window.jspdf.jsPDF, { tabla: t, estimacion: est, entradas: e, moneda, tipos, lead: { nombre, empresa }, logo });
    const nombreArchivo = `estimacion-costo-contratacion-${t.pais.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, '-')}.pdf`;
    const pdfBase64 = doc.output('datauristring').split(',')[1];
    doc.save(nombreArchivo);

    let envio = 'sin_destino';
    if (WEBHOOK_URL) {
      try {
        // Solo viajan rangos, nunca la cifra exacta.
        await fetch(WEBHOOK_URL, {
          method: 'POST', mode: 'no-cors',
          body: new URLSearchParams({
            nombre, empresa, correo, consentimiento: 'true', web: $('f-web').value,
            pais: t.iso, salario: String(Math.round(e.salario)), salario_ingresado: String(e.salarioIngresado), salario_moneda: e.monedaSalario,
            contrato: e.contrato, gratificacion: String(e.gratificacion),
            moneda, personas: String(e.personas),
            costo_rango: rangoDinero(t, est.costoTotal, moneda, tipos),
            costo_rango_equipo: rangoDinero(t, est.costoTotal * e.personas, moneda, tipos),
            nombre_archivo: nombreArchivo, pdf_base64: pdfBase64,
          }),
        });
        envio = 'enviado';
      } catch { envio = 'error'; }
    }
    exito.textContent = {
      enviado: `El PDF se descargó y lo estamos enviando a ${correo}. Si no llega en unos minutos, revisa la carpeta de spam.`,
      sin_destino: 'El PDF se descargó. Modo de prueba: no se enviaron datos a ningún sitio.',
      error: 'El PDF se descargó, pero no pudimos enviar tus datos. Escríbenos a info@intermediano.com si quieres recibirlo por correo.',
    }[envio];
    exito.hidden = false;
    boton.hidden = true;
    texto('modal-cerrar', 'Cerrar');
  } catch (err) {
    console.error(err);
    falla('No pudimos preparar el PDF. Inténtalo de nuevo.');
    texto('modal-enviar', 'Descargar y enviar por correo');
    boton.disabled = false;
  }
}

iniciar();
