// SoiLink landing page interactions — no libraries.
// Motion is laconic and one-time: the hero fades up in CSS, blocks fade up
// once when they reach the screen, stats count up once. The only loop is the
// sensor widget drifting like a live feed. prefers-reduced-motion turns all
// of it off (the HTML already holds the final values).

window.soilinkReady = true;

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// <html lang> is set by js/i18n.js; t() picks the string for it.
const t = (ru, en, kk) => ({ en, kk }[root.lang] || ru);
// Kazakh uses the Russian number format (24,3); browsers often lack kk locale data.
const fmtNum = (n, decimals) => n.toLocaleString(root.lang === 'en' ? 'en' : 'ru', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Mobile nav ---------- */
const navToggle = document.getElementById('navToggle');
const mobileNav = document.getElementById('mobileNav');
const setNav = (open) => {
  mobileNav.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? t('Закрыть меню', 'Close menu', 'Мәзірді жабу') : t('Открыть меню', 'Open menu', 'Мәзірді ашу'));
};
navToggle.addEventListener('click', () => setNav(!mobileNav.classList.contains('open')));
mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setNav(false)));

/* ---------- Pitch deck form — submits to Formspree (see action= on the <form>) ---------- */
const pitchForm = document.getElementById('pitchForm');
const formNote = document.getElementById('formNote');
const submitBtn = pitchForm.querySelector('button[type="submit"]');

pitchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!pitchForm.checkValidity()) {
    pitchForm.reportValidity();
    return;
  }

  submitBtn.disabled = true;
  formNote.textContent = t('Отправка…', 'Sending…', 'Жіберілуде…');

  try {
    const response = await fetch(pitchForm.action, {
      method: 'POST',
      body: new FormData(pitchForm),
      headers: { Accept: 'application/json' },
    });
    if (response.ok) {
      formNote.textContent = t('Спасибо! Мы свяжемся с вами в ближайшее время и вышлем Pitch Deck.', 'Thank you! We’ll be in touch shortly and send you the pitch deck.', 'Рахмет! Жақын арада сізбен байланысып, Pitch Deck жібереміз.');
      pitchForm.reset();
    } else {
      formNote.textContent = t('Не удалось отправить заявку. Попробуйте ещё раз или напишите нам напрямую.', 'Couldn’t send your request. Please try again or contact us directly.', 'Өтінім жіберілмеді. Қайталап көріңіз немесе бізге тікелей жазыңыз.');
    }
  } catch (err) {
    formNote.textContent = t('Не удалось отправить заявку — проверьте соединение и попробуйте снова.', 'Couldn’t send your request — check your connection and try again.', 'Өтінім жіберілмеді — байланысты тексеріп, қайталап көріңіз.');
  } finally {
    submitBtn.disabled = false;
  }
});

/* ---------- Header: solid once the page scrolls ---------- */
const header = document.getElementById('siteHeader');
const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

/* ---------- Live sensor widget — odometer digits ---------- */
// Each digit is a 0–9 strip that rolls to its value.
function createRoller(el) {
  let shape = '';
  return (text) => {
    const nextShape = text.replace(/\d/g, '0');
    if (nextShape !== shape) {
      el.textContent = '';
      for (const ch of text) {
        if (/\d/.test(ch)) {
          const digit = document.createElement('span');
          digit.className = 'digit';
          const strip = document.createElement('span');
          strip.className = 'digit-strip';
          strip.style.transform = `translateY(${-Number(ch)}em)`;
          for (let n = 0; n < 10; n++) {
            const s = document.createElement('span');
            s.textContent = n;
            strip.appendChild(s);
          }
          digit.appendChild(strip);
          el.appendChild(digit);
        } else {
          const sep = document.createElement('span');
          sep.className = 'digit-sep';
          sep.textContent = ch;
          el.appendChild(sep);
        }
      }
      shape = nextShape;
    } else {
      const strips = el.querySelectorAll('.digit-strip');
      let i = 0;
      for (const ch of text) {
        if (/\d/.test(ch)) strips[i++].style.transform = `translateY(${-Number(ch)}em)`;
      }
    }
    el.setAttribute('aria-label', text);
  };
}

const sensors = Array.from(document.querySelectorAll('[data-tele]')).map((el) => {
  const min = parseFloat(el.dataset.min);
  const max = parseFloat(el.dataset.max);
  return {
    min,
    max,
    decimals: parseInt(el.dataset.decimals || '1', 10),
    value: parseFloat(el.textContent.replace(',', '.')) || (min + max) / 2,
    render: createRoller(el),
  };
});
const paintSensor = (s) => s.render(fmtNum(s.value, s.decimals));
sensors.forEach(paintSensor);

// Values drift within a plausible band so the widget reads as a real feed.
if (!reduceMotion && sensors.length) {
  setInterval(() => {
    if (document.hidden) return;
    sensors.forEach((s) => {
      const step = (Math.random() - 0.5) * (s.max - s.min) * 0.2;
      s.value = Math.min(s.max, Math.max(s.min, s.value + step));
      paintSensor(s);
    });
  }, 2400);
}

/* ---------- 24 h moisture sparkline ---------- */
const chart = document.querySelector('.chart');
if (chart) {
  const w = 240;
  const h = 64;
  const points = 26;
  const coords = [];
  let v = 0.5;
  for (let i = 0; i < points; i++) {
    v = Math.min(0.9, Math.max(0.15, v + (Math.random() - 0.48) * 0.22));
    coords.push([(i / (points - 1)) * w, h - v * h]);
  }
  // smooth the path with midpoint curves
  let d = `M ${coords[0][0].toFixed(1)} ${coords[0][1].toFixed(1)}`;
  for (let i = 1; i < coords.length; i++) {
    const [px, py] = coords[i - 1];
    const [cx, cy] = coords[i];
    d += ` Q ${px.toFixed(1)} ${py.toFixed(1)} ${((px + cx) / 2).toFixed(1)} ${((py + cy) / 2).toFixed(1)}`;
  }
  d += ` T ${w} ${coords[points - 1][1].toFixed(1)}`;
  chart.querySelector('.chart-line').setAttribute('d', d);
  chart.querySelector('.chart-area').setAttribute('d', `${d} L ${w} ${h} L 0 ${h} Z`);
}

/* ---------- One-time reveals + count-up ---------- */
// The final number lives in the HTML; the count-up only rewinds to zero and
// plays back up once, so the real figures show if this never runs.
function countUp(el) {
  const target = parseFloat(el.dataset.countTo);
  if (!Number.isFinite(target)) return;
  const decimals = parseInt(el.dataset.decimals || '0', 10);
  const prefix = el.dataset.prefix || '';
  const start = performance.now();
  const duration = 1600;
  const frame = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(2, -10 * p); // expo out
    el.textContent = prefix + fmtNum(target * (p === 1 ? 1 : eased), decimals);
    if (p < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const io = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    if (!reduceMotion) entry.target.querySelectorAll('[data-count-to]').forEach(countUp);
    io.unobserve(entry.target);
  });
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
