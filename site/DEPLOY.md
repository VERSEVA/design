# design.verseva.com · deploy

**Ruled OPEN 2026-08-31** (supersedes the same-day gated ruling): the package is MIT and
public, and this docs + gallery site ships public with it. The gating options below stay
only as tools for pre-release drafts.

The site is static: `site/*.html` consuming `../tokens.css` and `../components.css` by
relative link (the board's no-drift pattern). Deploy the REPO ROOT as the static output so
those links resolve; the whole site answers at the ROOT of the domain (a catch-all rewrite into `site/`, filesystem first so the package CSS still serves).

## Steps (Maintainer: 1 and 4 are yours; they need the domain purchase and Vercel auth)

1. **Domain**: `design.verseva.com` is a subdomain of verseva.com, which VERSEVA already
   owns — nothing to buy, just the DNS record in step 4.
2. **Vercel project**: `vercel link` in the repo, framework preset "Other", no build step,
   output directory `.` (repo root). Add `vercel.json`:

```json
{
  "rewrites": [
    { "source": "/", "destination": "/site/index.html" },
    { "source": "/(.*)", "destination": "/site/$1" }
  ]
}
```

No `cleanUrls`: it strips `.html` routes, which breaks relative asset resolution on
rewritten paths and turns the code viewer's raw fetches into redirects. The catch-all
runs AFTER the filesystem check, so package files (`/tokens.css`, `/components.css`)
serve from the root while every site path also answers at the root (`/motion.html`).

3. **Local preview**: `npm run board` already serves the repo root on :4390;
   `http://localhost:4390/site/` is the site.
4. **DNS**: point `design.verseva.com` at the Vercel project (A/CNAME per Vercel's dashboard).

## Gating (ratified 2026-08-31: team + engaged clients, not public)

Pick one; do not ship un-gated:

| Option | Mechanism | Trade |
|---|---|---|
| Vercel Deployment Protection | Password or Vercel SSO on the deployment | Cleanest; password tier needs a paid plan |
| Cloudflare Access in front | Email-allowlist gate at the DNS layer | Free tier covers it; DNS moves to Cloudflare |
| Keep it un-DNS'd | Share the *.vercel.app URL with Vercel SSO protection | Zero cost, no custom domain yet |

Recommendation: Cloudflare Access with an allowlist of team + engaged-client emails; the
allowlist IS the "engaged clients" gate and revoking access is deleting a row.

## Publishing discipline

- The package files stay the source; the site renders them. A change to tokens, the
  contract, or the laws updates the site in the same change (the board sync rule extends
  to the site).
- Run the full suite before any deploy: `node bin/verseva-gate.mjs --tokens tokens.css site`
- The version chip on the overview page tracks package.json; bump together.
