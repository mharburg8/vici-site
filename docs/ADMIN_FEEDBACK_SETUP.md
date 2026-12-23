# Put the site on Cloudflare and switch on the admin Feedback view

About 20 minutes, once. When it's done you sign in at `https://<your-site>/admin/`, point at anything and leave a
note, and Claude picks the notes up with `python3 dev.py pull`.

How it's protected: Cloudflare Access sits in front of every `/admin` address and only lets in the emails you list
(it emails a one-time code; there's no password to leak). The site's own code checks Access's signed pass again on
every request and refuses everything if a setting is missing. The public pages never load the Feedback tool.

Cloudflare's screens change from time to time: if a menu name below doesn't match, look for the nearest equivalent
and tell Claude what you see.

## 1. Account
1. Sign up at **dash.cloudflare.com**.
2. Profile (top right) > **Authentication** > turn on **Two-factor authentication**. Do this first.

## 2. Connect the site
1. **Workers & Pages** > **Create** > **Pages** tab > **Connect to Git** > allow GitHub > pick **mharburg8/vici-site**.
2. Settings on the next screen:
   - Production branch: `main`
   - Framework preset: **None**
   - Build command: `node tools/dist.mjs`
   - Build output directory: `dist`
3. **Save and Deploy**. When it finishes you get an address like `vici-site.pages.dev`. Write it down: it's
   `<your-site>` below. Until launch every page tells search engines not to index it.

## 3. Somewhere to keep the notes
1. **Storage & Databases** > **KV** > **Create** > name it `vici-site-feedback`.
2. Back in **Workers & Pages** > your project > **Settings** > **Bindings** > **Add** > **KV namespace**:
   variable name `FEEDBACK`, namespace `vici-site-feedback`. Save.

## 4. The sign-in (Cloudflare Access)
1. In the left menu open **Zero Trust**. Pick a team name (for example `vici`): your team domain becomes
   `vici.cloudflareaccess.com`. Choose the **Free** plan (it may ask for a card even though it's free).
2. **Access** > **Applications** > **Add an application** > **Self-hosted**.
   - Name: `Vici site admin`. Session duration: 24 hours.
   - Public hostname: domain `<your-site>` (e.g. `vici-site.pages.dev`), path `admin`. Add a second hostname row
     with path `admin/*`.
   - Policy 1, name `Mark and Victoria`: Action **Allow**, Include **Emails**: your email (and Victoria's if she'll
     leave notes too).
   - Login method: **One-time PIN** is fine.
   - Save. Then open the application again and copy its **Application Audience (AUD) Tag**.
3. **Access** > **Service credentials** > **Service Tokens** > **Create**: name `vici-site-pull`, no expiry or a
   year. Copy the **Client ID** and **Client Secret** now (the secret is shown only once).
4. Back in the `Vici site admin` application > **Policies** > **Add a policy**: name `Pull from Mac`, Action
   **Service Auth**, Include **Service Token** > `vici-site-pull`. Save.

## 5. Tell the site about the sign-in
**Workers & Pages** > your project > **Settings** > **Variables and Secrets** > for **Production** add:

| Name | Value |
|---|---|
| `ACCESS_TEAM_DOMAIN` | your team domain, e.g. `vici.cloudflareaccess.com` |
| `ACCESS_AUD` | the AUD tag from step 4.2 (mark it **Encrypt**) |
| `ADMIN_EMAILS` | the same email(s) as the Access policy, comma separated |
| `PULL_TOKEN_ID` | the service token's **Client ID** from step 4.3 |

Then **Deployments** > the latest one > **Retry deployment**, so the settings take effect.

Check: open `https://<your-site>/admin/` in a private window. You should get Cloudflare's sign-in, then the home
page with a red **Feedback** button. `https://<your-site>/` (the public page) should have no button.

## 6. Let this Mac pull the notes
In Terminal, run each line. Each one asks for the value (paste it; nothing shows while you type):

```
security add-generic-password -s vici-site-feedback -a site-url -w
security add-generic-password -s vici-site-feedback -a client-id -w
security add-generic-password -s vici-site-feedback -a client-secret -w
```

Values: `https://<your-site>`, then the service token's Client ID, then its Client Secret. They stay in the macOS
Keychain, never in the project folder or GitHub.

Test: `cd ~/Claude\ Code/vici-site && python3 dev.py pull` should say how many notes it found.

## Using it
- Leave notes on the live site at `/admin/` (the same tool as the local preview: Shift+F, pick, write, Save).
- Tell Claude **"check my site feedback"**. It runs `python3 dev.py pull`, then `list` / `show`, suggests a change
  per note, builds the ones you approve, pushes (the site redeploys itself), and marks them `done`. Marking a live
  note done also clears its pin on the site.

## When vicipractice.com goes live
Add `vicipractice.com` (paths `admin` and `admin/*`) to the same Access application, update the `site-url`
Keychain entry, and remove the noindex block at the top of `tools/dist.mjs`.
