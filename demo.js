// vicipractice.com: the try-it demo of both apps, the two live cards, and the one "Pause all animations" control.
// Copies how the real apps behave (vici-platform app.js and vici-credentialing app.js): the tip bar with "Show me",
// the spotlight guides, Search or jump (⌘K), suggest-as-you-type. Everything is made up and stays in this page:
// no network calls, no storage, no client details.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const money = n => '$' + n.toFixed(2);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let pausedAll = false;

const demo = $('.demo');
const ba = $('#app-ba');
const cr = $('#app-cr');
const appOf = el => el.closest('.ba, .cr');
const isBa = app => app === ba;
const current = () => (ba.hidden ? cr : ba);

/* ======================= tips, guides and the tour (as in both apps) ======================= */
// A step: s = the screen it shows (null: stay where you are), g = the data-guide it lights, t = what it says,
// pos = where the bubble sits ('side': right of the target, 'tr': top right inside it), prep = sets the screen up.
// Clicking the lit target does what it says; the tour moves on when that changes the screen, or when the next step
// is a "click this in the sidebar" step. Clicks that stay on the screen (typing, a card photo) leave the tour where it is.
const nav = (g, label) => ({ s: null, g, t: `Click <b>${label}</b> in the sidebar.`, pos: 'side' });
const GUIDES = {
  // Billing Assistant (vici-platform app/services/guides.py, practice-side guides)
  'client-new': { title: 'Send a request to Vici', kw: 'new request benefits check claim denial appeal question send help', steps: [
    { s: 'home', g: 'new-request-tile', t: 'Click <b>Start a new request</b>.' },
    { s: 'new', g: 'request-types', pos: 'tr', t: 'Type a word like “denial” to narrow the list, or click the request you need. Try <b>Benefits check</b>.' },
    { s: 'details', g: 'details-form', pos: 'side', prep: () => ensurePick(), t: 'Fill in the details. Client answers are encrypted. Click <b>Add front photo</b>: the card is read and the plan fills in for you.' },
    { s: 'details', g: 'counts-as', prep: () => ensurePick(), t: 'Before you send, you see how this request counts and what you have left.' },
    { s: 'details', g: 'send', prep: () => { ensurePick(); sampleFill(); }, t: 'We filled anything you skipped with sample answers. Click <b>Send request</b>.' },
    { s: 'req', g: 'req-main', pos: 'side', prep: () => ensureReq(), t: 'Your request opens with where it stands. Every step shows here, and you get an email.' },
    { s: 'req', g: 'req-chat', prep: () => ensureReq(), t: 'Message the team here. Their answers come back to this conversation.' }] },
  'client-track': { title: 'Check on a request', kw: 'status track progress update where my requests', steps: [
    nav('nav-requests', 'My requests'),
    { s: 'requests', g: 'client-requests', t: "Every request you've sent, newest first, with where it stands. Click one to open it." },
    { s: 'req', g: 'req-main', pos: 'side', prep: () => ensureReq(), t: 'Each request shows every step and the details you sent, beside the conversation with the team.' }] },
  'units': { title: 'See what you have left', kw: 'units plan pack buy pay subscription credits billing left', steps: [
    nav('nav-plans', 'Plans and packs'),
    { s: 'plans', g: 'credits-balance', t: 'What you have left this month. Need more? Add a pack below.' }] },
  'fee-calc': { title: 'Work out what a client owes', kw: 'fee estimate copay deductible coinsurance cost owe calculator', steps: [
    nav('nav-fees', 'Fee calculator'),
    { s: 'fees', g: 'fee-calc', t: "Pick the payer and code, then enter the client's benefits. What the client owes updates as you type." }] },
  'ask': { title: 'Ask Vici a billing question', kw: 'ask question ai answer library help rule', steps: [
    nav('nav-ask', 'Ask Vici'),
    { s: 'ask', g: 'chat-bar', t: 'Click a suggested question above, or type your own here. Answers name their source, and questions about a patient are refused.' }] },
  'search': { title: 'Search or jump anywhere', kw: 'search find jump go to page quick command', steps: [
    { s: null, g: 'search', pos: 'side', t: 'Search or jump anywhere: click here or press ⌘K (Ctrl K on Windows).' }] },
  // Vici Credentialing
  'c-find': { title: "Find who can see a client's insurance", kw: 'who takes insurance lookup find provider scheduler front desk', steps: [
    { s: 'c-home', g: 'home-find', t: "Type the client's insurance (try Aetna) and click <b>Find providers</b>." },
    { s: 'c-lookup', g: 'lookup-results', prep: () => lookup(), t: "In network first, then supervisory billing with the supervisor named. Pending providers aren't bookable yet." }] },
  'c-network': { title: "See everyone's network status at once", kw: 'network status grid payer in network pending supervisory', steps: [
    nav('nav-c-network', 'Network'),
    { s: 'c-network', g: 'network-chips', t: "Who's in network with which payer, all on one screen. Click a status to pick out those providers." }] },
  'c-due': { title: 'Mark a renewal or attestation done', kw: 'due renewal attestation caqh license done expire', steps: [
    nav('nav-c-due', 'Due'),
    { s: 'c-due', g: 'due-list', t: "Click <b>Done</b> when it's renewed; the next date is set for you." }] },
  'c-search': { title: 'Search or jump anywhere', kw: 'search find jump go to page provider payer', steps: [
    { s: null, g: 'c-search', pos: 'side', t: 'Search providers, payers and pages: click here or press ⌘K (Ctrl K on Windows).' }] },
};
const TOURS = { ba: ['client-new', 'client-track', 'units', 'fee-calc', 'ask', 'search'], cr: ['c-find', 'c-network', 'c-due', 'c-search'] };
const tourLen = k => TOURS[k].reduce((n, g) => n + GUIDES[g].steps.length, 0);
const TIPS = {
  home: ['Send us a request, follow every step, and see what you have left, all from here.', 'client-new'],
  new: ['Pick what you need. Benefits checks ask for the insurance card: a photo is enough.', 'client-new'],
  requests: ["Every request you've sent, with where it stands.", 'client-track'],
  plans: ['Plan units reset each month. Pack units last 90 days.', 'units'],
  fees: ['Plan numbers only: no client names or dates of birth. Nothing here is saved.', 'fee-calc'],
  ask: ['Ask about the rule, never a patient.', 'ask'],
  'c-home': ["This is your day at a glance: what's overdue, what's coming up and which follow-ups are due.", 'c-find'],
  'c-lookup': ['Type the insurance. In-network providers come first.', 'c-find'],
  'c-network': ["Who's in network with which payer, all on one screen.", 'c-network'],
  'c-due': ["Everything due across your providers. Click Done when it's renewed and the next date is set for you.", 'c-due'],
};
const dismissed = new Set();
function drawTip(app, name) {
  const screen = $(`[data-screen="${name}"]`, app);
  if (!screen) return;
  $$('.rx-tip', screen).forEach(t => t.remove());
  const tip = TIPS[name];
  if (!tip || dismissed.has(name)) return;
  const g = GUIDES[tip[1]];
  const bar = document.createElement('div');
  bar.className = 'rx-tip';
  bar.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg><p>${tip[0]}</p><button type="button" class="rx-show">Show me: ${g.title.charAt(0).toLowerCase() + g.title.slice(1)}</button><button type="button" class="rx-got">Got it</button>`;
  $('.rx-show', bar).addEventListener('click', () => startGuide([tip[1]]));
  $('.rx-got', bar).addEventListener('click', () => { dismissed.add(name); bar.remove(); });
  screen.prepend(bar);
}

/* the spotlight: drawn inside the demo window, so nothing on the page moves */
let tour = null;
const spot = document.createElement('div'); spot.className = 'rx-spot'; spot.hidden = true; spot.setAttribute('aria-hidden', 'true');
const bubble = document.createElement('div'); bubble.className = 'rx-bubble'; bubble.hidden = true; bubble.setAttribute('role', 'dialog'); bubble.setAttribute('aria-live', 'polite');
demo.append(spot, bubble);
const tourBtn = $('[data-tour-toggle]');
function syncTourBtn() {
  if (!tourBtn) return;
  tourBtn.textContent = tour ? 'End tour' : 'Take the tour';
  tourBtn.setAttribute('aria-pressed', tour ? 'true' : 'false');
}
function startGuide(keys) {
  const steps = keys.flatMap(k => GUIDES[k].steps);
  hidePrompt(); closePalette();
  tour = { steps, i: 0, el: null };
  syncTourBtn();
  drawStep();
}
function endGuide() { tour = null; spot.hidden = true; bubble.hidden = true; syncTourBtn(); }
function nextStep() {
  if (!tour) return;
  if (tour.i >= tour.steps.length - 1) endGuide(); else { tour.i += 1; drawStep(); }
}
const visibleScreen = () => { const s = $$('[data-screen]', current()).find(x => !x.hidden); return s && s.dataset.screen; };
// the top bar's button: take the whole tour of the app on screen, or end it
tourBtn?.addEventListener('click', () => { if (tour) endGuide(); else startGuide(TOURS[isBa(current()) ? 'ba' : 'cr']); });
// clicking the lit target does what it says; the tour follows when the screen changed or a sidebar step is next
demo.addEventListener('click', e => {
  if (!tour || !tour.el || bubble.contains(e.target)) return;
  const hit = e.target.closest('button, a');
  if (!hit) return;
  if (!tour.el.contains(hit)) {   // jumped ahead to what the next step lights (say, the sidebar link): follow along
    const nx = tour.steps[tour.i + 1], nel = nx && $(`[data-guide="${nx.g}"]`, current());
    if (!nel || !nel.contains(hit)) return;
    tour.i += 1; tour.el = nel;
  }
  const before = visibleScreen(), i = tour.i;
  setTimeout(() => {
    if (!tour || tour.i !== i) return;
    const next = tour.steps[i + 1];
    if (!next || next.s === null || visibleScreen() !== before) nextStep();
    else place(tour.el);
  }, 0);
}, true);
function drawStep() {
  if (!tour) return;
  const st = tour.steps[tour.i];
  const app = (st.s || st.g).startsWith('c-') || st.g.startsWith('nav-c-') ? cr : ba;
  if (app.hidden) pickApp(app === ba ? tabs[0] : tabs[1], true);
  if (st.prep) st.prep();
  if (st.s && visibleScreen() !== st.s) show(app, st.s);
  const el = $(`[data-guide="${st.g}"]`, app);
  if (!el) { endGuide(); return; }
  tour.el = el;
  const main = $('.ba-main, .cr-main', app);
  if (main.contains(el)) {   // bring the target into view inside the app, never by scrolling the page
    const mr = main.getBoundingClientRect(), er = el.getBoundingClientRect();
    if (er.bottom > mr.bottom - 8 || er.top < mr.top) main.scrollTop += er.top - mr.top - 24;
  }
  const n = tour.steps.length, last = tour.i === n - 1;
  bubble.dataset.pos = st.pos || '';
  bubble.innerHTML = `<button type="button" class="rx-x" aria-label="Close the tour">×</button><p class="rx-step">Step ${tour.i + 1} of ${n}</p><p class="rx-text">${st.t}</p><div class="rx-do"><button type="button" class="rx-end" data-b="end">End tour</button>${tour.i ? '<button type="button" class="rx-btn rx-btn--quiet" data-b="back">Back</button>' : ''}<button type="button" class="rx-btn ${isBa(app) ? 'rx-btn--ba' : 'rx-btn--cr'}" data-b="next">${last ? 'Done' : 'Next'}</button></div>`;
  $('.rx-x', bubble).onclick = endGuide;
  $('[data-b="end"]', bubble).onclick = endGuide;
  $('[data-b="next"]', bubble).onclick = nextStep;
  const back = $('[data-b="back"]', bubble);
  if (back) back.onclick = () => {   // going back to a "click this" step shows the screen it started on
    tour.i -= 1;
    let j = tour.i; while (j > 0 && !tour.steps[j].s) j -= 1;
    const s = tour.steps[j].s; if (s && !tour.steps[tour.i].s) show(appOf($(`[data-screen="${s}"]`)), s);
    drawStep();
  };
  spot.hidden = false; bubble.hidden = false;
  place(el);
  $('[data-b="next"]', bubble).focus({ preventScroll: true });
}
function place(el) {
  const c = demo.getBoundingClientRect(), pad = 6, gap = 12;
  let r = el.getBoundingClientRect();
  const main = el.closest('.ba-main, .cr-main');
  if (main) {   // light only the part you can see
    const m = main.getBoundingClientRect();
    const top = Math.max(r.top, m.top + 4), bottom = Math.min(r.bottom, m.bottom - 4);
    r = { top, bottom, left: r.left, right: r.right, width: r.width, height: Math.max(0, bottom - top) };
  }
  const top = r.top - c.top - pad, left = r.left - c.left - pad, w = r.width + pad * 2, h = r.height + pad * 2;
  Object.assign(spot.style, { top: top + 'px', left: left + 'px', width: w + 'px', height: h + 'px' });
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight, pos = bubble.dataset.pos;
  const clampT = t => Math.min(Math.max(46, t), c.height - bh - 8), clampL = l => Math.min(Math.max(8, l), c.width - bw - 8);
  let bt, bl;
  if (c.width < 600) {   // phones: the bubble docks at the bottom of the window, clear of what you type into
    const low = top + h > c.height - bh - 24 && top > bh + 60;
    bt = low ? 46 : c.height - bh - 8; bl = 8;
  } else if (pos === 'side' && left + w + gap + bw <= c.width - 8) { bt = clampT(top); bl = left + w + gap; }
  else if (pos === 'side' || pos === 'tr') { bt = clampT(top + 10); bl = clampL(left + w - bw - 10); }
  else if (top + h + gap + bh <= c.height - 8) { bt = top + h + gap; bl = clampL(left); }
  else if (top - gap - bh >= 46) { bt = top - gap - bh; bl = clampL(left); }
  else { bt = clampT(top + 10); bl = clampL(left + w - bw - 10); }
  Object.assign(bubble.style, { top: bt + 'px', left: bl + 'px' });
}
addEventListener('resize', () => { if (tour) drawStep(); });
$$('.ba-main, .cr-main').forEach(m => m.addEventListener('scroll', () => { if (tour && tour.el && m.contains(tour.el)) place(tour.el); }, { passive: true }));

/* the take-the-tour prompt, once per app */
const prompted = new Set();
const prompt = document.createElement('div'); prompt.className = 'rx-prompt'; prompt.hidden = true; prompt.setAttribute('role', 'region'); prompt.setAttribute('aria-label', 'Take the tour');
demo.append(prompt);
function showPrompt(app) {
  const key = isBa(app) ? 'ba' : 'cr';
  if (prompted.has(key)) { prompt.hidden = true; return; }
  prompted.add(key);
  prompt.innerHTML = `<b>New here? Take the tour</b><p>${isBa(app) ? `${tourLen('ba')} short steps through Billing Assistant, about two minutes.` : `${tourLen('cr')} short steps through Credentialing, about a minute.`}</p><div><button type="button" class="rx-btn ${isBa(app) ? 'rx-btn--ba' : 'rx-btn--cr'}" data-t="go">Take the tour</button><button type="button" class="rx-btn rx-btn--quiet" data-t="no">No thanks</button></div>`;
  $('[data-t="go"]', prompt).onclick = () => startGuide(TOURS[key]);
  $('[data-t="no"]', prompt).onclick = hidePrompt;
  prompt.hidden = false;
}
function hidePrompt() { prompt.hidden = true; }

/* ======================= the app switcher and screens ======================= */
const tabs = $$('.demo-tabs [role="tab"]');
const urlEl = $('[data-demo-url]');
function pickApp(tab, quiet) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $('#' + t.getAttribute('aria-controls')).hidden = !on;
  });
  if (urlEl) urlEl.textContent = tab.id === 'tab-ba' ? 'billing.vicipractice.com' : 'app.vicipractice.com';
  closePalette();
  if (!quiet) { endGuide(); showPrompt(current()); }
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pickApp(t));
  t.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    pickApp(next); next.focus();
  });
});
const NAV_OF = { details: 'new', req: 'requests' };
function show(app, name) {
  $$('[data-screen]', app).forEach(s => { s.hidden = s.dataset.screen !== name; });
  $$('.ba-nav, .cr-nav', app).forEach(n => {
    if (n.dataset.go === (NAV_OF[name] || name)) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current');
  });
  drawTip(app, name);
  const main = $('.ba-main, .cr-main', app);
  if (main) main.scrollTop = 0;
}
document.addEventListener('click', e => {
  const b = e.target.closest('#app-ba [data-go], #app-cr [data-go]');
  if (!b) return;
  // a click on the step's own target moves the tour on (above); any other screen change ends it
  if (tour && !bubble.contains(e.target) && !(tour.el && tour.el.contains(b))) endGuide();
  hidePrompt();
  show(appOf(b), b.dataset.go);
  if (b.dataset.go === 'c-lookup') lookup();
});
$('[data-reset]')?.addEventListener('click', () => { history.replaceState(null, '', location.pathname + location.search + '#try'); location.reload(); });

/* ======================= Billing Assistant ======================= */
const left = { bc: 6, cp: 2, fa: 0 };
const unitName = { bc: ['benefit check', 'benefit checks'], cp: ['claim problem', 'claim problems'], fa: ['formal appeal', 'formal appeals'] };
const units = (n, u) => `${n} ${unitName[u][n === 1 ? 0 : 1]}`;
// request types as the app seeds them (vici-platform app/seed.py)
const TYPES = {
  benefits_check: { name: 'Benefits check', desc: "We verify a client's mental health benefits, network status and what they'll owe.", unit: 'bc', team: 'Benefits team', prov: 'Provider the client will see' },
  policy_question: { name: 'Billing or policy question', desc: 'Ask our team a billing, coding or payer policy question.', unit: 'cp', team: 'Support team' },
  consult: { name: 'Book consulting time', desc: 'A call or screen share with our team, right in the portal. Longer calls count as more.', unit: 'cp', team: 'Support team' },
  claim_issue: { name: 'Claim issue: review, denial or appeal', desc: 'Claim reviews, denials and appeals. Upload claim images or EOB denials to speed up research.', unit: 'cp', team: 'Claims team', prov: 'Rendering provider' },
};
const requests = [
  { id: 1046, type: 'claim_issue', title: 'Claim issue: review, denial or appeal', sub: 'Claims team', st: 'work', age: '1h', opened: 'Today 9:12', count: [1, 'cp'],
    fields: [['Type of issue', 'Denial'], ['Rendering provider', 'Dr. Ana Rivera, PsyD'], ['Client', 'Sample Client (made up)'], ['What\'s happening?', 'Denied as out of network, but the provider is in network.']],
    steps: [['Sent by Riley', '9:12', 1], ['Claims team took it', '9:40', 1], ['Payer called, reference saved', '10:05', 1], ['Waiting on the payer, follow-up in 14 days', 'Next', 0]],
    msgs: [['Riley Chen', '9:12', 'Denied as out of network for a November visit. She is in network with them.', 1], ['Morgan · Vici team', '10:05', "We called the payer and saved the call reference. They're reprocessing the claim; we'll check back in 14 days and update you here.", 0]] },
  { id: 1045, type: 'benefits_check', title: 'Benefits check', sub: 'Benefits team', st: 'new', age: '20m', opened: 'Today 11:02', count: [1, 'bc'],
    fields: [['What do you need?', 'Benefits only'], ['Provider the client will see', 'Jordan Lee, LCSW'], ['Insurance', 'Sample-Aetna (from card)'], ['Client', 'Sample Client (made up)']],
    steps: [['Sent by Riley', '11:02', 1], ['Waiting for the benefits team', 'Next', 0]],
    msgs: [['Riley Chen', '11:02', 'New client starting next week.', 1]] },
  { id: 1041, type: 'policy_question', title: 'Billing or policy question', sub: 'Support team', st: 'done', age: '2d', opened: 'Mon 2:15', count: [1, 'cp'],
    fields: [['Your question', 'Do we need a modifier for telehealth visits with Sample-BCBS?']],
    steps: [['Sent by Riley', 'Mon', 1], ['Answered by the support team', 'Mon', 1], ['Closed: counted as 1 claim problem', 'Mon', 1]],
    msgs: [['Riley Chen', 'Mon 2:15', 'Do we need a modifier for telehealth visits with Sample-BCBS?', 1], ['Sam · Vici team', 'Mon 3:40', "We checked the payer's current telehealth policy and attached it. Short version: yes, and the place of service changes too. Reply here if anything's unclear.", 0]] },
];
const chip = st => `<span class="ba-chip ba-chip--${st}">${{ new: 'New', work: 'In progress', done: 'Done' }[st]}</span>`;
function drawLeft() {
  $$('[data-left]', ba).forEach(el => { el.textContent = left[el.dataset.left]; });
  $$('[data-open-count]', ba).forEach(el => { el.textContent = requests.filter(r => r.st !== 'done').length; });
  drawEst();
}
function drawLists() {
  const row = r => `<li><button data-req="${r.id}"><span><b style="font-weight:600">${esc(r.title)}</b><small>#${r.id} · ${r.sub}</small></span>${chip(r.st)}<span class="ba-age">${r.age}</span></button></li>`;
  const open = requests.filter(r => r.st !== 'done');
  $('[data-list="open"]', ba).innerHTML = open.length ? open.map(row).join('') : '<li>You have no open requests.</li>';
  $('[data-list="all"]', ba).innerHTML = requests.map(row).join('');
  $$('[data-req]', ba).forEach(b => b.addEventListener('click', () => openReq(+b.dataset.req)));
}

