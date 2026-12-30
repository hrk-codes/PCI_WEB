import Link from 'next/link'
import type { AdminViewServerProps } from 'payload'
import { Gutter } from '@payloadcms/ui'
import { inquiryKinds, inquiryStatuses, labelOf, missingAlertSettings } from '@/lib/inquiries'
import { Pill, productName } from './cells'
import { receivedAt } from './contact-card'

const list = (collection: string, field?: string, value?: string) => `/admin/collections/${collection}/` + (field ? '?' + new URLSearchParams({ [`where[or][0][and][0][${field}][equals]`]: value! }) : '')

/** The staff start page: what arrived, who it is for, and what still needs an answer. */
export async function Dashboard({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult, cms = req.payload
  const access = { req, overrideAccess: false } as const
  const count = (where = {}) => cms.count({ collection: 'inquiries', where, ...access }).then(result => result.totalDocs)
  const [kinds, open, undelivered, latest] = await Promise.all([
    Promise.all(inquiryKinds.map(async kind => {
      const [fresh, total] = await Promise.all([count({ and: [{ kind: { equals: kind.value } }, { status: { equals: 'new' } }] }), count({ kind: { equals: kind.value } })])
      return { ...kind, fresh, total }
    })),
    count({ status: { equals: 'reviewing' } }),
    count({ emailStatus: { equals: 'failed' } }),
    cms.find({ collection: 'inquiries', sort: '-createdAt', limit: 8, depth: 0, ...access }),
  ])
  const fresh = kinds.reduce((sum, kind) => sum + kind.fresh, 0), missing = missingAlertSettings()
  return <Gutter className="pci-dashboard">
    <header><h1>Enquiries</h1><p>{fresh ? `${fresh} new to answer` : 'Nothing new to answer'}{open ? `, ${open} in progress` : ''}.</p></header>
    {undelivered > 0 && <p className="pci-notice" data-tone="warning"><strong>{undelivered} email alert{undelivered === 1 ? ' was' : 's were'} not delivered.</strong> The enquiries are saved. <Link href={list('inquiries', 'emailStatus', 'failed')}>See them</Link></p>}
    {missing.length > 0 && <p className="pci-notice"><strong>Email alerts are not fully set up.</strong> Every enquiry is saved here, so check this page each day. Settings to add on the server: {missing.join(', ')}.</p>}
    <ul className="pci-kinds">{kinds.map(kind => <li key={kind.value}><Link href={list('inquiries', 'kind', kind.value)} data-new={kind.fresh > 0 || undefined}>
      <span>{kind.plural}</span><strong>{kind.fresh}<small> new</small></strong><em>{kind.total} in total, for {kind.team}</em></Link></li>)}</ul>
    <section aria-labelledby="pci-latest"><div className="pci-heading"><h2 id="pci-latest">Latest</h2><Link href={list('inquiries')}>All enquiries</Link></div>
      {latest.docs.length ? <div className="pci-scroll"><table className="pci-table"><thead><tr><th scope="col">From</th><th scope="col">Type</th><th scope="col">Product</th><th scope="col">Received</th><th scope="col">Status</th></tr></thead>
        <tbody>{latest.docs.map(entry => <tr key={entry.id}>
          <td><Link href={`/admin/collections/inquiries/${entry.id}/`}>{String(entry.name)}</Link>{entry.company ? <small>{String(entry.company)}</small> : null}</td>
          <td>{labelOf(inquiryKinds, entry.kind)}</td><td>{entry.product ? productName(entry.product) : '–'}</td><td>{receivedAt(entry.createdAt)}</td>
          <td><Pill value={String(entry.status || 'new')} label={labelOf(inquiryStatuses, entry.status || 'new')}/></td></tr>)}</tbody></table></div>
        : <p>No enquiries yet. Messages from the website forms appear here.</p>}
    </section>
    <section aria-labelledby="pci-website"><div className="pci-heading"><h2 id="pci-website">Website text</h2><a href="/" target="_blank" rel="noopener">View the website</a></div>
      <ul className="pci-links">{[['Homepage', 'home'], ['Products', 'product'], ['Pages', 'page'], ['Blog posts', 'article']].map(([label, kind]) => <li key={kind}><Link href={list('site-content', 'kind', kind)}>{label}</Link></li>)}<li><Link href={list('staff')}>Staff accounts</Link></li></ul>
    </section>
  </Gutter>
}
