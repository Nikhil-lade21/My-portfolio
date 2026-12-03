/* Shared behaviour for the portfolio themes. Each theme supplies the same ids and classes. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Mobile menu */
  var menuBtn = $('#menuBtn'), nav = $('#nav');
  if (menuBtn && nav) {
    var closeMenu = function () { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
  }

  /* Highlight the nav link of the section in view */
  if (nav) {
    var links = $$('a[href^="#"]', nav);
    var sections = links.map(function (a) { return $(a.getAttribute('href')); });
    var spy = function () {
      var y = window.scrollY + 140, cur = 0;
      sections.forEach(function (s, i) { if (s && s.offsetTop <= y) cur = i; });
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 4) cur = sections.length - 1;
      links.forEach(function (a, i) { a.classList.toggle('active', i === cur); });
    };
    window.addEventListener('scroll', spy, { passive: true });
    spy();
  }

  /* Scroll reveal and count-up numbers. Content is visible by default. */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.1 });
    $$('.reveal').forEach(function (el) { io.observe(el); });

    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io2.unobserve(e.target);
        if (reduce) return;
        var el = e.target, end = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10), t0 = null;
        var step = function (t) {
          if (!t0) t0 = t;
          var p = Math.min((t - t0) / 1200, 1), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = (end * eased).toFixed(dec);
          if (p < 1) requestAnimationFrame(step); else el.textContent = end.toFixed(dec);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    $$('[data-count]').forEach(function (el) { io2.observe(el); });
  }

  /* Project details dialog */
  var dlg = $('#projectDialog'), dataEl = $('#projectData');
  if (dlg && dataEl) {
    var projects = {};
    try { projects = JSON.parse(dataEl.textContent); } catch (e) {}
    var fill = function (ul, items) {
      ul.textContent = '';
      items.forEach(function (x) { var li = document.createElement('li'); li.textContent = x; ul.appendChild(li); });
    };
    $$('[data-project]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = projects[b.dataset.project];
        if (!p) return;
        $('#dlgTitle').textContent = p.title;
        fill($('#dlgTech'), p.tech);
        fill($('#dlgList'), p.points);
        var repo = $('#dlgRepo');
        if (repo) { if (p.repo) { repo.href = p.repo; repo.hidden = false; } else { repo.hidden = true; } }
        if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      });
    });
    var close = $('#dlgClose');
    if (close) close.addEventListener('click', function () { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg && dlg.close) dlg.close(); });
  }

  /* Certification filter */
  var filters = $$('.filter'), certs = $$('.cert');
  filters.forEach(function (f) {
    f.addEventListener('click', function () {
      filters.forEach(function (x) { x.setAttribute('aria-pressed', x === f ? 'true' : 'false'); });
      certs.forEach(function (c) { c.hidden = !(f.dataset.filter === 'all' || c.dataset.provider === f.dataset.filter); });
    });
  });

  /* CV download. On a normal host the link downloads the PDF. In the Claude artifact viewer plain downloads are blocked,
     so the save goes through the viewer's download feature. */
  var dl = null;
  try {
    if (window.claude && window.claude.use) {
      window.claude.use('downloads').then(function (d) { dl = d || null; }, function () { dl = null; });
    }
  } catch (e) { dl = null; }
  $$('[data-cv]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      if (!dl) return;
      ev.preventDefault();
      fetch(a.getAttribute('href')).then(function (r) {
        if (!r.ok) throw new Error('missing');
        return r.blob();
      }).then(function (blob) {
        return dl.save({ filename: 'Nikhil_Lade_Resume.pdf', data: blob });
      }).catch(function () { /* declined or unavailable */ });
    });
  });

  /* Copy email */
  var copyBtn = $('#copyBtn'), emailEl = $('#email');
  if (copyBtn && emailEl) {
    copyBtn.addEventListener('click', function () {
      var text = emailEl.textContent.trim();
      try {
        navigator.clipboard.writeText(text).then(function () {
          copyBtn.textContent = 'Copied';
          setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1800);
        }, function () { copyBtn.textContent = 'Select and copy'; });
      } catch (e) { copyBtn.textContent = 'Select and copy'; }
    });
  }

  /* Contact form: opens the visitor's email app with the message filled in. It does not send anything by itself. */
  var form = $('#contactForm'), note = $('#formNote');
  if (form && note && emailEl) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var to = emailEl.textContent.trim();
      var name = form.elements.name.value.trim(), from = form.elements.email.value.trim();
      var subject = form.elements.subject.value.trim(), message = form.elements.message.value.trim();
      if (!name || !from || !subject || !message) { note.textContent = 'Fill in all four fields to continue.'; return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(from)) { note.textContent = 'Enter a valid email address, such as name@example.com.'; return; }
      var body = 'Name: ' + name + '\nEmail: ' + from + '\n\n' + message;
      note.textContent = 'Opening your email app. If nothing opens, write to ' + to + ' directly.';
      try { window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body); } catch (e) {}
    });
  }
})();
