// vicipractice.com: the try-it demo, the two live cards and the one "Pause all animations" control.
// Everything here is made up and stays in the page: no network calls, no storage, no client details.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const money = n => '$' + n.toFixed(2);
let pausedAll = false;

/* ---------- app switcher (tabs) ---------- */
const tabs = $$('.demo-tabs [role="tab"]');
const urlEl = $('[data-demo-url]');
function pickApp(tab) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $('#' + t.getAttribute('aria-controls')).hidden = !on;
  });
  if (urlEl) urlEl.textContent = tab.id === 'tab-ba' ? 'billing.vicipractice.com' : 'app.vicipractice.com';
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pickApp(t));
  t.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    pickApp(next); next.focus();
  });
});

/* ---------- screens inside each app ---------- */
function show(app, name) {
  $$('[data-screen]', app).forEach(s => { s.hidden = s.dataset.screen !== name; });
  $$('.ba-nav, .cr-nav', app).forEach(n => {
    const base = name === 'details' ? 'new' : name;
    if (n.dataset.go === base) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current');
  });
  const main = $('.ba-main, .cr-main', app);
  if (main) main.scrollTop = 0;
}
$$('#app-ba [data-go], #app-cr [data-go]').forEach(b => b.addEventListener('click', () => {
  const app = b.closest('.ba, .cr');
  show(app, b.dataset.go);
  if (b.dataset.go === 'c-lookup') lookup();
}));

/* ---------- Billing Assistant ---------- */
const ba = $('#app-ba');
const left = { bc: 6, cp: 2, fa: 0 };
const unitName = { bc: ['benefit check', 'benefit checks'], cp: ['claim problem', 'claim problems'], fa: ['formal appeal', 'formal appeals'] };
const requests = [
  { id: 1046, title: 'Claim issue', sub: 'Claims team', st: 'work', age: '1h',
    steps: [['Sent by Riley', '9:12', 1], ['Claims team took it', '9:40', 1], ['Payer called, reference saved', '10:05', 1], ['Waiting on the payer, follow-up in 14 days', 'Next', 0]] },
  { id: 1045, title: 'Benefits check', sub: 'Benefits team', st: 'new', age: '20m',
    steps: [['Sent by Riley', '11:02', 1], ['Waiting for the benefits team', 'Next', 0]] },
  { id: 1041, title: 'Billing or policy question', sub: 'Claims team', st: 'done', age: '2d',
    steps: [['Sent by Riley', 'Mon', 1], ['Answered by the claims team', 'Mon', 1], ['Closed: counted as 1 claim problem', 'Mon', 1]] },
];
const chip = st => `<span class="ba-chip ba-chip--${st}">${{ new: 'New', work: 'In progress', done: 'Done' }[st]}</span>`;
function drawLeft() {
  $$('[data-left]', ba).forEach(el => { el.textContent = left[el.dataset.left]; });
  $$('[data-open-count]', ba).forEach(el => { el.textContent = requests.filter(r => r.st !== 'done').length; });
}
function drawLists() {
  const row = r => `<li><button data-req="${r.id}"><span><b style="font-weight:600">${r.title}</b><small>#${r.id} · ${r.sub}</small></span>${chip(r.st)}<span class="ba-age">${r.age}</span></button></li>`;
  const open = requests.filter(r => r.st !== 'done');
  $('[data-list="open"]', ba).innerHTML = open.length ? open.map(row).join('') : '<li>You have no open requests.</li>';
  $('[data-list="all"]', ba).innerHTML = requests.map(row).join('');
  $$('[data-req]', ba).forEach(b => b.addEventListener('click', () => openReq(+b.dataset.req)));
}
function openReq(id) {
  const r = requests.find(x => x.id === id);
  show(ba, 'requests');
  const d = $('[data-detail]', ba);
  d.hidden = false;
  d.innerHTML = `<p class="rx-title">${r.title} · #${r.id} ${chip(r.st)}</p><ol class="ba-timeline">${r.steps.map(s => `<li class="${s[2] ? 'is-done' : ''}"><span>${s[0]}</span><time>${s[1]}</time></li>`).join('')}</ol>`;
}
let pick = { title: 'Benefits check', unit: 'bc' };
$$('[data-pick]', ba).forEach(b => b.addEventListener('click', () => {
  pick = { title: b.dataset.pick, unit: b.dataset.unit };
  const n = left[pick.unit];
  $('[data-pick-title]', ba).textContent = pick.title;
  $('[data-pick-count]', ba).textContent = n > 0
    ? `Counts as 1 ${unitName[pick.unit][0]}. You'll have ${n - 1} ${unitName[pick.unit][n - 1 === 1 ? 0 : 1]} left this month.`
    : `Counts as 1 ${unitName[pick.unit][0]}. You have none left: we'll ask before using a pack or billing it.`;
  show(ba, 'details');
}));
function toast(msg) {
  const t = $('[data-toast]', ba);
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3200);
}
$('[data-send]', ba).addEventListener('click', () => {
  if (left[pick.unit] > 0) left[pick.unit] -= 1;
  const id = Math.max(...requests.map(r => r.id)) + 1;
  requests.unshift({ id, title: pick.title, sub: pick.unit === 'bc' ? 'Benefits team' : 'Claims team', st: 'new', age: 'now',
    steps: [['Sent by Riley', 'now', 1], [`Waiting for the ${pick.unit === 'bc' ? 'benefits' : 'claims'} team`, 'Next', 0]] });
  drawLists(); drawLeft();
  show(ba, 'requests');
  $('[data-detail]', ba).hidden = true;
  toast(`Request #${id} sent. You'll see every step here.`);
});
$('[data-pack]', ba).addEventListener('click', () => {
  left.bc += 4; left.cp += 3; left.fa += 1; drawLeft();
  toast('Boost Pack added: 4 benefit checks, 3 claim problems, 1 formal appeal.');
});