/* the request page: where it stands, the details (behind Show details, as in the app) and the conversation */
let openId = null;
function openReq(id, sent) {
  const r = requests.find(x => x.id === id);
  openId = id;
  $('[data-sent]', ba).hidden = !sent;
  $('[data-r-title]', ba).textContent = r.title;
  $('[data-r-meta]', ba).innerHTML = `${chip(r.st)} <span class="ba-age">#${r.id} · Opened ${esc(r.opened)} · ${r.sub}</span>`;
  $('[data-r-steps]', ba).innerHTML = r.steps.map(s => `<li class="${s[2] ? 'is-done' : ''}"><span>${esc(s[0])}</span><time>${s[1]}</time></li>`).join('');
  $('[data-r-fields]', ba).innerHTML = '<button type="button" class="ba-btn ba-btn--quiet ba-btn--sm" data-showdetails>Show details</button>';
  $('[data-showdetails]', ba).onclick = () => {
    $('[data-r-fields]', ba).innerHTML = `<dl class="ba-dl">${r.fields.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
  };
  $('[data-r-count]', ba).textContent = r.count ? `This request counts as ${units(r.count[0], r.count[1])}. We tell you before we start if that changes.` : "This request doesn't use your plan's units.";
  drawThread(r);
  show(ba, 'req');
}
function drawThread(r) {
  const t = $('[data-thread]', ba);
  t.innerHTML = r.msgs.length ? r.msgs.map(m => `<div class="ba-msg ${m[3] === 1 ? 'is-mine' : ''}"><span class="ba-who">${esc(m[0])} · ${esc(m[1])}</span>${esc(m[2])}</div>`).join('') : '<p class="ba-note">No messages yet.</p>';
  t.scrollTop = t.scrollHeight;
}
$('[data-composer]', ba).addEventListener('submit', e => {
  e.preventDefault();
  const box = $('textarea', e.target), body = box.value.trim(), r = requests.find(x => x.id === openId);
  if (!body || !r) return;
  r.msgs.push(['Riley Chen', 'now', body, 1]);
  if (!r.noted) { r.msgs.push(['Demo', 'now', 'In the real app the team answers here, and you get an email that links back to this page.', 2]); r.noted = true; }
  box.value = ''; drawThread(r);
});
$('[data-again]', ba).addEventListener('click', () => choose(pick));
function ensureReq() { if (visibleScreen() !== 'req' || !openId) openReq(requests[0].id); }

/* the request form: each type's own fields (seed.py), suggest-as-you-type providers, card photos, how it counts */
const form = $('[data-screen="details"]', ba);
const F = k => $(`[data-f="${k}"]`, form);
let pick = 'benefits_check';
const PROVIDERS_BA = ['Dr. Ana Rivera, PsyD', 'Jordan Lee, LCSW'];
let provChips = [], cardDone = false, files = [];
const shown = el => { for (let x = el; x && x !== form; x = x.parentElement) if (x.hidden) return false; return true; };
function syncShow() {
  $$('[data-show]', form).forEach(el => {
    const [k, v] = el.dataset.show.split(':');
    const forOk = !el.dataset.for || el.dataset.for.split(' ').includes(pick);
    el.hidden = !forOk || F(k).value !== v;
  });
}
function estimate() {
  if (pick === 'claim_issue' && F('issue_type').value === 'Appeal') return [1, 'fa'];
  if (pick === 'consult' && F('length').value === '60 minutes') return [2, 'cp'];
  return [1, TYPES[pick].unit];
}
function drawEst() {
  const [n, u] = estimate();
  const est = $('[data-est]', ba); if (!est) return;
  est.textContent = units(n, u).replace(/^./, c => c.toUpperCase());
  const have = `${units(left.bc, 'bc')}, ${units(left.cp, 'cp')} and ${units(left.fa, 'fa')}`;
  $('[data-bal]', ba).textContent = `You have ${have}. Units are used only when our team starts working. We confirm how a request counts before we start; if something turns out bigger, we'll ask you first.`;
}
function drawChips() {
  $('[data-chiplist]', form).innerHTML = provChips.map((p, i) => `<li>${esc(p)}<button type="button" aria-label="Remove ${esc(p)}" data-rm="${i}">×</button></li>`).join('');
  $$('[data-rm]', form).forEach(b => b.onclick = () => { provChips.splice(+b.dataset.rm, 1); drawChips(); });
  F('provider').hidden = provChips.length > 0;
}
function choose(key) {
  pick = key;
  const T = TYPES[key];
  $('[data-pick-title]', ba).textContent = T.name;
  $('[data-pick-desc]', ba).textContent = T.desc;
  $$('[data-for]', form).forEach(el => { if (!el.dataset.show) el.hidden = !el.dataset.for.split(' ').includes(key); });
  if (T.prov) $('[data-prov-label]', form).textContent = T.prov;
  clearErrs(); syncShow(); drawEst();
  show(ba, 'details');
}
function ensurePick() { if (visibleScreen() !== 'details') choose(pick); }
// the tour fills what's still empty with made-up answers, so Send works on the first click
function sampleFill() {
  const SAMPLE = { check_type: 'Benefits only', service_type: 'Therapy and evaluation', issue_type: 'Denial', length: '30 minutes', supervisory: 'No',
    topic: 'Walk us through reading an EOB.', question: 'Does this payer cover 90837 on telehealth?', details: 'Denied as out of network; the provider is in network.',
    first: 'Sample', last: 'Client', dob: '1990-01-01', dos: '2026-12-01', supervisor: 'Dr. Ana Rivera, PsyD', cname: 'Riley Chen', cemail: 'riley@riverbend.example', cphone: '(555) 123-4567' };
  $$('[data-req]', form).filter(shown).forEach(el => { if (!el.value.trim() && SAMPLE[el.dataset.f]) { el.value = SAMPLE[el.dataset.f]; clearErr(el); } });
  if (shown(F('provider').closest('.ba-field')) && !provChips.length) { provChips = [PROVIDERS_BA[1]]; drawChips(); clearErr(F('provider')); }
  if (pick === 'benefits_check' && !F('ins').value.trim()) $('[data-slot="front"]', form).click();
  syncShow(); drawEst(); $('[data-errs]', ba).hidden = true;
}
$$('[data-pick]', ba).forEach(b => b.addEventListener('click', () => choose(b.dataset.pick)));
$$('select', form).forEach(s => s.addEventListener('change', () => { syncShow(); drawEst(); }));
F('cphone').value = '(555) 123-4567';
// card photos: the demo uses a sample card; the app reads it (Textract, under the BAA) and fills the plan in
$$('[data-slot]', form).forEach(b => b.addEventListener('click', () => {
  const front = b.dataset.slot === 'front';
  b.classList.add('is-set');
  b.innerHTML = front
    ? '<span class="ba-card-img"><b>SAMPLE HEALTH PLAN</b><span>Member SAMPLE-0000<br>Group 000000 · Open Access</span></span><b>Front added · Remove</b>'
    : '<span class="ba-card-img ba-card-img--back"><b>Claims and provider services</b><span>Sample card, made up for the demo</span></span><b>Back added · Remove</b>';
  if (front && !cardDone) setTimeout(() => {
    F('ins').value = 'Sample-Aetna'; F('member').value = 'SAMPLE-0000';
    $$('[data-from]', form).forEach(x => { x.hidden = false; });
    cardDone = true; clearErr(F('ins'));
  }, reduced ? 0 : 700);
}));
$('[data-addfile]', form).addEventListener('click', () => { files.push(files.length ? `sample-claim-image-${files.length}.pdf` : 'sample-eob.pdf'); drawFiles(); });
function drawFiles() {
  $('[data-filelist]', form).innerHTML = files.map((f, i) => `<li><span>${esc(f)} · 84 KB</span><button type="button" data-rmf="${i}">Remove</button></li>`).join('');
  $$('[data-rmf]', form).forEach(b => b.onclick = () => { files.splice(+b.dataset.rmf, 1); drawFiles(); });
}
function clearErr(el) { el.removeAttribute('aria-invalid'); el.closest('.ba-field')?.querySelector('.ba-err')?.remove(); }
function clearErrs() { $('[data-errs]', ba).hidden = true; $$('[aria-invalid]', form).forEach(clearErr); }
function labelOf(el) {
  const sp = el.closest('.ba-field').querySelector(':scope > span');
  return (sp.querySelector('b') || sp).textContent.replace(/\(required\)|from card/g, '').replace(/Pick from.*$/, '').trim();
}
function validate() {
  clearErrs();
  const errs = [];
  const bad = (el, msg) => {
    el.setAttribute('aria-invalid', 'true');
    el.closest('.ba-field').insertAdjacentHTML('beforeend', `<span class="ba-err">${esc(msg)}</span>`);
    errs.push([el, msg]);
  };
  $$('[data-req]', form).filter(shown).forEach(el => { if (!el.value.trim()) bad(el, `${labelOf(el)} is required.`); });
  const prov = F('provider');
  if (shown(prov.closest('.ba-field')) && !provChips.length) { prov.hidden = false; bad(prov, `${labelOf(prov)} is required.`); }
  if (pick === 'benefits_check' && !F('ins').value.trim()) bad(F('ins'), 'Add a photo of the card, or type the insurance company.');
  const email = F('cemail'); if (email.value.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) bad(email, 'Enter an email like name@practice.com.');
  if (!errs.length) return true;
  const box = $('[data-errs]', ba);
  box.innerHTML = `<strong>A few things need your attention:</strong> what you typed is still here.<ul>${errs.map((e, i) => `<li><a data-errlink="${i}">${esc(e[1])}</a></li>`).join('')}</ul>`;
  box.hidden = false;
  $$('[data-errlink]', box).forEach(a => a.onclick = () => errs[+a.dataset.errlink][0].focus());
  $('.ba-main', ba).scrollTop = 0;
  return false;
}
$$('input, textarea, select', form).forEach(el => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid')) clearErr(el); }));
function addRequest(type, opts = {}) {
  const T = TYPES[type], [n, u] = opts.count || [1, T.unit];
  if (left[u] >= n) left[u] -= n;
  const id = Math.max(...requests.map(r => r.id)) + 1;
  requests.unshift({ id, type, title: T.name, sub: T.team, st: 'new', age: 'now', opened: 'just now', count: [n, u], fields: opts.fields || [],
    steps: [[opts.note || 'Sent by Riley', 'now', 1], [`Waiting for the ${T.team.toLowerCase()}`, 'Next', 0]], msgs: opts.msgs || [] });
  drawLists(); drawLeft();
  return id;
}
$('[data-send]', ba).addEventListener('click', () => {
  if (!validate()) return;
  const fields = [];
  $$('.ba-field', form).filter(shown).forEach(f => {
    const el = $('input, select, textarea', f);
    if (!el || ['cname', 'cemail', 'cphone', 'note'].includes(el.dataset.f)) return;
    const v = 'provider' in el.dataset ? provChips.join(', ') : el.value.trim();
    if (v) fields.push([labelOf(el), v]);
  });
  if (files.length) fields.push(['Files', files.join(', ')]);
  const note = F('note').value.trim();
  const id = addRequest(pick, { count: estimate(), fields, msgs: note ? [['Riley Chen', 'now', note, 1]] : [] });
  openReq(id, true);
  toast(`Request #${id} sent. You'll see every step here.`);
});
// providers: suggest from the practice's list, Tab or Enter adds a chip, a new name is added as typed
function addProv() { const v = F('provider').value.trim(); if (v) { provChips = [v]; F('provider').value = ''; drawChips(); clearErr(F('provider')); } }
// "type a word to search" on New request
const typeFilter = $('[data-type-filter]', ba);
typeFilter?.addEventListener('input', () => {
  const q = typeFilter.value.trim().toLowerCase();
  $$('[data-pick]', ba).forEach(b => { b.hidden = q && !(b.textContent + ' ' + b.dataset.kw).toLowerCase().includes(q); });
});
function toast(msg) {
  const t = $('[data-toast]', ba);
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3200);
}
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

/* Ask Vici: answers only from facts the apps themselves state, each with its source; never a guess, never a patient */
const KB = [
  { kw: 'benefits check count counts benefit verify eligibility', a: 'A benefits check counts as 1 benefit check from your plan. We always tell you how a request will count before we start it.', src: 'New request' },
  { kw: 'pack packs expire expiry last boost units 90 days', a: 'Pack units last 90 days, and plan units are used first. Packs are for Standard plans and up.', src: 'Plans and packs' },
  { kw: 'reset rollover month monthly plan units left unused', a: "Plan units reset each month; unused plan units don't roll over. Pack units last 90 days.", src: 'Plans and packs' },
  { kw: 'setup fee one-time yearly annual year upfront discount free month', a: 'Standard, Plus and Group have a one-time $99 setup fee when you pay monthly. Pay a full year upfront and there is no setup fee, with one month free.', src: 'Plans and packs' },
  { kw: 'cancel cancellation contract minimum commitment months', a: 'Basic and Standard cancel any time. Plus and Group have a 6-month minimum.', src: 'Plans and packs' },
  { kw: 'claim denial denied appeal eob rejected review', a: 'Send a claim issue: review, denial or appeal. It counts as 1 claim problem or 1 formal appeal. Upload claim images or EOB denials to speed up research.', src: 'New request' },
  { kw: 'insurance card photo picture scan front back upload', a: 'Add a photo of the front and back of the card. We read it and fill in the details for you to check. No card? Tick the box and type them.', src: 'How-to: insurance card photos' },
  { kw: 'screen share sharing show screen see my screen remote', a: 'Open the request you need help with and click Show Vici my screen, or Approve when we ask. You pick the screen or window; we can only look, and the red bar stops it any time.', src: 'How-to: show Vici your screen' },
  { kw: 'fee calculator estimate owe owes cost copay deductible coinsurance patient responsibility', a: 'Open Fee calculator. Pick the payer, provider type and code, enter what the benefit check found, and the estimate updates as you type.', src: 'Fee calculator' },
  { kw: 'providers limit how many users team staff practice shared', a: 'Plans are shared by everyone in your practice, with no limit on the number of providers.', src: 'Plans and packs' },
  { kw: 'add-on addon one-time service ehr setup era eft caqh audit health check', a: 'One-time services have a fixed price, from $45 (an effective-date letter) to $750 (EHR billing setup for a solo provider). Plan members get 15% off, except on the group contract application.', src: 'One-time add-ons' },
  { kw: 'consulting call meeting talk time book', a: 'Book consulting time for a call or screen share with our team. It counts as 1 claim problem; longer calls count as 2.', src: 'New request' },
  { kw: 'baa business associate agreement hipaa sign signed privacy', a: "Your practice admin signs Vici's BAA in the portal before anyone sends client details.", src: 'Sign the BAA' },
  { kw: 'price cost plans basic standard plus group how much', a: 'Basic $89, Standard $149, Plus $349 and Group $749 a month. Each plan comes with benefit checks or as claim help only, at the same price.', src: 'Plans and packs' },
];
const STOP = new Set('a an the is are do does i my we our can you how what when to of for on in it and or with be will vici'.split(' '));
function looksLikePatient(q) {
  // a person's name with an initial ("Jane D.", "Jane D's"), a date of birth, an ID number or an SSN
  const name = /\b[A-Z][a-z]+ [A-HJ-Z](?:\.|['’]s\b|(?![A-Za-z]))/.test(q);
  const other = /['’]s claim|\bdob\b|date of birth|member id\s*\d|\b\d{6,}\b|\bssn\b/i.test(q);
  return name || other;
}
function answer(q) {
  if (looksLikePatient(q)) return { a: "I can't look at client details here. Ask about the rule, never a patient, or send this to the Vici team as a claim issue.", src: null, send: 'claim_issue' };
  const words = q.toLowerCase().replace(/[^a-z0-9 -]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w));
  let best = null, score = 0;
  KB.forEach(item => {
    const k = item.kw.split(' ');
    const s = words.filter(w => k.some(x => x === w || (w.length > 3 && x.startsWith(w.slice(0, 4))))).length;
    if (s > score) { score = s; best = item; }
  });
  if (!best) return { a: "No article covers this yet, so I won't guess. I can send it to the Vici team as a billing question.", src: null, send: 'policy_question' };
  return best;
}
let typing, finishPrev = null;
function ask(q) {
  q = q.trim(); if (!q) return;
  const chat = $('[data-chat]', ba), item = answer(q);
  clearInterval(typing);
  if (finishPrev) finishPrev();
  chat.insertAdjacentHTML('beforeend', `<p class="ba-q">${esc(q)}</p><div class="ba-a"><span class="ba-type"></span>${item.src ? `<span class="ba-src" hidden>Source: ${esc(item.src)}</span>` : ''}${item.send ? `<button type="button" class="rx-btn rx-btn--ba" hidden data-sendteam="${esc(item.send)}">Send to the Vici team</button>` : ''}</div>`);
  const box = chat.lastElementChild, t = $('.ba-type', box), extra = $$('.ba-src, [data-sendteam]', box);
  const main = $('.ba-main', ba);
  const finish = () => { t.textContent = item.a; t.classList.remove('ba-type'); extra.forEach(x => { x.hidden = false; }); main.scrollTop = main.scrollHeight; finishPrev = null; };
  finishPrev = finish;
  const sendBtn = $('[data-sendteam]', box);
  if (sendBtn) sendBtn.onclick = () => {
    const id = addRequest(sendBtn.dataset.sendteam, { note: 'Sent from Ask Vici', fields: [['Sent from', 'Ask Vici (the question stays in the chat)']] });
    sendBtn.replaceWith(Object.assign(document.createElement('span'), { className: 'ba-src', textContent: `Sent as request #${id}` }));
    toast(`Request #${id} sent to the Vici team.`);
  };
  main.scrollTop = main.scrollHeight;
  if (reduced) { finish(); return; }
  let i = 0;
  typing = setInterval(() => { i += 3; t.textContent = item.a.slice(0, i); if (i >= item.a.length) { clearInterval(typing); finish(); } }, 22);
}
$$('[data-ask]', ba).forEach(b => b.addEventListener('click', () => ask(b.dataset.ask)));
$('[data-chatform]', ba).addEventListener('submit', e => {
  e.preventDefault();
  const input = $('[data-chatin]', ba);
  ask(input.value); input.value = '';
});

/* ======================= Credentialing ======================= */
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
function setChip(f) {
  $$('[data-chips] button', cr).forEach(x => x.setAttribute('aria-pressed', x.dataset.f === f));
  drawGrid(f);
}
$$('[data-chips] button', cr).forEach(b => b.addEventListener('click', () => setChip(b.dataset.f)));
function lookup() {
  const q = $('[data-q]', cr).value.trim().toLowerCase();
  const loc = $('[data-loc]', cr).value;
  const pi = PAYERS.findIndex(p => q.length > 1 && p.toLowerCase().includes(q));
  const out = $('[data-results]', cr);
  if (pi < 0) { out.innerHTML = `<li><span>No payer matches “${esc(q)}”. Try Aetna, Blue Cross NC, Cigna or Medicare.</span></li>`; return; }
  const order = ['in', 'sup', 'pend'];
  const rows = PROVIDERS.filter(p => loc === 'Any location' || p[2] === loc).map(([name, sts, where]) => ({ name, s: sts[pi], where }))
    .filter(r => r.s && r.s !== 'ne' && r.s !== 'out')
    .sort((a, b) => order.indexOf(a.s.split(':')[0]) - order.indexOf(b.s.split(':')[0]));
  out.innerHTML = rows.length ? rows.map(r => {
    const [k, who] = r.s.split(':');
    const note = k === 'sup' ? `<small>Bills under ${who}'s NPI · ${r.where}</small>` : k === 'pend' ? `<small>Not bookable yet · ${r.where}</small>` : `<small>${r.where}</small>`;
    return `<li><span class="cr-prov">${r.name}</span>${stHtml(r.s)}${note}</li>`;
  }).join('') : `<li><span>Nobody at ${esc(loc)} takes ${PAYERS[pi]} yet.</span></li>`;
}
$('[data-find]', cr).addEventListener('click', lookup);
$('[data-loc]', cr).addEventListener('change', lookup);
function homeFind() {
  const q = $('[data-home-q]', cr).value.trim();
  if (q) $('[data-q]', cr).value = q;
  show(cr, 'c-lookup'); lookup();
}
$('[data-home-find]', cr).addEventListener('click', homeFind);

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

/* suggest as you type, as the apps do it: arrows move, Tab or Enter accepts, Esc closes */
function suggest(input, options, onPick) {
  const wrap = input.closest('.sg') || input.parentElement;
  const list = document.createElement('ul');
  list.className = 'sg-list'; list.hidden = true; list.setAttribute('role', 'listbox');
  list.id = 'sg-' + Math.random().toString(36).slice(2, 8);
  input.setAttribute('aria-controls', list.id);
  wrap.append(list);
  let items = [], sel = -1;
  const close = () => { list.hidden = true; sel = -1; input.setAttribute('aria-expanded', 'false'); };
  const draw = () => {
    const q = input.value.trim().toLowerCase();
    items = q ? options.filter(o => o.toLowerCase().includes(q) && o.toLowerCase() !== q) : options.slice();
    if (!items.length) { close(); return; }
    sel = Math.min(Math.max(sel, 0), items.length - 1);
    list.innerHTML = items.map((o, i) => {
      const at = o.toLowerCase().indexOf(q), label = q && at >= 0 ? esc(o.slice(0, at)) + '<b>' + esc(o.slice(at, at + q.length)) + '</b>' + esc(o.slice(at + q.length)) : esc(o);
      return `<li role="option" id="${list.id}-${i}" aria-selected="${i === sel}">${label}</li>`;
    }).join('');
    list.hidden = false; input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-activedescendant', `${list.id}-${sel}`);
  };
  const accept = i => { input.value = items[i]; close(); onPick(); };
  input.addEventListener('input', () => { sel = 0; draw(); });
  input.addEventListener('focus', () => { sel = 0; draw(); });
  input.addEventListener('blur', () => setTimeout(close, 120));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (list.hidden) { draw(); return; }
      sel = (sel + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length; draw();
    } else if ((e.key === 'Enter' || e.key === 'Tab') && !list.hidden && sel >= 0) {
      e.preventDefault(); accept(sel);
    } else if (e.key === 'Enter') { e.preventDefault(); onPick(); }
    else if (e.key === 'Escape') close();
  });
  list.addEventListener('mousedown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); accept([...list.children].indexOf(li)); } });
}
suggest($('[data-q]', cr), PAYERS, lookup);
suggest($('[data-home-q]', cr), PAYERS, homeFind);
suggest(F('provider'), PROVIDERS_BA, addProv);
suggest(F('ins'), ['Sample-Aetna', 'Sample-BCBS', 'Sample-Cigna', 'Medicare'], () => {});

/* ======================= Search or jump (⌘K) ======================= */
const pal = document.createElement('div');
pal.className = 'rx-pal'; pal.hidden = true;
pal.innerHTML = `<div class="rx-pal__box" role="dialog" aria-label="Search or jump"><div class="rx-pal__in"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#64748b" stroke-width="1.7" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg><input aria-label="Search or jump" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="pal-list"></div><ul class="rx-pal__list" id="pal-list" role="listbox"></ul><div class="rx-pal__foot"><span>↑ ↓ to move</span><span>Enter to open</span><span>Esc to close</span></div></div>`;
demo.append(pal);
const palIn = $('input', pal), palList = $('ul', pal);
let palItems = [], palSel = 0;
function entries(app) {
  if (isBa(app)) return [
    ...[['Home', 'home'], ['New request', 'new'], ['My requests', 'requests'], ['Plans and packs', 'plans'], ['Fee calculator', 'fees'], ['Ask Vici', 'ask']].map(([l, go]) => ({ label: l, kind: 'Page', run: () => show(ba, go) })),
    ...$$('[data-pick]', ba).map(b => ({ label: 'New request: ' + TYPES[b.dataset.pick].name, kw: b.dataset.kw, kind: 'Request type', run: () => choose(b.dataset.pick) })),
    ...requests.map(r => ({ label: `${r.title} #${r.id}`, kind: 'Request', run: () => openReq(r.id) })),
    ...Object.entries(GUIDES).filter(([k]) => !k.startsWith('c-')).map(([k, g]) => ({ label: g.title, kw: g.kw, guide: k, run: () => startGuide([k]) })),
  ];
  return [
    ...[['Home', 'c-home'], ['Who takes it?', 'c-lookup'], ['Due', 'c-due'], ['Network', 'c-network']].map(([l, go]) => ({ label: l, kind: 'Page', run: () => { show(cr, go); if (go === 'c-lookup') lookup(); } })),
    ...PAYERS.map(p => ({ label: 'Who takes ' + p + '?', kind: 'Payer', run: () => { $('[data-q]', cr).value = p; show(cr, 'c-lookup'); lookup(); } })),
    ...PROVIDERS.map(([n]) => ({ label: n, kind: 'Provider', run: () => { show(cr, 'c-network'); setChip('all'); } })),
    ...Object.entries(GUIDES).filter(([k]) => k.startsWith('c-')).map(([k, g]) => ({ label: g.title, kw: g.kw, guide: k, run: () => startGuide([k]) })),
  ];
}
function drawPal() {
  const app = current(), q = palIn.value.trim().toLowerCase();
  const all = entries(app);
  const words = q.split(/\s+/).filter(Boolean);
  palItems = q ? all.filter(e => words.every(w => (e.label + ' ' + (e.kw || '') + ' ' + (e.kind || '')).toLowerCase().includes(w))) : all.filter(e => e.kind === 'Page' || e.guide).slice(0, 9);
  if (isBa(app) && q.length > 2) palItems.push({ label: `Ask Vici: “${palIn.value.trim()}”`, kind: 'Ask', run: () => { show(ba, 'ask'); ask(palIn.value.trim()); } });
  palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
  palList.innerHTML = palItems.length ? palItems.map((e, i) => `<li role="option" id="pal-${i}" aria-selected="${i === palSel}">${esc(e.label)}${e.guide ? '<span class="rx-showme">Show me</span>' : `<small>${e.kind}</small>`}</li>`).join('') : '<li class="rx-pal__empty">Nothing matches. Try a page, a payer or a word like “denial”.</li>';
  palIn.setAttribute('aria-activedescendant', palItems.length ? 'pal-' + palSel : '');
}
function openPalette() {
  endGuide(); hidePrompt();
  pal.classList.toggle('is-cr', !isBa(current()));
  pal.hidden = false; palIn.value = ''; palSel = 0; drawPal(); palIn.focus({ preventScroll: true });
}
function closePalette() { pal.hidden = true; }
function runPal(i) { const e = palItems[i]; if (!e) return; closePalette(); e.run(); }
palIn.addEventListener('input', () => { palSel = 0; drawPal(); });
palIn.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); palSel = (palSel + (e.key === 'ArrowDown' ? 1 : palItems.length - 1)) % Math.max(1, palItems.length); drawPal(); }
  else if (e.key === 'Enter') { e.preventDefault(); runPal(palSel); }
  else if (e.key === 'Escape') closePalette();
});
palList.addEventListener('click', e => { const li = e.target.closest('li[role="option"]'); if (li) runPal([...palList.children].indexOf(li)); });
pal.addEventListener('mousedown', e => { if (e.target === pal) closePalette(); });
$$('[data-palette]').forEach(b => b.addEventListener('click', openPalette));
let pointerIn = false;
demo.addEventListener('pointerenter', () => { pointerIn = true; });
demo.addEventListener('pointerleave', () => { pointerIn = false; });
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && (pointerIn || demo.contains(document.activeElement))) { e.preventDefault(); openPalette(); }
  else if (e.key === 'Escape') { if (!pal.hidden) closePalette(); else if (tour) endGuide(); }
});

