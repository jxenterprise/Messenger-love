/* ==========================================================================
   credito-jx.js — Pausa el brillo del crédito "JX Enterprise" cuando no se ve
   --------------------------------------------------------------------------
   La animación vive entera en css/styles.css (sección 12): si este archivo no
   carga, sigue funcionando igual. Aquí solo se ahorra batería: el brillo y el
   maletín se pausan los dos a la vez mientras el crédito no está en pantalla.
   Es un script clásico y aparte porque lo cargan TODAS las páginas (la 404 no
   carga ningún otro) y para que, si falla, nunca detenga el chat.
   ========================================================================== */
(function () {
  if (!('IntersectionObserver' in window)) return;

  const observador = new IntersectionObserver((entradas) => {
    for (const { target, isIntersecting } of entradas) {
      target.classList.toggle('en-pausa', !isIntersecting);
      if (!target.isConnected) observador.unobserve(target); // se cerró Ajustes
    }
  });

  /** La usa app.js con el crédito de Ajustes, que se crea al abrir el panel. */
  window.vigilarCreditoJX = (credito) => credito && observador.observe(credito);

  document.querySelectorAll('.credito-jx').forEach(window.vigilarCreditoJX);
})();
