/* flo, the paper-plane character. Watches which section a visitor settles on
   and asks one relevant question there.

   Manners: waits until scrolling stops, asks once per section, at most 4 times
   a visit (2 on phones), never steals focus, and stays quiet for the rest of
   the visit after two dismissals.

   To give a section a question: put data-flo="key" on it, add key to ASK.    */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = matchMedia('(max-width:600px),(max-height:500px)').matches;
  var store = { get: function (k) { try { return JSON.parse(sessionStorage.getItem('flo.' + k)); } catch (e) { return null; } },
                set: function (k, v) { try { sessionStorage.setItem('flo.' + k, JSON.stringify(v)); } catch (e) {} } };

  /* ---------- what it asks, by section: [question, [label, action]...] ---------- */
  var PAINS = [['Missed calls', 'pain:leads'], ['Endless admin', 'pain:admin'], ['My website', 'pain:web'], ['Messy numbers', 'pain:data']];
  var ASK = {
    hero: ['Hi, I’m flo! What’s eating your week?'].concat(PAINS),
    work: ['See one that feels like your business?', ['I need a site like these', 'pain:web'], ['We’re a nonprofit', 'nonprofit'], ['I need automation', 'pain:admin']],
    services: ['If you could only fix one of these, which one?'].concat(PAINS),
    how: ['Wondering what this looks like for you?', ['How long does it take?', 'time'], ['What happens on the call?', 'call'], ['Do I own it?', 'own']],
    about: ['Not sure if you’re too small for this?', ['It’s just me', 'solo'], ['We’re a small team', 'team'], ['Why work with us?', 'why']],
    faq: ['Didn’t see your question? Try me.', ['What does it cost?', 'cost'], ['Is my data safe?', 'data'], ['Ask something else', 'open']],
    contact: ['Want me to pull up the calendar?', ['Yes, show me times', 'book'], ['What happens on the call?', 'call']],
    leads: ['How do new leads reach you today?', ['Mostly phone calls', 'leads-phone'], ['A form or email', 'leads-form'], ['Everywhere at once', 'leads-all']],
    admin: ['What would you hand off first?', ['Email and replies', 'admin-mail'], ['Quotes and documents', 'admin-docs'], ['Reports', 'admin-reports']],
    web: ['Do you have a site right now?', ['Yes, but it’s not working', 'web-old'], ['No, starting fresh', 'web-new'], ['What does it cost?', 'cost']],
    data: ['Where do your numbers live today?', ['Spreadsheets', 'data-sheets'], ['Three different apps', 'data-apps'], ['Honestly, my head', 'data-head']],
    works: ['Want something like one of these?', ['A website', 'pain:web'], ['An automation', 'pain:leads'], ['Something custom', 'pain:admin']]
  };

  /* ---------- what it says back ---------- */
  var SIZE = [['Just me', 'size:Just me'], ['2 to 10 people', 'size:2 to 10 people'], ['More than 10', 'size:More than 10']];
  var BOOK = ['Book a call', 'book'];
  var next = '\n\nHow many of you are there?';
  var SAY = {
    'pain:leads': ['Whoever answers first usually gets the job. We set up intake, booking and follow-up that run while you’re busy, on the number and calendar you already have.' + next].concat(SIZE),
    'pain:admin': ['We build focused AI assistants on your own templates and documents. They draft and sort, and you approve before anything goes out.' + next].concat(SIZE),
    'pain:web': ['We build fast, mobile-first sites with booking on the page and search optimization built in.' + next].concat(SIZE),
    'pain:data': ['We pull your numbers into one Power BI view that refreshes itself, down to the few you act on.' + next].concat(SIZE),
    nonprofit: ['We build nonprofit sites around what matters most: donations, events and the people you serve.', ['See the work', 'go:/work'], BOOK],
    'leads-phone': ['Then the gap is every call you can’t pick up. A follow-up that goes out right away keeps that person from dialing the next name.' + next].concat(SIZE),
    'leads-form': ['Good, that’s the easy one to automate. The reply, the questions and the booking link can all go out without you.' + next].concat(SIZE),
    'leads-all': ['Common, and fixable. The first job is one place where every lead lands, whatever door it came in.' + next].concat(SIZE),
    'admin-mail': ['An assistant can sort the inbox and draft replies in your voice. You read, tweak and send.' + next].concat(SIZE),
    'admin-docs': ['That works well when it’s built on your past quotes and templates, so the first draft already looks like yours.' + next].concat(SIZE),
    'admin-reports': ['If you build the same report every week, a system can assemble it and leave you the part that needs judgment.' + next].concat(SIZE),
    'web-old': ['Bring it to the call. We’ll show you where visitors drop off and what to fix first.' + next].concat(SIZE),
    'web-new': ['Even better, nothing to undo. Bring what you have, and we’ll write the rest for your approval.' + next].concat(SIZE),
    'data-sheets': ['Spreadsheets are a fine starting point. Cleaning and joining them is part of the build.' + next].concat(SIZE),
    'data-apps': ['That’s exactly the job: connect all three and refresh them on a schedule.' + next].concat(SIZE),
    'data-head': ['No judgment. Step one is choosing the five numbers worth getting out of it.' + next].concat(SIZE),
    time: ['Most first automations land two to three weeks after the call. Small websites are usually days, not months. You get the timeline in writing.', BOOK, ['What does it cost?', 'cost']],
    call: ['It’s 30 minutes and free. You walk through where your time goes, and you leave with a plan whether or not you hire us.', BOOK],
    own: ['Yes. You own the system and the accounts it runs on, and the hand-over shows you how to run it.', BOOK, ['How long does it take?', 'time']],
    solo: ['One person is exactly who we build for. You have the least time to waste on admin.', ['Here’s what’s eating my week', 'pains'], BOOK],
    team: ['Small teams are the sweet spot: enough repeat work to be worth automating, and nobody spare to do it.', ['Here’s what’s eating our week', 'pains'], BOOK],
    why: ['We build around how you already work, we stay focused on small teams, and you own the result.', ['See the work', 'go:/work'], BOOK],
    cost: ['It depends on scope, so it’s quoted after the free call. You get one fixed number in writing before any work starts.', BOOK, ['What happens on the call?', 'call']],
    data: ['What a system can see gets agreed on the call and written into the build. If something shouldn’t touch an outside service, it won’t.', BOOK],
    what: ['We build lead and calendar automation, custom AI for admin, websites that book calls, and Power BI dashboards.', ['Help me pick', 'pains'], ['See the work', 'go:/work']],
    clients: ['We’ve built for nonprofits, wellness practices, local shops, professional firms and athletes.', ['See all client work', 'go:/work'], BOOK],
    who: ['flo Intelligence in Motion is an AI automation and web design studio founded by Phillip Bowers.', ['Why work with us?', 'why'], BOOK],
    bot: ['I’m an automated helper, so I’m best with the basics. On a call, you’ll talk with a person.', ['What do you do?', 'what'], BOOK],
    diy: ['Smarter by Design is our method, packaged so you can run it yourself.', ['Take a look', 'url:https://flofinance.gumroad.com/l/smarter-by-design-pro'], BOOK],
    pains: ['Tell me which one hurts most.'].concat(PAINS),
    open: ['Sure! Type it below.'],
    lost: ['Good question! The best way to get you a real answer is a quick call or an email.', BOOK, ['Send an email', 'mail'], ['What do you do?', 'what']]
  };
  /* typed questions: longest total keyword match wins */
  var WORDS = { cost: 'price pricing cost how much quote budget expensive cheap fee rate', time: 'how long timeline turnaround fast quick when deadline weeks',
    'pain:web': 'website site web landing page redesign seo google', 'pain:leads': 'lead leads calls booking schedule calendar follow up appointment missed',
    'pain:admin': 'admin email inbox document assistant chatgpt gpt automate automation workflow', 'pain:data': 'dashboard dashboards power bi numbers report reporting spreadsheet excel',
    clients: 'client clients portfolio examples worked with who have you', who: 'who is phillip founder owner behind', why: 'why different better agency versus',
    own: 'own ownership after maintenance support hosting', data: 'data safe security privacy private secure', call: 'discovery what happens on the call',
    book: 'book a call talk meeting contact', nonprofit: 'nonprofit non profit charity church ministry', bot: 'are you ai bot robot real human', diy: 'course framework myself diy smarter by design', what: 'what does flo do services offer help' };

  /* ---------- the sprite: 19 x 19 pixels, two tones for the fold ---------- */
  var BODY = ['.........c.........', '.........cb........', '........ccb........', '.......cccbb.......', '.......cccbbb......', '......ccccbbb......',
              '......ccccbbbb.....', '.....cccccbbbb.....', '.....cccccbbbbb....', '....ccccccbbbbb....', '....ccccccbbbbbb...', '...cccccccbbbbbb...',
              '...cccccccbbbbbbb..', '..ccccccccbbbbbbb..', '.ccccc.cccbb.bbbbb.', '.ccc...cccbb...bbb.'];
  var TONE = { c: '#22CDFF', b: '#1668EE', h: '#A5F0FF', k: '#04102E', w: '#FFFFFF', p: '#FF9DB0', f: '#0B3FA8' };
  var cv, cx, face = { look: 0, blink: false, step: 0, wave: 0, talk: false, sleep: false, happy: false };
  function paint() {
    var px = function (x, y, c) { cx.fillStyle = TONE[c]; cx.fillRect(x, y, 1, 1); };
    cx.clearRect(0, 0, 19, 19);
    var up = face.step ? 0 : 1;                                  // breathing: body dips one pixel
    [6, 11].forEach(function (x) { px(x, 17, 'f'); px(x + 1, 17, 'f'); px(x, 18, 'f'); px(x + 1, 18, 'f'); });
    BODY.forEach(function (row, y) {
      for (var x = 0; x < 19; x++) { var c = row[x]; if (c === '.') continue;
        var wing = face.wave && y > 12 && x > 13 ? -face.wave : 0;   // right wing waves
        px(x, y + up + 1 + wing, c); }
    });
    for (var i = 2; i < 9; i += 2) px(9 - (i >> 1), i + 2 + up, 'h');       // paper-edge highlight
    var ey = 9 + up, d = face.look;
    [5, 11].forEach(function (x) { x += d;
      if (face.happy && !face.sleep) { px(x, ey + 2, 'k'); px(x + 1, ey + 1, 'k'); px(x + 2, ey + 2, 'k'); }
      else if (face.blink || face.sleep) { for (var i = 0; i < 3; i++) px(x + i, ey + 2, 'k'); }
      else for (var r = 0; r < 4; r++) for (var i = 0; i < 3; i++) px(x + i, ey + r, i > 0 && r > 0 && r < 3 ? 'k' : 'w'); });
    if (!face.sleep) { px(4 + d, ey + 4, 'p'); px(14 + d, ey + 4, 'p'); }
    px(9 + d, ey + 4, 'k'); px(10 + d, ey + 4, 'k'); if (face.talk) { px(9 + d, ey + 5, 'k'); px(10 + d, ey + 5, 'k'); }
    var m = mini.getContext('2d'); m.clearRect(0, 0, 19, 19); m.drawImage(cv, 0, 0);
  }
  /* the invitation: a pixel speech bubble with typing dots, no words */
  var BUBBLE = ['..wwwwwwwwww..', '.wwwwwwwwwwww.', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', '.wwwwwwwwwwww.', '..wwwwwwwwww..', '........www...', '..........ww..'];
  var cue;
  function paintCue(n) {
    var g = cue.getContext('2d'), lit = n % 8;
    g.clearRect(0, 0, 14, 10); g.fillStyle = TONE.w;
    BUBBLE.forEach(function (row, y) { for (var x = 0; x < 14; x++) if (row[x] === 'w') g.fillRect(x, y, 1, 1); });
    g.fillStyle = TONE.b;
    for (var i = 0; i < 3; i++) g.fillRect(2 + i * 4, lit === i ? 2 : 3, 2, 2);
  }
  function beat() {                                              // about 3 frames a second is plenty for pixels
    if (document.hidden) return;
    var n = ++beat.n; face.step = n >> 1 & 1; face.blink = n % 13 === 0;
    if (beat.talk > 0) { beat.talk--; face.talk = !!(n & 1); } else face.talk = false;
    if (beat.wave > 0) { beat.wave--; face.wave = n & 1 ? 3 : 1; } else face.wave = 0;
    paint(); paintCue(n);
  }
  beat.n = 0; beat.talk = 0; beat.wave = 0;

  /* ---------- dom ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function chips(list) {
    var c = el('div', 'flo-chips');
    list.forEach(function (o) { var b = el('button', o[1] === 'book' ? 'go' : '', o[0]); b.type = 'button'; b.onclick = function () { choose(o[0], o[1]); }; c.appendChild(b); });
    return c;
  }
  var root = el('aside', 'flo-bot'); root.setAttribute('aria-label', 'flo, site helper');
  var say = el('div', 'flo-say'); say.hidden = true; say.setAttribute('role', 'status');
  var panel = el('div', 'flo-panel'); panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Chat with flo');
  var head = el('div', 'flo-head'); head.appendChild(el('strong', '', 'flo')); head.appendChild(el('span', '', 'Here to help you find the right fit.'));
  var mini = el('canvas', 'flo-mini'); mini.width = mini.height = 19; mini.setAttribute('aria-hidden', 'true'); head.insertBefore(mini, head.firstChild);
  var log = el('div', 'flo-log'); log.setAttribute('aria-live', 'polite');
  var form = el('form', 'flo-form'), input = el('input'); input.placeholder = 'Ask a question'; input.setAttribute('aria-label', 'Ask flo a question');
  var send = el('button', '', 'Send'); send.type = 'submit'; form.appendChild(input); form.appendChild(send);
  function closer(fn, label) { var x = el('button', 'flo-x', '×'); x.type = 'button'; x.setAttribute('aria-label', label); x.onclick = fn; return x; }
  panel.appendChild(head); panel.appendChild(closer(function () { toggle(false); btn.focus(); }, 'Close chat')); panel.appendChild(log); panel.appendChild(form);
  var btn = el('button', 'flo-btn'); btn.type = 'button'; btn.setAttribute('aria-label', 'Chat with flo'); btn.setAttribute('aria-expanded', 'false');
  cv = el('canvas'); cv.width = cv.height = 19; cx = cv.getContext('2d'); btn.appendChild(cv);
  cue = el('canvas', 'flo-cue'); cue.width = 14; cue.height = 10; cue.setAttribute('aria-hidden', 'true'); btn.appendChild(cue);
  var greet = function () { if (face.sleep) return; face.happy = true; beat.wave = 8; act('flo-hop'); paint(); };
  var calm = function () { face.happy = false; paint(); };
  btn.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') greet(); }); btn.addEventListener('pointerleave', calm);
  root.appendChild(say); root.appendChild(panel); root.appendChild(btn);

  function act(cls) { if (reduce) return; btn.classList.remove('flo-hop', 'flo-in'); void btn.offsetWidth; btn.classList.add(cls); }

  /* ---------- conversation ---------- */
  var picks = store.get('picks') || [], here = null, opened = false;
  function bot(entry) {
    log.appendChild(el('div', 'm', entry[0])); if (entry.length > 1) log.appendChild(chips(entry.slice(1)));
    beat.talk = 6; log.scrollTop = log.scrollHeight;
  }
  /* the on-screen keyboard shrinks the visual viewport, not the page */
  var vv = window.visualViewport;
  function fit() {
    if (!vv || panel.hidden) return;
    root.style.setProperty('--vh', vv.height + 'px');
    root.style.setProperty('--vb', Math.max(0, document.documentElement.clientHeight - vv.height - vv.offsetTop) + 'px');
    log.scrollTop = log.scrollHeight;
  }
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  function toggle(on) {
    panel.hidden = !on; root.classList.toggle('open', on); fit(); btn.setAttribute('aria-expanded', on); hush();
    if (on) { face.sleep = false; root.classList.remove('quiet'); if (!opened) { opened = true; bot(ASK[here] || ASK.hero); } if (!phone) input.focus({ preventScroll: true }); }
  }
  function choose(label, a) {
    /* a chip tapped in the bubble carries its question into the chat */
    if (panel.hidden && a !== 'book' && !/^(go|url):/.test(a)) { if (!say.hidden) { opened = true; log.appendChild(el('div', 'm', say.firstChild.textContent)); } toggle(true); }
    if (a === 'book') { hush(); return window.floBook(picks.length ? 'From the site: ' + picks.join(', ') : ''); }
    if (a === 'mail') { location.href = 'mailto:hello.flo.finance@gmail.com'; return; }
    if (a.indexOf('go:') === 0) { location.href = a.slice(3); return; }
    if (a.indexOf('url:') === 0) { window.open(a.slice(4), '_blank', 'noopener'); return; }
    log.appendChild(el('div', 'm u', label));
    if (/^(pain:|size:|leads-|admin-|web-|data-)/.test(a) && picks.indexOf(label) < 0) { picks.push(label); store.set('picks', picks); }
    var entry = a.indexOf('size:') === 0 ? ['Got it, thank you! Want to pick a time? I’ll add your answers to the booking.', ['Show me times', 'book'], ['What happens on the call?', 'call']] : SAY[a] || SAY.lost;
    setTimeout(function () { bot(entry); if (a === 'open') input.focus(); }, reduce ? 0 : 320);
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var t = input.value.trim(); if (!t) return; input.value = '';
    var text = ' ' + t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ', best = 'lost', top = 0;
    for (var k in WORDS) { var s = 0; WORDS[k].split(' ').forEach(function (w) { if (w.length > 2 && text.indexOf(' ' + w + ' ') > -1) s += w.length; }); if (s > top) { top = s; best = k; } }
    log.appendChild(el('div', 'm u', t));
    var entry = best === 'book' ? SAY.call : SAY[best];
    setTimeout(function () { bot(entry); }, reduce ? 0 : 320);
  });
  btn.onclick = function () { act('flo-hop'); toggle(panel.hidden); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!panel.hidden) { toggle(false); btn.focus(); } else hush(); } });

  /* ---------- section awareness ---------- */
  var asked = store.get('asked') || [], shut = store.get('shut') || 0, lastAsk = -1e9, dwell, fade;
  var LIMIT = phone ? 2 : 4, GAP = 12000;
  function hush() { say.hidden = true; root.classList.remove('asking'); clearTimeout(fade); }
  function ask(key) {
    var q = ASK[key];
    if (!q || !panel.hidden || opened || shut > 1 || asked.length >= LIMIT || asked.indexOf(key) > -1) return;
    var wait = GAP - (performance.now() - lastAsk);
    if (wait > 0) { dwell = setTimeout(function () { ask(key); }, wait); return; }
    if (document.querySelector('.mob-menu.open') || /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) return;
    asked.push(key); store.set('asked', asked); lastAsk = performance.now();
    say.textContent = ''; say.appendChild(el('p', '', q[0]));
    say.appendChild(closer(function () { shut++; store.set('shut', shut); if (shut > 1) { face.sleep = true; root.classList.add('quiet'); paint(); } hush(); btn.focus({ preventScroll: true }); }, 'Dismiss'));
    say.appendChild(chips(q.slice(1))); say.hidden = false; root.classList.add('asking');
    act('flo-hop'); beat.talk = 8; beat.wave = key === 'hero' ? 9 : 0;
    var leave = function () { if (say.matches(':hover') || say.contains(document.activeElement)) fade = setTimeout(leave, 4000); else hush(); };
    clearTimeout(fade); fade = setTimeout(leave, 16000);
  }
  function settle() {
    clearTimeout(dwell);
    var mid = innerHeight * .5, found = null;
    zones.forEach(function (z) { var r = z.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) found = z.dataset.flo; });
    if (!found) return;
    if (found !== here) { here = found; hush(); face.look = -1; if (!reduce) setTimeout(function () { face.look = 0; }, 1600); }
    dwell = setTimeout(function () { ask(found); }, found === 'hero' ? 4200 : 2400);
  }
  var zones = [].slice.call(document.querySelectorAll('[data-flo]')), pend;
  function start() {
    document.body.appendChild(root); face.sleep = shut > 1; root.classList.toggle('quiet', shut > 1); paint(); paintCue(7);
    if (!asked.length) act('flo-in');
    if (!reduce) setInterval(beat, 300);
    addEventListener('scroll', function () { clearTimeout(dwell); clearTimeout(pend); pend = setTimeout(settle, 160); }, { passive: true });
    settle();
  }
  setTimeout(start, reduce ? 0 : 900);
})();