/* ======================= start ======================= */
drawLeft(); drawLists(); calc(); drawGrid(); lookup(); drawDue(); choose('benefits_check');
show(ba, 'home'); show(cr, 'c-home');
showPrompt(ba);

/* pricing: the switch at the top marks the app you jumped to */
$$('.price-switch a').forEach(a => a.addEventListener('click', () => {
  $$('.price-switch a').forEach(x => x.setAttribute('aria-current', x === a ? 'true' : 'false'));
}));

/* ======================= live cards: the fee calculator and Ask Vici run on their own ======================= */
const SCENARIOS = [{ copay: 25, ded: 40, coins: 20 }, { copay: 25, ded: 0, coins: 20 }, { copay: 30, ded: 88, coins: 10 }];
const lc = $('[data-live-calc]');
const la = $('[data-live-ask]');
const ASK_LOOP = [KB[1], KB[0], KB[3]];
const ASK_Q = ['Do pack units expire?', 'How does a benefits check count?', 'Is there a setup fee?'];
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
    lc.querySelector('[data-lc="coins"]').previousElementSibling.textContent = `Coinsurance ${s.coins}%`;
    $('[data-lc="owes"]', lc).textContent = money(cp + d + rest);
    const box = $('[data-lc-box]', lc); box.classList.add('is-flash'); setTimeout(() => box.classList.remove('is-flash'), 600);
  }
  if (la) {
    const k = step % ASK_LOOP.length, item = ASK_LOOP[k];
    la.innerHTML = `<p class="ba-q">${ASK_Q[k]}</p><div class="ba-a"><span class="ba-type"></span><span class="ba-src" hidden>Source: ${item.src}</span></div>`;
    const t = $('.ba-type', la), src = $('.ba-src', la);
    let i = 0;
    const iv = setInterval(() => {
      if (pausedAll) { clearInterval(iv); t.textContent = item.a; t.classList.remove('ba-type'); src.hidden = false; return; }
      i += 3; t.textContent = item.a.slice(0, i);
      if (i >= item.a.length) { clearInterval(iv); t.classList.remove('ba-type'); src.hidden = false; }
    }, 26);
  }
}
setInterval(tick, 4200);

/* ======================= the one pause control (client's call, Dec 16) ======================= */
const pauseBtn = $('[data-pause-all]');
pauseBtn?.addEventListener('click', () => {
  pausedAll = !pausedAll;
  document.documentElement.classList.toggle('is-paused-all', pausedAll);
  pauseBtn.setAttribute('aria-pressed', pausedAll);
  pauseBtn.textContent = pausedAll ? 'Play all animations' : 'Pause all animations';
  $$('.loop-pause').forEach(b => { if (b.classList.contains('is-paused') !== pausedAll) b.click(); });
});
