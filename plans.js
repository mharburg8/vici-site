// Plan tables (billing.html, credentialing.html): on a phone, the plan buttons pick which plan sits beside the
// feature list. Without this script every plan shows, so nothing is ever hidden from anyone.
document.querySelectorAll('[data-pt]').forEach(table => {
  const tabs = [...table.closest('.pt-wrap').previousElementSibling.querySelectorAll('[data-pt-tab]')];
  table.classList.add('has-tabs');
  tabs.forEach(t => t.addEventListener('click', () => {
    table.dataset.show = t.dataset.ptTab;
    tabs.forEach(x => x.setAttribute('aria-pressed', String(x === t)));
  }));
});
