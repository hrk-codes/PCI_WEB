import path from 'node:path'
import { APIError, buildConfig, type CollectionConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
// The .ts endings let Node run the seed and staff scripts, which load this file directly.
import { alertStatuses, inquiryKinds, inquiryStatuses, sendInquiryAlert } from './lib/inquiries.ts'
import { hasBody, publicPath, retiredRecords } from './lib/site-records.ts'

const staff: CollectionConfig['access'] = {
  read: ({ req }) => !!req.user,
  create: ({ req }) => !!req.user,
  update: ({ req }) => !!req.user,
  delete: ({ req }) => !!req.user,
}

/** Fields only the public form writes: visible to staff, never editable. */
const submitted = { update: () => false }
const pageKinds = [
  { value: 'page', label: 'Page', plural: 'Pages' }, { value: 'product', label: 'Product', plural: 'Products' },
  { value: 'article', label: 'Blog post', plural: 'Blog posts' }, { value: 'home', label: 'Homepage', plural: 'Homepage' },
]

/** A CMS edit refreshes the prerendered public pages. Outside Next (seed and import scripts) there is no page cache to
 *  refresh, so the call is skipped quietly; the hourly revalidate covers anything missed. */
async function refreshSite() {
  try { (await import('next/cache')).revalidatePath('/', 'layout') } catch { /* not running inside Next */ }
}

const secret = process.env.PAYLOAD_SECRET
if (!secret || secret.length < 32) throw new Error('Set PAYLOAD_SECRET to a secure value of at least 32 characters.')
if (process.env.VERCEL && !process.env.DATABASE_URL) throw new Error('Set DATABASE_URL to a persistent PostgreSQL database on Vercel.')

export default buildConfig({
  secret,
  admin: {
    user: 'staff', dateFormat: 'd MMM yyyy, h:mm a',
    meta: { titleSuffix: ' · PCI Cables', icons: [{ rel: 'icon', type: 'image/png', url: '/media/brand/pci-logo-512.png' }] },
    components: { graphics: { Logo: '/components/admin/brand#Logo', Icon: '/components/admin/brand#Icon' }, views: { dashboard: { Component: '/components/admin/dashboard#Dashboard' } } },
    importMap: { importMapFile: path.resolve('app/(cms)/admin/importMap.js') },
  },
  routes: { admin: '/admin', api: '/api/cms' },
  graphQL: { disable: true },
  typescript: { autoGenerate: false },
  email: () => ({
    name: 'pci-resend',
    defaultFromName: 'PCI Cables',
    defaultFromAddress: process.env.MAIL_FROM || 'no-reply@pcicablesindustries.com',
    async sendEmail(message) {
      if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) throw new APIError('This website cannot send email yet. Ask another staff member to set a new password for you under Staff accounts.', 503, null, true)
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer '+process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...message, from: process.env.MAIL_FROM }),
        signal: AbortSignal.timeout(6000),
      })
      if (!res.ok) throw new Error('Email delivery failed.')
      return res.json()
    },
  }),
  db: process.env.DATABASE_URL
    ? postgresAdapter({ pool: { connectionString: process.env.DATABASE_URL }, push: false, migrationDir: path.resolve('migrations') })
    : sqliteAdapter({ client: { url: process.env.SQLITE_URL || 'file:.data/pci.sqlite' } }),
  collections: [
    {
      slug: 'inquiries', labels: { singular: 'Enquiry', plural: 'Enquiries' }, defaultSort: '-createdAt',
      access: { ...staff, create: () => false },
      admin: {
        group: 'Inbox', useAsTitle: 'name', hideAPIURL: true,
        defaultColumns: ['name','kind','company','product','status','createdAt'],
        listSearchableFields: ['name','email','phone','company','product','message'],
        description: 'Messages sent through the website forms.', pagination: { defaultLimit: 25 },
        components: { beforeListTable: [{ path: '/components/admin/list-tabs#ListTabs', clientProps: { collection: 'inquiries', tabs: [
          { label: 'All' }, { label: 'New', field: 'status', value: 'new' },
          ...inquiryKinds.map(kind => ({ label: kind.plural, field: 'kind', value: kind.value })),
        ] } }] },
      },
      // Staff can try a department alert again when the first one was not delivered.
      endpoints: [{ path: '/:id/alert', method: 'post', handler: async (req) => {
        if (!req.user) return Response.json({ error: 'Sign in first.' }, { status: 401 })
        const entry = await req.payload.findByID({ collection: 'inquiries', id: String(req.routeParams?.id), disableErrors: true, depth: 0 })
        if (!entry) return Response.json({ error: 'This enquiry no longer exists.' }, { status: 404 })
        const sent = await sendInquiryAlert(req.payload, { id: entry.id, kind: String(entry.kind) }, '/' + Date.now())
        return Response.json({ ok: sent }, { status: sent ? 200 : 502 })
      } }],
      fields: [
        { name: 'summary', type: 'ui', admin: { components: { Field: '/components/admin/contact-card#ContactCard' }, disableListColumn: true } },
        { name: 'notes', label: 'Staff notes', type: 'textarea', admin: { description: 'Only staff see this: who is handling it, what was quoted, the next step.', rows: 4 } },
        { name: 'status', type: 'select', options: inquiryStatuses, defaultValue: 'new', admin: { position: 'sidebar', isClearable: false, components: { Cell: '/components/admin/cells#StatusCell' }, description: 'Choose, then Save.' } },
        // What the visitor sent. Written by the form only, so the record stays as it was received.
        { type: 'collapsible', label: 'Submitted details', admin: { initCollapsed: true }, fields: [
          { name: 'kind', label: 'Type', type: 'select', options: inquiryKinds.map(({ value, label }) => ({ value, label })), required: true, access: submitted },
          { name: 'name', type: 'text', required: true, access: submitted },
          { name: 'email', type: 'email', required: true, access: submitted },
          { name: 'phone', type: 'text', access: submitted },
          { name: 'company', type: 'text', access: submitted, admin: { components: { Cell: '/components/admin/cells#TextCell' } } },
          { name: 'product', type: 'text', access: submitted, admin: { components: { Cell: '/components/admin/cells#ProductCell' } } },
          { name: 'message', type: 'textarea', required: true, access: submitted },
          { name: 'emailStatus', label: 'Email alert', type: 'select', options: alertStatuses, defaultValue: 'not-configured', access: submitted, admin: { components: { Cell: '/components/admin/cells#AlertCell' } } },
          { name: 'source', label: 'Sent from page', type: 'text', access: submitted },
          { name: 'legacyId', label: 'Old website ID', type: 'text', unique: true, access: submitted, admin: { condition: (data) => Boolean(data?.legacyId) } },
        ] },
        { name: 'submitterKey', type: 'text', index: true, hidden: true },
      ],
    },
    {
      // One record per page of the website. The pages themselves live in the code, so records are edited, not added or removed.
      slug: 'site-content', labels: { singular: 'Website page', plural: 'Website pages' }, defaultSort: 'title',
      access: { ...staff, create: () => false, delete: () => false },
      admin: {
        group: 'Website', useAsTitle: 'title', hideAPIURL: true, defaultColumns: ['title','kind','published','updatedAt'], listSearchableFields: ['title','slug','summary'],
        description: 'The heading and introduction of each page. A saved change is live at once.', pagination: { defaultLimit: 50 },
        baseFilter: () => ({ slug: { not_in: retiredRecords } }),
        preview: (doc) => publicPath(String(doc.slug), String(doc.kind)),
        components: { beforeListTable: [{ path: '/components/admin/list-tabs#ListTabs', clientProps: { collection: 'site-content', tabs: [
          { label: 'All' }, ...pageKinds.map(({ plural, value }) => ({ label: plural, field: 'kind', value })),
        ] } }] },
      },
      // Public pages are prerendered: a saved or deleted edit refreshes them straight away.
      hooks: { afterChange: [refreshSite], afterDelete: [refreshSite] },
      fields: [
        { name: 'title', label: 'Heading', type: 'text', required: true },
        { name: 'summary', label: 'Introduction', type: 'textarea', required: true, maxLength: 360, admin: { description: 'Shown under the heading. Up to 360 characters.' } },
        { name: 'html', label: 'Page content (HTML)', type: 'code', admin: { language: 'html', condition: (data) => hasBody(data?.slug), description: 'Leave as it is to keep the designed page. Changed content is added to the page.' } },
        { name: 'published', label: 'Use this text on the website', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar', components: { Cell: '/components/admin/cells#UsedCell' }, description: 'Switched off, the page shows its original text. The page itself stays online.' } },
        { name: 'kind', label: 'Type', type: 'select', options: pageKinds.map(({ value, label }) => ({ value, label })), required: true, admin: { readOnly: true, position: 'sidebar' } },
        { name: 'slug', label: 'Page reference', type: 'text', required: true, unique: true, index: true, admin: { readOnly: true, position: 'sidebar' } },
      ],
    },
    {
      slug: 'staff', labels: { singular: 'Staff account', plural: 'Staff accounts' },
      auth: { cookies: { sameSite: 'Lax', secure: Boolean(process.env.VERCEL) }, maxLoginAttempts: 5 }, access: staff,
      admin: { group: 'Settings', useAsTitle: 'email', hideAPIURL: true, defaultColumns: ['email','name','updatedAt'], description: 'People who can sign in here. Everyone listed can read enquiries and edit the website.' },
      hooks: { beforeDelete: [async ({ req }) => {
        // Without any account nobody could open the inbox.
        if ((await req.payload.count({ collection: 'staff', req })).totalDocs <= 1) throw new APIError('This is the only staff account. Add another before deleting it.', 400, null, true)
      }] },
      fields: [{ name: 'name', type: 'text' }],
    },
  ],
})