/* fee calculator: Victoria's rules (ops/FEE_CALCULATOR.md), sample rates from the app's demo data */
const RATES = { aetna: { 90837: 118, 90834: 84, 90791: 140 }, bcbs: { 90837: 110, 90834: 80, 90791: 130 } };
function owes({ allowed, type, copay, ded, coins }) {
  const c = coins / 100;
  if (type === 'copay') return { total: Math.min(copay, allowed), how: `Copay ${money(Math.min(copay, allowed))}` };
  if (type === 'ded') {
    const d = Math.min(ded, allowed), rest = (allowed - d) * c;
    return { total: d + rest, how: `${money(d)} deductible + ${coins}% of ${money(allowed - d)}` };
  }
  const cp = Math.min(copay, allowed), d = Math.min(ded, allowed - cp), rest = (allowed - cp - d) * c;
  return { total: Math.min(allowed, cp + d + rest), how: `${money(cp)} copay + ${money(d)} deductible + ${coins}% of ${money(allowed - cp - d)}` };
}
function calc() {
  const f = $('[data-calc]', ba);
  const v = n => Math.max(0, parseFloat(String(f.querySelector(`[name="${n}"]`).value).replace(/[$,%]/g, '')) || 0);
  const allowed = RATES[f.querySelector('[name="payer"]').value][f.querySelector('[name="cpt"]').value];
  const r = owes({ allowed, type: f.querySelector('[name="type"]').value, copay: v('copay'), ded: v('ded'), coins: Math.min(100, v('coins')) });
  $('[data-owes]', ba).textContent = money(r.total);
  $('[data-owes-how]', ba).textContent = `${money(allowed)} allowed · ${r.how}`;
}
$$('[data-calc] select, [data-calc] input', ba).forEach(el => el.addEventListener('input', calc));

/* Ask Vici preview: answers from the app's own Plans and packs page; the third shows the patient guardrail */
const ANSWERS = [
  { q: 'How does a benefits check count?', a: 'It counts as 1 benefit check from your plan. We always tell you how a request will count before we start it.', src: 'Source: New request' },
  { q: 'Do pack units expire?', a: 'Yes. Pack units last 90 days, and plan units are used first.', src: 'Source: Plans and packs' },
  { q: "Can you check Jane D.'s claim?", a: "I can't look at client details here. Ask about the rule, never a patient, or send this to the Vici team as a claim issue.", src: 'Send to the Vici team' },
];
let typing;
$$('[data-ask]', ba).forEach(b => b.addEventListener('click', () => {
  const item = ANSWERS[+b.dataset.ask], chat = $('[data-chat]', ba);
  clearInterval(typing);
  chat.innerHTML = `<p class="ba-q">${item.q}</p><div class="ba-a"><span class="ba-type" data-t></span><span class="ba-src" hidden>${item.src}</span></div>`;
  const t = $('[data-t]', chat), src = $('.ba-src', chat);
  if (reduced) { t.textContent = item.a; t.classList.remove('ba-type'); src.hidden = false; return; }
  let i = 0;
  typing = setInterval(() => {
    i += 3; t.textContent = item.a.slice(0, i);
    if (i >= item.a.length) { clearInterval(typing); t.classList.remove('ba-type'); src.hidden = false; }
  }, 24);
}));

