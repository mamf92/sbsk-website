# Launch on stavangerbrettspillklubb.no

The site moves from `https://mamf92.github.io/sbsk-website/` to
`https://stavangerbrettspillklubb.no/`. Hosting stays on GitHub Pages.

## Can both addresses run at once?

No. Once the custom domain is set in GitHub Pages, GitHub redirects the github.io address to the
domain. Old links and bookmarks keep working through that redirect.

Supabase and Sanity can accept both addresses during the move:

- Supabase Auth has one Site URL, but its Redirect URLs list holds both addresses.
- Sanity CORS holds both origins.
- The push Edge Functions accept both origins.

## What the code already does

- The deploy asks GitHub Pages where the site lives (`configure-pages`) and builds for it. With
  the domain set, the base path is `/` and the preview is at `/redesign/`. No code change is
  needed on launch day.
- `public/404.html` keeps the repository segment only on `*.github.io`.
- Links that editors pasted with the old address still open inside the site
  (`src/config/site.ts`).
- The PWA manifest scope and start URL follow the base path.
- GitHub ignores a `CNAME` file when a workflow deploys the site, so the repository has none.

## Prepared on 11 Dec 2026

- Supabase Auth Redirect URLs: both addresses' `/nytt-passord` and `/redesign/nytt-passord`.
- Sanity CORS: `https://stavangerbrettspillklubb.no`, with credentials (for `/studio`).

## DNS records for the club

The bare domain is the main address. `www` redirects to it.

Remove any existing A, AAAA or CNAME records on `@` and `www` first (for example a parking page
or web forwarding). Do not touch MX or other email records.

| Type  | Host / name                      | Value                                            |
| ----- | -------------------------------- | ------------------------------------------------ |
| A     | `@`                              | `185.199.108.153`                                |
| A     | `@`                              | `185.199.109.153`                                |
| A     | `@`                              | `185.199.110.153`                                |
| A     | `@`                              | `185.199.111.153`                                |
| AAAA  | `@`                              | `2606:50c0:8000::153`                            |
| AAAA  | `@`                              | `2606:50c0:8001::153`                            |
| AAAA  | `@`                              | `2606:50c0:8002::153`                            |
| AAAA  | `@`                              | `2606:50c0:8003::153`                            |
| CNAME | `www`                            | `mamf92.github.io`                               |
| TXT   | `_github-pages-challenge-mamf92` | The code GitHub shows when you verify the domain |

Source: [GitHub Docs, managing a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

## Launch day, in order

1. Verify the domain: GitHub > Settings (your account) > Pages > Add a domain. Send the TXT record
   to the club. Wait until GitHub shows it as verified.
2. Ask the club to add the A, AAAA and CNAME records above. DNS can take up to 24 hours.
3. Repository > Settings > Pages > Custom domain: enter `stavangerbrettspillklubb.no`. Save.
4. Run the deploy at once: Actions > Nightly > Run workflow. Until it finishes (about 5 minutes)
   the domain serves the old build, which looks broken.
5. When GitHub allows it (up to 24 hours), tick «Enforce HTTPS».
6. Supabase Auth > URL Configuration: set Site URL to `https://stavangerbrettspillklubb.no`.
7. Test: front page, a deep link (`/kalender`), `/redesign/`, `/studio` sign-in, password reset.

## After the launch

- Board members who installed the app from github.io must install it again from the domain and
  turn «Varsler» on again. Push subscriptions belong to the old address.
- Email templates load the logo from the github.io address, which redirects. Point them at the
  domain once it serves HTTPS.
- Remove the github.io entries from Supabase Redirect URLs and Sanity CORS after about 1 month.
