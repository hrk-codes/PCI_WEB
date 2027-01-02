# PCI Cables Industries

Standalone public website, product catalogue, and staff inbox for PCI Cables. Built with Next.js, React, and Payload. The PCI recording is the primary visual reference. The four public forms collect contact messages, quote requests, career interest, and vendor registrations. Vendor and applicant accounts are a later phase.

## Run locally

Requires Node.js 24.22.1 or newer in the Node 24 series, and pnpm 11.25.0. In this folder:

    pnpm install --frozen-lockfile
    pnpm setup
    pnpm dev

Open **http://127.0.0.1:3000/**. Open **http://127.0.0.1:3000/admin/** and create the first staff account on the private local machine. There is no shared default password. For the optimized build, run `pnpm build` then `pnpm start`.

On Windows, `start-local.cmd` starts the same development server directly with Node. Run it from your own terminal or double-click it and keep its window open. The first homepage request may take about 20 seconds while Next.js compiles the page and Payload opens the local database; later requests are much faster.

`pnpm setup` creates an ignored local secret and SQLite database, then adds missing content records. Running it again preserves edits. Keep .env, .data, and submission exports private.

## Where things are

| Folder | Contents | Needed on the live site |
| --- | --- | --- |
| `app` | Pages, staff area and form endpoint | Yes |
| `components`, `lib` | Sections, 3D scenes and shared code | Yes |
| `content` | Product data, page copy and redirects | Yes |
| `public` | Photos, films and PDFs, each used by the site | Yes |
| `migrations` | Database structure | Yes |
| `scripts` | Setting up the database and staff, backups, importing enquiries | When setting up |
| `tests` | Automatic checks | No |
| `tools` | Making the films and pictures again; their stages are in `app/(animation)`, which answers 404 on the live site | No |
| `docs` | Design, geography, product data and launch notes | No |

Before adding a new version of a film or picture, remove the old one from `public`: everything there is published.

## Maintain content

