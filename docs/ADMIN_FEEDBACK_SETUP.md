# Put the site on Cloudflare and switch on the admin Feedback view

About 20 minutes, once. When it's done you sign in at `https://<your-site>/admin/`, point at anything and leave a
note, and Claude picks the notes up with `python3 dev.py pull`.

How it's protected: Cloudflare Access sits in front of the preview (and later of `/admin` on vicipractice.com) and only lets in the emails you list
(it emails a one-time code; there's no password to leak). The site's own code checks Access's signed pass again on
every request and refuses everything if a setting is missing. The public pages never load the Feedback tool.

Cloudflare's screens change from time to time: if a menu name below doesn't match, look for the nearest equivalent
and tell Claude what you see.

## 1. Account
1. Sign up at **dash.cloudflare.com**.
2. Profile (top right) > **Authentication** > turn on **Two-factor authentication**. Do this first.

## 2. Connect the site (done: it's a Worker)
You already connected **mharburg8/vici-site** as a Worker. Its build settings are right as they are:
build command `npm run build`, deploy command `npx wrangler deploy`. Everything else is in `wrangler.jsonc`.
Open the Worker > **Deployments** and **Retry** the latest build (or wait: every push to `main` deploys). When it's
green, the address is on the Worker's overview, like `vici-site.<you>.workers.dev`: that's `<your-site>` below.
The notes storage (KV) is created automatically on that first deploy.

## 3. Make the whole preview private (Cloudflare Access)
Until launch, the entire preview sits behind the sign-in, not just `/admin/`: only you (and Victoria) can see it.
1. In the left menu open **Zero Trust** once and pick a team name (for example `vici`), so your team domain is
   `vici.cloudflareaccess.com`. Choose the **Free** plan (it may ask for a card even though it's free).
2. Back in the Worker > **Settings** > **Domains & Routes** > `workers.dev` > **Enable Cloudflare Access**
   (do the same for **Preview URLs**, or turn preview URLs off). The dialog shows an **AUD** value: copy it.
3. **Zero Trust** > **Access** > **Applications**: open the application that step 2 created.
   - Edit its policy: Action **Allow**, Include **Emails**: your email (and Victoria's).
   - Session duration 24 hours. Login method **One-time PIN** is fine.
4. **Access** > **Service credentials** > **Service Tokens** > **Create**: name `vici-site-pull`. Copy the
   **Client ID** and **Client Secret** now (the secret is shown only once).
5. In the same application > **Policies** > **Add a policy**: name `Pull from Mac`, Action **Service Auth**,
   Include **Service Token** > `vici-site-pull`. Save.

## 4. Tell the site about the sign-in
Worker > **Settings** > **Variables and Secrets** > **Add**:

| Name | Value |
|---|---|
| `ACCESS_TEAM_DOMAIN` | your team domain, e.g. `vici.cloudflareaccess.com` |
| `ACCESS_AUD` | the AUD from step 3.2 (type **Secret**) |
| `ADMIN_EMAILS` | the same email(s) as the Access policy, comma separated |
| `PULL_TOKEN_ID` | the service token's **Client ID** from step 3.4 |

Deploy when it asks. (Later deploys from GitHub keep these: `keep_vars` is on.)

Check: open `https://<your-site>/` in a private window: Cloudflare's sign-in first, then the site with no button.
Then `https://<your-site>/admin/`: the same site with a red **Feedback** button.

## 5. Let this Mac pull the notes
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
Add `vicipractice.com` to the Worker (Settings > Domains & Routes > Custom domain; needs the domain's DNS on
Cloudflare). Create an Access self-hosted application for `vicipractice.com` paths `admin` and `admin/*` with the same
two policies, and put its AUD in `ACCESS_AUD`. Update the `site-url` Keychain entry, turn off the `workers.dev`
address, and remove the noindex line at the top of `tools/dist.mjs`.
