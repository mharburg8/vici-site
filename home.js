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

/* ---------- which app and which plan fits (Mark, Dec 17: solo or group, then the plan and why) ----------
   Prices and limits as billing.html and credentialing.html publish them. Billing: Basic $89 (1 to 3, self-service
   with the AI tools), Standard $149 (3 to 5), Plus $349 (6 to 10), Group $749 (11+), Plus and Group include
   Credentialing. Credentialing: Solo $29 (1 provider), Group $79 (up to 15), Practice $149 (up to 50, adds
   projects), Credentialing company $299 (unlimited providers, Mark Dec 21). Plus/Group ranges are unconfirmed (README). */
const fit = $('[data-fit]');
const B = 'billing.html#pricing', C = 'credentialing.html#pricing';
const billingPlan = (who, size, pain) => {
  if (who === 'solo') return pain === 'benefits'
    ? { app: 'Billing Assistant', plan: 'Standard', price: '$149', href: B, why: "Victoria's team takes 6 benefit checks and 2 claim problems a month off your plate. Happy to do them yourself with Vici's AI tools? Basic is $89." }
    : { app: 'Billing Assistant', plan: 'Basic', price: '$89', href: B, why: "Made for solo clinicians who don't mind doing their own billing, with Vici's AI tools for appeals and payer calls. Want Victoria's team to take benefits checks and claim problems? Standard is $149." };
  if (size === '5') return { app: 'Billing Assistant', plan: 'Standard', price: '$149', href: B, why: "Sized for 3 to 5 practitioners: Victoria's team takes 6 benefit checks and 2 claim problems a month. Two or three of you doing your own billing? Basic is $89." };
  if (size === '10') return { app: 'Billing Assistant', plan: 'Plus', price: '$349', href: B, why: 'For 6 to 10 practitioners: 9 benefit checks, 4 claim problems and a formal appeal a month, and Vici Credentialing is included.' };
  return { app: 'Billing Assistant', plan: 'Group', price: '$749', href: B, why: 'For 11 or more practitioners: 22 benefit checks, 10 claim problems and 2 formal appeals a month, and Vici Credentialing is included.' };
};
const credPlan = (who, size, pain) => {
  if (who === 'company') return { app: 'Credentialing', plan: 'Credentialing company', price: '$299', href: C, why: 'Every client practice in one login, with an attestation log you can bill from. Unlimited providers included.' };
  if (who === 'solo') return { app: 'Credentialing', plan: 'Solo', price: '$29', href: C, why: 'Network status, renewals and the who-takes-it lookup for one provider.' };
  if (size === '50') return { app: 'Credentialing', plan: 'Practice', price: '$149', href: C, why: 'Up to 50 providers, with credentialing projects to follow every new application.' };
  if (pain === 'panels') return { app: 'Credentialing', plan: 'Group', price: '$79', href: C, why: 'Up to 15 providers, with every renewal on one list. Apply to new payers often? Practice ($149) adds credentialing projects with follow-ups.' };
  return { app: 'Credentialing', plan: 'Group', price: '$79', href: C, why: 'Up to 15 providers, with the front-desk lookup: type the client\'s insurance and see who can see them.' };
};
const suggest = ({ who, size, pain }) => {
  if (who === 'company') {
    const out = [credPlan(who, size, pain)];
    if (pain === 'benefits' || pain === 'denials') out.push({ app: 'Billing Assistant', plan: 'If you also bill for clients', price: '', href: B, why: 'Billing Assistant handles benefits checks, claim problems and appeals. See its plans.' });
    return out;
  }
  const billing = ['benefits', 'denials', 'all'].includes(pain), cred = ['panels', 'who', 'all'].includes(pain);
  const out = [];
  if (billing) out.push(billingPlan(who, size, pain));
  const included = billing && who === 'group' && size !== '5';
  if (cred) out.push(included
    ? { app: 'Credentialing', plan: 'Included', price: '', href: C, why: `Comes with Billing Assistant ${out[0].plan}, so there's no second bill.` }
    : credPlan(who, size, pain));
  // a credentialing-first group of 6+ hears that Plus or Group would include it
  if (!billing && who === 'group' && size !== '5') out.push({ app: 'Billing Assistant', plan: 'Worth knowing', price: '', href: B, why: `Billing Assistant ${size === '10' ? 'Plus ($349)' : 'Group ($749)'} includes Vici Credentialing, if you'd like help with billing too.` });
  return out;
};
if (fit) {
  const pick = {};
  const out = $('[data-fit-result]', fit);
  const sizeSet = $('[data-fit-size]', fit), sizeNote = $('[data-fit-size-note]', fit);
  const setRadio = (q, v) => { if (v) pick[q] = v; else delete pick[q]; $$(`[data-q="${q}"]`, fit).forEach(x => x.setAttribute('aria-checked', x.dataset.v === v)); };
  const draw = () => {
    const needSize = pick.who !== 'company', needPain = pick.who !== 'company';
    const missing = !pick.who ? 'Pick an answer to each question.' : (needSize && !pick.size) ? 'Now pick how many practitioners.' : (needPain && !pick.pain) ? 'Now pick what takes most of your time.' : '';
    if (missing) { out.innerHTML = `<p class="fit__wait">${missing}</p>`; return; }
    const list = suggest(pick);
    out.innerHTML = `<p class="t-label">Our suggestion</p><ul class="fit__plans">${list.map(s => `<li class="fit__plan${s.app === 'Credentialing' ? ' fit__plan--cr' : ''}"><p class="fit__app">${esc(s.app)}</p><h3>${esc(s.plan)}${s.price ? ` <span>${esc(s.price)} a month</span>` : ''}</h3><p>${esc(s.why)}</p></li>`).join('')}</ul>
      <div class="btn-row">${[...new Set(list.map(s => s.href))].map((href, i) => `<a class="btn ${href.startsWith('billing') ? (i ? 'btn--secondary' : 'btn--primary') : 'btn--secondary btn--cr'}" href="${href}">${href.startsWith('billing') ? 'See Billing Assistant plans' : 'See Credentialing plans'}</a>`).join('')}</div>`;
    out.classList.remove('is-new'); void out.offsetWidth; out.classList.add('is-new');
    $('[data-signup]')?.preselect?.([...new Set(list.map(s => (s.href.startsWith('billing') ? 'billing' : 'credentialing')))]);
  };
  $$('[data-q]', fit).forEach(b => b.addEventListener('click', () => {
    const { q, v } = b.dataset;
    setRadio(q, v);
    // the two questions keep each other right: solo means just me, a size of 2+ means a group
    if (q === 'who' && v === 'solo') setRadio('size', '1');
    if (q === 'who' && v === 'group' && pick.size === '1') setRadio('size', null);
    if (q === 'size') setRadio('who', v === '1' ? 'solo' : 'group');
    const company = pick.who === 'company';
    sizeSet.classList.toggle('is-off', company);
    $$('button', sizeSet).forEach(x => { x.disabled = company; });
    sizeNote.hidden = !company;
    draw();
  }));
  // arrow keys move within each group, as radio groups do
  $$('.fit__opts', fit).forEach(g => g.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const opts = $$('button:not(:disabled)', g), i = opts.indexOf(document.activeElement);
    if (!opts.length) return;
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
  let touched = false;
  chips.forEach(c => c.addEventListener('click', () => {
    touched = true;
    c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true');
    signup.classList.remove('is-missing-app');
    if (!msg.hidden && picked().length) msg.hidden = true;
  }));
  // the picker's answer fills in the apps, unless the visitor has already chosen
  signup.preselect = apps => { if (!touched) chips.forEach(c => c.setAttribute('aria-pressed', apps.includes(c.dataset.app))); };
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

/* ---------- EHR interest (feedback #7, Dec 21): what they'd want, what they use now, a call if they'd like one ---------- */
const ehr = $('[data-ehr]');
if (ehr) {
  const KNOWN = ['SimplePractice', 'TherapyNotes', 'TheraNest', 'Ensora Health', 'Valant', 'ICANotes', 'Sessions Health', 'Jane',
    'IntakeQ / PracticeQ', 'Owl Practice', 'TherapyAppointment', 'Tebra (Kareo)', 'AdvancedMD', 'CounSol', 'Practice Better',
    'Paper or spreadsheets', 'No EHR yet'];
  const input = $('#ehr-now'), list = $('#ehr-list'), tags = $('[data-ehr-chips]', ehr), msg = $('[data-ehr-msg]', ehr);
  const email = $('#ehr-email'), dislike = $('#ehr-dislike');
  const now = [];
  let hits = [], active = -1;
  const otherWrap = $('#ehr-other-wrap'), other = $('#ehr-other');
  $$('[data-want]', ehr).forEach(c => c.addEventListener('click', () => {
    const on = c.getAttribute('aria-pressed') !== 'true';
    c.setAttribute('aria-pressed', on);
    if (c.dataset.want === 'other') { c.setAttribute('aria-expanded', on); otherWrap.hidden = !on; if (on) other.focus(); }
  }));
  const drawTags = () => {
    tags.innerHTML = now.map((n, i) => `<span class="ehr__tag">${esc(n)}<button type="button" data-rm="${i}" aria-label="Remove ${esc(n)}">&times;</button></span>`).join('');
  };
  tags.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { now.splice(+b.dataset.rm, 1); drawTags(); input.focus(); } });
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; input.removeAttribute('aria-activedescendant'); };
  const add = name => {
    name = name.trim().slice(0, 60);
    if (!name) return;
    const dup = now.find(n => n.toLowerCase() === name.toLowerCase());
    if (dup) { msg.hidden = false; msg.textContent = `${dup} is already on your list.`; }
    else if (now.length >= 5) { msg.hidden = false; msg.textContent = 'Five is plenty. Remove one to add another.'; }
    else { now.push(name); drawTags(); msg.hidden = true; }
    input.value = ''; close();
  };
  const mark = () => $$('li', list).forEach((li, i) => {
    li.setAttribute('aria-selected', i === active);
    if (i === active) input.setAttribute('aria-activedescendant', li.id);
  });
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    hits = q ? KNOWN.filter(k => k.toLowerCase().includes(q) && !now.includes(k)).slice(0, 6) : [];
    if (!hits.length) { close(); return; }
    list.innerHTML = hits.map((h, i) => `<li role="option" id="ehr-opt-${i}">${esc(h)}</li>`).join('');
    list.hidden = false; input.setAttribute('aria-expanded', 'true'); active = 0; mark();
  });
  input.addEventListener('keydown', e => {
    const open = !list.hidden;
    if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; mark(); }
    else if (e.key === 'Enter' || (e.key === 'Tab' && open && input.value.trim())) {
      if (!input.value.trim()) return;
      e.preventDefault(); add(open && active >= 0 ? hits[active] : input.value);
    } else if (e.key === 'Escape' && open) { e.preventDefault(); close(); }
    else if (e.key === 'Backspace' && !input.value && now.length) { now.pop(); drawTags(); }
  });
  list.addEventListener('mousedown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); add(li.textContent); } });
  input.addEventListener('blur', () => setTimeout(close, 100));

  ehr.addEventListener('submit', async e => {
    e.preventDefault();
    if (input.value.trim()) add(input.value); // a name typed but not yet added still counts
    const addr = email.value.trim();
    msg.hidden = false;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(addr)) { email.setAttribute('aria-invalid', 'true'); msg.textContent = 'Enter an email like name@yourpractice.com.'; email.focus(); return; }
    email.removeAttribute('aria-invalid');
    const endpoint = ehr.dataset.endpoint;
    if (!endpoint) { msg.textContent = 'This opens when the site launches. Until then, write to hello@vicipractice.example and we will add you.'; return; }
    const body = { email: addr, wants: $$('[data-want][aria-pressed="true"]', ehr).map(c => c.dataset.want), current: now,
      other: otherWrap.hidden ? '' : other.value.trim(), dislikes: dislike.value.trim(), call_ok: $('[data-ehr-call]', ehr).checked, website: $('[data-ehr-hp]', ehr).value,
      page: 'vicipractice.com home' };
    const btn = $('button[type="submit"]', ehr);
    btn.disabled = true; msg.textContent = 'Sending…';
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error(r.status);
      msg.textContent = body.call_ok ? "Thank you! You're a founding member, and we'll be in touch to set up a call." : "Thank you! You're a founding member. We'll share updates as the EHR takes shape.";
      ehr.reset(); now.length = 0; drawTags();
      $$('[data-want]', ehr).forEach(c => c.setAttribute('aria-pressed', 'false'));
      otherWrap.hidden = true; $('[data-want="other"]', ehr).setAttribute('aria-expanded', 'false');
    } catch (err) { msg.textContent = "That didn't go through. Check your connection and try again."; }
    finally { btn.disabled = false; }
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