- The staff start page at **/admin/** shows new enquiries by type, the latest messages, undelivered email alerts, and which email settings are still missing.
- **Enquiries** is the private inbox. Tabs separate quote requests, contact messages, job applications and vendor registrations. Open one to reply, call, set its status and keep staff notes; the visitor’s own details cannot be changed. The database saves the record before attempting the email alert, and an undelivered alert can be sent again from the enquiry. Alerts link to the record and carry no personal details.
- In **Website pages**, edit the heading and introduction of each page, product and post, and the body where the page has one. “Use this text on the website” enables the staff version; when off, the site uses the bundled public copy. There is one record per page, so records cannot be added or deleted here: new pages, posts, catalogue data and assets go through the source repository. After adding a product or page in the code, run `pnpm seed` to create its record.
- The initial catalogue and content come from PCI’s published WordPress site and its local public media mirror. WordPress is no longer a runtime dependency.
- Review product specifications, certificates, figures, contact details, imagery and privacy copy before production. Use PCI’s updated material when supplied.

## Verify and back up

    pnpm check
    pnpm build
    pnpm test:production
    node tests/browser.mjs
    pnpm backup:local

The production test starts a separate loopback instance on port 3100 with an isolated SQLite database. It checks public pages and media, redirects, SEO, validation, all four submission categories, and staff access. It sends no real emails. SQLite backups are under the ignored .data/backups directory. To restore one, stop the local server, retain the current database for recovery, and point SQLITE_URL at a copy of the selected backup.

Run the browser checks with the local site running and Chrome or Edge installed. Set CHROME_PATH if the browser is installed elsewhere. These checks cover desktop and mobile layout, keyboard controls, reduced motion and automated accessibility. See [design and reference notes](docs/design.md).

The Reach globe uses locally hosted geographic data and the existing Three.js dependency. Run `node tests/earth.mjs` for globe interactions, state points, client information, reduced motion, mobile layout and the static fallback. It also runs in the production test suite. Source references and geographic rebuilding instructions are in [docs/geography.md](docs/geography.md).

Run `node tests/client-showcase.mjs` with the local site running to check the homepage's rotating client logos, motion controls, mobile layout, no-JavaScript rendering, and the logo category tabs on `/clients/`.

See [PCI’s SEO launch and recovery guide](docs/seo-launch.md) for the release rehearsal, account setup and reporting.

Run `pnpm test:seo` (optionally followed by a site address) to check search readiness on every sitemap page. It checks:
- titles, meta descriptions (70–160 characters), canonical links, link-preview images, the Twitter card, one heading per page, language, alt text and structured data;
- the Organization logo size, robots.txt and the full public sitemap and any supplied modification dates;
- that internal pages stay `noindex`, the 404 page and the old WordPress redirects.

Locally it notes that search engines are blocked, which is expected while `SITE_INDEXABLE=false`. Add `--production` to require an indexable site with HTTPS sitemap URLs on its own domain.

## Publish to staging, then production

1. Push the Git history to a **private PCI repository**. Configure a Vercel project with the pinned Node and pnpm versions. Enable access protection for previews. Create separate staging and production PostgreSQL databases; keep staging free of real submission data. Choose a backed-up production database and place server and database in the same region when possible.
2. Set PAYLOAD_SECRET, DATABASE_URL, and NEXT_PUBLIC_SITE_URL per environment. Keep SITE_INDEXABLE=false in staging. Run `pnpm migrate` and `pnpm seed` against the intended database before first deployment, and `pnpm migrate` again before deploying any revision that adds a file to `migrations`. Set temporary process variables PCI_STAFF_EMAIL and PCI_STAFF_PASSWORD, run `pnpm staff:create`, then clear those variables. Vercel blocks browser registration of the first admin.
3. Verify a Resend sending domain and set RESEND_API_KEY, MAIL_FROM, SALES_EMAIL, HR_EMAIL, and PROCUREMENT_EMAIL. Test delivery in staging. Set GOOGLE_SITE_VERIFICATION and optional NEXT_PUBLIC_GA_ID. Analytics loads after the visitor enables it. Verify the production property in Search Console.
4. Back up the old WordPress site and its DNS records. Confirm staging, service costs, redirects, and backup restore. Set NEXT_PUBLIC_SITE_URL=https://pcicablesindustries.com and SITE_INDEXABLE=true on the reviewed production deployment. Point the website records at Vercel while preserving mail DNS records. Verify HTTPS and host redirects, submit the sitemap, and monitor the inbox and Search Console.

   Search launch checklist:
   - `pnpm test:seo -- https://pcicablesindustries.com --production` reports every check passed. robots.txt shows `Allow: /` and the sitemap lists the public pages on https://pcicablesindustries.com.
   - In [Google Search Console](https://search.google.com/search-console), verify the domain, submit `https://pcicablesindustries.com/sitemap.xml` (status Success), and use URL Inspection → Request indexing on the homepage.
   - Use the [Rich Results Test](https://search.google.com/test/rich-results) to inspect company, breadcrumb and article data. Check a product with the [Schema Markup Validator](https://validator.schema.org/). Review mobile and desktop performance in [PageSpeed Insights](https://pagespeed.web.dev).
   - Shared links show the PCI preview image in WhatsApp and LinkedIn.
   - Track actual discovery and indexing in Search Console. Dates and rankings depend on Google.

   The production values are compiled into the build, so always let the host build with its own environment; never deploy a local `.next` folder.
5. If cutover fails, restore the previous website DNS target or roll back the deployment. Keep the new inbox data available and export it privately before changing the database.

### Historical submissions

The local WordPress contact-submissions plugin can save records to the private pci_contact_entry post type. Its presence on disk does not show whether it was active on the live site. Use an authenticated WordPress or database export to verify. Check that source first, then WPForms or Lite Connect backups and notification mailboxes. No historical export was found in the checked project folders.

Normalize recoverable entries to a JSON array with legacyId, kind, name, email, optional phone and company, and message. Store it outside this repository and run `pnpm import:inquiries ABSOLUTE_PATH`. It skips existing IDs, marks imported entries as historical, and sends no email.
