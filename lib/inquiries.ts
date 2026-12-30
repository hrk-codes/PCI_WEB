import type { Payload } from 'payload'

/** The four kinds of message the website collects, in the order the staff inbox lists them. `mailbox` names the
 *  setting that holds the department's address for alerts. */
export const inquiryKinds = [
  { value: 'quote', label: 'Quote request', plural: 'Quote requests', team: 'Sales', mailbox: 'SALES_EMAIL' },
  { value: 'contact', label: 'Contact message', plural: 'Contact messages', team: 'Sales', mailbox: 'SALES_EMAIL' },
  { value: 'career', label: 'Job application', plural: 'Job applications', team: 'HR', mailbox: 'HR_EMAIL' },
  { value: 'vendor', label: 'Vendor registration', plural: 'Vendor registrations', team: 'Purchase', mailbox: 'PROCUREMENT_EMAIL' },
] as const
export const inquiryStatuses = [{ value: 'new', label: 'New' }, { value: 'reviewing', label: 'In progress' }, { value: 'closed', label: 'Done' }]
export const alertStatuses = [
  { value: 'not-configured', label: 'Not set up' }, { value: 'pending', label: 'Sending' }, { value: 'sent', label: 'Sent' },
  { value: 'failed', label: 'Not delivered' }, { value: 'historical', label: 'Imported record' },
]
export const labelOf = (options: readonly { value: string; label: string }[], value: unknown) => options.find(option => option.value === value)?.label ?? String(value ?? '')

/** Settings still missing before every department receives alerts. Empty when alerts are ready. */
export const missingAlertSettings = () => [...new Set(['RESEND_API_KEY', 'MAIL_FROM', ...inquiryKinds.map(kind => kind.mailbox)])].filter(name => !process.env[name])

function alertRecipient(kind: string) {
  const mailbox = inquiryKinds.find(entry => entry.value === kind)?.mailbox
  return process.env.RESEND_API_KEY && process.env.MAIL_FROM && mailbox ? process.env[mailbox] : undefined
}
export const canAlert = (kind: string) => Boolean(alertRecipient(kind))

/** Tell the department that a saved record is waiting, and note the outcome on the record. The email carries a link and
 *  no personal details; those stay in the private inbox. Never throws: the record is already safe. */
export async function sendInquiryAlert(cms: Payload, entry: { id: number | string; kind: string }, attempt = '') {
  const to = alertRecipient(entry.kind)
  if (!to) return false
  const label = labelOf(inquiryKinds, entry.kind)
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://pcicablesindustries.com').replace(/\/$/, '')
  let sent = false
  try {
    const result = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'pci-inquiry/' + entry.id + attempt },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject: 'PCI website: new ' + label.toLowerCase(),
        text: `A new ${label.toLowerCase()} is waiting in the PCI website inbox.\n\nOpen it (staff sign-in needed):\n${site}/admin/collections/inquiries/${entry.id}/\n\nReference: ${entry.id}` }),
      signal: AbortSignal.timeout(6000),
    })
    sent = result.ok
  } catch { /* Recorded below as not delivered. */ }
  await cms.update({ collection: 'inquiries', id: entry.id, data: { emailStatus: sent ? 'sent' : 'failed' } }).catch(() => console.error('Could not update inquiry notification status'))
  return sent
}
