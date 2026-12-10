/* Avatar volunteers prototype. Pages are static HTML; this file fills in the parts that depend on
   what people do. Everything is stored in this browser only (localStorage). Open the pilot console
   and a robot page in two windows: they update each other. */
(function () {
  'use strict';
  var D = window.AV, R = window.RESEARCH;
  var KEY = 'avatar-volunteers:v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var MONTHS = 'January February March April May June July August September October November December'.split(' ');

  // ---------- state ----------
  function fresh() { return {requests: null, session: null, log: [], flash: null, asked: {}, draftApply: {}, draftVenue: {}, n: 0}; }
  var S = fresh();
  function load() { try { var saved = JSON.parse(localStorage.getItem(KEY)); S = saved && saved.log ? Object.assign(fresh(), saved) : fresh(); } catch (e) { S = fresh(); } }
  load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function seed(force) {
    if (S.requests && !force) return;
    var t = Date.now();
    S.requests = D.requests.map(function (r) { return Object.assign({}, r, {at: t - r.wait * 1000}); });
    S.session = null; S.flash = null; save();
  }
  seed();

  // ---------- helpers ----------
  function param(n) { return new URLSearchParams(location.search).get(n); }
  function nice(d) { var m = /(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] : (d || ''); }
  function clock(ms) { var t = new Date(ms); return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); }
  function waited(ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function waitedWords(ms) { var s = Math.max(0, Math.round(ms / 1000)), m = Math.floor(s / 60); return (m ? m + ' min ' : '') + (s % 60) + ' s'; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function robot(id) { return D.robots.filter(function (r) { return r.id === id; })[0]; }
  function rname(r) { return r.ref + ' ' + r.name; }
  function catText(id) { var c = D.categories.filter(function (x) { return x.id === id; })[0]; return c ? c.text : id; }
  function req(id) { return (S.requests || []).filter(function (r) { return r.id === id; })[0]; }
  function tag(t) { return '<strong class="govuk-tag ' + (t.cls || '') + '">' + esc(t.text) + '</strong>'; }
  function state(robotId) {
    var s = S.session && req(S.session.id);
    if (s && s.robot === robotId) return 'helping';
    if ((S.requests || []).some(function (r) { return r.robot === robotId; })) return 'waiting';
    return 'own';
  }
  var STATE = {
    own: {text: 'Working on its own', cls: 'govuk-tag--grey', line: 'The robot is working on its own. A volunteer is on call if it gets stuck.'},
    waiting: {text: 'Waiting for a volunteer', cls: 'govuk-tag--yellow', line: 'The robot has asked for help. A volunteer usually takes over in under a minute.'},
    helping: {text: 'A volunteer is helping', cls: 'govuk-tag--green', line: 'A volunteer at home is talking through the robot right now.'}
  };
  function quote(id, size) {
    var v = R.quotes[id]; if (!v) return '';
    return '<figure class="site-quote site-quote--' + (size || 'm') + '"><blockquote class="site-quote__text">“' + esc(v.text) + '”</blockquote>' +
      '<figcaption class="site-quote__who">' + esc(v.who) + (v.outlet ? ', ' + esc(v.outlet) : '') + (v.date ? ', ' + esc(nice(v.date)) : '') +
      (v.url ? '. <a class="govuk-link" href="' + esc(v.url) + '" rel="noopener">Original, in Chinese</a>' : '') + '</figcaption></figure>';
  }

  function row(k, v) { return '<div class="govuk-summary-list__row"><dt class="govuk-summary-list__key">' + esc(k) + '</dt><dd class="govuk-summary-list__value">' + v + '</dd></div>'; }
  function rowAct(k, v, href, what) {
    return '<div class="govuk-summary-list__row"><dt class="govuk-summary-list__key">' + esc(k) + '</dt><dd class="govuk-summary-list__value">' + v + '</dd>' +
      '<dd class="govuk-summary-list__actions"><a class="govuk-link" href="' + href + '">Change<span class="govuk-visually-hidden"> ' + esc(what) + '</span></a></dd></div>';
  }
  function errorSummary(errs) {
    return '<div class="govuk-error-summary" data-module="govuk-error-summary" tabindex="-1"><div role="alert"><h2 class="govuk-error-summary__title">There is a problem</h2>' +
      '<div class="govuk-error-summary__body"><ul class="govuk-list govuk-error-summary__list">' +
      errs.map(function (e) { return '<li><a href="#' + e[0] + '">' + esc(e[1]) + '</a></li>'; }).join('') + '</ul></div></div></div>';
  }
  function showErrors(form, errs) {
    $$('.govuk-error-summary', form.parentNode).forEach(function (e) { e.remove(); });
    $$('.govuk-form-group--error', form).forEach(function (g) { g.classList.remove('govuk-form-group--error'); });
    $$('.govuk-error-message', form).forEach(function (m) { m.remove(); });
    $$('.govuk-input--error, .govuk-textarea--error, .govuk-select--error', form).forEach(function (m) { m.classList.remove('govuk-input--error', 'govuk-textarea--error', 'govuk-select--error'); });
    if (!errs.length) return true;
    form.insertAdjacentHTML('beforebegin', errorSummary(errs));
    errs.forEach(function (e) {
      var el = document.getElementById(e[0]); if (!el) return;
      var g = el.closest('.govuk-form-group'); if (!g) return;
      g.classList.add('govuk-form-group--error');
      var anchor = $('.govuk-fieldset__legend, .govuk-label', g);
      var hint = $('.govuk-hint', g);
      var after = (hint && hint.parentNode === (anchor && anchor.parentNode) ? hint : null) || (anchor && anchor.closest('legend') ? anchor.closest('legend') : anchor);
      var msg = '<p class="govuk-error-message"><span class="govuk-visually-hidden">Error:</span> ' + esc(e[1]) + '</p>';
      if (after) after.insertAdjacentHTML('afterend', msg); else g.insertAdjacentHTML('afterbegin', msg);
      if (el.classList.contains('govuk-input')) el.classList.add('govuk-input--error');
      if (el.classList.contains('govuk-textarea')) el.classList.add('govuk-textarea--error');
      if (el.classList.contains('govuk-select')) el.classList.add('govuk-select--error');
    });
    var sum = $('.govuk-error-summary', form.parentNode); sum.focus(); window.scrollTo(0, sum.getBoundingClientRect().top + scrollY - 20);
    return false;
  }
  // Conditional reveals for radios and checkboxes (GOV.UK pattern, without the GOV.UK JS).
  function wireConditionals(root) {
    $$('input[aria-controls]', root).forEach(function (input) {
      var sync = function () {
        $$('input[aria-controls][name="' + input.name + '"]', root).forEach(function (i) {
          var t = document.getElementById(i.getAttribute('aria-controls'));
          if (t) { t.classList.toggle(i.type === 'radio' ? 'govuk-radios__conditional--hidden' : 'govuk-checkboxes__conditional--hidden', !i.checked); i.setAttribute('aria-expanded', i.checked); }
        });
      };
      input.addEventListener('change', sync); sync();
    });
  }
  function radios(name, legend, items, value, opts) {
    opts = opts || {};
    return '<div class="govuk-form-group"><fieldset class="govuk-fieldset"' + (opts.hint ? ' aria-describedby="' + name + '-hint"' : '') + '>' +
      '<legend class="govuk-fieldset__legend govuk-fieldset__legend--' + (opts.size || 'm') + '">' + (opts.h1 ? '<h1 class="govuk-fieldset__heading">' + esc(legend) + '</h1>' : esc(legend)) + '</legend>' +
      (opts.hint ? '<div id="' + name + '-hint" class="govuk-hint">' + opts.hint + '</div>' : '') +
      '<div class="govuk-radios' + (opts.small ? ' govuk-radios--small' : '') + '" data-module="govuk-radios">' +
      items.map(function (it, k) {
        var id = name + (k ? '-' + k : '');
        return '<div class="govuk-radios__item"><input class="govuk-radios__input" id="' + id + '" name="' + name + '" type="radio" value="' + esc(it.value) + '"' + (String(value) === String(it.value) ? ' checked' : '') + (it.cond ? ' aria-controls="' + id + '-cond"' : '') + (it.hint ? ' aria-describedby="' + id + '-item-hint"' : '') + '>' +
          '<label class="govuk-label govuk-radios__label" for="' + id + '">' + esc(it.text) + '</label>' +
          (it.hint ? '<div id="' + id + '-item-hint" class="govuk-hint govuk-radios__hint">' + it.hint + '</div>' : '') + '</div>' +
          (it.cond ? '<div class="govuk-radios__conditional govuk-radios__conditional--hidden" id="' + id + '-cond">' + it.cond + '</div>' : '');
      }).join('') + '</div></fieldset></div>';
  }
  function checkboxes(name, legend, items, values, opts) {
    opts = opts || {}; values = values || [];
    return '<div class="govuk-form-group"><fieldset class="govuk-fieldset"' + (opts.hint ? ' aria-describedby="' + name + '-hint"' : '') + '>' +
      '<legend class="govuk-fieldset__legend govuk-fieldset__legend--' + (opts.size || 'm') + '">' + (opts.h1 ? '<h1 class="govuk-fieldset__heading">' + esc(legend) + '</h1>' : esc(legend)) + '</legend>' +
      (opts.hint ? '<div id="' + name + '-hint" class="govuk-hint">' + opts.hint + '</div>' : '') +
      '<div class="govuk-checkboxes' + (opts.small ? ' govuk-checkboxes--small' : '') + '" data-module="govuk-checkboxes">' +
      items.map(function (it, k) {
        var id = name + (k ? '-' + k : '');
        return '<div class="govuk-checkboxes__item"><input class="govuk-checkboxes__input" id="' + id + '" name="' + name + '" type="checkbox" value="' + esc(it.value) + '"' + (values.indexOf(it.value) >= 0 ? ' checked' : '') + (it.cond ? ' aria-controls="' + id + '-cond"' : '') + (it.hint ? ' aria-describedby="' + id + '-item-hint"' : '') + '>' +
          '<label class="govuk-label govuk-checkboxes__label" for="' + id + '">' + esc(it.text) + '</label>' +
          (it.hint ? '<div id="' + id + '-item-hint" class="govuk-hint govuk-checkboxes__hint">' + esc(it.hint) + '</div>' : '') + '</div>' +
          (it.cond ? '<div class="govuk-checkboxes__conditional govuk-checkboxes__conditional--hidden" id="' + id + '-cond">' + it.cond + '</div>' : '');
      }).join('') + '</div></fieldset></div>';
  }
  function input(id, label, value, opts) {
    opts = opts || {};
    return '<div class="govuk-form-group"><' + (opts.h1 ? 'h1 class="govuk-label-wrapper"' : 'div') + '><label class="govuk-label' + (opts.size ? ' govuk-label--' + opts.size : '') + '" for="' + id + '">' + esc(label) + '</label></' + (opts.h1 ? 'h1' : 'div') + '>' +
      (opts.hint ? '<div id="' + id + '-hint" class="govuk-hint">' + opts.hint + '</div>' : '') +
      (opts.area ? '<textarea class="govuk-textarea" id="' + id + '" name="' + id + '" rows="' + (opts.rows || 4) + '"' + (opts.hint ? ' aria-describedby="' + id + '-hint"' : '') + '>' + esc(value) + '</textarea>'
        : '<input class="govuk-input' + (opts.width ? ' govuk-input--width-' + opts.width : '') + '" id="' + id + '" name="' + id + '" type="' + (opts.type || 'text') + '"' + (opts.inputmode ? ' inputmode="' + opts.inputmode + '"' : '') + ' value="' + esc(value) + '"' + (opts.hint ? ' aria-describedby="' + id + '-hint"' : '') + ' autocomplete="off">') + '</div>';
  }
  function select(id, label, items, value, opts) {
    opts = opts || {};
    return '<div class="govuk-form-group"><label class="govuk-label' + (opts.size ? ' govuk-label--' + opts.size : '') + '" for="' + id + '">' + esc(label) + '</label>' +
      '<select class="govuk-select" id="' + id + '" name="' + id + '">' + '<option value="">Choose</option>' +
      items.map(function (it) { return '<option' + (it === value ? ' selected' : '') + '>' + esc(it) + '</option>'; }).join('') + '</select></div>';
  }
  function checked(form, name) { return $$('input[name="' + name + '"]:checked', form).map(function (i) { return i.value; }); }
  function val(form, name) { var el = form.elements[name]; return el ? String(el.value || '').trim() : ''; }

  // ---------- every page ----------
  (function nav() {
    var btn = $('.govuk-service-navigation__toggle'), list = $('#navigation');
    if (!btn || !list) return;
    var mq = matchMedia('(max-width: 40.0525em)');
    function sync() {
      if (mq.matches) { btn.hidden = false; list.hidden = btn.getAttribute('aria-expanded') !== 'true'; }
      else { btn.hidden = true; list.hidden = false; }
    }
    btn.addEventListener('click', function () { btn.setAttribute('aria-expanded', btn.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); sync(); });
    (mq.addEventListener ? mq.addEventListener('change', sync) : mq.addListener(sync)); sync();
  })();
  $$('[data-reset]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (confirm('Clear everything you entered in this prototype on this device?')) { localStorage.removeItem(KEY); location.href = 'index.html'; }
    });
  });


  // ---------- a simple question-page flow (one question per page, then check answers) ----------
  function flow(cfg) {
    var main = cfg.main, draft = cfg.draft;
    function stepIndex(id) { for (var k = 0; k < cfg.steps.length; k++) if (cfg.steps[k].id === id) return k; return -1; }
    function go(id, change) { location.hash = id + (change ? '/change' : ''); }
    function render() {
      var h = location.hash.replace('#', '').split('/'), id = h[0], change = h[1] === 'change';
      var k = stepIndex(id); if (k < 0) k = 0;
      var st = cfg.steps[k];
      var backHref = change ? '#' + cfg.checkId : k > 0 ? '#' + cfg.steps[k - 1].id : cfg.backHref;
      $('#back').href = backHref;
      document.title = st.title + ' – Avatar volunteers';
      main.innerHTML = '<div class="govuk-grid-row"><div class="govuk-grid-column-two-thirds">' + (st.caption !== false ? '<span class="govuk-caption-l">' + esc(cfg.caption) + '</span>' : '') +
        '<form id="step" novalidate>' + st.html(draft) + '<div class="govuk-button-group"><button type="submit" class="govuk-button">' + esc(st.button || 'Continue') + '</button></div></form></div></div>';
      var form = $('#step'); wireConditionals(form);
      if (st.after) st.after(form, draft);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var errs = st.read ? st.read(form, draft) : [];
        if (!showErrors(form, errs)) return;
        save();
        if (st.submit) { st.submit(); return; }
        go(change ? cfg.checkId : cfg.steps[k + 1].id);
      });
      var heading = $('h1', main); if (heading) { heading.setAttribute('tabindex', '-1'); }
      window.scrollTo(0, 0);
    }
    addEventListener('hashchange', render); render();
  }


  var PAGES = {};

  // ---------- find a robot / who is helping this robot ----------
  PAGES.robot = function () {
    var main = $('#robot');
    function list() {
      document.title = 'Find a robot – Avatar volunteers';
      main.innerHTML = '<div class="govuk-grid-row"><div class="govuk-grid-column-two-thirds"><h1 class="govuk-heading-xl">Find a robot</h1>' +
        '<p class="govuk-body-l">Every robot in the pilot has a code on its front. Scan it to see who is helping the robot, or to ask for a person.</p>' +
        '<div class="govuk-inset-text">These robots and the station are examples. No real venue is taking part yet.</div></div></div>' +
        '<table class="govuk-table"><caption class="govuk-table__caption govuk-table__caption--m">' + esc(D.station) + '</caption><thead class="govuk-table__head"><tr class="govuk-table__row">' +
        '<th scope="col" class="govuk-table__header">Robot</th><th scope="col" class="govuk-table__header">Where</th><th scope="col" class="govuk-table__header">Right now</th></tr></thead><tbody class="govuk-table__body">' +
        D.robots.map(function (r) {
          return '<tr class="govuk-table__row"><td class="govuk-table__cell"><a class="govuk-link" href="robot.html?id=' + r.id + '">' + esc(rname(r)) + '</a><br><span class="govuk-body-s">' + esc(r.type) + '</span></td>' +
            '<td class="govuk-table__cell">' + esc(r.place) + '</td><td class="govuk-table__cell">' + tag(STATE[state(r.id)]) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    function detail(r) {
      document.title = rname(r) + ' – Avatar volunteers';
      $('#crumb-title').textContent = rname(r);
      var st = state(r.id), P = D.pilot, today = S.log.filter(function (h) { return h.robot === r.id; }).length;
      main.innerHTML = '<div class="govuk-grid-row"><div class="govuk-grid-column-two-thirds">' +
        (S.asked[r.id] && st !== 'own' ? '<div class="govuk-notification-banner govuk-notification-banner--success" role="alert" aria-labelledby="asked-title"><div class="govuk-notification-banner__header"><h2 class="govuk-notification-banner__title" id="asked-title">Success</h2></div><div class="govuk-notification-banner__content"><p class="govuk-notification-banner__heading">A volunteer has been asked to help.</p><p class="govuk-body">Stay by the robot. ' + esc(P.name) + ' will talk to you through it, usually in under a minute.</p><p class="govuk-body-s">In this prototype, open the <a class="govuk-notification-banner__link" href="console.html">pilot console</a> to see the request arrive.</p></div></div>' : '') +
        '<span class="govuk-caption-l">' + esc(r.ref) + ' · ' + esc(D.station) + '</span><h1 class="govuk-heading-xl">Who is helping this robot</h1>' +
        '<div class="site-status site-status--' + st + '" role="status"><p class="site-status__label">' + esc(STATE[st].text) + '</p><p class="govuk-body">' + esc(STATE[st].line) + '</p></div>' +
        '<div class="govuk-summary-card"><div class="govuk-summary-card__title-wrapper"><h2 class="govuk-summary-card__title">' + (st === 'helping' ? esc(P.name) + ' is helping now' : 'Volunteer on call: ' + esc(P.name)) + '</h2></div>' +
        '<div class="govuk-summary-card__content"><dl class="govuk-summary-list">' +
        row('Helping from', 'Home, ' + esc(P.district) + ' district') + row('Speaks', esc(P.languages.join(', '))) + row('Volunteering since', esc(P.since)) +
        row('Hand-overs on this robot today', String(today)) + row('Covering', plural(D.robots.length, 'robot', 'robots') + ' at this station') + '</dl></div></div>' +
        '<h2 class="govuk-heading-m">Need a person?</h2><p class="govuk-body">If the robot can’t help you, ask for a person. A volunteer will take over and talk to you through the robot.</p>' +
        (st === 'own' ? '<button type="button" class="govuk-button" id="ask">Ask for a person</button>' : '<p class="govuk-body"><strong>' + (st === 'helping' ? 'A volunteer is already talking through this robot.' : 'Help is on its way.') + '</strong></p>') +
        '<h2 class="govuk-heading-m">What this robot does on its own</h2><ul class="govuk-list govuk-list--bullet">' + r.can.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<h2 class="govuk-heading-m">What it can’t do yet</h2><ul class="govuk-list govuk-list--bullet">' + r.cant.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<p class="govuk-body">When it can’t, it asks a volunteer. Each time, the volunteer says what went wrong, so the robot can learn. See <a class="govuk-link" href="handovers.html">what robots learned this week</a>.</p>' +
        '<h2 class="govuk-heading-m">Your privacy</h2><p class="govuk-body">While they help, the volunteer sees and hears what the robot’s camera and microphone pick up. The moment of each hand-over is recorded to train the robot. Faces are blurred, and recordings are deleted after 30 days.</p>' +
        '</div><div class="govuk-grid-column-one-third"><aside class="site-aside"><h2 class="govuk-heading-s">About this robot</h2><dl class="site-dates">' +
        '<div><dt>Robot</dt><dd>' + esc(rname(r)) + '</dd></div><div><dt>Type</dt><dd>' + esc(r.type) + '</dd></div><div><dt>Where</dt><dd>' + esc(r.place) + '</dd></div><div><dt>Working hours</dt><dd>' + esc(r.hours) + '</dd></div></dl>' +
        '<p class="govuk-body-s">Example robot at an example station.</p></aside>' +
        '<aside class="site-aside"><h2 class="govuk-heading-s">Other robots here</h2><ul class="govuk-list govuk-body-s">' + D.robots.filter(function (x) { return x.id !== r.id; }).map(function (x) { return '<li><a class="govuk-link" href="robot.html?id=' + x.id + '">' + esc(rname(x)) + '</a></li>'; }).join('') + '</ul></aside>' +
        '<aside class="site-aside"><h2 class="govuk-heading-s">Volunteer like ' + esc(P.name) + '</h2><p class="govuk-body-s"><a class="govuk-link" href="index.html">Help a public robot from home</a></p></aside></div></div>';
      var ask = $('#ask');
      if (ask) ask.addEventListener('click', function () {
        S.n += 1;
        S.requests.push({id: 'u' + Date.now(), robot: r.id, at: Date.now(), what: 'Visitor pressed “Ask for a person”', cat: 'other', fromButton: true,
          visitor: '(The visitor pressed “Ask for a person” on the robot’s screen.)', tried: 'Showed: “A volunteer is coming. Please wait here.”', log: 'help_button pressed',
          replies: ['Hello, I’m ' + D.pilot.name + ', a volunteer. I’m helping this robot from home. How can I help you?'], after: '(The visitor tells you what they need.)'});
        S.asked[r.id] = true; save(); render(); window.scrollTo(0, 0);
      });
    }
    function render() {
      var r = robot(param('id'));
      if (!param('id')) return list();
      if (!r) { main.innerHTML = '<h1 class="govuk-heading-l">Robot not found</h1><p class="govuk-body"><a class="govuk-link" href="robot.html">See all robots</a></p>'; return; }
      detail(r);
    }
    addEventListener('storage', function (e) { if (e.key === KEY) { load(); render(); } });
    render();
  };

  // ---------- pilot console ----------
  PAGES.console = function () {
    var main = $('#console'), timer = null;
    function shiftFacts() {
      var lessons = S.log.length;
      return '<dl class="site-facts"><dt>Signed in as</dt><dd>' + esc(D.pilot.name) + ' (example pilot)</dd><dt>Station</dt><dd>' + esc(D.station) + '</dd>' +
        '<dt>Covering</dt><dd>' + plural(D.robots.length, 'robot', 'robots') + '</dd><dt>This shift</dt><dd>' + plural(lessons, 'hand-over', 'hand-overs') + ', ' + plural(lessons, 'lesson', 'lessons') + ' sent</dd></dl>';
    }
    function queue() {
      document.title = 'Pilot console – Avatar volunteers';
      var waiting = S.requests.slice().sort(function (a, b) { return a.at - b.at; });
      var f = S.flash; S.flash = null; save();
      main.innerHTML =
        (f ? '<div class="govuk-notification-banner govuk-notification-banner--success" role="alert" aria-labelledby="done-title"><div class="govuk-notification-banner__header"><h2 class="govuk-notification-banner__title" id="done-title">Success</h2></div><div class="govuk-notification-banner__content"><p class="govuk-notification-banner__heading">Handed back to ' + esc(f.robot) + '. Lesson sent: ' + esc(f.cat) + '.</p></div></div>' : '') +
        '<span class="govuk-caption-xl">Your shift</span><h1 class="govuk-heading-xl">Pilot console</h1>' +
        '<div class="govuk-grid-row"><div class="govuk-grid-column-one-half"><p class="govuk-body-l">The robots work on their own until one gets stuck. Then it asks for help here. Take over, help the visitor, then hand back and say what went wrong.</p></div>' +
        '<div class="govuk-grid-column-one-half">' + shiftFacts() + '</div></div>' +
        '<h2 class="govuk-heading-l">Waiting for help (' + waiting.length + ')</h2>' +
        (waiting.length ? '<table class="govuk-table site-queue"><thead class="govuk-table__head"><tr class="govuk-table__row"><th scope="col" class="govuk-table__header">Robot</th><th scope="col" class="govuk-table__header">What happened</th><th scope="col" class="govuk-table__header">Waiting</th><th scope="col" class="govuk-table__header"><span class="govuk-visually-hidden">Action</span></th></tr></thead><tbody class="govuk-table__body">' +
          waiting.map(function (q) {
            var r = robot(q.robot);
            return '<tr class="govuk-table__row"><td class="govuk-table__cell"><strong>' + esc(rname(r)) + '</strong><br><span class="govuk-body-s">' + esc(r.place) + '</span></td>' +
              '<td class="govuk-table__cell">' + esc(q.what) + (q.escalate ? '<br>' + tag({text: 'Staff needed', cls: 'govuk-tag--red'}) : '') + (q.fromButton ? '<br>' + tag({text: 'Visitor asked', cls: 'govuk-tag--yellow'}) : '') + '</td>' +
              '<td class="govuk-table__cell site-wait" data-at="' + q.at + '">' + waited(Date.now() - q.at) + '</td>' +
              '<td class="govuk-table__cell"><button type="button" class="govuk-button" data-take="' + esc(q.id) + '">Take over<span class="govuk-visually-hidden"> ' + esc(rname(r)) + '</span></button></td></tr>';
          }).join('') + '</tbody></table>'
          : '<div class="govuk-inset-text">No robot needs help right now. They’re working on their own.</div>') +
        '<p class="govuk-body">To test it as a visitor, open a <a class="govuk-link" href="robot.html">robot’s page</a> and choose “Ask for a person”. The request appears here.</p>' +
        '<p class="govuk-body-s"><a class="govuk-link" href="#" id="restart">Restart the example shift</a></p>';
      $$('[data-take]').forEach(function (b) {
        b.addEventListener('click', function () { S.session = {id: b.getAttribute('data-take'), said: [], staff: null, took: Date.now()}; save(); render(); window.scrollTo(0, 0); });
      });
      $('#restart').addEventListener('click', function (e) { e.preventDefault(); S.log = []; S.asked = {}; seed(true); render(); });
      clearInterval(timer);
      timer = setInterval(function () { $$('.site-wait[data-at]').forEach(function (c) { c.textContent = waited(Date.now() - +c.getAttribute('data-at')); }); }, 1000);
    }
    function session() {
      clearInterval(timer);
      var q = req(S.session.id), r = robot(q.robot), ses = S.session;
      document.title = 'Taking over ' + rname(r) + ' – Avatar volunteers';
      var said = ses.said.length > 0;
      var items = q.replies.map(function (t) { return {value: t, text: t}; }).concat([{value: '__own', text: 'Say something else', cond: input('own', 'Say through the robot', '', {area: true, rows: 2})}]);
      var catItems = D.categories.map(function (c) { return {value: c.id, text: c.text, hint: c.id === q.cat ? 'The robot’s guess' : ''}; });
      main.innerHTML = '<span class="govuk-caption-l">Taking over ' + esc(rname(r)) + ' · ' + esc(r.place) + '</span><h1 class="govuk-heading-xl">Help the visitor</h1>' +
        (q.escalate ? '<div class="govuk-warning-text"><span class="govuk-warning-text__icon" aria-hidden="true">!</span><strong class="govuk-warning-text__text"><span class="govuk-visually-hidden">Warning</span>A child may be lost. Call station staff now, then keep talking to the child until staff arrive.</strong></div>' : '') +
        '<div class="govuk-grid-row"><div class="govuk-grid-column-two-thirds">' +
        '<dl class="govuk-summary-list">' + row('What happened', esc(q.what)) + row('The robot tried', esc(q.tried)) +
        row('Why it got stuck', esc(catText(q.cat)) + ' (the robot’s guess)<span class="site-log">' + esc(q.log) + '</span>') + row('Waited for you', waitedWords(ses.took - q.at)) + '</dl>' +
        '<h2 class="govuk-heading-m">Conversation</h2><ul class="site-transcript"><li><b>Visitor</b>' + esc(q.visitor) + '</li><li><b>Robot</b>' + esc(q.tried) + '</li>' +
        ses.said.map(function (t, k) { return '<li class="is-you"><b>You, through ' + esc(r.ref) + '</b>' + esc(t) + '</li>' + (k === 0 ? '<li><b>Visitor</b>' + esc(q.after) + '</li>' : ''); }).join('') + '</ul>' +
        (q.escalate ? (ses.staff ? '<div class="govuk-inset-text">You called station staff at ' + esc(ses.staff) + '. They’re on their way.</div>' : '<button type="button" class="govuk-button govuk-button--warning" id="staff">Call station staff</button>') : '') +
        '<form id="say" novalidate>' + radios('reply', said ? 'Say something else?' : 'What will you say through the robot?', items, '', {size: 'm', hint: 'Suggestions are based on what the camera and microphone pick up. You can say anything.'}) +
        '<button type="submit" class="govuk-button govuk-button--secondary">Say it</button></form>' +
        (said ? '<div class="site-session"><form id="handback" novalidate><h2 class="govuk-heading-l">Hand back to the robot</h2>' +
          radios('cat', 'Why did the robot get stuck?', catItems, '', {size: 'm', hint: 'This is the lesson sent to the robot’s maker, with a recording of the moment.'}) +
          (q.escalate ? checkboxes('arrived', 'Before you hand back', [{value: 'yes', text: 'Station staff are with the child'}], [], {size: 's'}) : '') +
          input('note', 'What should the robot have done? (optional)', '', {area: true, rows: 2}) +
          '<button type="submit" class="govuk-button">Hand back and send the lesson</button></form></div>' : '') +
        '</div><div class="govuk-grid-column-one-third"><aside class="site-aside"><h2 class="govuk-heading-s">On the robot’s screen</h2><p class="govuk-body-s">“' + esc(D.pilot.name) + ', a volunteer at home in ' + esc(D.pilot.district) + ', is helping.”</p><p class="govuk-body-s">Your face isn’t shown. Visitors who scan the robot’s code see your first name, district and languages.</p></aside>' +
        '<aside class="site-aside"><h2 class="govuk-heading-s">Still waiting</h2><p class="govuk-body-s">' + (S.requests.length - 1 ? plural(S.requests.length - 1, 'other request is', 'other requests are') + ' waiting. Finish this one first.' : 'No other requests are waiting.') + '</p></aside></div></div>';
      var staff = $('#staff');
      if (staff) staff.addEventListener('click', function () { ses.staff = clock(Date.now()); save(); session(); });
      var say = $('#say'); wireConditionals(say);
      say.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = checked(say, 'reply')[0], own = val(say, 'own'), errs = [];
        if (!v) errs.push(['reply', 'Select what to say, or choose ‘Say something else’']);
        else if (v === '__own' && !own) errs.push(['own', 'Enter what to say through the robot']);
        if (!showErrors(say, errs)) return;
        ses.said.push(v === '__own' ? own : v); save(); session();
        var hb = $('#handback'); if (hb) hb.scrollIntoView({block: 'start'});
      });
      var hb = $('#handback');
      if (hb) { wireConditionals(hb); hb.addEventListener('submit', function (e) {
        e.preventDefault();
        var cat = checked(hb, 'cat')[0], errs = [];
        if (q.escalate && !ses.staff) errs.push(['staff', 'Call station staff before you hand back']);
        if (q.escalate && !checked(hb, 'arrived').length) errs.push(['arrived', 'Confirm that station staff are with the child']);
        if (!cat) errs.push(['cat', 'Select why the robot got stuck']);
        if (!showErrors(hb, errs)) return;
        S.log.unshift({robot: q.robot, what: q.what, cat: cat, guess: q.cat, note: val(hb, 'note'), said: ses.said.slice(), at: Date.now(), staff: ses.staff});
        S.requests = S.requests.filter(function (x) { return x.id !== q.id; });
        if (S.asked[q.robot] && !S.requests.some(function (x) { return x.robot === q.robot; })) delete S.asked[q.robot];
        S.session = null; S.flash = {robot: rname(r), cat: catText(cat)}; save(); render(); window.scrollTo(0, 0);
      }); }
    }
    function render() { if (S.session && !req(S.session.id)) S.session = null; if (S.session) session(); else queue(); }
    addEventListener('storage', function (e) { if (e.key === KEY) { load(); if (!S.session) render(); } });
    render();
  };

  // ---------- hand-over log ----------
  PAGES.handovers = function () {
    var counts = {};
    D.categories.forEach(function (c) { counts[c.id] = 0; });
    D.week.forEach(function (h) { counts[h.cat] += 1; });
    S.log.forEach(function (h) { counts[h.cat] += 1; });
    var total = D.week.length + S.log.length;
    var ids = D.categories.map(function (c) { return c.id; }).sort(function (a, b) { return counts[b] - counts[a]; });
    var max = Math.max.apply(null, ids.map(function (k) { return counts[k]; }).concat([1]));
    $('#by-reason').innerHTML = '<table class="govuk-table"><caption class="govuk-table__caption govuk-table__caption--s">' + plural(total, 'hand-over', 'hand-overs') + ' at the example station, 4 robots' + (S.log.length ? ', including ' + plural(S.log.length, 'of yours', 'of yours') : '') + '</caption>' +
      '<thead class="govuk-table__head"><tr class="govuk-table__row"><th scope="col" class="govuk-table__header">Why the robot got stuck</th><th scope="col" class="govuk-table__header govuk-table__header--numeric">Hand-overs</th><th scope="col" class="govuk-table__header site-bar-cell"><span class="govuk-visually-hidden">Share</span></th></tr></thead><tbody class="govuk-table__body">' +
      ids.map(function (k) { return '<tr class="govuk-table__row"><td class="govuk-table__cell">' + esc(catText(k)) + '</td><td class="govuk-table__cell govuk-table__cell--numeric">' + counts[k] + '</td><td class="govuk-table__cell"><span class="site-meter"><i style="width:' + (100 * counts[k] / max) + '%"></i></span></td></tr>'; }).join('') + '</tbody></table>';
    var rowsYou = S.log.map(function (h) {
      var r = robot(h.robot);
      return '<tr class="govuk-table__row"><td class="govuk-table__cell">Today, ' + esc(clock(h.at)) + '<br>' + tag({text: 'You', cls: 'govuk-tag--green'}) + '</td><td class="govuk-table__cell">' + esc(rname(r)) + '</td><td class="govuk-table__cell">' + esc(h.what) + (h.note ? '<span class="site-src">Your note: ' + esc(h.note) + '</span>' : '') + (h.staff ? '<span class="site-src">Staff called at ' + esc(h.staff) + '</span>' : '') + '</td><td class="govuk-table__cell">' + esc(catText(h.cat)) + '</td></tr>';
    });
    var rowsWeek = D.week.map(function (h) {
      var r = robot(h.robot);
      return '<tr class="govuk-table__row"><td class="govuk-table__cell">' + esc(h.day) + ', ' + esc(h.time) + '</td><td class="govuk-table__cell">' + esc(rname(r)) + '</td><td class="govuk-table__cell">' + esc(h.what) + '</td><td class="govuk-table__cell">' + esc(catText(h.cat)) + '</td></tr>';
    });
    $('#log').innerHTML = '<table class="govuk-table"><caption class="govuk-table__caption govuk-table__caption--s">Newest first</caption><thead class="govuk-table__head"><tr class="govuk-table__row"><th scope="col" class="govuk-table__header">When</th><th scope="col" class="govuk-table__header">Robot</th><th scope="col" class="govuk-table__header">What happened</th><th scope="col" class="govuk-table__header">Lesson</th></tr></thead><tbody class="govuk-table__body">' +
      rowsYou.concat(rowsWeek.reverse()).join('') + '</tbody></table>';
  };

  // ---------- apply to volunteer (task list) ----------
  PAGES.apply = function () {
    var d = S.draftApply, main = $('#apply');
    var TASKS = [
      {id: 'about', name: 'About you', done: function () { return d.name && d.district && d.adult === 'yes'; },
        html: function () { return '<h1 class="govuk-heading-l">About you</h1>' + input('name', 'Full name', d.name || '', {}) +
          input('shown', 'Name shown on the robot’s screen', d.shown || '', {width: 10, hint: 'Visitors see this, with your district. Most volunteers use their first name.'}) +
          select('district', 'District you live in', D.districts, d.district || '', {}) +
          radios('adult', 'Are you 18 or over?', [{value: 'yes', text: 'Yes'}, {value: 'no', text: 'No'}], d.adult, {size: 's', small: false}); },
        read: function (f) { d.name = val(f, 'name'); d.shown = val(f, 'shown'); d.district = val(f, 'district'); d.adult = checked(f, 'adult')[0] || ''; var e = [];
          if (!d.name) e.push(['name', 'Enter your full name']); if (!d.district) e.push(['district', 'Select the district you live in']);
          if (!d.adult) e.push(['adult', 'Select if you are 18 or over']); else if (d.adult === 'no') e.push(['adult', 'You must be 18 or over to volunteer as a robot pilot']); return e; }},
      {id: 'languages', name: 'Languages', done: function () { return d.langs && d.langs.length; },
        html: function () { return checkboxes('langs', 'Which languages can you help visitors in?', ['Mandarin', 'Cantonese', 'English'].map(function (t) { return {value: t, text: t}; }).concat([{value: 'Other', text: 'Another language or dialect', cond: input('langOther', 'Which language or dialect?', d.langOther || '', {width: 20})}]), d.langs, {h1: true, size: 'l', hint: 'Select all that apply. Visitors who speak a dialect are often the ones robots can’t understand.'}); },
        read: function (f) { d.langs = checked(f, 'langs'); d.langOther = val(f, 'langOther'); var e = []; if (!d.langs.length) e.push(['langs', 'Select at least one language']); else if (d.langs.indexOf('Other') >= 0 && !d.langOther) e.push(['langOther', 'Enter the other language or dialect']); return e; }},
      {id: 'shifts', name: 'When you can volunteer', done: function () { return d.shifts && d.shifts.length && d.often; },
        html: function () { return '<h1 class="govuk-heading-l">When you can volunteer</h1>' + checkboxes('shifts', 'Which shifts could you do?', D.shifts.map(function (t) { return {value: t, text: t}; }), d.shifts, {size: 's', hint: 'Each shift is 2 hours. Select all that apply.'}) +
          radios('often', 'How often?', ['Once a week', 'Twice a month', 'Once a month'].map(function (t) { return {value: t, text: t}; }), d.often, {size: 's'}); },
        read: function (f) { d.shifts = checked(f, 'shifts'); d.often = checked(f, 'often')[0] || ''; var e = []; if (!d.shifts.length) e.push(['shifts', 'Select at least one shift']); if (!d.often) e.push(['often', 'Select how often you could volunteer']); return e; }},
      {id: 'equipment', name: 'Your equipment', done: function () { return d.computer && d.internet; },
        html: function () { return '<h1 class="govuk-heading-l">Your equipment</h1>' +
          radios('computer', 'Do you have a computer with a camera and microphone?', [{value: 'Yes', text: 'Yes'}, {value: 'Phone only', text: 'Only a phone or tablet'}, {value: 'No', text: 'No', hint: 'Venues in the pilot will lend a laptop and headset.'}], d.computer, {size: 's'}) +
          radios('internet', 'What internet connection do you have at home?', [{value: 'Broadband', text: 'Broadband or fibre'}, {value: 'Mobile data only', text: 'Mobile data only'}, {value: 'Not sure', text: 'I’m not sure'}], d.internet, {size: 's'}); },
        read: function (f) { d.computer = checked(f, 'computer')[0] || ''; d.internet = checked(f, 'internet')[0] || ''; var e = []; if (!d.computer) e.push(['computer', 'Select if you have a computer with a camera and microphone']); if (!d.internet) e.push(['internet', 'Select your internet connection']); return e; }},
      {id: 'support', name: 'Support you need', optional: true, done: function () { return !!d.supportSeen; },
        html: function () { return checkboxes('support', 'What support would help you volunteer?', ['Screen reader', 'Voice control or switch access', 'Eye-tracking', 'Shorter shifts of 1 hour', 'A break every 30 minutes', 'Sign language interpreter at training'].map(function (t) { return {value: t, text: t}; }).concat([{value: 'Other', text: 'Something else', cond: input('supportOther', 'What would help?', d.supportOther || '', {})}]), d.support, {h1: true, size: 'l', hint: 'Optional. Select all that apply. The pilot console works with a keyboard, screen readers and voice control.'}); },
        read: function (f) { d.support = checked(f, 'support'); d.supportOther = val(f, 'supportOther'); d.supportSeen = true; return d.support.indexOf('Other') >= 0 && !d.supportOther ? [['supportOther', 'Enter what would help']] : []; }},
      {id: 'training', name: 'Training session', done: function () { return !!d.session; },
        html: function () { return radios('session', 'Choose a training session', D.sessions, d.session, {h1: true, size: 'l', hint: 'Training takes 2 hours. You’ll practise taking over a robot and handing it back.'}); },
        read: function (f) { d.session = checked(f, 'session')[0] || ''; return d.session ? [] : [['session', 'Choose a training session']]; }}
    ];
    function sessionText(v) { var s = D.sessions.filter(function (x) { return x.value === v; })[0]; return s ? s.text + ' (' + s.hint.split('.')[0].toLowerCase() + ')' : ''; }
    function taskList() {
      document.title = 'Apply to volunteer – Avatar volunteers'; $('#back').href = 'index.html';
      var all = TASKS.every(function (t) { return t.optional || t.done(); });
      main.innerHTML = '<div class="govuk-grid-row"><div class="govuk-grid-column-two-thirds"><h1 class="govuk-heading-xl">Apply to volunteer as a robot pilot</h1>' +
        '<p class="govuk-body-l">You’ll help visitors at Shenzhen’s public robots from home. Complete each section, then send your application.</p>' +
        '<h2 class="govuk-heading-m">Your application</h2><ul class="govuk-task-list">' +
        TASKS.map(function (t) {
          return '<li class="govuk-task-list__item govuk-task-list__item--with-link"><div class="govuk-task-list__name-and-hint"><a class="govuk-link govuk-task-list__link" href="#' + t.id + '" aria-describedby="' + t.id + '-status">' + esc(t.name) + '</a>' + (t.optional ? '<div class="govuk-task-list__hint">Optional</div>' : '') + '</div>' +
            '<div class="govuk-task-list__status" id="' + t.id + '-status">' + (t.done() ? 'Completed' : '<strong class="govuk-tag">' + (t.optional ? 'Not started' : 'Incomplete') + '</strong>') + '</div></li>';
        }).join('') +
        '<li class="govuk-task-list__item' + (all ? ' govuk-task-list__item--with-link' : '') + '"><div class="govuk-task-list__name-and-hint">' + (all ? '<a class="govuk-link govuk-task-list__link" href="#check" aria-describedby="check-status">Check and send</a>' : '<div>Check and send</div>') + '</div>' +
        '<div class="govuk-task-list__status' + (all ? '' : ' govuk-task-list__status--cannot-start-yet') + '" id="check-status">' + (all ? '<strong class="govuk-tag">Incomplete</strong>' : 'Cannot start yet') + '</div></li></ul>' +
        '<p class="govuk-body">Your answers are saved on this device as you go.</p></div>' +
        '<div class="govuk-grid-column-one-third"><aside class="site-aside"><h2 class="govuk-heading-s">What you’ll need</h2><ul class="govuk-list govuk-list--bullet govuk-body-s"><li>a computer with a camera and microphone, or we’ll lend you one</li><li>a steady internet connection</li><li>a quiet room for 2 hours</li></ul></aside></div></div>';
    }
    function check() {
      document.title = 'Check your application – Avatar volunteers'; $('#back').href = '#';
      if (!TASKS.every(function (t) { return t.optional || t.done(); })) { location.hash = ''; return; }
      main.innerHTML = '<div class="govuk-grid-row"><div class="govuk-grid-column-two-thirds"><span class="govuk-caption-l">Apply to volunteer as a robot pilot</span><h1 class="govuk-heading-l">Check your answers before sending your application</h1>' +
        '<h2 class="govuk-heading-m">About you</h2><dl class="govuk-summary-list">' + rowAct('Full name', esc(d.name), '#about', 'full name') + rowAct('Name on the robot', esc(d.shown || d.name.split(' ')[0]), '#about', 'name on the robot') + rowAct('District', esc(d.district), '#about', 'district') + rowAct('18 or over', 'Yes', '#about', 'age') + '</dl>' +
        '<h2 class="govuk-heading-m">Volunteering</h2><dl class="govuk-summary-list">' + rowAct('Languages', esc(d.langs.map(function (l) { return l === 'Other' ? d.langOther : l; }).join(', ')), '#languages', 'languages') +
        rowAct('Shifts', d.shifts.map(esc).join('<br>') + '<br>' + esc(d.often), '#shifts', 'shifts') + rowAct('Computer', esc(d.computer), '#equipment', 'computer') + rowAct('Internet', esc(d.internet), '#equipment', 'internet') +
        rowAct('Support', (d.support || []).length ? d.support.map(function (s) { return esc(s === 'Other' ? d.supportOther : s); }).join('<br>') : 'None', '#support', 'support') + rowAct('Training', esc(sessionText(d.session)), '#training', 'training session') + '</dl>' +
        '<h2 class="govuk-heading-m">Now send your application</h2><p class="govuk-body">By sending this you agree to keep what you see and hear through the robots private, and to follow the safety rules you’ll learn in training.</p>' +
        '<button type="button" class="govuk-button" id="send">Accept and send</button></div></div>';
      $('#send').addEventListener('click', function () {
        S.n += 1; var ref = 'AV-' + String(3100 + S.n), when = sessionText(d.session); S.draftApply = {}; save();
        history.replaceState(null, '', 'apply.html');
        main.innerHTML = '<div class="govuk-grid-row"><div class="govuk-grid-column-two-thirds"><div class="govuk-panel govuk-panel--confirmation"><h1 class="govuk-panel__title">Application sent</h1><div class="govuk-panel__body">Your reference number<br><strong>' + ref + '</strong></div></div>' +
          '<h2 class="govuk-heading-m">What happens next</h2><ol class="govuk-list govuk-list--number"><li>We’ll send you a link to your training session: ' + esc(when) + '.</li><li>After training, you’ll do two practice shifts with an experienced pilot.</li><li>Your first real shift will be from 22 February 2027, after Spring Festival. Your volunteer hours are recorded from your first practice shift.</li></ol>' +
          '<p class="govuk-body"><a class="govuk-link" href="console.html">Try the pilot console</a></p></div></div>';
        window.scrollTo(0, 0);
      });
    }
    function render() {
      var id = location.hash.replace('#', '');
      if (id === 'check') return check();
      var t = TASKS.filter(function (x) { return x.id === id; })[0];
      if (!t) return taskList();
      document.title = t.name + ' – Avatar volunteers'; $('#back').href = '#';
      main.innerHTML = '<div class="govuk-grid-row"><div class="govuk-grid-column-two-thirds"><span class="govuk-caption-l">Apply to volunteer as a robot pilot</span><form id="task" novalidate>' + t.html() +
        '<div class="govuk-button-group"><button type="submit" class="govuk-button">Save and continue</button></div></form></div></div>';
      var form = $('#task'); wireConditionals(form);
      form.addEventListener('submit', function (e) { e.preventDefault(); if (!showErrors(form, t.read(form))) return; save(); location.hash = ''; });
      window.scrollTo(0, 0);
    }
    addEventListener('hashchange', render); render();
  };

  // ---------- venues: request pilots ----------
  PAGES.request = function () {
    var draft = S.draftVenue, main = $('#flow');
    var AGREE = ['Show the volunteer’s first name and district on the robot’s screen while they help', 'Put an “Ask for a person” button and a code on every robot', 'Publish how many hand-overs each robot needs, every week', 'Pay the agreed allowance for every shift a volunteer does'];
    flow({main: main, draft: draft, caption: 'Request volunteer pilots', backHref: 'venues.html', checkId: 'check', steps: [
      {id: 'venue', title: 'About your venue', html: function (d) {
        return '<h1 class="govuk-heading-l">About your venue</h1>' + input('venue', 'Name of the station or venue', d.venue || '', {}) + select('district', 'District', D.districts, d.district || '', {});
      }, read: function (f, d) { d.venue = val(f, 'venue'); d.district = val(f, 'district'); var e = []; if (!d.venue) e.push(['venue', 'Enter the name of the station or venue']); if (!d.district) e.push(['district', 'Select the district']); return e; }},
      {id: 'robots', title: 'Your robots', html: function (d) {
        return '<h1 class="govuk-heading-l">Your robots</h1>' + input('count', 'How many robots do you have?', d.count || '', {width: 3, inputmode: 'numeric'}) +
          checkboxes('types', 'What kind?', ['Humanoid', 'Wheeled', 'Kiosk or fixed'].map(function (t) { return {value: t, text: t}; }), d.types, {size: 's', hint: 'Select all that apply.'}) +
          radios('now', 'Who looks after them now?', [{value: 'Staff stand beside them', text: 'Staff stand beside them'}, {value: 'An operator with a remote control', text: 'An operator with a remote control'}, {value: 'No one', text: 'No one'}], d.now, {size: 's'});
      }, read: function (f, d) { d.count = val(f, 'count'); d.types = checked(f, 'types'); d.now = checked(f, 'now')[0] || ''; var e = [];
        if (!/^\d+$/.test(d.count) || +d.count < 1) e.push(['count', 'Enter the number of robots, like 4']); if (!d.types.length) e.push(['types', 'Select what kind of robots you have']); if (!d.now) e.push(['now', 'Select who looks after them now']); return e; }},
      {id: 'questions', title: 'What do visitors ask?', html: function (d) {
        return input('questions', 'What do visitors ask that your robots can’t answer? (optional)', d.questions || '', {h1: true, size: 'l', area: true, rows: 4, hint: 'Volunteers are trained on your station before their first shift.'});
      }, read: function (f, d) { d.questions = val(f, 'questions'); return []; }},
      {id: 'agree', title: 'What you agree to', html: function (d) {
        return checkboxes('agree', 'What you agree to', AGREE.map(function (t) { return {value: t, text: t}; }), d.agree, {h1: true, size: 'l', hint: 'Select all four. These are what make the volunteer visible and the robot accountable.'});
      }, read: function (f, d) { d.agree = checked(f, 'agree'); return d.agree.length === AGREE.length ? [] : [['agree', 'Select all four to request pilots']]; }},
      {id: 'contact', title: 'Contact details', html: function (d) {
        return '<h1 class="govuk-heading-l">Who should we contact?</h1>' + input('cname', 'Full name', d.cname || '', {}) + input('cphone', 'Phone number', d.cphone || '', {width: 20, type: 'tel', hint: 'For example, 138 0000 0000'});
      }, read: function (f, d) { d.cname = val(f, 'cname'); d.cphone = val(f, 'cphone'); var e = []; if (!d.cname) e.push(['cname', 'Enter your full name']); if (!d.cphone) e.push(['cphone', 'Enter a phone number']); return e; }},
      {id: 'check', title: 'Check your answers', button: 'Send request', html: function (d) {
        return '<h1 class="govuk-heading-l">Check your answers before sending your request</h1><dl class="govuk-summary-list govuk-!-margin-bottom-9">' +
          rowAct('Venue', esc(d.venue) + '<br>' + esc(d.district), '#venue/change', 'venue') + rowAct('Robots', esc(d.count) + ' (' + esc((d.types || []).join(', ').toLowerCase()) + ')<br>Now: ' + esc(d.now), '#robots/change', 'robots') +
          rowAct('Visitors ask', esc(d.questions) || 'Not given', '#questions/change', 'what visitors ask') + rowAct('You agree to', '<ul class="govuk-list govuk-list--bullet">' + (d.agree || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>', '#agree/change', 'what you agree to') +
          rowAct('Contact', esc(d.cname) + '<br>' + esc(d.cphone), '#contact/change', 'contact details') + '</dl>';
      }, after: function (form, d) { if (!d.venue) location.hash = 'venue'; },
      submit: function () {
        S.n += 1; var ref = 'VN-' + String(500 + S.n), d = draft;
        main.innerHTML = '<div class="govuk-grid-row"><div class="govuk-grid-column-two-thirds"><div class="govuk-panel govuk-panel--confirmation"><h1 class="govuk-panel__title">Request sent</h1><div class="govuk-panel__body">Your reference number<br><strong>' + ref + '</strong></div></div>' +
          '<h2 class="govuk-heading-m">What happens next</h2><ol class="govuk-list govuk-list--number"><li>We’ll call ' + esc(d.cname) + ' to visit ' + esc(d.venue) + ' and agree the shift allowance.</li><li>We’ll connect your robots to the pilot console and add a code and an “Ask for a person” button to each one.</li><li>Volunteers trained on your station start their shifts. You’ll get the hand-over log every week.</li></ol>' +
          '<p class="govuk-body"><a class="govuk-link" href="handovers.html">See an example hand-over log</a></p></div></div>';
        S.draftVenue = {}; save(); history.replaceState(null, '', 'request.html'); $('#back').href = 'venues.html'; window.scrollTo(0, 0);
      }}
    ]});
  };

  var fn = PAGES[document.body.getAttribute('data-page')];
  if (fn) fn();
})();
