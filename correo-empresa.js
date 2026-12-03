// Comprueba que un correo sea de empresa: rechaza los correos personales y gratuitos (Gmail, Hotmail, Yahoo…).
// La usan el formulario de contacto, la descarga de la calculadora y la agenda de llamadas. La newsletter acepta cualquier correo.
// La misma lista está en los flujos de n8n (contacto, calculadora y agenda), que vuelven a comprobarlo.
(() => {
  // Familias con muchos dominios por país (gmail.com, hotmail.com.br, yahoo.com.mx, outlook.es, live.cl…)
  const FAMILIAS = /^(gmail|googlemail|hotmail|outlook|live|msn|windowslive|yahoo|ymail|rocketmail|aol|gmx|yandex|libero|terra)\.[a-z.]{2,8}$/;
  const DOMINIOS = new Set([
    'icloud.com', 'me.com', 'mac.com', 'proton.me', 'protonmail.com', 'protonmail.ch', 'pm.me', 'tutanota.com', 'tuta.io', 'tutamail.com',
    'mail.com', 'email.com', 'inbox.com', 'zohomail.com', 'fastmail.com', 'hey.com', 'gmx.net', 'web.de', 'mail.ru', 'bk.ru', 'list.ru',
    'qq.com', '163.com', '126.com', 'sina.com', 'naver.com', 'daum.net', 'hanmail.net', 'laposte.net', 'orange.fr', 'free.fr', 'sfr.fr',
    'uol.com.br', 'bol.com.br', 'ig.com.br', 'r7.com', 'globo.com', 'prodigy.net.mx', 'latinmail.com', 'starmedia.com', 'tiscali.it', 'virgilio.it',
    'btinternet.com', 'sky.com', 'comcast.net', 'verizon.net', 'att.net', 'sbcglobal.net', 'shaw.ca', 'rogers.com', 'sympatico.ca', 'netvigator.com',
    'guerrillamail.com', 'mailinator.com', '10minutemail.com', 'temp-mail.org', 'yopmail.com', 'sharklasers.com',
  ]);
  const esCorreoPersonal = (correo) => {
    const dominio = String(correo || '').trim().toLowerCase().split('@')[1] || '';
    return DOMINIOS.has(dominio) || FAMILIAS.test(dominio);
  };
  window.intermediano = Object.assign(window.intermediano || {}, {
    esCorreoPersonal,
    MENSAJE_CORREO_EMPRESA: 'Usa el correo de tu empresa. No aceptamos correos personales como Gmail, Hotmail o Yahoo.',
  });
})();