/* ---------- Credentialing ---------- */
const cr = $('#app-cr');
const PAYERS = ['Aetna', 'Blue Cross NC', 'Cigna', 'Medicare'];
// the app's own demo practice (vici-credentialing app/seed.py), statuses per payer in PAYERS order
const PROVIDERS = [
  ['Tanya Brooks, PMHNP-BC', ['in', 'pend', '', 'in'], 'Cary'],
  ['Sofia Garcia, LCSWA', ['', 'sup:Hale', '', 'ne'], 'Cary'],
  ['Rebecca Hale, LCSW', ['in', 'in', 'in', 'in'], 'Cary'],
  ['Daniel Kim, PhD', ['in', 'in', '', ''], 'Durham'],
  ['Erin Moore, LMFT', ['in', 'in', 'out', 'in'], 'Durham'],
  ['Linh Nguyen, LCMHC', ['in', 'in', 'pend', 'ne'], 'Durham'],
  ['Kwame Osei, LCMHC-S', ['in', 'in', 'in', 'in'], 'Cary'],
  ['Arjun Patel, LCMHCA', ['sup:Osei', 'sup:Osei', 'ne', ''], 'Cary'],
];
const LABEL = { in: 'In network', pend: 'Pending', out: 'Out of network', ne: 'Not eligible', sup: 'Supervisory' };
const stHtml = s => {
  if (!s) return '<span class="cr-dim">—</span>';
  const [k, who] = s.split(':');
  return `<span class="cr-st cr-st--${k}">${LABEL[k]}${who ? ' · ' + who : ''}</span>`;
};
function drawGrid(filter = 'all') {
  const head = `<thead><tr><th>Provider</th>${PAYERS.map(p => `<th>${p}</th>`).join('')}</tr></thead>`;
  const body = PROVIDERS.map(([name, sts]) => {
    const hit = filter === 'all' || sts.some(s => s.split(':')[0] === filter);
    return `<tr class="${hit ? '' : 'is-dim'}"><td><span class="cr-prov">${name}</span></td>${sts.map(s => `<td>${stHtml(s)}</td>`).join('')}</tr>`;
  }).join('');
  $('[data-grid]', cr).innerHTML = head + '<tbody>' + body + '</tbody>';
}
$$('[data-chips] button', cr).forEach(b => b.addEventListener('click', () => {
  $$('[data-chips] button', cr).forEach(x => x.setAttribute('aria-pressed', x === b));
  drawGrid(b.dataset.f);
}));
function lookup() {
  const q = $('[data-q]', cr).value.trim().toLowerCase();
  const loc = $('[data-loc]', cr).value;
  const pi = PAYERS.findIndex(p => p.toLowerCase().includes(q) && q.length > 1);
  const out = $('[data-results]', cr);
  if (pi < 0) { out.innerHTML = `<li><span>No payer matches “${q.replace(/[<>&"]/g, '')}”. Try Aetna, Blue Cross NC, Cigna or Medicare.</span></li>`; return; }
  const rows = PROVIDERS.filter(p => loc === 'Any location' || p[2] === loc).map(([name, sts, where]) => ({ name, s: sts[pi], where }))
    .filter(r => r.s && r.s !== 'ne' && r.s !== 'out')
    .sort((a, b) => ['in', 'sup', 'pend'].indexOf(a.s.split(':')[0]) - ['in', 'sup', 'pend'].indexOf(b.s.split(':')[0]));
  out.innerHTML = rows.length ? rows.map(r => {
    const [k, who] = r.s.split(':');
    const note = k === 'sup' ? `<small>Bills under ${who}'s NPI · ${r.where}</small>` : k === 'pend' ? `<small>Not bookable yet · ${r.where}</small>` : `<small>${r.where}</small>`;
    return `<li><span class="cr-prov">${r.name}</span>${stHtml(r.s)}${note}</li>`;
  }).join('') : `<li><span>Nobody at ${loc} takes ${PAYERS[pi]} yet.</span></li>`;
}
$('[data-find]', cr).addEventListener('click', lookup);
$('[data-q]', cr).addEventListener('keydown', e => { if (e.key === 'Enter') lookup(); });
$('[data-loc]', cr).addEventListener('change', lookup);
function homeFind() {
  const q = $('[data-home-q]', cr).value.trim();
  if (q) $('[data-q]', cr).value = q;
  show(cr, 'c-lookup'); lookup();
}
$('[data-home-find]', cr).addEventListener('click', homeFind);
$('[data-home-q]', cr).addEventListener('keydown', e => { if (e.key === 'Enter') homeFind(); });

