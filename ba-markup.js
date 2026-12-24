// Billing Assistant demo screens. Kept out of the page source and bundled, encoded, into demo.min.js.
export default `            <nav class="ba-side" aria-label="Billing Assistant menu">
              <div class="ba-brand"><span class="ba-tile" aria-hidden="true">V</span><span><b>Vici</b><small>Billing Assistant</small></span></div>
              <p class="ba-prac">Riverbend Therapy Group</p>
              <button type="button" class="ba-search" data-palette data-guide="search"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>Search or jump<kbd>⌘K</kbd></button>
              <button class="ba-nav" data-go="home" data-guide="nav-home" aria-current="page"><svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>Home</button>
              <button class="ba-nav" data-go="new" data-guide="nav-new"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>New request</button>
              <button class="ba-nav" data-go="requests" data-guide="nav-requests"><svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>My requests</button>
              <button class="ba-nav" data-go="plans" data-guide="nav-plans"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>Plans and packs</button>
              <span class="ba-label">Tools</span>
              <button class="ba-nav" data-go="fees" data-guide="nav-fees"><svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2"/></svg>Fee calculator</button>
              <button class="ba-nav" data-go="ask" data-guide="nav-ask"><svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>Ask Vici<em>Next</em></button>
            </nav>
            <div class="ba-main" style="position:relative">
              <section data-screen="home" aria-label="Home">
                <p class="ba-h1">Hi Riley, how can we help?</p>
                <p class="ba-sub">Send us a request and follow every step here.</p>
                <div class="ba-cards">
                  <button class="ba-card ba-card--go" data-go="new" data-guide="new-request-tile"><span class="ba-ico"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg></span><b>Start a new request</b><small>Benefits checks, claim problems, questions and more</small></button>
                  <button class="ba-card" data-go="requests"><span class="ba-ico"><svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg></span><b>My requests</b><small><span data-open-count>2</span> open</small></button>
                  <button class="ba-card" data-go="plans"><span class="ba-ico"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg></span><b><span data-left="bc">6</span> benefit checks, <span data-left="cp">2</span> claim problems</b><small>Left on your Standard plan this month</small></button>
                </div>
                <div class="ba-box"><p class="rx-title">Open requests</p><ul class="ba-rows" data-list="open"></ul></div>
              </section>
              <section data-screen="new" aria-label="New request" hidden>
                <div class="ba-crumbs"><b>1. Choose</b><span>›</span><span>2. Fill in details</span><span>›</span><span>3. Send</span></div>
                <p class="ba-h1">What do you need help with?</p>
                <p class="ba-sub">Pick one below, or type a word to search. We always tell you how a request counts before we start.</p>
                <div data-guide="request-types"><label class="ba-find"><span class="sr-only">Search request types</span><input data-type-filter placeholder="Try “denial”, “benefits” or “question”" autocomplete="off"></label>
                <div class="ba-grid2">
                  <button class="ba-card" data-pick="benefits_check" data-kw="benefits eligibility coverage deductible copay insurance card verify" data-unit="bc"><span class="ba-ico"><svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/></svg></span><b>Benefits check</b><small>We verify a client's mental health benefits, network status and what they'll owe.</small><span class="ba-count">Counts as 1 benefit check</span></button>
                  <button class="ba-card" data-pick="policy_question" data-kw="question billing coding policy payer cpt modifier" data-unit="cp"><span class="ba-ico"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01"/></svg></span><b>Billing or policy question</b><small>Ask our team a billing, coding or payer policy question.</small><span class="ba-count">Counts as 1 claim problem</span></button>
                  <button class="ba-card" data-pick="consult" data-kw="consulting call screen share meeting time training" data-unit="cp"><span class="ba-ico"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/></svg></span><b>Book consulting time</b><small>A call or screen share with our team, right in the portal.</small><span class="ba-count">Counts as 1 claim problem</span></button>
                  <button class="ba-card" data-pick="claim_issue" data-kw="claim denial denied appeal eob review rejected" data-unit="cp"><span class="ba-ico"><svg viewBox="0 0 24 24"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M12 12v4M12 18h.01"/></svg></span><b>Claim issue: review, denial or appeal</b><small>Upload claim images or EOB denials to speed up research.</small><span class="ba-count">Counts as 1 claim problem or 1 formal appeal</span></button>
                </div>
              </div>
              </section>
              <section data-screen="details" aria-label="Fill in details" hidden>
                <div class="ba-form">
                  <div class="ba-formcol">
                    <button type="button" class="ba-back" data-go="new"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Choose something else</button>
                    <div class="ba-crumbs"><span>1. Choose</span><span>›</span><b>2. Fill in details</b><span>›</span><span>3. Send</span></div>
                    <p class="ba-h1" data-pick-title>Benefits check</p>
                    <p class="ba-sub" data-pick-desc></p>
                    <div class="ba-alert ba-alert--err" data-errs role="alert" hidden></div>
                    <div class="ba-fsets" data-guide="details-form">
                    <fieldset class="ba-fs" data-for="benefits_check claim_issue consult"><legend>About this request</legend>
                      <div class="ba-fg">
                        <label class="ba-field" data-for="benefits_check"><span>What do you need? <i>(required)</i></span><select data-f="check_type" data-req><option value="">Choose one…</option><option>Benefits only</option><option>Benefits plus authorization or CPT code check</option></select></label>
                        <label class="ba-field" data-for="benefits_check" data-show="check_type:Benefits plus authorization or CPT code check"><span>Type of service <i>(required)</i></span><select data-f="service_type" data-req><option value="">Choose one…</option><option>Therapy and evaluation</option><option>Psychological testing</option><option>Medication management and add-ons</option></select></label>
                        <label class="ba-field" data-for="claim_issue"><span>Type of issue <i>(required)</i></span><select data-f="issue_type" data-req><option value="">Choose one…</option><option>Claim review</option><option>Denial</option><option>Appeal</option></select></label>
                        <label class="ba-field" data-for="consult"><span>How long? <i>(required)</i></span><select data-f="length" data-req><option value="">Choose one…</option><option>15 minutes</option><option>30 minutes</option><option>60 minutes</option></select></label>
                        <div class="ba-field ba-wide" data-for="benefits_check claim_issue"><span><b data-prov-label>Provider the client will see</b> <i>(required)</i> <em class="ba-hint">Pick from your providers or type a new name.</em></span>
                          <div class="ba-chipin sg"><ul class="ba-chiplist" data-chiplist></ul><input data-f="provider" data-provider data-req-chips aria-label="Provider" placeholder="Start typing a name" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false"></div></div>
                        <label class="ba-field" data-for="claim_issue"><span>Does this provider bill under a supervisor? <i>(required)</i></span><select data-f="supervisory" data-req><option value="">Choose one…</option><option>No</option><option>Yes</option></select></label>
                        <label class="ba-field" data-for="claim_issue" data-show="supervisory:Yes"><span>Supervisor's name <i>(required)</i></span><input data-f="supervisor" data-req placeholder="e.g. Dr. Ana Rivera, PsyD" autocomplete="off"></label>
                        <label class="ba-field ba-wide" data-for="consult"><span>What would you like to cover? <i>(required)</i></span><textarea data-f="topic" data-req placeholder="e.g. Walk us through setting up ERA for Aetna"></textarea></label>
                        <p class="ba-note ba-wide" data-for="consult">We meet by call or screen share right here in the portal. You pick the screen; we can only look.</p>
                      </div>
                    </fieldset>
                    <fieldset class="ba-fs" data-for="benefits_check" data-guide="insurance-cards"><legend>Insurance card uploads <i>(required)</i> <span class="ba-phi"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Protected</span></legend>
                      <p class="ba-lock"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Photos of the front and back of the client's insurance card. We read the card and fill in the details below for you to check.</p>
                      <div class="ba-cards2">
                        <button type="button" class="ba-slot" data-slot="front"><span class="ba-slotph">Front of card</span><b>Add front photo</b></button>
                        <button type="button" class="ba-slot" data-slot="back"><span class="ba-slotph">Back of card</span><b>Add back photo</b></button>
                      </div>
                      <div class="ba-fg" style="margin-top:12px">
                        <label class="ba-field"><span>Primary insurance company <em class="ba-from" data-from hidden>from card</em></span><input data-f="ins" data-ins placeholder="Start typing, e.g. Blue Cross" autocomplete="off"></label>
                        <label class="ba-field"><span>Primary member ID <em class="ba-from" data-from hidden>from card</em></span><input data-f="member" autocomplete="off"></label>
                      </div>
                      <p class="ba-note">In this demo the photo is a sample card, so no real card is needed.</p>
                    </fieldset>
                    <fieldset class="ba-fs" data-for="benefits_check policy_question claim_issue"><legend>About the client <span class="ba-phi"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Protected</span></legend>
                      <p class="ba-lock"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>These answers are encrypted. Only the Vici team working on your request can see them, and every view is recorded.</p>
                      <div class="ba-fg">
                        <label class="ba-field" data-for="benefits_check claim_issue"><span>Client first name <i>(required)</i></span><input data-f="first" data-req value="Sample" autocomplete="off"></label>
                        <label class="ba-field" data-for="benefits_check claim_issue"><span>Client last name <i>(required)</i></span><input data-f="last" data-req value="Client" autocomplete="off"></label>
                        <label class="ba-field" data-for="benefits_check"><span>Client date of birth <i>(required)</i></span><input type="date" data-f="dob" data-req value="1990-01-01" max="2026-12-16"></label>
                        <label class="ba-field" data-for="claim_issue"><span>Date of service <i>(required)</i></span><input type="date" data-f="dos" data-req max="2026-12-16"></label>
                        <label class="ba-field ba-wide" data-for="claim_issue"><span>What's happening? <i>(required)</i></span><textarea data-f="details" data-req placeholder="e.g. Denied as out of network, but the provider is in network"></textarea></label>
                        <label class="ba-field ba-wide" data-for="policy_question"><span>Your question <i>(required)</i></span><textarea data-f="question" data-req placeholder="e.g. Does Aetna pay for 90837 on telehealth?"></textarea></label>
                      </div>
                      <p class="ba-note">Demo: the names are made up. Nothing you type leaves this page.</p>
                    </fieldset>
                    <fieldset class="ba-fs"><legend>Best contact for this request</legend>
                      <p class="ba-note" style="margin:0 0 10px">Who should our team reach out to with questions? We filled in what you used last time.</p>
                      <div class="ba-fg ba-fg3">
                        <label class="ba-field"><span>Name <i>(required)</i></span><input data-f="cname" data-req value="Riley Chen" autocomplete="off"></label>
                        <label class="ba-field"><span>Email <i>(required)</i></span><input data-f="cemail" data-req value="riley@riverbend.example" autocomplete="off"></label>
                        <label class="ba-field"><span>Phone <i>(required)</i></span><input data-f="cphone" data-req data-phone autocomplete="off"></label>
                      </div>
                    </fieldset>
                    <fieldset class="ba-fs"><legend>Anything else? <i>(optional)</i></legend>
                      <label class="ba-field"><span>Notes for our team <em class="ba-hint">Please don't include patient names, birth dates or ID numbers here.</em></span><textarea data-f="note"></textarea></label>
                      <div class="ba-files"><button type="button" class="ba-btn ba-btn--quiet" data-addfile>Attach a sample file</button><span class="ba-hint">PDFs, photos, Word or Excel, up to 20 MB each. Files are encrypted.</span></div>
                      <ul class="ba-filelist" data-filelist></ul>
                    </fieldset>
                    </div>
                    <button type="button" class="ba-btn ba-btn--block" data-send data-guide="send"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>Send request</button>
                  </div>
                  <aside class="ba-aside" data-guide="counts-as">
                    <p class="ba-kpil">This request counts as</p>
                    <p class="ba-kpi" data-est>1 benefit check</p>
                    <p class="ba-note" data-bal></p>
                  </aside>
                </div>
              </section>
              <section data-screen="req" aria-label="Request" hidden>
                <div class="ba-form">
                  <div class="ba-formcol" data-guide="req-main">
                    <div class="ba-alert ba-alert--ok" data-sent hidden role="status"><p>Request sent. We'll update you here and by email.</p><p class="ba-row"><button type="button" class="ba-btn ba-btn--quiet ba-btn--sm" data-again>Send another like this</button><button type="button" class="ba-btn ba-btn--quiet ba-btn--sm" data-go="home">Back to home</button></p><p class="ba-note" style="margin:0">Forgot something? Add a message in the conversation.</p></div>
                    <button type="button" class="ba-back" data-go="requests"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Requests</button>
                    <p class="ba-h1" data-r-title></p>
                    <p class="ba-sub" data-r-meta></p>
                    <div class="ba-box" style="margin-top:0"><p class="rx-title">Where it stands</p><ol class="ba-timeline" data-r-steps></ol></div>
                    <div class="ba-box"><p class="rx-title">Request details</p><p class="ba-note" style="margin:0 0 10px">Your answers are encrypted. Viewing them is logged.</p><div data-r-fields><button type="button" class="ba-btn ba-btn--quiet ba-btn--sm" data-showdetails>Show details</button></div><p class="ba-note" data-r-count></p></div>
                  </div>
                  <aside class="ba-aside ba-chatpanel" data-guide="req-chat">
                    <p class="rx-title">Conversation</p>
                    <div class="ba-thread" data-thread></div>
                    <form class="ba-composer" data-composer><label class="sr-only" for="ba-msg">Message</label><textarea id="ba-msg" placeholder="Write a message to the Vici team"></textarea><button class="ba-btn" type="submit">Send</button><p class="ba-note" style="margin:0">You'll also get an email when we reply.</p></form>
                  </aside>
                </div>
              </section>
              <section data-screen="requests" aria-label="My requests" hidden>
                <p class="ba-h1">My requests</p>
                <p class="ba-sub">Click one to see every step and the conversation.</p>
                <div class="ba-box" style="margin-top:0" data-guide="client-requests"><ul class="ba-rows" data-list="all"></ul></div>
              </section>
              <section data-screen="plans" aria-label="Plans and packs" hidden>
                <p class="ba-h1">Plans and packs</p>
                <div class="ba-box" style="margin-top:8px" data-guide="credits-balance"><p class="rx-title">What you have left</p>
                  <div class="ba-left"><div><b data-left="bc">6</b><span>benefit checks</span></div><div><b data-left="cp">2</b><span>claim problems</span></div><div><b data-left="fa">0</b><span>formal appeals</span></div></div>
                  <p class="ba-note">Standard with benefit checks, $149 a month. Plan units reset each month. Pack units last 90 days. Plan units are used first.</p>
                </div>
                <div class="ba-box"><p class="rx-title">Boost Pack, $249</p><p class="ba-sub" style="margin:0 0 10px">4 benefit checks, 3 claim problems, 1 formal appeal. Lasts 90 days.</p><button class="ba-btn" data-pack>Add a Boost Pack</button></div>
              </section>
              <section data-screen="fees" aria-label="Fee calculator" hidden>
                <p class="ba-h1">Fee calculator</p>
                <p class="ba-sub">Pick the payer and code, enter what the benefit check found, and see what the client will likely owe. Sample rates.</p>
                <div data-guide="fee-calc"><div class="ba-grid2" data-calc>
                  <label class="ba-field"><span>Payer</span><select name="payer"><option value="aetna">Sample-Aetna</option><option value="bcbs">Sample-BCBS</option></select></label>
                  <label class="ba-field"><span>Code</span><select name="cpt"><option value="90837">90837, 60 min therapy</option><option value="90834">90834, 45 min therapy</option><option value="90791">90791, intake</option></select></label>
                  <label class="ba-field"><span>Benefit type</span><select name="type"><option value="copay">Copay only</option><option value="ded">Deductible + coinsurance</option><option value="mix" selected>Copay + deductible/coinsurance</option></select></label>
                  <label class="ba-field"><span>Copay</span><input name="copay" inputmode="decimal" value="25"></label>
                  <label class="ba-field"><span>Deductible remaining</span><input name="ded" inputmode="decimal" value="40"></label>
                  <label class="ba-field"><span>Coinsurance (%)</span><input name="coins" inputmode="decimal" value="20"></label>
                </div>
                <div class="ba-owes" data-owes-box><span>Client owes for this visit<br><small class="ba-age" data-owes-how>$118.00 allowed</small></span><b data-owes>$0.00</b></div></div>
              </section>
              <section data-screen="ask" aria-label="Ask Vici" class="ba-askscreen" hidden>
                <p class="ba-h1">Ask Vici <span class="ba-preview">Coming next</span></p>
                <p class="ba-sub">Answers come only from Vici's approved library, with the source. Ask about the rule, never a patient.</p>
                <div class="ba-sugg" data-sugg>
                  <p class="ba-sugg__h">Benefits checks</p>
                  <button data-ask="Riverbend has a new client with Sample-BCBS. What should the benefits check confirm before the first 90837?">New Sample-BCBS client: what should the benefits check confirm?</button>
                  <button data-ask="Jordan Lee, LCSW sees clients by video. What place of service and modifier does Sample-Cigna want?">Jordan Lee sees clients by video: which POS and modifier?</button>
                  <p class="ba-sugg__h">Denied claims</p>
                  <button data-ask="Sample-Aetna denied a 90837 with CO-197. What do we do?">Sample-Aetna denied a 90837 with CO-197</button>
                  <button data-ask="A claim for one of Dr. Ana Rivera's visits came back CO-29. Can we still get paid?">Dr. Rivera's claim came back CO-29 (timely filing)</button>
                  <button data-ask="Jordan Lee's Sample-Cigna credentialing is still pending, and claims came back CO-109. Can we appeal?">Credentialing pending, claims denied CO-109</button>
                  <p class="ba-sugg__h">Privacy</p>
                  <button data-ask="Client DOB: 03/14/1988. Is she covered for 90837?">Client DOB: 03/14/1988. Is she covered?</button>
                </div>
                <div class="ba-ask ba-chatlog" data-chat aria-live="polite"></div>
                <form class="ba-chatbar" data-chatform data-guide="chat-bar">
                  <label class="sr-only" for="ask-in">Ask Vici a question</label>
                  <input id="ask-in" data-chatin placeholder="Continue the conversation, or ask any question here" autocomplete="off">
                  <button class="ba-btn" type="submit">Send</button>
                </form>
              </section>
              <div class="ba-toast" data-toast hidden role="status"></div>
            </div>
          
`;
