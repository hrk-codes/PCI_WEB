# PCI Cables | Search and launch guide

The website is prepared for a local launch rehearsal. Activating the public site, connecting accounts and switching DNS are separate steps for PCI. Keep access under company ownership.

## 1. Before the switch

- Assign one PCI owner each for hosting, domain records, sales inbox and reporting. Give a second authorised person recovery access. Keep passwords, keys and backup files outside Git.
- Export the current WordPress site, database, old enquiries and DNS records. Record the current website target and DNS lifetime. Restore a backup privately to prove it works and agree how to handle enquiries that arrive during the switch.
- Deploy the reviewed revision to a protected preview. Use separate staging and production databases, secrets and accounts. Use the pinned Node 24 and pnpm versions. Run `pnpm migrate` and `pnpm seed` against the intended PostgreSQL database. Seeding skips existing records. Compare the staff content with the public preview. Confirm the older 33 kV order and both 11 and 33 kV tables remain. Ask engineering to verify the 241 mm² construction in the 33 kV sheet before quoting that size.
- Create the first staff user with `pnpm staff:create` using temporary `PCI_STAFF_EMAIL` and `PCI_STAFF_PASSWORD`. Clear those values afterwards. Sign in to `/admin/` and check Inquiries. Test access, backups and a restore in isolation.
- Use a verified Resend sender and approved test recipients on staging. Send one approved test for each form. Sales receives quotes and general contact, HR receives career applications, and purchasing receives vendor registrations. Check both the private record and the notification status. A failed alert leaves the record in Inquiries. Assign someone to review failed alerts.

| Hosting setting | Protected preview | Live site |
| --- | --- | --- |
| NEXT_PUBLIC_SITE_URL | Preview origin | https://pcicablesindustries.com |
| SITE_INDEXABLE | false | true |
| DATABASE_URL and PAYLOAD_SECRET | Staging only | PCI production database and unique secret |
| BLOCK_PUBLIC_ADMIN_SETUP | true | true |
| RESEND_API_KEY, MAIL_FROM | Verified test sender | PCI sender |
| SALES_EMAIL, HR_EMAIL, PROCUREMENT_EMAIL | Test recipients | Approved departmental inboxes |
| NEXT_PUBLIC_GA_ID | Empty | PCI web stream ID beginning with G- |
| GOOGLE_SITE_VERIFICATION | Empty | Only for the optional URL-prefix tag method |

Set these before building on the host. Rebuild after changes. Keep preview access protection enabled even with indexing off. Never publish the local build folder, QA database or test tag.

## 2. Connect PCI’s Google accounts

1. In [Search Console](https://search.google.com/search-console), [verify ownership](https://support.google.com/webmasters/answer/9008080?hl=en) of pcicablesindustries.com with the supplied DNS TXT record. Keep existing email records. Alternatively verify the exact HTTPS URL prefix with the tag’s content value in GOOGLE_SITE_VERIFICATION.
2. Use one PCI-owned Google Analytics 4 web stream. Disable [enhanced measurement](https://support.google.com/analytics/answer/9216061?hl=en) for this dedicated stream, including history changes, form interactions, outbound clicks and downloads. PCI sends [manual page views](https://developers.google.com/analytics/devguides/collection/ga4/views) and selected events. Avoid a second tag through a plugin or tag manager. Keep advertising and user-provided data collection disabled. Review PCI’s privacy wording and retention settings before enabling the stream.
3. Register `product_slug` as an event-scoped custom dimension. Mark `generate_lead` as a key event, counted once per event. Check that visits, product views and contact actions are separate. Keep the existing footer choice off by default. With analytics off, submissions must still work.
4. Verify the property using a consented session in Realtime. Check one page view per navigation, one event per action and one key event per saved test quote. Decline or withdraw consent and confirm tracking stops. Check that [personal information stays out of Analytics](https://support.google.com/analytics/answer/6366371?hl=en).

| Event | Meaning |
| --- | --- |
| page_view | Page path with queries and fragments removed. Product pages include product_slug. The referring origin is retained without its path or query. |
| catalogue_click | A click to open the catalogue PDF, including page-specific links. Completion of a download is unknown. |
| phone_click and email_click | Contact link clicks. These do not confirm a conversation. |
| generate_lead | A quote accepted and stored by the server. Includes the selected product slug when available. Contact, vendor and career forms are separate. |

Use the private inbox for total enquiries. Consent, blocking and network failures can reduce the counts in Analytics. Do not upload private records to reconcile the two systems.

## 3. Rehearse the release

Run `pnpm check`, `pnpm build` and `pnpm test:production` with local indexing disabled. For the public-domain rehearsal use a temporary local shell with the following settings and a disposable local database. The test server listens on loopback port 3100 and uses a fresh test inbox. The browser test intercepts the test tag locally. Do not reuse these test settings on hosting.

```powershell
$env:NEXT_PUBLIC_SITE_URL='https://pcicablesindustries.com'
$env:SITE_INDEXABLE='true'
$env:NEXT_PUBLIC_GA_ID='G-PCITEST01'
$env:PCI_TEST_PUBLIC_BUILD='1'
$env:PCI_TEST_ANALYTICS='1'
$env:PCI_TEST_MEDIA='1'
pnpm build
pnpm test:production
```

Close that shell and rebuild normally to return to preview mode. Use a fresh directory in `PCI_SEO_CAPTURE` to save six comparison views at each of three widths during a rehearsal. Keep the v8 film filenames unchanged unless their contents change. Publish a new version number when replacing a film or poster.

## 4. Switch and verify

- Hold launch if any critical page, staff login, enquiry, notification routing, analytics consent, visual check or recovery test fails. Confirm the reviewed release is deployed. Recheck the WordPress pages and redirect list immediately before switching.
- After PCI approves, change only the website DNS targets. Preserve MX, SPF, DKIM, DMARC and verification records. Check HTTPS and the www redirect, including a product path.
- Run `node scripts/test-seo.mjs https://pcicablesindustries.com --production`. Check the [robots file](https://pcicablesindustries.com/robots.txt), [sitemap](https://pcicablesindustries.com/sitemap.xml), 19 permanent redirects, pages and PDFs. Submit the working sitemap in Search Console and inspect the homepage, a product, an article and the contact page. Google recommends [only reliable modification dates](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
- Use the [Rich Results Test](https://search.google.com/test/rich-results) and [Schema Markup Validator](https://validator.schema.org/). PCI quotes by enquiry. A [Google product snippet](https://developers.google.com/search/docs/appearance/structured-data/product-snippet) may require pricing or review information PCI does not publish. Never invent ratings, reviews or offers.
- Check one approved quote end to end. If a critical issue appears, restore the previous deployment or website DNS target. Preserve both inboxes, reconcile enquiries since cutover and verify the restored site, email and forms before retrying.

## 5. Measure real outcomes

**First 24 hours** — Check page errors, enquiry storage, alert delivery, consent and Realtime. Review phone and desktop performance with [PageSpeed Insights](https://pagespeed.web.dev/).

**First week** — Inspect indexing, redirects and missing URLs in Search Console. Review Indian queries and clicks first. Filter export markets separately.

**First full month** — Compare impressions, clicks, click-through rate and average position with the prior comparable period. Compare product visits, country, contact clicks and consented quotes with the actual sales inbox totals. If history is unavailable, use this month as the baseline. Review [Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals) by device at the 75th percentile when sufficient field data exists. Aim for LCP at most 2.5 s, INP at most 200 ms and CLS at most 0.1. Rankings and indexing dates are outside PCI’s control.
