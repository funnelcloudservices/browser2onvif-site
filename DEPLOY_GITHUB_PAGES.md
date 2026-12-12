# Deploying the Browser2ONVIF site on GitHub Pages

This folder is a plain static site (`index.html`, `styles.css`, `script.js`, `assets/`). There is no build step.

## 1. Create a public repo for the site
Keep the app source private if you like — GitHub Pages on a free account needs a **public** repo, so put just this folder in its own repo (e.g. `browser2onvif-site`):

```bash
cd browser2onvif-site
git init -b main && git add . && git commit -m "Initial site"
git remote add origin git@github.com:<your-user-or-org>/browser2onvif-site.git
git push -u origin main
```

## 2. Turn on Pages
Repo → **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `(root)`** → Save.
The `.nojekyll` file is already included so files are served as-is.
The site will be live at `https://<user-or-org>.github.io/browser2onvif-site/` within a minute or two.

## 3. Point your custom domain at it
In **Settings → Pages → Custom domain**, enter your domain (e.g. `browser2onvif.com` or `www.browser2onvif.com`) and Save (GitHub will add a `CNAME` file to the repo — commit it, or add one yourself containing just the domain).

At your DNS registrar:

**Apex / root domain (`example.com`)** — four `A` records:

| Type | Host | Value |
|------|------|-------|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |

Optional IPv6 (`AAAA` records on @):

```
2606:50c0:8000::153
2606:50c0:8001::153
2606:50c0:8002::153
2606:50c0:8003::153
```

**`www` subdomain** — one `CNAME`:

| Type | Host | Value |
|------|------|-------|
| CNAME | www | `<user-or-org>`.github.io |

(Use just your account name, not the repo name.) If you set the apex as the custom domain, GitHub redirects `www` to it automatically.

## 4. Enforce HTTPS
Wait for DNS to propagate (minutes to a few hours), then tick **Enforce HTTPS** in Settings → Pages. GitHub issues the certificate for free.

## 5. Update the links
Open `script.js` and edit the `CONFIG` block at the top:
- `repo` — the GitHub repo used by *View on GitHub*, *Report a Bug* and *Security Policy*.
- `downloadUrl` — where the *Download* buttons go (blank = `<repo>/releases/latest`).

Note: if the app repo stays **private**, those links 404 for the public. Either host releases/issues in a public repo, or set `downloadUrl` to a public location (for example a GitHub Release on the public site repo).
Also update `og:image`/canonical URLs in `index.html` if you want absolute social-preview URLs.

## 6. (Optional) Serve app updates from your domain
Copy `updates.json.example` to `updates.json`, fill in the real version, `download_url`, `sha256`, and commit. Then in the app: **Settings → Software Updates → Custom feed URL** = `https://<your-domain>/updates.json`.

Feed rules (enforced by the app's `updater.py`):
- `version` is required (e.g. `2.1.0`; a leading `v` is fine).
- `download_url`, `release_page_url` must be **HTTPS** and not point at private/LAN hosts.
- `sha256` is 64 hex characters of the `.dmg`; the app deletes the download if it doesn't match.
- `published_at` (ISO 8601) is used for the future "1 year of updates" licence check.
- `release_notes` is plain text, `min_macos_version` hides the update on older macOS.
