// The Credentialing demo's screens. Kept out of index.html and bundled into demo.min.js, so it isn't in the
// page source; it opens only after the visitor accepts the demo terms (demo.js, the agreement).
export default `            <nav class="cr-side" aria-label="Credentialing menu">
              <p class="cr-prac cr-serif" data-cr-brand>Northstar Credentialing</p>
              <label class="cr-scope" data-guide="c-scope"><span class="cr-label">Viewing</span><select data-scope aria-label="Practice you're viewing"></select></label>
              <button type="button" class="cr-search" data-palette data-guide="c-search"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>Search or ask<kbd>⌘K</kbd></button>
              <span class="cr-label">Today</span>
              <button class="cr-nav" data-go="c-home" data-guide="nav-c-home" aria-current="page"><svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>Home</button>
              <button class="cr-nav" data-go="c-lookup" data-guide="nav-c-lookup"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>Who takes it?</button>
              <button class="cr-nav" data-go="c-due" data-guide="nav-c-due"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>Due</button>
              <span class="cr-label">Records</span>
              <button class="cr-nav" data-go="c-practices" data-guide="nav-c-practices" data-co><svg viewBox="0 0 24 24"><path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M8 8h3M8 12h3M8 16h3M3 21h18"/></svg>Practices</button>
              <button class="cr-nav" data-go="c-providers" data-guide="nav-c-providers"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/></svg>Providers</button>
              <button class="cr-nav" data-go="c-network" data-guide="nav-c-network"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>Network</button>
              <button class="cr-nav" data-go="c-projects" data-guide="nav-c-projects"><svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>Projects</button>
              <button class="cr-nav" data-go="c-fees" data-guide="nav-c-fees"><svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2"/></svg>Fee calculator</button>
              <button class="cr-nav" data-go="c-payers" data-guide="nav-c-payers"><svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>Payers</button>
              <button class="cr-nav" data-go="c-locations" data-guide="nav-c-locations"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>Locations</button>
              <span class="cr-label" data-acct-label>Account</span>
              <button class="cr-nav" data-go="c-team" data-guide="nav-c-team" data-one><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>Team</button>
              <button class="cr-nav" data-go="c-plan" data-guide="nav-c-plan" data-one><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>Plan</button>
              <button class="cr-nav" data-go="c-settings" data-guide="nav-c-settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>Settings</button>
              <button class="cr-nav" data-go="c-company" data-guide="nav-c-company" data-co><svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/></svg>Company</button>
              <p class="cr-user"><b data-cr-user>Morgan Ellis</b><span data-cr-role>Company admin</span></p>
            </nav>
            <div class="cr-main">
              <div class="cr-top">
                <div class="cr-viewas" role="group" aria-label="See the app as" data-guide="c-viewas"><span>See it as</span><button type="button" data-as="company" aria-pressed="true">Credentialing company</button><button type="button" data-as="practice" aria-pressed="false">The practice (client)</button></div>
                <span class="cr-brandtop"><b>Vici</b> Credentialing</span>
              </div>
              <p class="cr-asnote" data-asnote data-guide="c-asnote" hidden></p>
              <section data-screen="c-home" aria-label="Home"></section>
              <section data-screen="c-lookup" aria-label="Who takes it" hidden>
                <p class="cr-serif cr-h1">Who can see this client?</p>
                <div class="cr-card" data-guide="lookup-form"><div class="cr-find">
                  <label class="sg">Insurance<input data-q value="Aetna" data-suggest="payers" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false"></label>
                  <label>Location<select data-loc></select></label>
                  <button class="cr-btn" data-find>Find</button></div>
                </div>
                <div class="cr-card" style="margin-top:12px" data-guide="lookup-results"><ul class="cr-results" data-results></ul></div>
              </section>
              <section data-screen="c-due" aria-label="Renewals and attestations" hidden></section>
              <section data-screen="c-practices" aria-label="Practices" hidden></section>
              <section data-screen="c-providers" aria-label="Providers" hidden></section>
              <section data-screen="c-network" aria-label="Network status" hidden></section>
              <section data-screen="c-projects" aria-label="Credentialing projects" hidden></section>
              <section data-screen="c-fees" aria-label="Fee calculator" hidden></section>
              <section data-screen="c-payers" aria-label="Payers and plans" hidden></section>
              <section data-screen="c-locations" aria-label="Locations" hidden></section>
              <section data-screen="c-team" aria-label="Team" hidden></section>
              <section data-screen="c-plan" aria-label="Plan" hidden></section>
              <section data-screen="c-settings" aria-label="Settings" hidden></section>
              <section data-screen="c-company" aria-label="Company" hidden></section>
            </div>
          
`;
