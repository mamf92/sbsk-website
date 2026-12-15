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
  the domain set, the base path is `/` and the next version is at `/v2/`. No code change is
  needed on launch day.
- `public/404.html` keeps the repository segment only on `*.github.io`.
- Links that editors pasted with the old address still open inside the site
  (`src/config/site.ts`).
- The PWA manifest scope and start URL follow the base path. The app lives only in `/v2/` (the
  `app` flag); the MVP at the root has none.
- GitHub ignores a `CNAME` file when a workflow deploys the site, so the repository has none.

## Prepared on 11 Dec 2026

- Supabase Auth Redirect URLs: both addresses' `/nytt-passord` and `/redesign/nytt-passord`.
  On 15 Dec 2026 both addresses' `/v2/nytt-passord` were added. Remove the `/redesign/` entries
  once `/v2/` is live.
- Sanity CORS: `https://stavangerbrettspillklubb.no`, with credentials (for `/studio`).

## DNS records for the club

The domain is registered at Domeneshop. Leif (board) has access to the club's Domeneshop
account. The bare domain is the main address; `www` redirects to it.

Where to edit: Domeneshop customer area > Domener > Administrer DNS (Manage DNS) > the domain.
Write the root as `@`. Leave TTL at the default. Changes take 1 to 2 hours.

Before adding the records, remove what would collide with them:

- Any web forwarding (videresending) on `@` or `www`. Domeneshop refuses a forward and an A,
  AAAA or CNAME record on the same name.
- Any own A, AAAA or CNAME record on `@` or `www`.
- Do not touch MX, SPF or other email records.

| Type  | Host  | Value                 |
| ----- | ----- | --------------------- |
| A     | `@`   | `185.199.108.153`     |
| A     | `@`   | `185.199.109.153`     |
| A     | `@`   | `185.199.110.153`     |
| A     | `@`   | `185.199.111.153`     |
| AAAA  | `@`   | `2606:50c0:8000::153` |
| AAAA  | `@`   | `2606:50c0:8001::153` |
| AAAA  | `@`   | `2606:50c0:8002::153` |
| AAAA  | `@`   | `2606:50c0:8003::153` |
| CNAME | `www` | `mamf92.github.io`    |

If the panel offers no AAAA type, skip those four. The A records alone work.

The domain check needs one more record, made in step 1 below:

| Type | Host                             | Value                        |
| ---- | -------------------------------- | ---------------------------- |
| TXT  | `_github-pages-challenge-mamf92` | The code GitHub shows Martin |

Sources: [GitHub Docs, managing a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site),
[Domeneshop, managing DNS records](https://help.domeneshop.no/en/articles/703226-how-to-manage-dns-records-for-a-domain-in-the-customer-area),
[Domeneshop API, forwards must not collide with records](https://api.domeneshop.no/docs/).

## Launch order

Steps 1 to 4 are safe at any time. They change nothing on today's site. Step 6 is the switch.

1. **Martin:** GitHub > your account Settings > Pages > Add a domain > `stavangerbrettspillklubb.no`.
   Copy the TXT name and value. Send them to Leif.
2. **Leif:** Add the TXT record in Domeneshop.
3. **Martin:** After 1 to 2 hours, press Verify in GitHub. Verification stops anyone else from
   using the domain on GitHub Pages.
4. **Leif:** Remove forwarding and old web records on `@` and `www`. Add the A, AAAA and CNAME
   records. Until step 6 the domain shows a GitHub «404 There isn't a GitHub Pages site here».
5. Done 15 Dec 2026: the MVP switch (#411) and the move of sign-in and the app to `/v2/`.
6. **Martin:** Repository > Settings > Pages > Custom domain: enter `stavangerbrettspillklubb.no`.
   Save. From now on mamf92.github.io/sbsk-website redirects to the domain.
7. **Martin or Claude:** Run Actions > Nightly > Run workflow at once. The site looks broken
   until it finishes, about 5 minutes.
8. **Martin:** Tick «Enforce HTTPS» when GitHub allows it (up to 24 hours).
9. **Claude:** Set the Supabase Auth Site URL to `https://stavangerbrettspillklubb.no`.
10. **Martin:** Test the front page, `/kalender`, `/studio` sign-in, `/v2/`, `/v2/login` and
    «Glemt passord» on `/v2/`.

What is ready already, so nothing breaks at step 6: Supabase Redirect URLs and Sanity CORS list
both addresses, and the push functions accept both origins.

What would break if steps 6 and 7 are far apart: the domain serves a build made for
`/sbsk-website/`, so pages load without styles or scripts. Do step 7 right after step 6.

Email records for a sender such as Resend (needed before members can sign up) are TXT and MX
records on their own names. They can be added at any time and do not affect the site.

## After the launch

- Board members who installed the app from github.io must install it again from the domain's
  `/v2/` and turn «Varsler» on again. Push subscriptions belong to the old address.
- Email templates load the logo from the github.io address, which redirects. Point them at the
  domain once it serves HTTPS.
- Remove the github.io entries from Supabase Redirect URLs and Sanity CORS after about 1 month.
