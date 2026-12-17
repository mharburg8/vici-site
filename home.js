// vicipractice.com home page: the "chaos to calm" hero, the which-app picker, launch-updates signup and the one
// "Pause all animations" control. No storage. The signup sends only when an endpoint is set (README).

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- chaos to calm: each scrap of the week flies into the row of the app that handles it, once ---------- */
const calm = $('[data-calm]');
function settle(instant) {
  if (!calm || calm.classList.contains('is-calm')) return;
  const bits = $$('.calm__bit', calm);
  if (instant) {
    calm.classList.add('is-instant', 'is-calm');
    $$('.calm__rows li', calm).forEach(li => li.classList.add('is-on'));
    return;
  }
  bits.forEach((bit, i) => {
    const row = $(`[data-row="${bit.dataset.to}"]`, calm);
    const b = bit.getBoundingClientRect(), r = row.getBoundingClientRect();
    bit.style.setProperty('--tx', `${r.left + r.width * 0.3 - (b.left + b.width / 2)}px`);
    bit.style.setProperty('--ty', `${r.top + r.height / 2 - (b.top + b.height / 2)}px`);
    bit.style.setProperty('--d', `${i * 0.11}s`);
    setTimeout(() => row.classList.add('is-on'), 750 + i * 110);
  });
  calm.classList.add('is-calm');
}
if (calm) {
  if (reduced || document.documentElement.classList.contains('is-paused-all')) settle(true);
  else {
    // let the scattered mess be seen for a moment, then tidy it; start sooner if the visitor points at it
    const t = setTimeout(() => settle(false), 1900);
    calm.addEventListener('pointerenter', () => { clearTimeout(t); settle(false); }, { once: true });
  }
}

/* ---------- which app fits ---------- */
const fit = $('[data-fit]');
const ANSWERS = {
  company: { h: 'Vici Credentialing, on the company plan', p: 'Run all your client practices in one place, switch between them, and let each practice see only its own. The first 150 providers are included.', links: [['credentialing.html', 'See Credentialing']] },
  benefits: { h: 'Vici Billing Assistant', p: "Send benefits checks and claim problems to Vic's team and follow each one. Plans from $89 a month.", links: [['billing.html', 'See Billing Assistant']] },
  denials: { h: 'Vici Billing Assistant', p: 'Send denials and appeals with the EOB, and see every step the claims team takes. Plans from $89 a month.', links: [['billing.html', 'See Billing Assistant']] },
  panels: { h: 'Vici Credentialing', p: 'Every application with its follow-up date, and every license, CAQH and directory renewal on one list. From $29 a month.', links: [['credentialing.html', 'See Credentialing']] },
  who: { h: 'Vici Credentialing', p: "Your front desk types the client's insurance and sees who can see them, supervisory billing included. From $29 a month.", links: [['credentialing.html', 'See Credentialing']] },
  all: { h: 'Both apps, one at a time', p: "Start with Billing Assistant for the money side, then add Credentialing when you're ready. Each works on its own.", links: [['billing.html', 'See Billing Assistant'], ['credentialing.html', 'See Credentialing']] },
};
if (fit) {
  const pick = {};
  const out = $('[data-fit-result]', fit);
  const draw = () => {
    if (!pick.who || (pick.who === 'practice' && !pick.pain)) {
      out.innerHTML = `<p class="fit__wait">${pick.who ? 'Now pick what takes most of your time.' : 'Pick an answer to each question.'}</p>`;
      return;
    }
    const a = pick.who === 'company' ? ANSWERS.company : ANSWERS[pick.pain];
    const extra = pick.who === 'company' && pick.pain && ['benefits', 'denials'].includes(pick.pain) ? ' If you also bill for your clients, add Billing Assistant.' : '';
    out.innerHTML = `<p class="t-label">We'd start with</p><h3>${esc(a.h)}</h3><p>${esc(a.p + extra)}</p><div class="btn-row">${a.links.map(([href, t], i) => `<a class="btn ${i ? 'btn--secondary' : 'btn--primary'}" href="${href}">${esc(t)}</a>`).join('')}</div>`;
    out.classList.remove('is-new'); void out.offsetWidth; out.classList.add('is-new');
    $('[data-signup]')?.preselect?.(a.links.map(([href]) => (href.startsWith('billing') ? 'billing' : 'credentialing')));
  };
  $$('[data-q]', fit).forEach(b => b.addEventListener('click', () => {
    pick[b.dataset.q] = b.dataset.v;
    $$(`[data-q="${b.dataset.q}"]`, fit).forEach(x => x.setAttribute('aria-checked', x === b));
    draw();
  }));
  // arrow keys move within each group, as radio groups do
  $$('.fit__opts', fit).forEach(g => g.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const opts = $$('button', g), i = opts.indexOf(document.activeElement);
    const n = opts[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : opts.length - 1)) % opts.length];
    e.preventDefault(); n.focus(); n.click();
  }));
}

/* ---------- launch updates: sent only when Vici has somewhere to keep them ---------- */
const signup = $('[data-signup]');
if (signup) {
  const msg = $('[data-signup-msg]', signup), input = $('input[type="email"]', signup);
  const chips = $$('[data-app]', signup);
  const picked = () => chips.filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.app);
  chips.forEach(c => c.addEventListener('click', () => {
    c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true');
    signup.classList.remove('is-missing-app');
    if (!msg.hidden && picked().length) msg.hidden = true;
  }));
  // the picker's answer fills in the apps, unless the visitor has already chosen
  signup.preselect = apps => { if (!picked().length) chips.forEach(c => c.setAttribute('aria-pressed', apps.includes(c.dataset.app))); };
  signup.addEventListener('submit', async e => {
    e.preventDefault();
    const email = input.value.trim(), products = picked();
    msg.hidden = false;
    if (!products.length) { signup.classList.add('is-missing-app'); msg.textContent = 'Pick Billing Assistant, Credentialing or both.'; chips[0].focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { input.setAttribute('aria-invalid', 'true'); msg.textContent = 'Enter an email like name@yourpractice.com.'; input.focus(); return; }
    input.removeAttribute('aria-invalid');
    const endpoint = signup.dataset.endpoint;
    if (!endpoint) { msg.textContent = 'Signups open when the site launches. Until then, write to hello@vicipractice.example and we will add you.'; return; }
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, products, list: 'launch-updates', source: 'vicipractice.com home', at: new Date().toISOString() }) });
      if (!r.ok) throw new Error(r.status);
      msg.textContent = "You're on the list. We'll only write when there's something worth reading.";
      input.value = '';
    } catch (err) { msg.textContent = "That didn't go through. Check your connection and try again."; }
  });
}

/* ---------- the one pause control ---------- */
const pauseBtn = $('[data-pause-all]');
pauseBtn?.addEventListener('click', () => {
  const on = !document.documentElement.classList.contains('is-paused-all');
  document.documentElement.classList.toggle('is-paused-all', on);
  pauseBtn.setAttribute('aria-pressed', on);
  pauseBtn.textContent = on ? 'Play all animations' : 'Pause all animations';
  if (on) settle(true);
  $$('.loop-pause').forEach(b => { if (b.classList.contains('is-paused') !== on) b.click(); });
});
