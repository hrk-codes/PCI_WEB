import type { UIFieldServerComponent } from 'payload'
import { alertStatuses, canAlert, inquiryKinds, labelOf } from '@/lib/inquiries'
import { Pill, productName } from './cells'
import { ResendAlert } from './resend-alert'

export const receivedAt = (value: unknown) => value ? new Date(String(value)).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''

/** The top of an enquiry: who wrote, about what, and the ways to answer. */
export const ContactCard: UIFieldServerComponent = ({ data, id }) => {
  const kind = inquiryKinds.find(entry => entry.value === data?.kind)
  if (!data || !id || !kind) return null
  const phone = String(data.phone || '')
  const subject = `PCI Cables: your ${kind.label.toLowerCase()}${data.product ? ' for ' + productName(data.product) : ''}`
  return <section className="pci-contact" aria-label="Enquiry summary">
    <p className="pci-contact__meta"><strong>{kind.label}</strong><span>For {kind.team}</span><span>{receivedAt(data.createdAt)}</span></p>
    {data.company ? <p>Company: <strong>{data.company}</strong></p> : null}
    {data.product ? <p>Product: <strong>{productName(data.product)}</strong></p> : null}
    <blockquote>{data.message}</blockquote>
    <p className="pci-contact__actions">
      <a className="pci-button" href={`mailto:${data.email}?subject=${encodeURIComponent(subject)}`}>Reply to {data.email}</a>
      {phone ? <a className="pci-button pci-button--quiet" href={'tel:' + phone.replace(/[^+\d]/g, '')}>Call {phone}</a> : null}
    </p>
    <p className="pci-contact__alert">Email alert to {kind.team}: <Pill value={String(data.emailStatus)} label={labelOf(alertStatuses, data.emailStatus)}/>
      {['failed', 'pending', 'not-configured'].includes(data.emailStatus) && canAlert(data.kind) ? <ResendAlert id={id}/> : null}</p>
  </section>
}
