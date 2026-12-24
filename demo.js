// vicipractice.com: the try-it demo of both apps, the two live cards, and the one "Pause all animations" control.
// Copies how the real apps behave (vici-platform app.js and vici-credentialing app.js): the tip bar with "Show me",
// the spotlight guides, Search or jump (⌘K), suggest-as-you-type. Everything is made up and stays in this page:
// no network calls, no storage, no client details.

import BA_HTML from './ba-markup.js';
import CR_HTML from './cr-markup.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const money = n => '$' + n.toFixed(2);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let pausedAll = false;

// Two demo windows: Billing Assistant after the billing sections, Credentialing after the credentialing ones.
// The tour, search and prompt live in whichever window you're using (curApp).
const demos = $$('.demo');
// Each app has its own page; the other app is built off-page (never shown) so the shared code runs unchanged.
const offPage = cls => Object.assign(document.createElement('div'), { className: cls });
const ba = $('#app-ba') || offPage('ba');
const cr = $('#app-cr') || offPage('cr');
ba.innerHTML = BA_HTML;   // both apps' screens live in the script, not the page source
cr.innerHTML = CR_HTML;
const appOf = el => el.closest('.ba, .cr');
const isBa = app => app === ba;
const winOf = app => app.closest('.demo');
const appIn = win => $('.ba, .cr', win);
let curApp = winOf(ba) ? ba : cr;
let demo = winOf(curApp);
const current = () => curApp;
function activate(app) {
  if (curApp === app || !winOf(app)) return;
  if (tour) endGuide();
  closePalette(); hidePrompt();
  curApp = app; demo = winOf(app);
  demo.append(spot, bubble, prompt, pal);
  syncTourBtn();
}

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
    { s: 'new', g: 'request-types', pos: 'tr', t: 'Type a word like “benefits” to narrow the list, or click the request you need. Try <b>Benefits check</b>.' },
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
  // Vici Credentialing (vici-credentialing app/services/guides.py)
  'c-company': { title: 'Work across your client practices', kw: 'company practices switch client all practices agency', steps: [
    { s: 'c-home', g: 'c-company-table', prep: () => { if (crs.as !== 'company' || crs.scope !== 'all') { crs.as = 'company'; crs.scope = 'all'; drawCrChrome(); crShow('c-home'); } }, t: "You're signed in as Northstar, a credentialing company. Every client practice at a glance: what's overdue, due soon and waiting on a follow-up." },
    { s: null, g: 'c-scope', pos: 'side', t: 'Switch practices here. Pick <b>Cedar Grove Counseling</b>, or click <b>Open</b> on its row.' }] },
  'c-find': { title: "Find who can see a client's insurance", kw: 'who takes insurance lookup find provider scheduler front desk', steps: [
    { s: 'c-home', g: 'home-find', room: 190, prep: () => ensurePractice(), t: "Type the client's insurance (try Aetna), then pick it from the list. The matching providers show next." },
    { s: 'c-lookup', g: 'lookup-results', prep: () => ensurePractice(), t: "In network first, then supervisory billing with the supervisor named. Pending providers aren't bookable yet." }] },
  'c-network': { title: "See everyone's network status at once", kw: 'network status grid payer in network pending supervisory', steps: [
    nav('nav-c-network', 'Network'),
    { s: 'c-network', g: 'network-chips', prep: () => ensurePractice(), t: "Who's in network with which payer, all on one screen. Click a status to pick out those providers." }] },
  'c-projects': { title: 'Track a credentialing application', kw: 'projects application follow up payer submitted fee', steps: [
    nav('nav-c-projects', 'Projects'),
    { s: 'c-projects', g: 'c-projects-table', t: 'Every application with its follow-up date. Overdue follow-ups are flagged, and the fees add up at the bottom.' }] },
  'c-due': { title: 'Mark a renewal or attestation done', kw: 'due renewal attestation caqh license done expire', steps: [
    nav('nav-c-due', 'Due'),
    { s: 'c-due', g: 'due-list', t: "Click <b>Done</b> when it's renewed; the next date is set for you." }] },
  'c-client': { title: "See what your client sees", kw: 'client practice view portal login owner see it as', steps: [
    { s: null, g: 'c-viewas', prep: () => { if (crs.as !== 'company') { crs.as = 'company'; drawCrChrome(); crShow(visibleScreenOf(cr) || 'c-home'); } }, t: 'Now see what your client sees. Click <b>The practice (client)</b>.' },
    { s: 'c-home', g: 'c-asnote', prep: () => { if (crs.as !== 'practice') setAs('practice'); }, t: "This is the practice's own login: only their practice, with no switcher and none of your other clients. Click <b>Credentialing company</b> to switch back." }] },
  'c-search': { title: 'Search or jump anywhere', kw: 'search find jump go to page provider payer', steps: [
    { s: null, g: 'c-search', pos: 'side', t: 'Search providers, payers and pages, or ask how: click here or press ⌘K (Ctrl K on Windows).' }] },
};
const TOURS = { ba: ['client-new', 'client-track', 'units', 'fee-calc', 'ask', 'search'], cr: ['c-company', 'c-find', 'c-network', 'c-projects', 'c-due', 'c-client', 'c-search'] };
const tourLen = k => TOURS[k].reduce((n, g) => n + GUIDES[g].steps.length, 0);
const TIPS = {
  home: ['Send us a request, follow every step, and see what you have left, all from here.', 'client-new'],
  new: ['Pick what you need. Benefits checks ask for the insurance card: a photo is enough.', 'client-new'],
  requests: ["Every request you've sent, with where it stands.", 'client-track'],
  plans: ['Plan units reset each month. Pack units last 90 days.', 'units'],
  fees: ['Plan numbers only: no client names or dates of birth. Nothing here is saved.', 'fee-calc'],
  ask: ['Ask about the rule, never a patient.', 'ask'],
  'c-home': ["This is your day at a glance: what's overdue, what's coming up and which follow-ups are due.", 'c-find'],
  'c-practices': ['Open a practice to work in it. Switch back to All practices at the top any time.', 'c-company'],
  'c-projects': ['Every application, with the next follow-up worked out from the last contact.', 'c-projects'],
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
const tourBtns = $$('[data-tour-toggle]');
function syncTourBtn() {
  tourBtns.forEach(b => {
    const on = !!tour && b.closest('.demo') === demo;
    b.textContent = on ? 'End tour' : 'Take the tour';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
function startGuide(keys) {
  if (keys[0].startsWith('c-') && crLocked()) { showGate(); return; }
  const steps = keys.flatMap(k => GUIDES[k].steps);
  hidePrompt(); closePalette();
  tour = { steps, i: 0, el: null };
  syncTourBtn();
  drawStep();
}
function endGuide() { tour = null; spot.hidden = true; bubble.hidden = true; bubble.removeAttribute('role'); bubble.removeAttribute('aria-label'); syncTourBtn(); }
function nextStep() {
  if (!tour) return;
  if (tour.i >= tour.steps.length - 1) endGuide(); else { tour.i += 1; drawStep(); }
}
const visibleScreenOf = app => { const s = $$('[data-screen]', app).find(x => !x.hidden); return s && s.dataset.screen; };
const visibleScreen = () => visibleScreenOf(current());
const go = (app, name) => (app === cr ? crShow(name) : show(app, name));
// things that aren't a button click (picking from a list, switching practice) move the tour on too
function tourEvent(g) {
  if (!tour) return;
  const nx = tour.steps[tour.i + 1];
  if (tour.steps[tour.i].g === g) nextStep();
  else if (nx && nx.g === g) { tour.i += 1; nextStep(); }
}
// the top bar's button: take the whole tour of the app on screen, or end it
tourBtns.forEach(b => b.addEventListener('click', () => { const app = appIn(b.closest('.demo')); const was = !!tour && curApp === app; activate(app); if (was) endGuide(); else startGuide(TOURS[isBa(app) ? 'ba' : 'cr']); }));
// clicking the lit target does what it says; the tour follows when the screen changed or a sidebar step is next
demos.forEach(win => win.addEventListener('pointerdown', () => activate(appIn(win)), true));
demos.forEach(win => win.addEventListener('click', e => {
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
}, true));
function drawStep() {
  if (!tour) return;
  tour.asking = false; bubble.removeAttribute('role'); bubble.removeAttribute('aria-label');
  const st = tour.steps[tour.i];
  const app = (st.s || st.g).startsWith('c-') || st.g.startsWith('nav-c-') || st.g === 'home-find' || st.g.startsWith('lookup-') || st.g === 'network-chips' || st.g === 'due-list' ? cr : ba;
  if (app !== curApp) activate(app);
  if (st.prep) st.prep();
  if (st.s && visibleScreen() !== st.s) go(app, st.s);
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
    const s = tour.steps[j].s; if (s && !tour.steps[tour.i].s) go(appOf($(`[data-screen="${s}"]`)), s);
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
  const room = (tour && tour.steps[tour.i].room) || 0;   // leave space lit for a suggestion list that opens below
  const top = r.top - c.top - pad, left = r.left - c.left - pad, w = r.width + pad * 2, h = Math.min(r.height + pad * 2 + room, c.height - top - 8);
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
  // a click on the step's own target moves the tour on (above); anything else that changes the screen first asks
  // whether to keep the tour or explore on their own (Mark, Dec 24), and only then goes there
  if (tour && !bubble.contains(e.target) && !(tour.el && tour.el.contains(b))) {
    askLeave(() => { hidePrompt(); go(appOf(b), b.dataset.go); });
    return;
  }
  hidePrompt();
  go(appOf(b), b.dataset.go);
});
// The tour's bubble, in place, becomes the question. Nothing moves until they choose.
function askLeave(then) {
  if (!tour) { then(); return; }
  tour.asking = true;
  const app = current();
  bubble.innerHTML = `<p class="rx-step">Leave the tour?</p><p class="rx-text">That's outside this step. Keep going with the tour, or close it and explore on your own.</p><div class="rx-do"><button type="button" class="rx-end" data-b="leave">Explore on my own</button><button type="button" class="rx-btn ${isBa(app) ? 'rx-btn--ba' : 'rx-btn--cr'}" data-b="stay">Continue the tour</button></div>`;
  bubble.setAttribute('role', 'alertdialog');
  bubble.setAttribute('aria-label', 'Leave the tour?');
  $('[data-b="stay"]', bubble).onclick = keepTour;
  $('[data-b="leave"]', bubble).onclick = () => { endGuide(); then(); };
  bubble.hidden = false;
  if (tour.el) place(tour.el);
  $('[data-b="stay"]', bubble).focus({ preventScroll: true });
}
function keepTour() { if (!tour) return; tour.asking = false; bubble.removeAttribute('role'); bubble.removeAttribute('aria-label'); drawStep(); }
// full screen: the browser's own when it has one, else the window fills the page; the same button or Esc exits
const fullSyncs = [];
demos.forEach(win => {
  const btn = $('[data-full]', win); if (!btn) return;
  const isFull = () => document.fullscreenElement === win || win.classList.contains('is-max');
  const sync = () => {
    const on = isFull();
    btn.setAttribute('aria-pressed', on);
    $('span', btn).textContent = on ? 'Exit full screen' : 'Full screen';
    $('path', btn).setAttribute('d', on ? 'M6 2v4H2M14 6h-4V2M10 14v-4h4M2 10h4v4' : 'M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4');
    document.documentElement.classList.toggle('demo-maxed', !!$('.demo.is-max'));
    if (tour && win === demo) requestAnimationFrame(drawStep);
  };
  fullSyncs.push(sync);
  win.exitFull = () => { if (document.fullscreenElement === win) document.exitFullscreen(); win.classList.remove('is-max'); sync(); };
  btn.addEventListener('click', () => {
    if (isFull()) { win.exitFull(); return; }
    if (win.requestFullscreen) win.requestFullscreen().catch(() => { win.classList.add('is-max'); sync(); });
    else { win.classList.add('is-max'); sync(); }
  });
});
document.addEventListener('fullscreenchange', () => fullSyncs.forEach(f => f()));
document.addEventListener('keydown', e => { const m = $('.demo.is-max'); if (e.key === 'Escape' && m && pal.hidden && !tour) m.exitFull(); });
$$('[data-reset]').forEach(b => b.addEventListener('click', () => { const onCr = appIn(b.closest('.demo')) === cr; history.replaceState(null, '', location.pathname + (onCr ? '?app=cr#try-cred' : '#try')); location.reload(); }));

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
function ensurePractice() { if (combined()) { crs.scope = 'cg'; drawCrChrome(); crShow(visibleScreenOf(cr) || 'c-home'); } }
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
  // Real-world scenarios (Mark, Dec 24), built from the app's Vici Library topics. The names are made up: the demo
  // practice's providers and Sample- payers. Questions stay about the rule, never a client, as the app requires.
  { q: "Riverbend has a new client with Sample-BCBS. What should the benefits check confirm before the first 90837?", kw: 'new client benefits check verify verification confirm first visit before intake eligibility coverage',
    a: 'Check seven things before the first visit. The checklist below lists them, with space for each answer.', src: 'Running an Effective Benefits Verification',
    steps: ['Download the checklist and open it.', 'Call Sample-BCBS or check its portal, and fill in each line: active plan, in network, copay, deductible, coinsurance, visit limit, prior authorization, video visits.', "Write down the call's reference number.", "Save it with the client's file in your EHR, not in email."],
    template: { file: 'benefits-check-checklist.docx', label: 'benefits check checklist' } },
  { q: 'Jordan Lee, LCSW sees clients by video. What place of service and modifier does Sample-Cigna want?', kw: 'video telehealth virtual place service pos 02 10 modifier 95 home',
    a: "Use POS 10 when the client is at home and POS 02 when they're somewhere else. Many commercial payers also want modifier 95 on video visits, and it varies by payer, so check Sample-Cigna's telehealth policy and note the rule on the payer's profile.", src: 'Place of Service: POS 02 vs. POS 10' },
  { q: 'Sample-Aetna denied a 90837 with CO-197. What do we do?', kw: 'co-197 co197 197 prior authorization auth denied retro',
    a: 'CO-197 means Sample-Aetna had no prior authorization on file for this visit. A short letter usually fixes it.', src: 'CO-197: no prior authorization',
    steps: ['Look in the Sample-Aetna portal for an authorization number for these dates.', 'Download the letter and fill in the [brackets] on your computer. Keep the line that fits: you have the number, or you need a retro authorization.', 'Attach the authorization (or the retro request) and the denial, then send it through the portal or to the fax on the EOB.', 'Put a reminder on your calendar to check on it in 30 days.'],
    template: { file: 'appeal-co-197-prior-authorization.docx', label: 'CO-197 appeal letter' } },
  { q: "A claim for one of Dr. Ana Rivera's visits came back CO-29. Can we still get paid?", kw: 'co-29 co29 29 timely filing late limit deadline',
    a: "CO-29 means the payer says the claim came in after its filing limit. If you can show it was sent on time, it can usually still be paid.", src: 'CO-29: timely filing limit passed',
    steps: ['Find the clearinghouse report that shows the date the claim was first accepted.', 'Download the letter and fill in the [brackets] on your computer, with that date.', 'Attach the report and the denial, then send it through the payer portal or to the fax on the EOB.', "No proof it went in on time? The balance usually can't be billed to the client, so it gets written off."],
    template: { file: 'appeal-co-29-timely-filing.docx', label: 'CO-29 appeal letter' } },
  { q: "Jordan Lee's Sample-Cigna credentialing is still pending, and claims came back CO-109. Can we appeal?", kw: 'co-109 co109 109 out network credentialing pending effective date',
    a: 'Yes. Show Sample-Cigna the application went in before these visits, and ask for a retro effective date.', src: 'Out-of-Network / Credentialing Pending Appeal (CO-109)',
    steps: ['Find proof of the date the credentialing application went in (Vici Credentialing keeps it).', 'Download the letter and fill in the [brackets] on your computer.', 'Attach the proof and the denial, then send it through the portal or to the fax on the EOB.', 'Hold new Sample-Cigna claims for Jordan Lee until the effective date is confirmed.'],
    template: { file: 'appeal-co-109-credentialing-pending.docx', label: 'CO-109 appeal letter' } },
  { q: 'Sample-BCBS paid $0 and the EOB says PR-1. Is that a denial?', kw: 'pr-1 pr1 deductible paid zero $0 eob patient responsibility',
    a: "No. PR-1 means the allowed amount went to the client's deductible, so the client owes it. Bill the client that amount; the fee calculator shows how much of the next visit will go to the deductible too.", src: 'PR-1 Deductible Amount' },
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
  const exact = KB.find(item => item.q === q);
  if (exact) return exact;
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
// "What to do" steps, a blank template and an email copy to yourself (Mark, Dec 24). The template is blank: client
// details go in on the practice's own computer. "Email me a copy" opens the visitor's own mail app with the steps and
// the template link, so nothing goes through Vici and no client details are in it.
function howTo(item) {
  if (!item.steps) return '';
  const url = item.template ? new URL('templates/' + item.template.file, location.href).href : '';
  const body = `${item.a}\n\nWhat to do:\n${item.steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}${url ? `\n\nBlank template: ${url}` : ''}\n\nNo client details in this email: fill those in on your own computer.`;
  const mail = `mailto:?subject=${encodeURIComponent('Vici: ' + (item.template ? item.template.label : item.src))}&body=${encodeURIComponent(body)}`;
  return `<div class="ba-howto" hidden><p class="ba-howto__h">What to do</p><ol>${item.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`
    + `<div class="ba-howto__do">${item.template ? `<a class="rx-btn rx-btn--ba" href="templates/${esc(item.template.file)}" download>Download the ${esc(item.template.label)} (Word)</a>` : ''}`
    + `<a class="ba-howto__mail" href="${esc(mail)}">Email me a copy</a></div>`
    + `<p class="ba-howto__note">The template is blank. Fill in client details on your own computer, never in email.</p></div>`;
}
function ask(q) {
  q = q.trim(); if (!q) return;
  const chat = $('[data-chat]', ba), item = answer(q);
  clearInterval(typing);
  if (finishPrev) finishPrev();
  chat.insertAdjacentHTML('beforeend', `<p class="ba-q">${esc(q)}</p><div class="ba-a"><span class="ba-type"></span>${howTo(item)}${item.src ? `<span class="ba-src" hidden>Source: ${esc(item.src)}</span>` : ''}${item.send ? `<button type="button" class="rx-btn rx-btn--ba" hidden data-sendteam="${esc(item.send)}">Send to the Vici team</button>` : ''}</div>`);
  const box = chat.lastElementChild, t = $('.ba-type', box), extra = $$('.ba-src, [data-sendteam], .ba-howto', box);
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
// The app's own demo data (vici-credentialing app/seed.py): Northstar Credentialing (a credentialing company) runs
// Cedar Grove Counseling and Lakeside Therapy. "See it as" flips between Northstar's login and the practice's own.
const PRACTICES = {
  cg: { name: 'Cedar Grove Counseling', tier: ['Practice', 149, 'Up to 50 providers, unlimited users'], max: 50,
    payers: ['Aetna', 'Blue Cross NC', 'Cigna', 'Medicare'],
    plans: { 'Blue Cross NC': ['PPO', 'HMO (Blue Local)', 'Medicare Advantage'], Aetna: [], Cigna: [], Medicare: [] },
    locs: [['Raleigh – Downtown', 'Raleigh, NC'], ['Cary Office', 'Cary, NC'], ['Telehealth', '', 1]],
    // name, statuses in payers order, locations, license, expires, supervisor
    providers: [
      ['Tanya Brooks, PMHNP-BC', ['in', 'pend', '', 'in'], ['Cary Office', 'Telehealth'], 'Psychiatric NP · NC', 'Aug 3, 2027', ''],
      ['Sofia Garcia, LCSWA', ['', 'sup:Hale', '', 'ne'], ['Cary Office'], 'Clinical Social Worker Associate · NC', 'Dec 11, 2026', 'Rebecca Hale'],
      ['Rebecca Hale, LCSW', ['in', 'in', 'in', 'in'], ['Raleigh – Downtown', 'Cary Office'], 'Clinical Social Worker · NC', 'Jun 30, 2027', ''],
      ['Daniel Kim, PhD', ['in', 'in', '', ''], ['Raleigh – Downtown'], 'Psychologist · NC', 'Dec 31, 2027', ''],
      ['Erin Moore, LMFT', ['in', 'in', 'out', 'in'], ['Raleigh – Downtown', 'Telehealth'], 'Marriage and Family Therapist · NC', 'Apr 30, 2027', ''],
      ['Linh Nguyen, LCMHC', ['in', 'in', 'pend', 'ne'], ['Raleigh – Downtown'], 'Clinical Mental Health Counselor · NC', 'Feb 28, 2027', ''],
      ['Kwame Osei, LCMHC-S', ['in', 'in', 'in', 'in'], ['Cary Office', 'Telehealth'], 'Clinical Mental Health Counselor Supervisor · NC', 'Sep 30, 2027', ''],
      ['Arjun Patel, LCMHCA', ['sup:Osei', 'sup:Osei', 'ne', ''], ['Cary Office'], 'Clinical Mental Health Counselor Associate · NC', 'Mar 31, 2027', 'Kwame Osei'],
    ],
    team: [['Dana Whitfield', 'Owner', 'Active · two-step on'], ['Marcus Lee', 'Credentialer', 'Active · two-step on'], ['Priya Natarajan', 'Scheduler', 'Active · two-step on'], ['Sam Ortiz', 'Read-only', 'Active · two-step on']],
    owner: ['Dana Whitfield', 'Owner'],
    due: [
      { when: 'Dec 6', badge: ['over', '10 days overdue'], what: 'Payer directory · UnitedHealthcare', who: 'Kwame Osei, LCMHC-S', every: 90, next: 'Mar 16, 2027' },
      { when: 'Dec 11', badge: ['over', '5 days overdue'], what: 'License renewal', who: 'Sofia Garcia, LCSWA', every: 0 },
      { when: 'Dec 13', badge: ['over', '3 days overdue'], what: 'CAQH attestation', who: 'Rebecca Hale, LCSW', every: 120, next: 'Apr 15, 2027' },
      { when: 'Dec 21', badge: ['pend', 'in 5 days'], what: 'CAQH attestation', who: 'Arjun Patel, LCMHCA', every: 120, next: 'Apr 20, 2027' },
      { when: 'Dec 25', badge: ['pend', 'in 9 days'], what: 'Payer directory · UnitedHealthcare', who: 'Rebecca Hale, LCSW', every: 90, next: 'Mar 25, 2027' },
      { when: 'Dec 28', badge: ['pend', 'in 12 days'], what: 'CAQH attestation', who: 'Kwame Osei, LCMHC-S', every: 120, next: 'Apr 27, 2027' },
    ],
    // provider, payer, type, status, assigned, submitted, last contact, follow-up, follow-up chip, fee, reference
    projects: [
      ['Arjun Patel, LCMHCA', 'NC Medicaid', 'Add Provider to Existing Group Contract', 'Submitted to Payer', 'Marcus Lee', 'Nov 26', '', 'Dec 10', 'over', 75, 'NCT-88213'],
      ['Erin Moore, LMFT', 'Cigna', 'Add Provider to Existing Group Contract', 'Submitted to Payer', 'Marcus Lee', 'Sep 12', 'Oct 7', 'Dec 6', 'over', 0, 'CIG-4471'],
      ['Linh Nguyen, LCMHC', 'UnitedHealthcare', 'Add Provider to Existing Group Contract', 'Waiting on Provider Next Steps', 'Marcus Lee', 'Oct 2', 'Oct 15', 'Dec 14', 'over', 150, ''],
      ['Daniel Kim, PhD', 'Aetna', 'Recredentialing', 'Submitted to Payer', 'Marcus Lee', 'Dec 6', '', 'Jan 5', 'ok', 50, ''],
      ['Tanya Brooks, PMHNP-BC', 'Blue Cross NC', 'Add Provider to Existing Group Contract', 'Delayed', 'Marcus Lee', 'Oct 27', 'Nov 6', 'Jan 5', 'ok', 150, 'BCBS-55102'],
      ['Kwame Osei, LCMHC-S', 'Tricare East', 'Add Provider to Existing Group Contract', 'Completed', 'Marcus Lee', 'Jul 29', 'Nov 16', '', 'closed', 150, ''],
    ],
    fees: { 'Aetna · Master Level': { 90791: 140, 90834: 85, 90837: 118 }, 'Aetna · Psychologist': { 90791: 165, 90834: 95, 90837: 132 }, 'Blue Cross NC · Master Level': { 90791: 130, 90834: 80, 90837: 110 } },
  },
  lk: { name: 'Lakeside Therapy', tier: ['Group', 79, 'Up to 15 providers, 10 users'], max: 15,
    payers: ['Aetna', 'UnitedHealthcare', 'NC Medicaid'],
    plans: { Aetna: [], UnitedHealthcare: [], 'NC Medicaid': [] },
    locs: [['Lakeside Office', 'Durham, NC'], ['Telehealth', '', 1]],
    providers: [
      ['Nora Bennett, LCSW', ['in', 'pend', ''], ['Lakeside Office', 'Telehealth'], 'Clinical Social Worker · NC', 'Feb 24, 2027', ''],
      ['Owen Fitzgerald, LCMHC', ['in', '', 'in'], ['Lakeside Office'], 'Clinical Mental Health Counselor · NC', 'Dec 12, 2026', ''],
    ],
    team: [['Avery Stone', 'Owner', 'Active · two-step on']],
    owner: ['Avery Stone', 'Owner'],
    due: [
      { when: 'Dec 12', badge: ['over', '4 days overdue'], what: 'License renewal', who: 'Owen Fitzgerald, LCMHC', every: 0 },
      { when: 'Dec 17', badge: ['pend', 'tomorrow'], what: 'CAQH attestation', who: 'Owen Fitzgerald, LCMHC', every: 120, next: 'Apr 16, 2027' },
      { when: 'Jan 23', badge: ['pend', 'in 38 days'], what: 'CAQH attestation', who: 'Nora Bennett, LCSW', every: 120, next: 'May 23, 2027' },
    ],
    projects: [
      ['Nora Bennett, LCSW', 'UnitedHealthcare', 'Add Provider to Existing Group Contract', 'Submitted to Payer', 'Riley Park', 'Oct 12', 'Oct 13', 'Dec 12', 'over', 150, 'UHC-20931'],
    ],
    fees: { 'Aetna · Master Level': { 90791: 140, 90834: 85, 90837: 118 } },
  },
};
const COMPANY = { name: 'Northstar Credentialing', staff: [['Morgan Ellis', 'Company admin'], ['Riley Park', 'Company staff']] };
const crs = { as: 'company', scope: 'all' };
const combined = () => crs.as === 'company' && crs.scope === 'all';
const pk = () => (crs.scope === 'all' ? 'cg' : crs.scope);
const P = () => PRACTICES[pk()];
const PER_PRACTICE = ['c-lookup', 'c-providers', 'c-network', 'c-fees', 'c-payers', 'c-locations', 'c-team', 'c-plan'];
const LABEL = { in: 'In network', pend: 'Pending', out: 'Out of network', ne: 'Not eligible', sup: 'Supervisory' };
const stHtml = s => {
  if (!s) return '<span class="cr-dim">—</span>';
  const [k, who] = s.split(':');
  return `<span class="cr-st cr-st--${k}">${LABEL[k]}${who ? ' · ' + who : ''}</span>`;
};
const overdueOf = p => p.due.filter(d => d.badge[0] === 'over' && !d.done).length;
const soonOf = p => p.due.filter(d => d.badge[0] === 'pend' && !d.done && parseInt(d.badge[1].replace(/\D/g, '') || '1') <= 30).length;
const followOf = p => p.projects.filter(x => x[8] === 'over').length;
const pendOf = p => p.providers.reduce((n, pr) => n + pr[1].filter(s => s === 'pend').length, 0);
const crScreen = n => $(`[data-screen="${n}"]`, cr);
const crPill = t => `<span class="cr-pill">${esc(t)}</span>`;

function drawCrChrome() {
  const co = crs.as === 'company';
  $('[data-cr-brand]', cr).textContent = co ? COMPANY.name : P().name;
  $('.cr-scope', cr).hidden = !co;
  $('[data-scope]', cr).innerHTML = `<option value="all">All practices (${Object.keys(PRACTICES).length})</option>` +
    Object.entries(PRACTICES).map(([k, p]) => `<option value="${k}">${esc(p.name)}</option>`).join('');
  $('[data-scope]', cr).value = crs.scope;
  $$('[data-co]', cr).forEach(n => { n.hidden = !co; });
  $$('[data-one]', cr).forEach(n => { n.hidden = combined(); });
  $('[data-acct-label]', cr).textContent = combined() ? 'Account' : 'Practice';
  $$('[data-as]', cr).forEach(b => b.setAttribute('aria-pressed', b.dataset.as === crs.as));
  const who = co ? [crs.scope === 'all' ? 'Morgan Ellis' : 'Morgan Ellis', 'Company admin'] : P().owner;
  $('[data-cr-user]', cr).textContent = who[0]; $('[data-cr-role]', cr).textContent = who[1];
  const note = $('[data-asnote]', cr);
  note.hidden = co;
  note.innerHTML = co ? '' : `<b>You're seeing ${esc(P().name)}'s own login.</b> Their team sees only their practice: the same providers, renewals and statuses you keep up to date, without the practice switcher or your other clients.`;
}
function setScope(v) { crs.scope = v; drawCrChrome(); const cur = visibleScreenOf(cr) || 'c-home'; crShow(cur); tourEvent('c-scope'); }
function setAs(v) {
  crs.as = v;
  if (v === 'practice' && crs.scope === 'all') crs.scope = 'cg';
  drawCrChrome(); crShow(visibleScreenOf(cr) && !['c-practices', 'c-company'].includes(visibleScreenOf(cr)) ? visibleScreenOf(cr) : 'c-home');
  if (v === 'practice') tourEvent('c-viewas');
}
$('[data-scope]', cr).addEventListener('change', e => setScope(e.target.value));
$$('[data-as]', cr).forEach(b => b.addEventListener('click', () => setAs(b.dataset.as)));

// every screen draws from the data above, for the practice being viewed (or all of them)
let pickNext = null;
function crShow(name) {
  if (combined() && PER_PRACTICE.includes(name)) { pickNext = name; name = 'c-practices'; } else if (name !== 'c-practices') pickNext = null;
  const draw = CR_DRAW[name]; if (draw) draw(crScreen(name));
  show(cr, name);
  if (pickNext && name === 'c-practices') $$('.cr-nav', cr).forEach(n => { if (n.dataset.go === pickNext) n.setAttribute('aria-current', 'page'); else n.removeAttribute('aria-current'); });
}
const CR_DRAW = {
  'c-home'(el) {
    if (combined()) {
      const ps = Object.entries(PRACTICES);
      const tot = f => ps.reduce((n, [, p]) => n + f(p), 0);
      const items = ps.flatMap(([k, p]) => p.due.filter(d => !d.done).map(d => ({ ...d, pn: p.name }))).slice(0, 6);
      el.innerHTML = `<p class="cr-hello">Hello, Morgan</p><p class="cr-serif cr-h1">${COMPANY.name} · all practices</p>
        <div class="cr-stats"><div><b>${ps.length}</b><span>practices · ${tot(p => p.providers.length)} providers</span></div><div><b class="is-attn">${tot(overdueOf)}</b><span>overdue</span></div><div><b class="is-attn">${tot(soonOf)}</b><span>due in 30 days</span></div><div><b class="is-attn">${tot(followOf)}</b><span>follow-ups this week</span></div></div>
        <div class="cr-card cr-flush" style="margin-top:12px" data-guide="c-company-table"><table class="cr-table cr-table--plain"><thead><tr><th>Practice</th><th>Overdue</th><th>Due in 30 days</th><th>Follow-ups</th><th>Pending</th><th></th></tr></thead><tbody>
        ${ps.map(([k, p]) => `<tr><td><span class="cr-prov">${esc(p.name)}</span></td><td>${overdueOf(p) ? `<span class="cr-st cr-st--over">${overdueOf(p)}</span>` : 0}</td><td>${soonOf(p)}</td><td>${followOf(p)}</td><td>${pendOf(p)}</td><td><button type="button" class="cr-btn cr-btn--quiet" data-open-p="${k}">Open</button></td></tr>`).join('')}</tbody></table></div>
        <div class="cr-two"><div class="cr-card"><p class="cr-h2">Coming up (next 30 days)</p><ul class="cr-list">${items.map(d => `<li><span><span class="cr-link">${esc(d.who)}</span> ${crPill(d.pn)}<small>${esc(d.what)} · ${d.when}</small></span><span class="cr-st cr-st--${d.badge[0]}">${d.badge[1]}</span></li>`).join('')}</ul></div>
        <div class="cr-card"><p class="cr-h2">Follow-ups due this week</p><ul class="cr-list">${ps.flatMap(([, p]) => p.projects.filter(x => x[8] === 'over').map(x => `<li><span><span class="cr-link">${esc(x[0])}</span> ${crPill(p.name)}<small>${esc(x[1])} · ${esc(x[3])}</small></span><span class="cr-st cr-st--over">Follow up</span></li>`)).join('')}</ul></div></div>`;
      $$('[data-open-p]', el).forEach(b => b.onclick = () => { $('[data-scope]', cr).value = b.dataset.openP; setScope(b.dataset.openP); });
      return;
    }
    const p = P(), first = crs.as === 'company' ? 'Morgan' : p.owner[0].split(' ')[0];
    el.innerHTML = `<p class="cr-hello">Hello, ${first}</p><p class="cr-serif cr-h1">${esc(p.name)}</p>
      <div class="cr-card" data-guide="home-find"><p style="font-weight:600;margin-bottom:10px">Client has insurance… who can see them?</p>
        <div class="cr-find" style="grid-template-columns:minmax(0,1fr) auto"><span class="sg"><input aria-label="Client's insurance" data-home-q placeholder="Type the client's insurance, e.g. Aetna or PPO" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false"></span><button class="cr-btn" data-home-find>Find providers</button></div></div>
      <div class="cr-stats"><div><b>${p.providers.length}</b><span>active providers</span></div><div><b class="is-attn" data-overdue>${overdueOf(p)}</b><span>overdue</span></div><div><b class="is-attn">${soonOf(p)}</b><span>due in 30 days</span></div><div><b class="is-attn">${followOf(p)}</b><span>follow-ups this week</span></div></div>
      <div class="cr-two"><div class="cr-card"><p class="cr-h2">Coming up (next 30 days)</p><ul class="cr-list">${p.due.filter(d => !d.done).slice(0, 5).map(d => `<li><span><span class="cr-link">${esc(d.who)}</span><small>${esc(d.what)} · ${d.when}</small></span><span class="cr-st cr-st--${d.badge[0]}">${d.badge[1]}</span></li>`).join('')}</ul></div>
      <div class="cr-card"><p class="cr-h2">Pending applications</p><ul class="cr-list">${p.providers.flatMap(pr => pr[1].map((s, i) => s === 'pend' ? `<li><span><span class="cr-link">${esc(pr[0])}</span><small>${esc(p.payers[i])}</small></span><span class="cr-st cr-st--pend">Pending</span></li>` : '')).join('') || '<li><span class="cr-dim">Nothing pending.</span></li>'}</ul></div></div>`;
    const q = $('[data-home-q]', el);
    suggest(q, payerChoices(), homeFind);
    $('[data-home-find]', el).onclick = homeFind;
  },
  'c-lookup'() {
    const p = P();
    $('[data-loc]', cr).innerHTML = '<option>Any location</option>' + p.locs.map(l => `<option>${esc(l[0])}</option>`).join('');
    if (!p.payers.some(x => x.toLowerCase().includes($('[data-q]', cr).value.trim().toLowerCase()))) $('[data-q]', cr).value = p.payers[0];
    lookup();
  },
  'c-due'(el) {
    const list = combined() ? Object.entries(PRACTICES).flatMap(([k, p]) => p.due.map((d, i) => ({ d, k, i, pn: p.name }))) : P().due.map((d, i) => ({ d, k: pk(), i }));
    el.innerHTML = `<p class="cr-serif cr-h1">Renewals and attestations</p><div class="cr-card" data-guide="due-list"><ul class="cr-due">${list.map(({ d, k, i, pn }) => `<li class="${d.done ? 'is-done' : ''}"><span>${d.when}<small><span class="cr-st cr-st--${d.badge[0]}">${d.badge[1]}</span></small></span><span>${esc(d.what)}${pn ? ' ' + crPill(pn) : ''}<small>${esc(d.who)}${d.every ? ' · every ' + d.every + ' days' : ' · one-off'}</small></span>${d.done ? `<span class="cr-ok">${d.every ? 'Done · next ' + d.next : 'Done'}</span>` : `<button class="cr-btn cr-btn--quiet" data-done="${k}:${i}">Done</button>`}</li>`).join('')}</ul></div>`;
    $$('[data-done]', el).forEach(b => b.addEventListener('click', () => { const [k, i] = b.dataset.done.split(':'); PRACTICES[k].due[+i].done = true; CR_DRAW['c-due'](el); place2(); }));
  },
  'c-practices'(el) {
    const ps = Object.entries(PRACTICES);
    el.innerHTML = `<div class="cr-head"><p class="cr-serif cr-h1">${COMPANY.name}: practices</p><button type="button" class="cr-btn cr-btn--quiet" data-go-company>Add a client practice</button></div>
      ${pickNext ? '<p class="cr-alert">That page works on one practice at a time. Pick which one:</p>' : ''}
      <div class="cr-card cr-flush"><table class="cr-table cr-table--plain"><thead><tr><th>Practice</th><th>Providers</th><th>Overdue</th><th>Due in 30 days</th><th>Follow-ups this week</th><th>Pending applications</th><th></th></tr></thead><tbody>
      ${ps.map(([k, p]) => `<tr><td><b>${esc(p.name)}</b></td><td>${p.providers.length}</td><td>${overdueOf(p) ? `<span class="cr-st cr-st--over">${overdueOf(p)}</span>` : 0}</td><td>${soonOf(p)}</td><td>${followOf(p)}</td><td>${pendOf(p)}</td><td><button type="button" class="cr-btn cr-btn--quiet" data-open-p="${k}">Open</button></td></tr>`).join('')}</tbody></table></div>
      <p class="cr-muted">Opening a practice switches the view to it. Switch back to “All practices” at the top any time.</p>`;
    const next = pickNext;
    $$('[data-open-p]', el).forEach(b => b.onclick = () => { crs.scope = b.dataset.openP; drawCrChrome(); crShow(next || 'c-home'); tourEvent('c-scope'); });
    $('[data-go-company]', el).onclick = () => crShow('c-company');
  },
  'c-providers'(el) {
    const p = P();
    el.innerHTML = `<div class="cr-head"><p class="cr-serif cr-h1">Providers</p><span><button type="button" class="cr-btn cr-btn--quiet" data-cr-toast="Import a spreadsheet: match your columns once and every provider comes in. Try it in the real app.">Import spreadsheet</button> <button type="button" class="cr-btn" data-cr-toast="Adding a provider opens their form: license, NPI, locations and supervisor.">Add provider</button></span></div>
      <div class="cr-card cr-flush" data-guide="c-providers-table"><table class="cr-table cr-table--plain"><thead><tr><th>Name</th><th>License</th><th>Expires</th><th>Supervisor</th><th>Locations</th></tr></thead><tbody>
      ${p.providers.map(pr => `<tr><td><span class="cr-prov">${esc(pr[0])}</span>${/A$|A,|LCSWA|LCMHCA/.test(pr[0]) ? ' ' + crPill('Associate') : ''}</td><td>${esc(pr[3])}</td><td class="${/Dec .*2026/.test(pr[4]) ? 'cr-warn' : ''}">${esc(pr[4])}</td><td>${esc(pr[5])}</td><td>${esc(pr[2].join(', '))}</td></tr>`).join('')}</tbody></table></div>`;
  },
  'c-network'(el) {
    el.innerHTML = `<p class="cr-serif cr-h1">Network status</p>
      <div class="cr-chips" data-chips data-guide="network-chips">${[['all', 'All', ''], ['in', 'In network', 'in'], ['sup', 'Supervisory billing', 'sup'], ['pend', 'Pending', 'pend'], ['out', 'Out of network', 'out']].map(([f, l, c]) => `<button type="button" class="cr-chip ${c ? 'cr-st cr-st--' + c : ''}" aria-pressed="${f === 'all'}" data-f="${f}">${l}</button>`).join('')}</div>
      <div style="overflow-x:auto" class="rx-frame"><table class="cr-table" data-grid></table></div><p class="cr-muted">— means no status recorded. Open a provider to change their statuses.</p>`;
    $$('[data-chips] button', el).forEach(b => b.addEventListener('click', () => setChip(b.dataset.f)));
    drawGrid();
  },
  'c-projects'(el) {
    const rows = combined() ? Object.values(PRACTICES).flatMap(p => p.projects.map(x => [x, p.name])) : P().projects.map(x => [x, null]);
    const tab = el.dataset.tab || 'open';
    const show = rows.filter(([x]) => tab === 'all' || (tab === 'open' ? x[8] !== 'closed' : tab === 'due' ? x[8] === 'over' : x[8] === 'closed'));
    const fees = show.reduce((n, [x]) => n + x[9], 0);
    el.innerHTML = `<div class="cr-head"><p class="cr-serif cr-h1">Credentialing projects</p><nav class="cr-tabs" aria-label="Which projects">${[['open', 'Open'], ['due', 'Follow-up due'], ['closed', 'Closed'], ['all', 'All']].map(([k, l]) => `<button type="button" data-tab="${k}" aria-current="${k === tab}">${l}</button>`).join('')}</nav><button type="button" class="cr-btn" data-newproj>New project</button></div>
      <div class="cr-card cr-flush" style="overflow-x:auto" data-guide="c-projects-table"><table class="cr-table cr-table--plain"><thead><tr><th>Follow-up</th>${combined() ? '<th>Practice</th>' : ''}<th>Provider</th><th>Insurance</th><th>Type of request</th><th>Status</th><th>Assigned</th><th>Fee</th></tr></thead><tbody>
      ${show.map(([x, pn]) => `<tr><td>${x[8] === 'closed' ? '<span class="cr-muted">closed ' + esc(x[6]) + '</span>' : `${esc(x[7])}<br><span class="cr-st cr-st--${x[8] === 'over' ? 'over' : 'in'}">${x[8] === 'over' ? 'Follow up now' : 'On track'}</span>`}</td>${pn ? `<td>${esc(pn)}</td>` : ''}<td><span class="cr-prov">${esc(x[0])}</span></td><td>${esc(x[1])}${x[10] ? ` <small class="cr-muted">#${esc(x[10])}</small>` : ''}</td><td class="cr-wrap">${esc(x[2])}</td><td><span class="cr-st cr-st--${x[3] === 'Completed' ? 'in' : x[3] === 'Delayed' || x[3].startsWith('Waiting') ? 'over' : 'pend'}">${esc(x[3])}</span></td><td>${esc(x[4])}</td><td>${x[9] ? '$' + x[9].toFixed(2) : '—'}</td></tr>`).join('') || `<tr><td colspan="8" class="cr-muted">Nothing here.</td></tr>`}</tbody>
      ${fees ? `<tfoot><tr><td colspan="${combined() ? 7 : 6}" style="text-align:right" class="cr-muted">Fees on this list</td><td><b>$${fees.toFixed(2)}</b></td></tr></tfoot>` : ''}</table></div>
      <div class="cr-card" data-newform hidden style="margin-top:12px"><p class="cr-h2">New project</p><div class="cr-find cr-find--3">
        <label>Provider<select data-np-prov>${(combined() ? PRACTICES.cg : P()).providers.map(pr => `<option>${esc(pr[0])}</option>`).join('')}</select></label>
        <label>Insurance<select data-np-pay>${(combined() ? PRACTICES.cg : P()).payers.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>
        <label>Type of request<select data-np-kind><option>Add Provider to Existing Group Contract</option><option>New Group Contract</option><option>Recredentialing</option><option>CAQH Build</option><option>Rate Increase</option></select></label>
        <button type="button" class="cr-btn" data-np-save>Create project</button></div></div>
      ${combined() ? '' : `<p class="cr-muted">Follow-ups default to 60 days after the last contact.</p>`}`;
    $$('[data-tab]', el).forEach(b => b.onclick = () => { el.dataset.tab = b.dataset.tab; CR_DRAW['c-projects'](el); place2(); });
    $('[data-newproj]', el).onclick = () => { $('[data-newform]', el).hidden = false; };
    $('[data-np-save]', el).onclick = () => {
      const tgt = combined() ? PRACTICES.cg : P();
      tgt.projects.unshift([$('[data-np-prov]', el).value, $('[data-np-pay]', el).value, $('[data-np-kind]', el).value, 'Not Started', crs.as === 'company' ? 'Morgan Ellis' : tgt.owner[0], 'Dec 16', '', 'Feb 14', 'ok', 0, '']);
      el.dataset.tab = 'open'; CR_DRAW['c-projects'](el);
    };
  },
  'c-fees'(el) {
    const p = P(), keys = Object.keys(p.fees);
    el.innerHTML = `<p class="cr-serif cr-h1">Fee calculator</p><p class="cr-muted" style="margin:-6px 0 12px">What the client will likely owe, from your fee schedule and what the benefits check found. Sample rates.</p>
      <div class="cr-card" data-guide="c-fee-calc"><div class="cr-find cr-find--3" data-cfee>
        <label>Payer and provider type<select name="sched">${keys.map(k => `<option>${esc(k)}</option>`).join('')}</select></label>
        <label>Code<select name="cpt"><option value="90837">90837, 60 min therapy</option><option value="90834">90834, 45 min therapy</option><option value="90791">90791, intake</option></select></label>
        <label>Copay<input name="copay" value="25" inputmode="decimal"></label>
        <label>Deductible remaining<input name="ded" value="40" inputmode="decimal"></label>
        <label>Coinsurance (%)<input name="coins" value="20" inputmode="decimal"></label></div>
        <div class="cr-owes"><span>Client owes for this visit<small data-cfee-how></small></span><b data-cfee-owes></b></div></div>
      <div class="cr-card" style="margin-top:12px"><p class="cr-h2">Fee schedule</p><table class="cr-table cr-table--plain"><thead><tr><th>Payer · provider type</th><th>90791</th><th>90834</th><th>90837</th></tr></thead><tbody>${keys.map(k => `<tr><td>${esc(k)}</td><td>$${p.fees[k][90791]}</td><td>$${p.fees[k][90834]}</td><td>$${p.fees[k][90837]}</td></tr>`).join('')}</tbody></table></div>`;
    const f = $('[data-cfee]', el);
    const run = () => {
      const v = n => Math.max(0, parseFloat(String(f.querySelector(`[name="${n}"]`).value).replace(/[$,%]/g, '')) || 0);
      const allowed = p.fees[f.querySelector('[name="sched"]').value][f.querySelector('[name="cpt"]').value];
      const r = owes({ allowed, type: 'mix', copay: v('copay'), ded: v('ded'), coins: Math.min(100, v('coins')) });
      $('[data-cfee-owes]', el).textContent = money(r.total);
      $('[data-cfee-how]', el).textContent = `${money(allowed)} allowed · ${r.how}`;
    };
    $$('select, input', f).forEach(x => x.addEventListener('input', run)); run();
  },
  'c-payers'(el) {
    const p = P();
    el.innerHTML = `<p class="cr-serif cr-h1">Payers and plans</p><p class="cr-muted" style="margin:-6px 0 12px">Break a payer into plans (PPO, HMO, a named product) as finely as you need. A status set on a plan overrides the payer-level status.</p>
      <div class="cr-card"><div class="cr-find" style="grid-template-columns:minmax(0,1fr) auto"><label class="sg">New payer <input data-newpayer placeholder="e.g. Blue Cross NC" autocomplete="off"></label><button class="cr-btn" data-addpayer>Add payer</button></div></div>
      <div class="cr-grid2">${p.payers.map(py => `<div class="cr-card"><p class="cr-h2">${esc(py)}</p>${(p.plans[py] || []).length ? `<p>${p.plans[py].map(crPill).join(' ')}</p>` : '<p class="cr-muted">No plans; statuses apply to the whole payer.</p>'}</div>`).join('')}</div>`;
    $('[data-addpayer]', el).onclick = () => { const v = $('[data-newpayer]', el).value.trim(); if (v && !p.payers.includes(v)) { p.payers.push(v); p.plans[v] = []; p.providers.forEach(pr => pr[1].push('')); CR_DRAW['c-payers'](el); } };
  },
  'c-locations'(el) {
    const p = P();
    el.innerHTML = `<p class="cr-serif cr-h1">Locations</p><p class="cr-muted" style="margin:-6px 0 12px">Your offices and telehealth. Assign providers here or on each provider's page.</p>
      <div class="cr-grid2">${p.locs.map(([n, town, tele]) => `<div class="cr-card"><p class="cr-h2">${esc(n)} ${tele ? '<span class="cr-st cr-st--in">Telehealth</span>' : `<small class="cr-muted">${esc(town)}</small>`}</p><p class="cr-chipsline">${p.providers.filter(pr => pr[2].includes(n)).map(pr => crPill(pr[0])).join(' ') || '<span class="cr-muted">No providers here yet.</span>'}</p></div>`).join('')}</div>`;
  },
  'c-team'(el) {
    const p = P();
    el.innerHTML = `<div class="cr-head"><p class="cr-serif cr-h1">Team</p></div>
      <div class="cr-card cr-flush" data-guide="c-team-table"><table class="cr-table cr-table--plain"><thead><tr><th>Name</th><th>Role</th><th>Sign-in</th></tr></thead><tbody>${p.team.map(t => `<tr><td>${esc(t[0])}${crs.as === 'practice' && t[0] === p.owner[0] ? ' ' + crPill('You') : ''}</td><td>${esc(t[1])}</td><td>${esc(t[2])}</td></tr>`).join('')}</tbody></table></div>
      <div class="cr-card" style="margin-top:12px"><div class="cr-find cr-find--3"><label>Name <input data-inv-name autocomplete="off"></label><label>Role<select data-inv-role><option>Scheduler</option><option>Credentialer</option><option>Read-only</option><option>Owner</option></select></label><button class="cr-btn" data-invite>Send invite</button></div></div>
      <p class="cr-muted">${p.team.length} of ${p.tier[0] === 'Group' ? 10 : 'unlimited'} users on the ${p.tier[0]} plan. Invite links work once and expire in 72 hours. Everyone sets up two-step sign-in.</p>`;
    $('[data-invite]', el).onclick = () => { const n = $('[data-inv-name]', el).value.trim(); if (n) { p.team.push([n, $('[data-inv-role]', el).value, 'Invite sent']); CR_DRAW['c-team'](el); } };
  },
  'c-plan'(el) {
    const p = P();
    el.innerHTML = `<p class="cr-serif cr-h1">Plan</p><div class="cr-card"><p class="cr-h2">${p.tier[0]} · $${p.tier[1]} a month</p><p class="cr-muted">${p.tier[2]}. You're using ${p.providers.length} of ${p.max} providers.</p>
      ${crs.as === 'company' ? `<p class="cr-muted" style="margin-top:8px">Billed to ${COMPANY.name} as part of its Credentialing company plan.</p>` : ''}</div>
      <p class="cr-muted">Payments are handled by Stripe. Card numbers never reach Vici.</p>`;
  },
  'c-settings'(el) {
    el.innerHTML = `<p class="cr-serif cr-h1">Settings</p><div class="cr-card"><div class="cr-find cr-find--3">
      ${combined() || crs.as === 'company' ? `<label>View that opens when you sign in<select><option>All practices</option>${Object.values(PRACTICES).map(p => `<option>${esc(p.name)}</option>`).join('')}</select></label>` : ''}
      <label>Follow up after (days since last contact)<input value="60" inputmode="numeric"></label>
      <label>Reminder emails<select><option>Weekly summary</option><option>Daily</option><option>Off</option></select></label></div></div>`;
  },
  'c-company'(el) {
    const ps = Object.values(PRACTICES), provs = ps.reduce((n, p) => n + p.providers.length, 0);
    el.innerHTML = `<p class="cr-serif cr-h1">${COMPANY.name}</p>
      <div class="cr-two"><div class="cr-card"><p class="cr-h2">Client practices (${ps.length})</p><ul class="cr-list">${ps.map(p => `<li><span>${esc(p.name)}<small>${p.providers.length} providers · ${p.tier[0]} plan</small></span></li>`).join('')}</ul>
        <div class="cr-find" style="grid-template-columns:minmax(0,1fr) auto;margin-top:10px"><label>Add a client practice <input data-newprac placeholder="Practice name" autocomplete="off"></label><button class="cr-btn" data-addprac>Add</button></div>
        <p class="cr-muted">Each practice's data stays separate. Your staff can work in any of these; the practice's own team sees only their practice.</p></div>
      <div class="cr-card"><p class="cr-h2">Company staff</p><ul class="cr-list">${COMPANY.staff.map(s => `<li><span>${esc(s[0])}<small>${esc(s[1])}</small></span></li>`).join('')}</ul>
        <p class="cr-h2" style="margin-top:14px">Plan</p><p class="cr-muted">Credentialing company, $299 a month, unlimited providers. You have ${provs}.</p></div></div>`;
    $('[data-addprac]', el).onclick = () => {
      const n = $('[data-newprac]', el).value.trim(); if (!n) return;
      const k = 'p' + Object.keys(PRACTICES).length;
      PRACTICES[k] = { name: n, tier: ['Group', 79, 'Up to 15 providers, 10 users'], max: 15, payers: ['Aetna'], plans: { Aetna: [] }, locs: [['Telehealth', '', 1]], providers: [], team: [], owner: ['New owner', 'Owner'], due: [], projects: [], fees: { 'Aetna · Master Level': { 90791: 140, 90834: 85, 90837: 118 } } };
      drawCrChrome(); CR_DRAW['c-company'](el);
    };
  },
};
function place2() { if (tour && tour.el) { const g = tour.steps[tour.i].g; const el = $(`[data-guide="${g}"]`, current()); if (el) { tour.el = el; place(el); } } }
$('.cr-main', cr).addEventListener('click', e => { const b = e.target.closest('[data-cr-toast]'); if (b) crToast(b.dataset.crToast); });
function crToast(msg) {
  let t = $('[data-crtoast]', cr);
  if (!t) { t = document.createElement('div'); t.className = 'ba-toast cr-toast'; t.dataset.crtoast = ''; t.setAttribute('role', 'status'); $('.cr-main', cr).append(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(crToast.t); crToast.t = setTimeout(() => { t.hidden = true; }, 3600);
}

function payerChoices() { const p = P(); return p.payers.flatMap(py => [py, ...(p.plans[py] || []).map(pl => `${py} ${pl}`)]); }
function drawGrid(filter = 'all') {
  const p = P(), grid = $('[data-grid]', cr); if (!grid) return;
  const head = `<thead><tr><th>Provider</th>${p.payers.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead>`;
  const body = p.providers.map(([name, sts]) => {
    const hit = filter === 'all' || sts.some(s => s.split(':')[0] === filter);
    return `<tr class="${hit ? '' : 'is-dim'}"><td><span class="cr-prov">${esc(name)}</span></td>${p.payers.map((_, i) => `<td>${stHtml(sts[i] || '')}</td>`).join('')}</tr>`;
  }).join('');
  grid.innerHTML = head + '<tbody>' + body + '</tbody>';
}
function setChip(f) {
  $$('[data-chips] button', cr).forEach(x => x.setAttribute('aria-pressed', x.dataset.f === f));
  drawGrid(f);
}
function lookup() {
  const p = P();
  const q = $('[data-q]', cr).value.trim().toLowerCase();
  const loc = $('[data-loc]', cr).value || 'Any location';
  const pi = p.payers.findIndex(x => q.length > 1 && (q.includes(x.toLowerCase()) || x.toLowerCase().includes(q)));
  const out = $('[data-results]', cr);
  if (pi < 0) { out.innerHTML = `<li><span>No payer matches “${esc(q)}”. Try ${p.payers.map(esc).join(', ')}.</span></li>`; return; }
  const order = ['in', 'sup', 'pend'];
  const rows = p.providers.filter(x => loc === 'Any location' || x[2].includes(loc)).map(([name, sts, where]) => ({ name, s: sts[pi] || '', where: where.join(', ') }))
    .filter(r => r.s && r.s !== 'ne' && r.s !== 'out')
    .sort((a, b) => order.indexOf(a.s.split(':')[0]) - order.indexOf(b.s.split(':')[0]));
  out.innerHTML = rows.length ? rows.map(r => {
    const [k, who] = r.s.split(':');
    const note = k === 'sup' ? `<small>Bills under ${who}'s NPI · ${esc(r.where)}</small>` : k === 'pend' ? `<small>Not bookable yet · ${esc(r.where)}</small>` : `<small>${esc(r.where)}</small>`;
    return `<li><span class="cr-prov">${esc(r.name)}</span>${stHtml(r.s)}${note}</li>`;
  }).join('') : `<li><span>Nobody at ${esc(loc)} takes ${esc(p.payers[pi])} yet.</span></li>`;
}
$('[data-find]', cr).addEventListener('click', lookup);
$('[data-loc]', cr).addEventListener('change', lookup);
function homeFind() {
  const q = $('[data-home-q]', cr)?.value.trim();
  if (q) $('[data-q]', cr).value = q;
  crShow('c-lookup');
  tourEvent('home-find');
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
    const opts = typeof options === 'function' ? options() : options;
    items = q ? opts.filter(o => o.toLowerCase().includes(q) && o.toLowerCase() !== q) : opts.slice();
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
suggest($('[data-q]', cr), payerChoices, lookup);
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
    ...$$('.cr-nav', cr).filter(n => !n.hidden).map(n => ({ label: n.textContent.trim(), kind: 'Page', run: () => crShow(n.dataset.go) })),
    ...(crs.as === 'company' ? [['all', 'All practices'], ...Object.entries(PRACTICES).map(([k, p]) => [k, p.name])].map(([k, l]) => ({ label: 'Switch to ' + l, kind: 'Practice', run: () => setScope(k) })) : []),
    ...P().payers.map(p => ({ label: 'Who takes ' + p + '?', kind: 'Payer', run: () => { if (combined()) { crs.scope = 'cg'; drawCrChrome(); } $('[data-q]', cr).value = p; crShow('c-lookup'); } })),
    ...Object.entries(PRACTICES).filter(([k]) => crs.as === 'company' || k === pk()).flatMap(([k, p]) => p.providers.map(([n]) => ({ label: n, kw: p.name, kind: crs.as === 'company' ? 'Provider · ' + p.name : 'Provider', run: () => { crs.scope = k; drawCrChrome(); crShow('c-providers'); } }))),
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
  if (current() === cr && crLocked()) { showGate(); return; }
  endGuide(); hidePrompt();
  demo.append(pal);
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
demos.forEach(win => { win.addEventListener('pointerenter', () => { pointerIn = win; }); win.addEventListener('pointerleave', () => { if (pointerIn === win) pointerIn = false; }); });
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && (pointerIn || demos.some(d => d.contains(document.activeElement)))) { e.preventDefault(); activate(appIn(pointerIn || demos.find(d => d.contains(document.activeElement)))); openPalette(); }
  else if (e.key === 'Escape') { if (!pal.hidden) closePalette(); else if (tour && tour.asking) keepTour(); else if (tour) endGuide(); }
});

/* ======================= the Credentialing demo agreement (client's call, Dec 16) ======================= */
// Billing Assistant is open to everyone. Credentialing opens after the visitor gives their details and accepts the
// Demo Terms (terms.html#demo-terms) and the email terms. The record is sent to AGREE_ENDPOINT once Vici has one
// (set data-agree-endpoint on the demo window); until then it is only remembered in this browser. See README.
const AGREE_KEY = 'vici-cr-demo-agree';
const TERMS_VERSION = 'Demo Terms and email notice, draft of 2026-12-16';
let crAgreed = false;
try { crAgreed = !!localStorage.getItem(AGREE_KEY); } catch (e) { /* private window: ask each visit */ }
const gate = document.createElement('div');
gate.className = 'cr-gate';
gate.setAttribute('role', 'region');
gate.setAttribute('aria-labelledby', 'gate-h');
gate.innerHTML = `<form class="cr-gate__card" novalidate>
  <p class="cr-gate__kicker">Vici Credentialing demo</p>
  <h3 class="cr-serif" id="gate-h">Before you explore: a quick agreement</h3>
  <div class="cr-gate__why"><b>Why we ask.</b> AI tools and automated scrapers now copy software demos, screens and ideas in minutes. Asking each visitor who they are and to agree not to copy it lets us keep this demo open to real practices and credentialing companies while protecting the work behind it. Billing Assistant needs no sign-up.</div>
  <div class="cr-gate__grid">
    <label><span>Full name <i>(required)</i></span><input name="name" autocomplete="name" maxlength="120" required></label>
    <label><span>Work email <i>(required)</i></span><input name="email" type="email" autocomplete="email" maxlength="254" required></label>
    <label><span>Practice or company name <i>(required)</i></span><input name="org" autocomplete="organization" maxlength="160" required></label>
    <label><span>I'm exploring for <i>(required)</i></span><select name="kind" required><option value="">Choose one…</option><option>My practice</option><option>My credentialing company</option></select></label>
  </div>
  <div class="cr-gate__terms" tabindex="0" aria-label="Demo terms summary">
    <p><b>Demo Terms, in short.</b> You may use this demo only to see whether Vici Credentialing fits your own practice or credentialing company. You agree not to:</p>
    <ul><li>copy, recreate or adapt its screens, features, workflows, wording or design;</li>
      <li>screenshot, screen record, screen share, photograph or film it, or let anyone else see it;</li>
      <li>scrape it, or use bots, AI tools or AI agents to read, copy, summarize, train on or rebuild it;</li>
      <li>use it to build, improve or market a competing product or service.</li></ul>
    <p>If you break these terms, Vici Practice LLC may take legal action against you and your organization, including asking a court to stop it and seeking money damages and, where the law allows, attorney's fees.</p>
  </div>
  <label class="cr-gate__check"><input type="checkbox" name="terms" required><span>I agree to the <a href="terms.html#demo-terms" target="_blank" rel="noopener">Demo Terms</a> and the <a href="terms.html" target="_blank" rel="noopener">Terms of Use</a>, on behalf of myself and the organization named above. <i>(required)</i></span></label>
  <label class="cr-gate__check"><input type="checkbox" name="mail" required><span>Vici Practice LLC may keep my name, email, organization and the date and time I agreed, as the record of this agreement, and may email me about Vici. I can unsubscribe from emails at any time, and my details are never sold. See the <a href="terms.html#privacy" target="_blank" rel="noopener">privacy notice</a>. <i>(required)</i><em class="cr-gate__aside">We won't spam you. We hate that too. Don't worry, we're one of the good ones.</em></span></label>
  <p class="cr-gate__err" role="alert" hidden></p>
  <div class="cr-gate__do"><button type="submit" class="cr-btn">Agree and open the demo</button><button type="button" class="cr-btn cr-btn--quiet" data-gate-back>Try Billing Assistant instead</button></div>
  <p class="cr-gate__fine">Please don't enter any client or patient information. The demo uses made-up practices and people.</p>
</form>`;
cr.append(gate);
const gateForm = $('form', gate), gateErr = $('.cr-gate__err', gate);
function lockCr() { cr.classList.toggle('is-locked', !crAgreed); gate.hidden = crAgreed; }
const crLocked = () => !crAgreed;
function showGate() { activate(cr); endGuide(); hidePrompt(); closePalette(); lockCr(); $('input', gate).focus({ preventScroll: true }); }
$('[data-gate-back]', gate).addEventListener('click', () => { location.href = 'billing.html#demo'; });
gateForm.addEventListener('submit', async e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(gateForm));
  const miss = [];
  if (!String(f.name || '').trim()) miss.push('your name');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(f.email || '').trim())) miss.push('a work email like name@practice.com');
  if (!String(f.org || '').trim()) miss.push('your practice or company name');
  if (!f.kind) miss.push('who you are exploring for');
  if (!f.terms) miss.push('agreement to the Demo Terms');
  if (!f.mail) miss.push('agreement to the email and record terms');
  $$('input, select', gateForm).forEach(el => el.removeAttribute('aria-invalid'));
  if (miss.length) {
    gateErr.textContent = 'Please add ' + miss.join(', ') + '.';
    gateErr.hidden = false;
    const first = $$('input, select', gateForm).find(el => el.type === 'checkbox' ? !el.checked : !el.value.trim());
    if (first) { first.setAttribute('aria-invalid', 'true'); first.focus(); }
    return;
  }
  const record = { name: f.name.trim(), email: f.email.trim(), organization: f.org.trim(), exploring_for: f.kind,
    agreed_to: TERMS_VERSION, email_consent: true, agreed_at: new Date().toISOString(), page: location.origin + location.pathname };
  const endpoint = winOf(cr).dataset.agreeEndpoint;
  if (endpoint) {
    const btn = $('[type="submit"]', gateForm); btn.disabled = true; btn.textContent = 'Saving…';
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) });
      if (!r.ok) throw new Error(r.status);
    } catch (err) {
      btn.disabled = false; btn.textContent = 'Agree and open the demo';
      gateErr.textContent = "We couldn't save your agreement. Check your connection and try again."; gateErr.hidden = false;
      return;
    }
  }
  crAgreed = true;
  try { localStorage.setItem(AGREE_KEY, JSON.stringify({ at: record.agreed_at, v: TERMS_VERSION })); } catch (err) { /* fine */ }
  gateErr.hidden = true; lockCr(); crShow('c-home');
  showPrompt(cr);
});
lockCr();