const DUE = [
  { when: 'Dec 6', badge: ['over', '10 days overdue'], what: 'Payer directory · UnitedHealthcare', who: 'Kwame Osei, LCMHC-S', every: 90, next: 'Mar 16, 2027' },
  { when: 'Dec 11', badge: ['over', '5 days overdue'], what: 'License renewal', who: 'Sofia Garcia, LCSWA', every: 0 },
  { when: 'Dec 13', badge: ['over', '3 days overdue'], what: 'CAQH attestation', who: 'Rebecca Hale, LCSW', every: 120, next: 'Apr 15, 2027' },
  { when: 'Dec 21', badge: ['pend', 'in 5 days'], what: 'CAQH attestation', who: 'Arjun Patel, LCMHCA', every: 120, next: 'Apr 15, 2027' },
  { when: 'Dec 25', badge: ['pend', 'in 9 days'], what: 'Payer directory · UnitedHealthcare', who: 'Rebecca Hale, LCSW', every: 90, next: 'Mar 25, 2027' },
];
function drawDue() {
  $('[data-due]', cr).innerHTML = DUE.map((d, i) => `<li class="${d.done ? 'is-done' : ''}"><span>${d.when}<small><span class="cr-st cr-st--${d.badge[0]}">${d.badge[1]}</span></small></span><span>${d.what}<small>${d.who}${d.every ? ' · every ' + d.every + ' days' : ' · one-off'}</small></span>${d.done ? `<span class="cr-ok">${d.every ? 'Done · next ' + d.next : 'Done'}</span>` : `<button class="cr-btn cr-btn--quiet" data-done="${i}">Done</button>`}</li>`).join('');
  $$('[data-done]', cr).forEach(b => b.addEventListener('click', () => {
    DUE[+b.dataset.done].done = true; drawDue();
    $('[data-overdue]', cr).textContent = DUE.filter(d => d.badge[0] === 'over' && !d.done).length;
  }));
}

drawLeft(); drawLists(); calc(); drawGrid(); lookup(); drawDue();

/* ---------- live cards: the fee calculator and Ask Vici run on their own from load ---------- */
const SCENARIOS = [
  { copay: 25, ded: 40, coins: 20 },
  { copay: 25, ded: 0, coins: 20 },
  { copay: 30, ded: 88, coins: 10 },
];
const lc = $('[data-live-calc]');
const la = $('[data-live-ask]');
const ASK_LOOP = [ANSWERS[1], ANSWERS[0], ANSWERS[2]];
let step = 0;
function tick() {
  if (pausedAll || document.hidden || reduced) return;
  step += 1;
  if (lc) {
    const s = SCENARIOS[step % SCENARIOS.length], allowed = 118;
    const cp = Math.min(s.copay, allowed), d = Math.min(s.ded, allowed - cp), rest = (allowed - cp - d) * s.coins / 100;
    $('[data-lc="copay"]', lc).textContent = money(cp);
    $('[data-lc="ded"]', lc).textContent = money(d);
    $('[data-lc="coins"]', lc).textContent = money(rest);
    lc.querySelector('[data-lc="coins"]').previousElementSibling.textContent = `Coinsurance ${s.coins}% of the rest`;
    $('[data-lc="owes"]', lc).textContent = money(cp + d + rest);
    const box = $('[data-lc-box]', lc); box.classList.add('is-flash'); setTimeout(() => box.classList.remove('is-flash'), 600);
  }
  if (la) {
    const item = ASK_LOOP[step % ASK_LOOP.length];
    la.innerHTML = `<p class="ba-q">${item.q}</p><div class="ba-a"><span class="ba-type"></span><span class="ba-src" hidden>${item.src}</span></div>`;
    const t = $('.ba-type', la), src = $('.ba-src', la);
    let i = 0;
    const iv = setInterval(() => {
      if (pausedAll) { clearInterval(iv); t.textContent = item.a; t.classList.remove('ba-type'); src.hidden = false; return; }
      i += 3; t.textContent = item.a.slice(0, i);
      if (i >= item.a.length) { clearInterval(iv); t.classList.remove('ba-type'); src.hidden = false; }
    }, 26);
  }
}
let loopTimer = setInterval(tick, 3600);

/* ---------- the one pause control (client's call, Dec 16): pauses every loop on the page ---------- */
const pauseBtn = $('[data-pause-all]');
pauseBtn?.addEventListener('click', () => {
  pausedAll = !pausedAll;
  document.documentElement.classList.toggle('is-paused-all', pausedAll);
  pauseBtn.setAttribute('aria-pressed', pausedAll);
  pauseBtn.textContent = pausedAll ? 'Play all animations' : 'Pause all animations';
  // the kit's own loops keep their pause buttons in the page (hidden): press each one into the same state
  $$('.loop-pause').forEach(b => { if (b.classList.contains('is-paused') !== pausedAll) b.click(); });
});
