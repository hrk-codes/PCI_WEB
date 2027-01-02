import type { Metadata } from 'next'
import { HeaderLogoStage } from '@/components/header-logo-stage'

export const metadata: Metadata = {
  title: 'PCI header logo stage',
  description: 'Stage for rendering the animated logo in the site header.',
  robots: { index: false, follow: false },
}

export default function Page() { return <HeaderLogoStage/> }
