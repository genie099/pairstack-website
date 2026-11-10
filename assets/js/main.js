/* Pairstack — site scripts (no dependencies) */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var ICON_CHECK = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>';
  var ICON_ALERT = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>';
  var ICON_SPIN = '<svg class="icon spin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9"/></svg>';

  /* ---------- Footer year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* ---------- Header: solid when scrolled, hides while scrolling down ---------- */
  var header = document.querySelector('[data-header]');
  if (header) {
    var lastY = window.scrollY;
    var ticking = false;
    var onScroll = function () {
      var y = window.scrollY;
      var delta = y - lastY;
      header.classList.toggle('is-scrolled', y > 8);
      if (Math.abs(delta) > 4) {
        var hide = delta > 0 && y > 420 &&
          !document.body.classList.contains('nav-open') &&
          !header.contains(document.activeElement);
        header.classList.toggle('is-hidden', hide);
        lastY = y;
      }
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });
    onScroll();
  }

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector('[data-menu-toggle]');
  var mobileNav = document.getElementById('mobile-nav');
  if (toggle && mobileNav) {
    var label = toggle.querySelector('.sr-only');
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      if (label) label.textContent = open ? 'Close menu' : 'Open menu';
      document.body.classList.toggle('nav-open', open);
      if (header) header.classList.remove('is-hidden');
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    mobileNav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    var desktop = window.matchMedia('(min-width: 961px)');
    var onDesktop = function () { if (desktop.matches) setOpen(false); };
    if (desktop.addEventListener) desktop.addEventListener('change', onDesktop);
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealIO.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Card spotlight (pointer devices only) ---------- */
  if (window.matchMedia('(hover: hover)').matches) {
    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest ? e.target.closest('[data-spotlight]') : null;
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  /* ---------- Hero console: tabs + autoplay ---------- */
  $$('[data-console]').forEach(function (con) {
    var tabs = $$('[role="tab"]', con);
    var panes = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var tablist = con.querySelector('[role="tablist"]');
    var current = 0;
    var timer = null;
    var locked = false;
    var inView = true;

    var show = function (i, focusTab) {
      current = i;
      tabs.forEach(function (tab, j) {
        var on = j === i;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
        panes[j].classList.toggle('is-active', on);
        if (!on) panes[j].classList.remove('is-playing');
      });
      var pane = panes[i];
      pane.classList.remove('is-playing');
      void pane.offsetWidth; // restart CSS animations
      pane.classList.add('is-playing');
      if (focusTab) tabs[i].focus();
    };

    var stop = function () { if (timer) { clearTimeout(timer); timer = null; } };
    var schedule = function () {
      stop();
      if (locked || reduceMotion || !inView) return;
      timer = setTimeout(function () {
        show((current + 1) % tabs.length);
        schedule();
      }, 7500);
    };

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { locked = true; stop(); show(i); });
    });

    if (tablist) {
      tablist.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = (current + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) { e.preventDefault(); locked = true; stop(); show(next, true); }
      });
    }

    con.addEventListener('mouseenter', stop);
    con.addEventListener('mouseleave', schedule);
    con.addEventListener('focusin', stop);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) schedule(); else stop();
      }).observe(con);
    }

    show(0);
    schedule();
  });

  /* ---------- Live clocks ---------- */
  var clockEls = $$('[data-clock]');
  var localEls = $$('[data-clock-local]');
  if (clockEls.length || localEls.length) {
    var formatters = {};
    var formatterFor = function (tz) {
      if (!(tz in formatters)) {
        try {
          formatters[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz || undefined, hour: 'numeric', minute: '2-digit' });
        } catch (err) {
          formatters[tz] = null;
        }
      }
      return formatters[tz];
    };
    var tick = function () {
      var now = new Date();
      clockEls.forEach(function (el) {
        var f = formatterFor(el.getAttribute('data-clock') || 'Asia/Manila');
        if (f) el.textContent = f.format(now).toLowerCase();
      });
      localEls.forEach(function (el) {
        var f = formatterFor('');
        if (f) el.textContent = f.format(now).toLowerCase();
      });
    };
    tick();
    setInterval(tick, 20000);
  }

  /* ---------- Services page: scroll-spy index ---------- */
  var spy = document.querySelector('[data-spy]');
  if (spy && 'IntersectionObserver' in window) {
    var spyLinks = $$('a[href^="#"]', spy);
    var byId = {};
    spyLinks.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      if (document.getElementById(id)) byId[id] = a;
    });
    var spyIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        spyLinks.forEach(function (a) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
        var link = byId[entry.target.id];
        if (link) { link.classList.add('is-active'); link.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(byId).forEach(function (id) { spyIO.observe(document.getElementById(id)); });
  }

  /* ---------- Partnership page: 50/50 split calculator ---------- */
  $$('[data-calc]').forEach(function (calc) {
    var q = function (sel) { return calc.querySelector(sel); };
    var value = q('[data-calc-value]');
    var range = q('[data-calc-range]');
    var fee = q('[data-calc-fee]');
    var exp = q('[data-calc-exp]');
    var out = {};
    var seg = {};
    $$('[data-out]', calc).forEach(function (el) { out[el.getAttribute('data-out')] = el; });
    $$('[data-seg]', calc).forEach(function (el) { seg[el.getAttribute('data-seg')] = el; });
    var money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
    var num = function (el) { var n = parseFloat(el.value); return isFinite(n) && n > 0 ? n : 0; };

    var update = function () {
      var v = num(value);
      var fees = v * Math.min(num(fee), 100) / 100;
      var expenses = Math.min(num(exp), Math.max(v - fees, 0));
      var net = Math.max(v - fees - expenses, 0);
      var half = net / 2;
      var pct = function (x) { return v > 0 ? (x / v) * 100 + '%' : '0%'; };

      out.value.textContent = money.format(v);
      out.fees.textContent = '− ' + money.format(fees);
      out.exp.textContent = '− ' + money.format(expenses);
      out.net.textContent = money.format(net);
      out.you.textContent = money.format(half);
      out.us.textContent = money.format(half);

      seg.fee.style.width = pct(fees);
      seg.exp.style.width = pct(expenses);
      seg.you.style.width = pct(half);
      seg.us.style.width = pct(half);
    };

    value.addEventListener('input', function () {
      range.value = String(Math.min(Math.max(num(value), Number(range.min)), Number(range.max)));
      update();
    });
    range.addEventListener('input', function () { value.value = range.value; update(); });
    fee.addEventListener('input', update);
    exp.addEventListener('input', update);
    update();
  });

  /* ---------- Contact form ---------- */
  var form = document.querySelector('[data-contact-form]');
  if (form) {
    var params = new URLSearchParams(window.location.search);
    var cssEscape = function (s) { return window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/[^\w-]/g, ''); };

    var topicParam = params.get('topic');
    if (topicParam) {
      var radio = form.querySelector('input[name="topic"][value="' + cssEscape(topicParam) + '"]');
      if (radio) radio.checked = true;
    }
    var serviceParam = params.get('service');
    if (serviceParam) {
      var option = form.querySelector('select[name="service"] option[data-slug="' + cssEscape(serviceParam) + '"]');
      if (option) option.selected = true;
    }

    var statusBox = form.querySelector('[data-form-status]');
    var submitBtn = form.querySelector('[type="submit"]');
    var submitHTML = submitBtn.innerHTML;
    var whatsapp = form.getAttribute('data-whatsapp') || '';
    var email = form.getAttribute('data-email') || '';

    var setStatus = function (type, html) {
      statusBox.className = 'form-status is-' + type;
      statusBox.innerHTML = (type === 'success' ? ICON_CHECK : ICON_ALERT) + '<div>' + html + '</div>';
    };

    var fieldValid = function (input) {
      var v = input.value.trim();
      if (input.required && !v) return false;
      if (input.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return false;
      var min = Number(input.getAttribute('minlength') || 0);
      if (min && v.length < min) return false;
      return true;
    };

    var markField = function (input, ok) {
      var field = input.closest('.field');
      if (field) field.classList.toggle('is-invalid', !ok);
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
    };

    var validate = function () {
      var firstBad = null;
      $$('[data-validate]', form).forEach(function (input) {
        var ok = fieldValid(input);
        markField(input, ok);
        if (!ok && !firstBad) firstBad = input;
      });
      if (firstBad) firstBad.focus();
      return !firstBad;
    };

    form.addEventListener('input', function (e) {
      var input = e.target;
      if (input.hasAttribute && input.hasAttribute('data-validate') && input.getAttribute('aria-invalid') === 'true') {
        markField(input, fieldValid(input));
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var honeypot = form.querySelector('[name="_gotcha"]');
      if (honeypot && honeypot.value) {
        setStatus('success', 'Got it, thank you!');
        form.reset();
        return;
      }
      if (!validate()) return;

      var data = new FormData(form);
      var endpoint = (form.getAttribute('data-endpoint') || '').trim();

      if (!endpoint) {
        var checked = form.querySelector('input[name="topic"]:checked');
        var topicText = checked && checked.nextElementSibling ? checked.nextElementSibling.textContent.trim() : '';
        var lines = [
          'Hello! I’m reaching out through your website.',
          '',
          'Name: ' + data.get('name'),
          'Email: ' + data.get('email')
        ];
        if (data.get('company')) lines.push('Company: ' + data.get('company'));
        if (topicText) lines.push('Topic: ' + topicText);
        if (data.get('service')) lines.push('Service: ' + data.get('service'));
        if (data.get('budget')) lines.push('Budget: ' + data.get('budget'));
        lines.push('', String(data.get('message')).trim());

        window.open('https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
        setStatus('success', 'WhatsApp is open with your message filled in. Just tap send.' +
          (email ? ' Rather use email? Write to <a href="mailto:' + email + '">' + email + '</a>.' : ''));
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = ICON_SPIN + ' Sending…';

      fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error('Request failed with ' + res.status);
          setStatus('success', 'Got it, thank you! Expect a written reply within one business day.');
          form.reset();
        })
        .catch(function () {
          setStatus('error', 'That didn’t go through. Try once more, or <a href="https://wa.me/' + whatsapp +
            '" target="_blank" rel="noopener">reach us on WhatsApp</a>.');
        })
        .then(function () {
          submitBtn.disabled = false;
          submitBtn.innerHTML = submitHTML;
        });
    });
  }
})();
