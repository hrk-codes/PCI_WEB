'use client'
import { useSearchParams } from 'next/navigation'

const key = (field: string) => `where[or][0][and][0][${field}][equals]`
const filtered = (collection: string, field: string, value: string) => `/admin/collections/${collection}/?${new URLSearchParams({ [key(field)]: value })}`

/** One-click filters above a list. Plain links on purpose: the admin's list keeps its old filter and search across
 *  client-side navigation and would mix them with the new tab, hiding records. A page load starts clean. */
export function ListTabs({ collection, tabs }: { collection: string; tabs: { label: string; field?: string; value?: string }[] }) {
  const params = useSearchParams()
  const active = tabs.find(tab => tab.field && params.get(key(tab.field)) === tab.value)
  return <nav className="pci-tabs" aria-label="Filter this list">{tabs.map(tab => {
    const current = tab === active || (!tab.field && !active)
    return <a key={tab.label} href={tab.field ? filtered(collection, tab.field, tab.value!) : `/admin/collections/${collection}/`} aria-current={current ? 'page' : undefined}>{tab.label}</a>
  })}</nav>
}
