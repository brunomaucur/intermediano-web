// Calculadora animada: la pantalla solo muestra números, con el formato del idioma de la página
// (8.000 en español y portugués, 8,000 en inglés, 8 000 en francés). Se rehace al cambiar de idioma.
(() => {
  const NUMEROS = [8000, 30000, 1500000];
  const pinta = () => {
    const lang = document.documentElement.lang || 'es';
    let fmt; try { fmt = new Intl.NumberFormat(lang, { useGrouping: 'always' }); } catch (e) { fmt = new Intl.NumberFormat('es', { useGrouping: 'always' }); }
    document.querySelectorAll('.imc-screen').forEach((pantalla) => {
      pantalla.querySelectorAll('.imc-v').forEach((v, i) => { v.textContent = fmt.format(NUMEROS[i % NUMEROS.length]); });
    });
  };
  pinta();
  new MutationObserver(pinta).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
