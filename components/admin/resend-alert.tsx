'use client'
import { useState } from 'react'
import { toast } from '@payloadcms/ui'

export function ResendAlert({ id }: { id: number | string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  async function send() {
    setState('sending')
    const ok = await fetch(`/api/cms/inquiries/${id}/alert/`, { method: 'POST', credentials: 'same-origin' }).then(response => response.ok, () => false)
    setState(ok ? 'sent' : 'idle')
    if (ok) toast.success('Email alert sent.')
    else toast.error('The alert could not be delivered. The enquiry is still saved here.')
  }
  return <button type="button" className="pci-link" disabled={state !== 'idle'} onClick={send}>{state === 'sent' ? 'Sent now' : state === 'sending' ? 'Sending…' : 'Send it again'}</button>
}
