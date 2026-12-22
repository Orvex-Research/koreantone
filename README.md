# Korean Tone (HTML, CSS, JavaScript + Supabase)

Start with **GUIDE-BANGLA.html**.

| Folder | What it is |
|---|---|
| `site/` | The finished website. Upload what is inside it. Only `config.js` needs editing |
| `supabase/` | `1-setup.sql` and `2-demo.sql` for the SQL editor, `functions/store/index.ts` for payments, email and notifications, `update-functions.sql` for later versions |
| `source/` | For programmers only: the readable code that `site/js` and `site/css` are made from. `npm install && npm run build` |
| `tests/` | For programmers only. Runs against real Supabase services in Docker |

Texts, colours, photos, products and pages are all changed from the admin page, not in files.

## Deploying from GitHub

`deploy/config.mjs` writes `site/config.js` from `SUPABASE_URL`, `SUPABASE_KEY` (publishable) and optional `SITE_URL`. `.github/workflows/deploy.yml` uses it for GitHub Pages; on Cloudflare Pages set the build command to `node deploy/config.mjs` and the output directory to `site`. Steps in Bangla: `GITHUB-BANGLA.html`.