/* ======================= start ======================= */
drawLeft(); drawLists(); calc(); drawCrChrome(); choose('benefits_check');
show(ba, 'home'); crShow('c-home');
if (new URLSearchParams(location.search).get('app') === 'cr') {   // Reset demo keeps you on the app you were in
  history.replaceState(null, '', location.pathname + '#try-cred');
  activate(cr);
  requestAnimationFrame(() => winOf(cr).scrollIntoView({ block: 'start' }));
}
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting || tour) return;
    const app = appIn(en.target);
    if (app === cr && crLocked()) return;
    if (!prompted.has(isBa(app) ? 'ba' : 'cr')) { activate(app); showPrompt(app); }
  }), { threshold: 0.6 });
  demos.forEach(d => io.observe(d));
}
lockCr();

/* pricing: the switch at the top marks the app you jumped to */
$$('.price-switch a').forEach(a => a.addEventListener('click', () => {
  $$('.price-switch a').forEach(x => x.setAttribute('aria-current', x === a ? 'true' : 'false'));
}));

/* ======================= live cards: the fee calculator and Ask Vici run on their own ======================= */
const SCENARIOS = [{ copay: 25, ded: 40, coins: 20 }, { copay: 25, ded: 0, coins: 20 }, { copay: 30, ded: 88, coins: 10 }];
const lc = $('[data-live-calc]');
const la = $('[data-live-ask]');
// the Ask Vici card on the page: real-world scenarios with made-up names (Mark, Dec 24)
const ASK_LOOP = ['co-197', 'new client', 'pr-1'].map(w => KB.find(k => k.q && k.kw.includes(w)));
const ASK_Q = ASK_LOOP.map(k => k.q);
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
