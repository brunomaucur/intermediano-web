// Aviso del chat: al empezar a bajar por la página, el chat se "asoma" en pequeño
// (mini ventana con un mensaje, dos respuestas rápidas y una caja para escribir).
// Sale al entrar a la web o al recargar, cuando la persona empieza a bajar (nunca durante la pantalla de carga);
// al navegar entre páginas de la web no vuelve a salir.
(() => {
  // solo al entrar a la web desde fuera o al recargar; al pasar de una página a otra de la web, no sale
  try {
    const nav = (performance.getEntriesByType('navigation')[0] || {}).type;
    const inside = document.referrer && new URL(document.referrer).host === location.host;
    if (nav !== 'reload' && inside) return;
  } catch (e) {}
  const T = {
    es: { sub: 'Asistente virtual', msg: '¡Hola! ¿Necesitas ayuda o prefieres hablar con un especialista?', chat: 'Ver los 5 servicios', call: 'Hablar con un especialista', ph: 'Escribe tu pregunta…', x: 'Cerrar' },
    en: { sub: 'Virtual assistant', msg: 'Hi! Need a hand, or would you rather talk to a specialist?', chat: 'View the 5 services', call: 'Talk to a specialist', ph: 'Type your question…', x: 'Close' },
    pt: { sub: 'Assistente virtual', msg: 'Olá! Precisa de ajuda ou prefere falar com um especialista?', chat: 'Ver os 5 serviços', call: 'Falar com um especialista', ph: 'Escreva sua pergunta…', x: 'Fechar' },
    fr: { sub: 'Assistant virtuel', msg: "Bonjour ! Besoin d'aide, ou préférez-vous parler à un spécialiste ?", chat: 'Voir les 5 services', call: 'Parler à un spécialiste', ph: 'Écrivez votre question…', x: 'Fermer' }
  };

  const css = document.createElement('style');
  css.textContent = `
.cha{position:fixed;z-index:56;width:min(272px,calc(100vw - 32px));border-radius:18px;overflow:hidden;background:#f7f7f7;color:#1a1a1a;
  box-shadow:0 18px 44px -14px rgba(26,26,26,.34),0 0 0 1px rgba(26,26,26,.07);font-family:"Google Sans Flex",system-ui,Arial,sans-serif;
  transform-origin:100% 100%;opacity:0;transform:translateY(10px) scale(.9);pointer-events:none;transition:opacity .25s ease,transform .45s cubic-bezier(.2,.9,.3,1.15)}
.cha.on{opacity:1;transform:none;pointer-events:auto}
.cha-h{display:flex;align-items:center;gap:9px;padding:10px 10px 10px 12px;background:#fff;border-bottom:1px solid rgba(26,26,26,.08)}
.cha-h img{width:20px;height:auto;flex:none}
.cha-h span{display:flex;flex-direction:column;line-height:1.15;min-width:0}
.cha-h b{font-size:13.5px;font-weight:500;letter-spacing:-.01em}
.cha-h small{font-size:11.5px;color:#7a7a7a;display:flex;align-items:center;gap:5px}
.cha-h small::before{content:"";width:6px;height:6px;border-radius:50%;background:#2bb673}
.cha-x{margin-left:auto;display:grid;place-items:center;width:26px;height:26px;border:0;border-radius:50%;background:transparent;color:#8a8a8a;cursor:pointer}
.cha-x:hover{background:#f0f0f0;color:#1a1a1a}
.cha-x svg{width:9px;height:9px;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.cha-body{padding:12px 12px 10px}
.cha-msg{margin:0;max-width:92%;padding:9px 11px;border-radius:4px 14px 14px 14px;background:#fff;border:1px solid rgba(26,26,26,.08);font-size:13.5px;line-height:1.4}
.cha-q{display:flex;flex-direction:column;align-items:flex-end;gap:5px;margin-top:9px}
.cha-q a,.cha-q button{display:inline-flex;align-items:center;height:30px;padding:0 12px;border-radius:30px;border:1px solid #d92c2c;background:#fff;color:#d92c2c;
  font-family:inherit;font-size:12.5px;font-weight:500;line-height:1;text-decoration:none;cursor:pointer;transition:background .2s,color .2s}
.cha-q button:hover{background:#d92c2c;color:#fff}
.cha-q .cha-call{position:relative;overflow:hidden;isolation:isolate;height:34px;padding:0 40px 0 14px;border:0;border-radius:32px;background:#1a1a1a;color:#fff;font-size:13px;white-space:nowrap}
.cha-call .cha-cb{position:absolute;top:3px;bottom:3px;right:3px;left:calc(100% - 31px);border-radius:100px;background:#fff;transition:left .6s cubic-bezier(.65,0,.35,1)}
.cha-call .cha-ct{position:relative;z-index:1;transition:color .45s cubic-bezier(.65,0,.35,1)}
.cha-call .cha-ca{position:absolute;z-index:2;right:12px;top:50%;width:11px;height:11px;margin-top:-5.5px;overflow:hidden;color:#1a1a1a}
.cha-call .cha-ca svg{position:absolute;top:0;left:0;width:100%;height:100%;fill:none;stroke:none;transition:transform .5s cubic-bezier(.65,0,.35,1)}
.cha-call .cha-ca svg+svg{left:-100%}
.cha-q .cha-call:hover{background:#1a1a1a;color:#fff}
.cha-call:hover .cha-cb,.cha-call:focus-visible .cha-cb{left:3px}
.cha-call:hover .cha-ct,.cha-call:focus-visible .cha-ct{color:#1a1a1a}
.cha-call:hover .cha-ca svg,.cha-call:focus-visible .cha-ca svg{transform:translateX(100%)}
.cha-in{display:flex;align-items:center;gap:8px;padding:8px 8px 8px 12px;background:#fff;border-top:1px solid rgba(26,26,26,.08)}
.cha-in input{flex:1;min-width:0;border:0;outline:0;background:transparent;font-family:inherit;font-size:13px;color:#1a1a1a}
.cha-in input::placeholder{color:#9a9a9a}
.cha-in button{display:grid;place-items:center;width:28px;height:28px;border:0;border-radius:50%;background:transparent;color:#d92c2c;cursor:pointer}
.cha-in svg{width:15px;height:15px}
@media (prefers-reduced-motion:reduce){.cha{transition:opacity .2s;transform:none}}
`;
  document.head.append(css);

  const lang = () => { const l = (document.documentElement.lang || 'es').slice(0, 2); return T[l] ? l : 'es'; };
  const toggle = () => document.querySelector('#n8n-chat .chat-window-toggle');
  const chatOpen = () => { const w = document.querySelector('#n8n-chat .chat-window'); return !!(w && w.getClientRects().length); };
  let box, shown = false, done = false;

  const place = () => {
    const t = toggle(); if (!box || !t) return;
    const r = t.getBoundingClientRect();
    box.style.right = Math.max(12, innerWidth - r.right) + 'px';
    box.style.bottom = (innerHeight - r.top + 12) + 'px';
  };

  const finish = () => {
    done = true;
    if (box) { box.classList.remove('on'); const b = box; setTimeout(() => b.remove(), 400); box = null; }
    removeEventListener('scroll', onScroll);
  };

  // abre el chat de verdad y, si escribieron algo aquí, lo pasa a su caja de texto
  const openChat = (text) => {
    const t = toggle(); finish(); if (!t) return;
    if (!chatOpen()) t.click();
    if (!text) return;
    let n = 0; const put = () => {
      const ta = document.querySelector('#n8n-chat textarea');
      if (ta) { ta.value = text; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); }
      else if (n++ < 20) setTimeout(put, 100);
    }; put();
  };

  const show = () => {
    if (shown || done) return; const t = toggle(); if (!t) return;
    if (chatOpen()) return finish();
    shown = true; const s = T[lang()];
    box = document.createElement('div'); box.className = 'cha'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Intermediano');
    box.innerHTML = `<div class="cha-h"><img src="img/logo-im.png" alt="" width="263" height="200"><span><b>Intermediano</b><small>${s.sub}</small></span>
        <button type="button" class="cha-x" aria-label="${s.x}"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1l8 8M9 1l-8 8"/></svg></button></div>
      <div class="cha-body"><p class="cha-msg">${s.msg}</p>
        <div class="cha-q"><button type="button" class="cha-chat">${s.chat}</button><a class="cha-call" href="#agenda"><i class="cha-cb" aria-hidden="true"></i><span class="cha-ct">${s.call}</span><span class="cha-ca" aria-hidden="true"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 8h13M9 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 8h13M9 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a></div></div>
      <form class="cha-in"><input type="text" placeholder="${s.ph}" aria-label="${s.ph}"><button type="submit" aria-label="Enviar"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>`;
    document.body.append(box); place();
    requestAnimationFrame(() => requestAnimationFrame(() => box && box.classList.add('on')));
    box.querySelector('.cha-x').addEventListener('click', finish);
    box.querySelector('.cha-chat').addEventListener('click', () => openChat(''));
    box.querySelector('.cha-call').addEventListener('click', finish); // abre la ventana de agenda (#agenda)
    box.querySelector('.cha-in').addEventListener('submit', e => { e.preventDefault(); openChat(box.querySelector('.cha-in input').value.trim()); });
    t.addEventListener('click', finish, { once: true });
    addEventListener('resize', place);
  };

  // solo cuenta el scroll que hace la persona (no el que restaura el navegador)
  let timer, user = false;
  const mark = () => { user = true; };
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, mark, { passive: true, once: true }));
  const onScroll = () => {
    if (!user || shown || done || scrollY < 120 || document.documentElement.classList.contains('ink-on')) return;
    clearTimeout(timer); timer = setTimeout(show, 500);
  };
  addEventListener('scroll', onScroll, { passive: true });
})();
