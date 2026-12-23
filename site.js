/* Shared page behaviour: menu, nav tone, reveal, booking modal, video, signup. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* menu */
  var menu = $('#mob-menu'), burger = $('.hamburger');
  if (menu && burger) {
    var setMenu = function (on) { menu.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); };
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* the nav turns light while it sits over a light section */
  var nav = $('#nav'), light = $$('[data-nav="light"]');
  if (nav && light.length) new IntersectionObserver(function (es) {
    es.forEach(function (e) { nav.classList.toggle('glass-light', e.isIntersecting); });
  }, { rootMargin: '-44px 0px ' + -(innerHeight - 46) + 'px 0px' }).observe(light[0]);

  /* reveal */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -30px 0px' });
  $$('.rv').forEach(function (el) { io.observe(el); });

  /* Booking opens in place. Cal's script is only fetched when someone goes for
     a booking link; if it can't load, the link still works as a link. */
  var CAL = 'flo-intelligence-6v0495/flointelligence30', loading;
  function loadCal() {
    return loading || (loading = new Promise(function (ok, no) {
      (function (C, A, L) { var p = function (a, ar) { a.q.push(ar); }; var d = C.document; C.Cal = C.Cal || function () { var cal = C.Cal, ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; var s = d.head.appendChild(d.createElement('script')); s.src = A; s.onload = ok; s.onerror = no; cal.loaded = true; } if (ar[0] === L) { var api = function () { p(api, arguments); }; var n = ar[1]; api.q = api.q || []; if (typeof n === 'string') { cal.ns[n] = cal.ns[n] || api; p(cal.ns[n], ar); p(cal, ['initNamespace', n]); } else p(cal, ar); return; } p(cal, ar); }; })(window, 'https://app.cal.com/embed/embed.js', 'init');
      window.Cal('init', 'flo30', { origin: 'https://app.cal.com' });
      window.Cal.ns.flo30('ui', { cssVarsPerTheme: { light: { 'cal-brand': '#144FCA' }, dark: { 'cal-brand': '#00CFFF' } }, layout: 'month_view' });
      setTimeout(no, 6000);
    }));
  }
  window.floBook = function (notes) {
    var config = { layout: 'month_view' }; if (notes) config.notes = notes;
    loadCal().then(function () { window.Cal.ns.flo30('modal', { calLink: CAL, config: config }); },
      function () { location.href = 'https://cal.com/' + CAL; });
  };
  $$('a[href^="https://cal.com/"]').forEach(function (a) {
    a.addEventListener('pointerenter', function () { loadCal().catch(function () {}); }, { once: true });
    a.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); window.floBook(); });
  });

  /* explainer: nothing downloads until play */
  var v = $('#explainer-v');
  if (v) {
    var box = $('#explainer');
    $('.vid-play', box).addEventListener('click', function () { box.classList.add('playing'); v.controls = true; v.play().catch(function () {}); });
    v.addEventListener('ended', function () { box.classList.remove('playing'); v.controls = false; });
  }

  /* newsletter, proxied through netlify/functions/subscribe.js */
  var form = $('.eform');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = $('.einput', form), btn = $('.esubmit', form), note = $('#enote');
    btn.disabled = true; btn.textContent = 'Joining';
    fetch('/.netlify/functions/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: input.value.trim() }) })
      .then(function (r) { if (!r.ok) throw 0; btn.textContent = 'Joined'; input.value = ''; note.textContent = 'You’re in. Check your inbox for a confirmation.'; })
      .catch(function () { btn.disabled = false; btn.textContent = 'Join'; note.textContent = 'That didn’t go through. Try again, or email hello.flo.finance@gmail.com.'; });
  });
})();
