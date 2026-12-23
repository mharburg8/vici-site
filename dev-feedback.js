// Feedback tool. Added only by dev.py (local preview) and by the signed-in /admin/ view on the live site
// (functions/admin/[[path]].js); the public pages never load it.
// Click Feedback, click the part of the page to change, write what you want (or rewrite its text), Save.
(() => {
  if (window.__viciFeedback) return;
  window.__viciFeedback = true;

  // data-api / data-prefix come from the script tag: local preview uses /__dev and /, the live admin /admin/api and /admin/.
  const cfg = (document.currentScript && document.currentScript.dataset) || {};
  const API = cfg.api || '/__dev';
  const PREFIX = cfg.prefix || '/';
  const LIVE = API !== '/__dev';
  let page = location.pathname.startsWith(PREFIX) ? location.pathname.slice(PREFIX.length) : location.pathname.replace(/^\//, '');
  page = page || 'index.html';
  if (!/\.[a-z]+$/i.test(page)) page += '.html';
  const host = document.createElement('div');
  host.id = 'vici-dev-feedback';
  document.documentElement.appendChild(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
<style>
  :host { all: initial; }
  * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  .fab { position: fixed; right: 16px; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); z-index: 2147483646;
    display: flex; gap: 6px; align-items: center; }
  button { font: 600 14px/1 inherit; cursor: pointer; border-radius: 10px; border: 1px solid #d7d2c8; background: #fff;
    color: #1f2a26; padding: 10px 14px; }
  button:focus-visible, textarea:focus-visible { outline: 2px solid #2f5d50; outline-offset: 2px; }
  .main { background: #c0392b; border-color: #c0392b; color: #fff; box-shadow: 0 4px 14px rgba(0,0,0,.18); }
  .small { padding: 7px 10px; font-size: 12.5px; font-weight: 500; }
  .bar { position: fixed; left: 50%; top: calc(12px + env(safe-area-inset-top, 0px)); transform: translateX(-50%);
    z-index: 2147483646; background: #1f2a26; color: #fff; border-radius: 12px; padding: 10px 14px; font-size: 13.5px;
    display: flex; gap: 12px; align-items: center; max-width: calc(100% - 32px); flex-wrap: wrap;
    box-shadow: 0 6px 20px rgba(0,0,0,.25); }
  .bar button { background: #fff; padding: 6px 10px; font-size: 12.5px; }
  .bar kbd { background: rgba(255,255,255,.16); border-radius: 4px; padding: 1px 5px; font-size: 12px; }
  .box { position: fixed; pointer-events: none; z-index: 2147483645; border: 2px solid #c0392b;
    background: rgba(192,57,43,.08); border-radius: 4px; transition: all .06s; }
  .tag { position: absolute; left: -2px; top: -22px; background: #c0392b; color: #fff; font-size: 11px;
    padding: 2px 6px; border-radius: 4px 4px 0 0; white-space: nowrap; max-width: 60vw; overflow: hidden; }
  .panel { position: fixed; right: 16px; bottom: calc(68px + env(safe-area-inset-bottom, 0px)); z-index: 2147483646;
    width: min(380px, calc(100% - 32px)); max-height: calc(100% - 100px); grid-template-columns: minmax(0, 1fr); overflow: auto; background: #fff;
    color: #1f2a26; border: 1px solid #e7e2d8; border-radius: 14px; padding: 14px; box-shadow: 0 10px 30px rgba(0,0,0,.18);
    display: grid; gap: 10px; font-size: 14px; }
  .about { background: #f7f4ee; border-radius: 9px; padding: 8px 10px; font-size: 13px; display: flex; gap: 8px;
    align-items: center; justify-content: space-between; }
  .about span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; flex: 1; }
  .about button { flex: none; white-space: nowrap; }
  .panel { overflow-x: hidden; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { padding: 6px 10px; font-size: 13px; font-weight: 500; border-radius: 999px; }
  .chip[aria-pressed="true"] { background: #2f5d50; border-color: #2f5d50; color: #fff; }
  label { font-size: 12.5px; font-weight: 600; color: #5f6b66; display: grid; gap: 4px; }
  textarea { width: 100%; min-height: 70px; resize: vertical; border: 1px solid #d7d2c8; border-radius: 9px;
    padding: 8px 10px; font: 14px/1.4 inherit; color: #1f2a26; }
  .row { display: flex; gap: 8px; justify-content: flex-end; align-items: center; }
  .row .hint { margin-right: auto; font-size: 12px; color: #5f6b66; }
  .save { background: #2f5d50; border-color: #2f5d50; color: #fff; }
  .err { color: #9c2b1e; font-size: 12.5px; }
  .pin { position: fixed; z-index: 2147483644; width: 22px; height: 22px; border-radius: 50%; background: #c0392b;
    color: #fff; font: 700 11px/22px inherit; text-align: center; padding: 0; border: 2px solid #fff;
    box-shadow: 0 1px 4px rgba(0,0,0,.3); }
  .tip { position: fixed; z-index: 2147483646; max-width: 280px; background: #1f2a26; color: #fff; font-size: 12.5px;
    border-radius: 8px; padding: 8px 10px; line-height: 1.4; pointer-events: none; white-space: pre-wrap; }
  .toast { position: fixed; right: 16px; bottom: calc(68px + env(safe-area-inset-bottom, 0px)); z-index: 2147483646;
    background: #2e6b4b; color: #fff; border-radius: 10px; padding: 10px 14px; font-size: 13.5px; }
  [hidden] { display: none !important; }
</style>
<div class="fab"><button class="small" data-act="pins" hidden>Hide pins</button><button class="main" data-act="start" title="Shift+F">Feedback</button></div>
<div class="bar" hidden><span>Click the part you want changed</span>
  <span><kbd>&uarr;</kbd> bigger area &middot; <kbd>&darr;</kbd> smaller &middot; <kbd>Esc</kbd> cancel</span>
  <button data-act="whole">Whole page instead</button></div>
<div class="box" hidden><div class="tag"></div></div>
<form class="panel" hidden novalidate>
  <div class="about"><span></span><button type="button" class="small" data-act="repoint">Point again</button></div>
  <div class="chips" role="group" aria-label="Kind of change">
    <button type="button" class="chip" data-kind="text">Change text</button>
    <button type="button" class="chip" data-kind="look">Change look</button>
    <button type="button" class="chip" data-kind="move">Move or remove</button>
    <button type="button" class="chip" data-kind="bug">Something's broken</button>
    <button type="button" class="chip" data-kind="idea">Idea</button>
  </div>
  <label data-for="new" hidden>New text (edit it here)<textarea name="new_text"></textarea></label>
  <label><span class="note-label">What to change (required)</span><textarea name="note" placeholder="e.g. Make this bigger, use Victoria's wording, move above the prices"></textarea></label>
  <div class="err" hidden></div>
  <div class="row"><span class="hint">&#8984;/Ctrl+Enter saves</span><button type="button" data-act="cancel">Cancel</button><button class="save" type="submit">Save note</button></div>
</form>
<div class="pins"></div><div class="tip" hidden></div><div class="toast" hidden></div>`;

  const $ = s => root.querySelector(s);
  const bar = $('.bar'), box = $('.box'), tag = $('.tag'), panel = $('.panel'), pinsEl = $('.pins'), tip = $('.tip');
  const startBtn = $('[data-act="start"]'), pinsBtn = $('[data-act="pins"]');
  const newWrap = $('[data-for="new"]'), newTA = panel.elements.new_text, noteTA = panel.elements.note;
  let pointing = false, hovered = null, chosen = null, stack = [], kind = 'idea', notes = [], showPins = true;

  // ---------- describing an element ----------
  const describe = el => {
    const t = el.tagName.toLowerCase();
    const cls = [...el.classList].filter(c => !c.startsWith('mo-') && !c.startsWith('m-'))[0];
    const txt = (el.innerText || el.getAttribute('aria-label') || el.alt || '').trim().replace(/\s+/g, ' ');
    return `${t}${cls ? '.' + cls : ''}${txt ? ' "' + txt.slice(0, 50) + (txt.length > 50 ? '…' : '') + '"' : ''}`;
  };
  const selectorOf = el => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && n !== document.body; n = n.parentElement) {
      if (n.id) { parts.unshift('#' + CSS.escape(n.id)); break; }
      let i = 1;
      for (let s = n.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === n.tagName) i++;
      parts.unshift(`${n.tagName.toLowerCase()}:nth-of-type(${i})`);
    }
    return parts.join(' > ') || 'body';
  };
  const sectionOf = el => {
    const s = el.closest('section[id], footer[id], header[id], nav[id], [id]');
    return s ? s.id : '';
  };
  const textOnly = el => el && el.children.length === 0 || (el && [...el.children].every(c => /^(B|STRONG|EM|I|SPAN|A|BR)$/.test(c.tagName)));

  // ---------- pointing ----------
  const draw = el => {
    if (!el) { box.hidden = true; return; }
    const r = el.getBoundingClientRect();
    Object.assign(box.style, { left: r.left - 3 + 'px', top: r.top - 3 + 'px', width: r.width + 6 + 'px', height: r.height + 6 + 'px' });
    tag.textContent = describe(el);
    tag.style.top = r.top < 26 ? 'auto' : '-22px';
    tag.style.bottom = r.top < 26 ? '-22px' : 'auto';
    box.hidden = false;
  };
  const ours = e => e.composedPath().includes(host);
  const onMove = e => {
    if (ours(e)) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (el && el !== hovered && el !== document.documentElement) { hovered = el; stack = []; draw(el); }
  };
  const block = e => { if (pointing && !ours(e)) { e.preventDefault(); e.stopPropagation(); } };
  const onClick = e => {
    if (!pointing || ours(e)) return;
    e.preventDefault(); e.stopPropagation();
    // Phones have no hover: a tap picks what was tapped. On a computer, keep the area widened with the arrow keys.
    const el = hovered && hovered.contains(e.target) ? hovered : e.target;
    if (el && el.nodeType === 1) choose(el);
  };
  const onKey = e => {
    if (pointing) {
      if (e.key === 'Escape') { e.preventDefault(); stopPointing(); return; }
      if (e.key === 'ArrowUp' && hovered && hovered.parentElement && hovered.parentElement !== document.documentElement) {
        e.preventDefault(); stack.push(hovered); hovered = hovered.parentElement; draw(hovered);
      }
      if (e.key === 'ArrowDown' && stack.length) { e.preventDefault(); hovered = stack.pop(); draw(hovered); }
      if (e.key === 'Enter' && hovered) { e.preventDefault(); choose(hovered); }
      return;
    }
    if (!panel.hidden && e.key === 'Escape') { e.preventDefault(); closePanel(); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.composedPath()[0] || {}).tagName) || document.activeElement?.isContentEditable;
    if (e.key === 'F' && e.shiftKey && !e.metaKey && !e.ctrlKey && !typing && panel.hidden) { e.preventDefault(); startPointing(); }
  };
  const startPointing = () => {
    closePanel(true);
    pointing = true; hovered = null; bar.hidden = false; startBtn.textContent = 'Pointing…';
    document.documentElement.style.cursor = 'crosshair';
    ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'submit'].forEach(t => document.addEventListener(t, block, true));
  };
  const stopPointing = () => {
    pointing = false; bar.hidden = true; box.hidden = true; startBtn.textContent = 'Feedback';
    document.documentElement.style.cursor = '';
    ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'submit'].forEach(t => document.removeEventListener(t, block, true));
  };

  // ---------- the note form ----------
  const setKind = k => {
    kind = k;
    root.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.kind === k)));
    newWrap.hidden = k !== 'text' || !chosen;
    if (!newWrap.hidden && !newTA.value) newTA.value = info ? info.text : '';
    $('.note-label').textContent = k === 'text' ? 'Anything else? (optional)' : 'What to change (required)';
  };
  // Animated headings are split into hidden per-word spans: pick the real element they decorate.
  const real = el => {
    let top = null;
    for (let n = el; n && n !== document.body; n = n.parentElement) if (n.getAttribute('aria-hidden') === 'true') top = n;
    return top && top.parentElement ? top.parentElement : el;
  };
  let info = null;
  const choose = el => {
    stopPointing();
    el = el && real(el);
    chosen = el;
    // Record where it is now: entrance animations replace some elements soon after they run.
    info = el ? { selector: selectorOf(el), section: sectionOf(el), tag: el.tagName.toLowerCase(),
      text: (el.innerText || '').trim().slice(0, 1000), html: el.outerHTML.slice(0, 1500) } : null;
    $('.about span').textContent = el ? describe(el) : 'Whole page: ' + (document.title || page);
    $('.about span').title = $('.about span').textContent;
    newTA.value = ''; $('.err').hidden = true;
    setKind(el && textOnly(el) && (el.innerText || '').trim() ? 'text' : 'look');
    panel.hidden = false;
    if (el) { draw(el); box.style.borderStyle = 'dashed'; }
    (kind === 'text' ? newTA : noteTA).focus();
  };
  const closePanel = keep => {
    panel.hidden = true; box.hidden = true; box.style.borderStyle = '';
    if (!keep) { chosen = null; noteTA.value = ''; newTA.value = ''; }
  };
  const toast = msg => {
    const t = $('.toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2200);
  };
  const save = async () => {
    const err = $('.err');
    const original = info ? info.text : '';
    const changedText = kind === 'text' && newTA.value.trim() && newTA.value.trim() !== original;
    if (!noteTA.value.trim() && !changedText) {
      err.textContent = kind === 'text' ? 'Edit the text, or say what to change.' : 'Write what to change.';
      err.hidden = false; (kind === 'text' ? newTA : noteTA).focus(); return;
    }
    const body = {
      page, kind, note: noteTA.value.trim(), new_text: changedText ? newTA.value : '',
      viewport: `${innerWidth}x${innerHeight}`,
      element: info,
    };
    try {
      const r = await fetch(API + '/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Vici-Feedback': '1' }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Not saved');
      closePanel(); toast(`Saved note #${j.id}`); loadNotes();
    } catch (e) {
      err.textContent = 'Not saved: ' + e.message + (LIVE ? '. Try again, or sign in again if it keeps failing.' : '. Is python3 dev.py still running?'); err.hidden = false;
    }
  };

  // ---------- pins for open notes ----------
  const loadNotes = async () => {
    try { notes = (await (await fetch(API + '/notes')).json()).filter(n => n.page === page); } catch { notes = []; }
    startBtn.textContent = notes.length ? `Feedback · ${notes.length}` : 'Feedback';
    pinsBtn.hidden = !notes.length;
    placePins();
  };
  const placePins = () => {
    pinsEl.textContent = '';
    if (!showPins) return;
    notes.forEach(n => {
      let el = null;
      try { el = n.element && document.querySelector(n.element.selector); } catch {}
      const r = el ? el.getBoundingClientRect() : null;
      if (el && (r.bottom < 0 || r.top > innerHeight || (!r.width && !r.height))) return;
      const p = document.createElement('button');
      p.className = 'pin'; p.textContent = n.id;
      Object.assign(p.style, r ? { left: Math.max(2, r.left - 10) + 'px', top: Math.max(2, r.top - 10) + 'px' } : { left: '8px', top: 8 + 26 * notes.indexOf(n) + 'px' });
      const msg = `#${n.id} · ${n.kind}${n.new_text ? '\nNew text: ' + n.new_text : ''}${n.note ? '\n' + n.note : ''}`;
      p.setAttribute('aria-label', msg);
      p.addEventListener('mouseenter', () => { tip.textContent = msg; tip.hidden = false;
        const b = p.getBoundingClientRect(); tip.style.left = Math.min(b.left, innerWidth - 296) + 'px'; tip.style.top = b.bottom + 6 + 'px'; });
      p.addEventListener('mouseleave', () => (tip.hidden = true));
      p.addEventListener('click', () => el && el.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      pinsEl.appendChild(p);
    });
  };
  let raf = 0;
  const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { placePins(); if (chosen && !panel.hidden) draw(chosen); }); };

  // ---------- wiring ----------
  startBtn.addEventListener('click', () => (pointing ? stopPointing() : startPointing()));
  pinsBtn.addEventListener('click', () => { showPins = !showPins; pinsBtn.textContent = showPins ? 'Hide pins' : 'Show pins'; placePins(); });
  $('[data-act="whole"]').addEventListener('click', () => choose(null));
  $('[data-act="repoint"]').addEventListener('click', startPointing);
  $('[data-act="cancel"]').addEventListener('click', () => closePanel());
  root.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => setKind(c.dataset.kind)));
  panel.addEventListener('submit', e => { e.preventDefault(); save(); });
  panel.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } });
  document.addEventListener('mousemove', e => pointing && onMove(e), true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKey, true);
  addEventListener('scroll', later, { passive: true, capture: true });
  addEventListener('resize', later);
  loadNotes();
})();
