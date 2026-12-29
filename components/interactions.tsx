'use client'

import { useState } from 'react'
import Image from 'next/image'
import clientData from '@/content/clients.json'
import styles from './client-directory.module.css'

const groups = Object.keys(clientData) as (keyof typeof clientData)[]

export function Clients() {
  const [active, setActive] = useState(groups[0])
  const clients = clientData[active]

  return <>
    <div className="client-tabs" role="group" aria-label="Client groups">
      {groups.map(label => (
        <button key={label} type="button" aria-pressed={active === label}
          aria-controls="client-logos" onClick={() => setActive(label)}>
          {label}
        </button>
      ))}
    </div>
    <div id="client-logos" aria-live="polite" aria-atomic="true">
      <ul className={styles.logos} aria-label={active} key={active}>
        {clients.map((client, index) => (
          <li key={client.image} className={styles.logo} style={{ animationDelay: index * 32 + 'ms' }}>
            <Image src={client.image} alt={client.name} width={227} height={180} unoptimized />
          </li>
        ))}
      </ul>
    </div>
  </>
}
