// Dismiss the shared mobile navigation without changing its existing open control.
(function () {
  var nav = document.getElementById('main-nav');
  if (!nav || nav.dataset.dismissalReady) return;
  var toggle = nav.querySelector('.mobile-toggle');
  var menu = document.getElementById('nav-menu');
  if (!toggle || !menu) return;
  nav.dataset.dismissalReady = 'true';
  function close(restoreFocus) {
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');
    toggle.querySelector('span').textContent = '☰';
    menu.classList.remove('is-open');
    document.body.classList.remove('menu-open');
    if (restoreFocus) toggle.focus();
  }
  nav.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      close(true);
    }
  });
  document.addEventListener('focusin', function (event) {
    if (!nav.contains(event.target)) close(false);
  });
  document.addEventListener('click', function (event) {
    if (!nav.contains(event.target)) close(false);
  });
})();
