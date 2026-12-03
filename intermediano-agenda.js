// Agenda de llamadas de Intermediano: se abre con cualquier enlace a «#agenda» en todas las páginas.
// Pantalla completa en dos columnas (formulario a la izquierda, datos de Intermediano a la derecha):
//   1) correo de empresa, nombre y apellido
//   2) empresa, país, servicio y teléfono → se guarda el lead en n8n («Intermediano - Agenda de llamadas»)
//   3) calendario de Cal.com con los datos ya puestos → al reservar, Cal.com avisa a n8n y el lead pasa a «agendada»
// Necesita correo-empresa.js (comprobación de correos personales).
(() => {
  const CAL = 'intermedianoresearch/30min';                                   // evento de Cal.com
  const WEBHOOK = 'https://n8n.intermediano.com/webhook/agenda-web';          // flujo «Intermediano - Agenda de llamadas»
  const PAISES = [['MX', 'México'], ['BR', 'Brasil'], ['CA', 'Canadá'], ['CL', 'Chile'], ['CO', 'Colombia'], ['CR', 'Costa Rica'], ['EC', 'Ecuador'], ['PE', 'Perú'], ['UY', 'Uruguay'], ['HK', 'Hong Kong'], ['OTRO', 'Otro país']];
  const SERVICIOS = [['eor', 'Employer of Record'], ['nomina', 'Outsourcing de nómina'], ['reclutamiento', 'Reclutamiento'], ['desarrollo', 'Desarrollo de negocio'], ['movilidad', 'Plataforma de movilidad'], ['nose', 'Aún no lo sé']];
  const BANDERAS = ['br', 'mx', 'cl', 'co', 'pe', 'ec', 'uy', 'cr', 'ca', 'hk'];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const css = `
.agd[hidden]{display:none}
.agd{position:fixed;inset:0;z-index:2000;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,44%);background:#fff;color:#1a1a1a;font:inherit;animation:agdF .3s ease}
.agd *{box-sizing:border-box}
.agd [hidden]{display:none!important}
.agd-form{position:relative;display:flex;flex-direction:column;min-height:0;overflow:auto;padding:28px clamp(20px,5vw,64px) 32px}
.agd-top{display:flex;align-items:center;justify-content:space-between;gap:16px}
.agd-top img{width:150px;height:auto}
.agd-x{display:grid;place-items:center;width:40px;height:40px;border:0;border-radius:12px;background:#f1f2f4;color:#1a1a1a;cursor:pointer;transition:background .2s,color .2s}
.agd-x:hover{background:#d92c2c;color:#fff}.agd-x svg{width:12px;height:12px;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.agd-centro{width:100%;max-width:420px;margin:auto;padding:32px 0}
.agd-paso{font-size:13px;color:#6b7179;margin:0 0 10px}
.agd h2{margin:0;font-size:clamp(26px,3vw,32px);line-height:1.1;letter-spacing:-.03em;font-weight:500}
.agd-sub{margin:10px 0 26px;font-size:15px;line-height:1.55;color:#555}
.agd-campo{display:block;margin-bottom:14px}
.agd-campo>span{display:block;margin-bottom:6px;font-size:13px;font-weight:500;color:#454545}
.agd-campo input{display:block;width:100%;height:52px;margin:0;padding:0 16px;border:1px solid #d5d9de;border-radius:12px;background:#fff;font:inherit;font-size:16px;color:#1a1a1a;transition:border-color .2s,box-shadow .2s}
.agd-campo input:focus{outline:none;border-color:#1a1a1a;box-shadow:0 0 0 3px rgba(26,26,26,.08)}
.agd-campo.err input,.agd-campo.err .agd-sel-b{border-color:#d92c2c}
.agd-dos{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.agd-error{margin:-4px 0 14px;font-size:13px;line-height:1.45;color:#d92c2c}
.agd-error[hidden]{display:none}
.agd-btn{display:flex;align-items:center;justify-content:center;width:100%;height:54px;margin-top:8px;border:0;border-radius:32px;background:#d92c2c;color:#fff;font:inherit;font-size:16px;font-weight:500;cursor:pointer;transition:background .2s,transform .2s}
.agd-btn:hover{background:#b92125}.agd-btn:active{transform:scale(.99)}.agd-btn[disabled]{opacity:.6;cursor:default}
.agd-volver{display:inline-block;margin-top:16px;padding:0;border:0;background:none;font:inherit;font-size:14px;color:#555;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
.agd-volver:hover{color:#1a1a1a}
.agd-legal{margin:18px 0 0;font-size:12.5px;line-height:1.5;color:#6b7179;text-align:center}
.agd-legal a{color:inherit}
.agd-sel{position:relative}
.agd-sel select{position:absolute;left:0;bottom:0;width:100%;height:1px;opacity:0;pointer-events:none}
.agd-sel-b{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;height:52px;padding:0 16px;border:1px solid #d5d9de;border-radius:12px;background:#fff;font:inherit;font-size:16px;color:#1a1a1a;text-align:left;cursor:pointer;transition:border-color .2s}
.agd-sel-b>span{display:inline-flex;align-items:center;gap:9px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.agd-sel-b .ph{color:#8a9099}
.agd-sel-b i{flex:none;width:7px;height:7px;border-right:2px solid #d92c2c;border-bottom:2px solid #d92c2c;transform:translateY(-2px) rotate(45deg);transition:transform .25s}
.agd-sel.open .agd-sel-b{border-color:#1a1a1a}.agd-sel.open .agd-sel-b i{transform:translateY(1px) rotate(-135deg)}
.agd-sel-b:focus{outline:none}.agd-sel-b:focus-visible{border-color:#1a1a1a;box-shadow:0 0 0 3px rgba(26,26,26,.08)}
.agd-sel img,.agd-sel .nf{width:18px;height:18px;border-radius:50%;object-fit:cover;flex:none}.agd-sel .nf{background:#e3e6ea}
.agd-sel ul{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:5;margin:0;padding:8px;list-style:none;background:#fff;border-radius:16px;box-shadow:0 22px 50px -16px rgba(0,0,0,.3);max-height:300px;overflow:auto;opacity:0;visibility:hidden;transform:translateY(-6px);transition:opacity .2s,transform .25s,visibility 0s .25s}
.agd-sel.open ul{opacity:1;visibility:visible;transform:none;transition-delay:0s}
.agd-sel.up ul{top:auto;bottom:calc(100% + 6px)}
.agd-sel ul.dos{display:grid;grid-template-columns:1fr 1fr;gap:2px}.agd-sel ul.dos li:last-child{grid-column:1/-1}
.agd-sel li{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;font-size:15px;cursor:pointer;white-space:nowrap}
.agd-sel li:hover,.agd-sel li:focus{background:#f3f4f6;outline:none}
.agd-sel li[aria-selected="true"]{color:#d92c2c;font-weight:500}
.agd-lado{display:flex;flex-direction:column;justify-content:space-between;gap:32px;min-height:0;overflow:auto;padding:clamp(32px,5vw,64px);background:#d92c2c;color:#fff}
.agd-lado h3{margin:0;max-width:16ch;font-size:clamp(30px,3.4vw,44px);line-height:1.05;letter-spacing:-.035em;font-weight:500}
.agd-lado h3 b{font-weight:500;color:#1a1a1a}
.agd-cifras{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin:0;padding:24px 0 0;border-top:1px solid rgba(255,255,255,.35)}
.agd-cifras dt{font-size:clamp(28px,3vw,38px);line-height:1;letter-spacing:-.03em;font-weight:500}
.agd-cifras dd{margin:8px 0 0;font-size:13.5px;line-height:1.45;color:rgba(255,255,255,.85)}
.agd-banderas{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
.agd-banderas img{display:block;width:28px;height:28px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2px rgba(255,255,255,.9)}
.agd-lado-nota{margin:12px 0 0;font-size:13.5px;line-height:1.5;color:rgba(255,255,255,.85)}
.agd-cal{display:flex;flex-direction:column;flex:1;min-height:0;padding-top:16px}
.agd-cal-cab{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:10px}
.agd-cal-cab h2{font-size:24px}
.agd-cal-cab .agd-volver{margin:0}
.agd-cal iframe{flex:1;width:100%;min-height:560px;border:0;border-radius:16px;background:#fafafa}
.agd.calendario{grid-template-columns:minmax(0,320px) minmax(0,1fr)}
.agd.calendario .agd-lado{order:-1;padding:40px 32px;gap:28px}
.agd.calendario .agd-lado h3{font-size:30px}
.agd.calendario .agd-cifras{grid-template-columns:1fr;gap:14px}
.agd.calendario .agd-cifras dt{font-size:26px}
.agd.calendario .agd-cifras dd{margin-top:4px}
.agd-fin{text-align:left}
.agd-fin p{margin:12px 0 0;font-size:15.5px;line-height:1.6;color:#444}
.agd-anim{animation:agdU .35s cubic-bezier(.2,.7,.2,1)}
@keyframes agdF{from{opacity:0}}@keyframes agdU{from{opacity:0;transform:translateY(10px)}}
@media (max-width:900px){.agd{grid-template-columns:1fr}.agd-lado{display:none}.agd-form{padding:18px 18px 28px}.agd-top img{width:128px}.agd-centro{padding:24px 0}}
@media (max-width:480px){.agd-dos{grid-template-columns:1fr;gap:0}.agd-sel ul.dos{grid-template-columns:1fr}.agd-cal iframe{min-height:640px;border-radius:12px}}
@media (prefers-reduced-motion:reduce){.agd,.agd-anim{animation:none}.agd-sel ul,.agd-sel-b i{transition:none}}`;

  const campo = (id, etiqueta, attrs) => `<label class="agd-campo" id="${id}-c"><span>${etiqueta}</span><input id="${id}" ${attrs}></label>`;
  const select = (id, etiqueta, ph, opciones) => `<div class="agd-campo" id="${id}-c"><span id="${id}-l">${etiqueta}</span><div class="agd-sel"><select id="${id}" tabindex="-1" aria-hidden="true"><option value="">${ph}</option>${opciones.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div></div>`;
  const html = `
<div class="agd" id="agenda-modal" role="dialog" aria-modal="true" aria-labelledby="agd-t" hidden>
  <div class="agd-form">
    <div class="agd-top"><img src="img/logo-color.png" alt="Intermediano" width="400" height="68"><button type="button" class="agd-x" data-agd-cerrar aria-label="Cerrar"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1l8 8M9 1l-8 8"/></svg></button></div>
    <form class="agd-centro" id="agd-p1" novalidate>
      <p class="agd-paso">Paso 1 de 3</p>
      <h2 id="agd-t">Agenda una llamada con un especialista</h2>
      <p class="agd-sub">30 minutos por videollamada para revisar tu caso. Sin compromiso.</p>
      ${campo('agd-correo', 'Correo de empresa', 'type="email" autocomplete="email" maxlength="254" placeholder="nombre@tuempresa.com" required')}
      <p class="agd-error" id="agd-correo-e" role="alert" hidden></p>
      <div class="agd-dos">${campo('agd-nombre', 'Nombre', 'autocomplete="given-name" maxlength="60" required')}${campo('agd-apellido', 'Apellido', 'autocomplete="family-name" maxlength="60" required')}</div>
      <p class="agd-error" id="agd-p1-e" role="alert" hidden></p>
      <button class="agd-btn" type="submit">Continuar</button>
      <p class="agd-legal">Al continuar, aceptas que Intermediano use estos datos para contactarte sobre esta consulta.</p>
    </form>
    <form class="agd-centro" id="agd-p2" novalidate hidden>
      <p class="agd-paso">Paso 2 de 3</p>
      <h2>Cuéntanos sobre tu empresa</h2>
      <p class="agd-sub">Así el especialista llega a la llamada con tu caso revisado.</p>
      ${campo('agd-empresa', 'Empresa', 'autocomplete="organization" maxlength="120" required')}
      ${select('agd-servicio', 'Servicio que te interesa', 'Elige un servicio', SERVICIOS)}
      ${select('agd-pais', 'País de interés', 'Elige un país', PAISES)}
      ${campo('agd-tel', 'Teléfono', 'type="tel" autocomplete="tel" maxlength="40" placeholder="+56 9 1234 5678" required')}
      <p class="agd-error" id="agd-p2-e" role="alert" hidden></p>
      <button class="agd-btn" type="submit">Ver horarios disponibles</button>
      <button class="agd-volver" type="button" data-agd-ir="1">Volver</button>
    </form>
    <div class="agd-cal" id="agd-p3" hidden>
      <div class="agd-cal-cab"><div><p class="agd-paso">Paso 3 de 3</p><h2>Elige día y hora</h2></div><button class="agd-volver" type="button" data-agd-ir="2">Cambiar mis datos</button></div>
      <div id="agd-cal-marco"></div>
    </div>
    <div class="agd-centro agd-fin" id="agd-p4" hidden>
      <h2 id="agd-fin-t">Tu llamada quedó agendada</h2>
      <p id="agd-fin-p"></p>
      <button class="agd-btn" type="button" data-agd-cerrar>Cerrar</button>
    </div>
  </div>
  <aside class="agd-lado" aria-label="Sobre Intermediano">
    <h3>Contrata en 10 países <b>sin abrir una empresa</b>.</h3>
    <div>
      <dl class="agd-cifras">
        <div><dt>2016</dt><dd>Contratando para empresas desde ese año</dd></div>
        <div><dt>+1.000</dt><dd>Personas contratadas para clientes</dd></div>
        <div><dt>10</dt><dd>Países con oficina propia</dd></div>
      </dl>
    </div>
    <div>
      <ul class="agd-banderas">${BANDERAS.map((b) => `<li><img src="img/flags/${b}.svg" alt="" width="28" height="28"></li>`).join('')}</ul>
      <p class="agd-lado-nota">Brasil, México, Chile, Colombia, Perú, Ecuador, Uruguay, Costa Rica, Canadá y Hong Kong.</p>
    </div>
  </aside>
</div>`;

  const iniciar = () => {
    if (document.getElementById('agenda-modal')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    document.body.insertAdjacentHTML('beforeend', html);
    const m = document.getElementById('agenda-modal');
    const $ = (id) => document.getElementById(id);
    let ultimo = null, ref = '', datos = {};

    // Desplegables con el mismo estilo que los de la web (el <select> guarda el valor)
    const selects = [...m.querySelectorAll('.agd-sel')].map((caja) => {
      const sel = caja.querySelector('select'), conBandera = sel.id === 'agd-pais';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'agd-sel-b'; b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-labelledby', sel.id + '-l');
      const l = document.createElement('ul'); l.setAttribute('role', 'listbox'); if (conBandera) l.className = 'dos';
      const icono = (v) => !conBandera ? '' : v === 'OTRO' ? '<span class="nf"></span>' : `<img src="img/flags/${v.toLowerCase()}.svg" alt="">`;
      l.innerHTML = [...sel.options].filter((o) => o.value).map((o) => `<li role="option" tabindex="-1" data-v="${o.value}">${icono(o.value)}${o.textContent}</li>`).join('');
      caja.append(b, l);
      const pinta = () => {
        const o = sel.selectedOptions[0];
        b.innerHTML = (o && o.value ? `<span>${icono(o.value)}${o.textContent}</span>` : `<span class="ph">${sel.options[0].textContent}</span>`) + '<i aria-hidden="true"></i>';
        l.querySelectorAll('li').forEach((li) => li.setAttribute('aria-selected', li.dataset.v === sel.value ? 'true' : 'false'));
        if (sel.value) caja.parentNode.classList.remove('err');
      };
      const cierra = () => { caja.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); };
      const abre = () => {
        const r = b.getBoundingClientRect(), alto = Math.min(l.scrollHeight, 300) + 20;
        caja.classList.toggle('up', innerHeight - r.bottom < alto && r.top > alto);
        caja.classList.add('open'); b.setAttribute('aria-expanded', 'true');
        (l.querySelector('[aria-selected="true"]') || l.firstElementChild).focus({ preventScroll: true });
      };
      b.addEventListener('click', (e) => { e.stopPropagation(); const o = !caja.classList.contains('open'); selects.forEach((x) => x.cierra()); if (o) abre(); });
      b.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abre(); } });
      l.addEventListener('click', (e) => { const li = e.target.closest('li'); if (!li) return; sel.value = li.dataset.v; pinta(); cierra(); b.focus({ preventScroll: true }); });
      l.addEventListener('keydown', (e) => {
        const li = document.activeElement, todos = [...l.children], i = todos.indexOf(li), cols = conBandera && innerWidth > 480 ? 2 : 1;
        if (e.key === 'ArrowDown') { e.preventDefault(); (todos[i + cols] || todos[todos.length - 1]).focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); (todos[i - cols] || todos[0]).focus(); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); }
        else if (e.key === 'Escape' || e.key === 'Tab') { cierra(); if (e.key === 'Escape') { e.stopPropagation(); b.focus(); } }
      });
      pinta();
      return { sel, b, pinta, cierra };
    });
    m.addEventListener('click', (e) => { if (!e.target.closest('.agd-sel')) selects.forEach((x) => x.cierra()); });

    const ir = (n) => {
      ['agd-p1', 'agd-p2', 'agd-p3', 'agd-p4'].forEach((id, i) => { $(id).hidden = i !== n - 1; });
      m.classList.toggle('calendario', n === 3);
      const p = $('agd-p' + n); p.classList.remove('agd-anim'); void p.offsetWidth; p.classList.add('agd-anim');
      const foco = p.querySelector('input,button.agd-sel-b,.agd-volver,.agd-btn'); if (foco) foco.focus({ preventScroll: true });
      m.querySelector('.agd-form').scrollTop = 0;
    };
    const error = (id, t) => { const e = $(id); e.textContent = t || ''; e.hidden = !t; };
    const marca = (id, mal) => $(id + '-c').classList.toggle('err', mal);

    const abrir = () => { ultimo = document.activeElement; m.hidden = false; document.documentElement.style.overflow = 'hidden'; ir(ref && datos.empresa ? 2 : 1); };
    const cerrar = () => { m.hidden = true; document.documentElement.style.overflow = ''; $('agd-cal-marco').replaceChildren(); if (!$('agd-p4').hidden) { ref = ''; datos = {}; m.querySelectorAll('form').forEach((f) => f.reset()); selects.forEach((x) => x.pinta()); } ultimo && ultimo.focus && ultimo.focus(); };

    // Paso 1: correo de empresa, nombre y apellido
    $('agd-p1').addEventListener('submit', (e) => {
      e.preventDefault();
      const correo = $('agd-correo').value.trim(), nombre = $('agd-nombre').value.trim(), apellido = $('agd-apellido').value.trim();
      const formato = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(correo);
      const personal = formato && window.intermediano && window.intermediano.esCorreoPersonal(correo);
      marca('agd-correo', !formato || personal);
      error('agd-correo-e', !formato ? 'Escribe un correo válido.' : personal ? window.intermediano.MENSAJE_CORREO_EMPRESA : '');
      marca('agd-nombre', nombre.length < 2); marca('agd-apellido', apellido.length < 2);
      error('agd-p1-e', nombre.length < 2 || apellido.length < 2 ? 'Escribe tu nombre y tu apellido.' : '');
      if (!formato || personal || nombre.length < 2 || apellido.length < 2) return;
      Object.assign(datos, { correo, nombre, apellido });
      ir(2);
    });
    $('agd-correo').addEventListener('input', () => { marca('agd-correo', false); error('agd-correo-e', ''); });
    m.addEventListener('input', (e) => { const c = e.target.closest('.agd-campo'); if (c) c.classList.remove('err'); });   // el rojo se quita al corregir

    // Paso 2: datos de la empresa → se guarda el lead y se abre el calendario
    $('agd-p2').addEventListener('submit', (e) => {
      e.preventDefault();
      const empresa = $('agd-empresa').value.trim(), pais = $('agd-pais').value, servicio = $('agd-servicio').value;
      const telOk = $('agd-tel').value.replace(/\D/g, '').length >= 7;   // al menos 7 dígitos, con o sin código de país
      marca('agd-empresa', empresa.length < 2); marca('agd-pais', !pais); marca('agd-servicio', !servicio); marca('agd-tel', !telOk);
      if (empresa.length < 2 || !pais || !servicio) return error('agd-p2-e', 'Completa la empresa, el servicio y el país.');
      if (!telOk) return error('agd-p2-e', 'Escribe un teléfono de contacto, con el código de país.');
      error('agd-p2-e', '');
      Object.assign(datos, { empresa, pais, servicio, telefono: $('agd-tel').value.trim() });
      if (!ref) ref = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
      enviar('datos');
      abrirCalendario();
      ir(3);
    });

    const enviar = (paso, extra = {}) => {
      try {
        fetch(WEBHOOK, { method: 'POST', keepalive: true, body: new URLSearchParams({
          paso, ref, correo: datos.correo || '', nombre: datos.nombre || '', apellido: datos.apellido || '', empresa: datos.empresa || '',
          pais: datos.pais || '', servicio: datos.servicio || '', telefono: datos.telefono || '',
          idioma: (document.documentElement.lang || 'es').slice(0, 2), pagina_origen: location.pathname, web: '', ...extra,
        }) }).catch(() => {});
      } catch (x) { /* sin conexión: el calendario funciona igual */ }
    };

    const abrirCalendario = () => {
      const pais = (PAISES.find(([v]) => v === datos.pais) || [])[1] || '';
      const servicio = (SERVICIOS.find(([v]) => v === datos.servicio) || [])[1] || '';
      const notas = [`Empresa: ${datos.empresa}`, `País: ${pais}`, `Servicio: ${servicio}`, datos.telefono ? `Teléfono: ${datos.telefono}` : ''].filter(Boolean).join(' · ');
      const q = new URLSearchParams({ embed: 'true', theme: 'light', layout: 'month_view', brandColor: '#d92c2c',
        name: `${datos.nombre} ${datos.apellido}`, email: datos.correo, notes: notas, 'metadata[ref]': ref, 'metadata[origen]': 'web' });
      $('agd-cal-marco').innerHTML = `<iframe title="Calendario de Intermediano" src="https://cal.com/${CAL}?${esc(q.toString())}"></iframe>`;
      $('agd-cal-marco').style.cssText = 'display:flex;flex:1;min-height:0';
    };

    // Si Cal.com avisa de la reserva dentro de la página, se muestra la confirmación (el aviso fiable llega a n8n por el webhook de Cal.com)
    addEventListener('message', (e) => {
      if (!/(^|\.)cal\.com$/.test(new URL(e.origin || 'http://x').hostname) || m.hidden) return;
      const d = e.data || {}, tipo = String(d.type || d.fullType || '');
      if (!/bookingSuccessful/i.test(tipo)) return;
      const inicio = (d.data && (d.data.startTime || (d.data.booking && d.data.booking.startTime))) || '';
      enviar('reservada', { hora: inicio });
      const cuando = inicio ? new Date(inicio).toLocaleString('es-419', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
      $('agd-fin-t').textContent = `Listo, ${datos.nombre}. Tu llamada quedó agendada`;
      $('agd-fin-p').innerHTML = `${cuando ? `Te esperamos el <b>${esc(cuando)}</b>. ` : ''}Enviamos la invitación con el enlace de la videollamada a <b>${esc(datos.correo)}</b>.`;
      ir(4);
    });

    m.addEventListener('click', (e) => {
      if (e.target.closest('[data-agd-cerrar]')) cerrar();
      const b = e.target.closest('[data-agd-ir]'); if (b) ir(Number(b.dataset.agdIr));
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden && !m.querySelector('.agd-sel.open')) cerrar(); });
    document.addEventListener('click', (e) => { const a = e.target.closest('a[href="#agenda"]'); if (a) { e.preventDefault(); abrir(); } });
    if (location.hash === '#agenda') abrir();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
