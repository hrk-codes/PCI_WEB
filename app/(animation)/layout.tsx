import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import './stage.css'

export default function AnimationLayout({ children }: { children: ReactNode }) {
  // Render stages for local work only (see tools/); the published site answers 404 here.
  if (process.env.NODE_ENV === 'production') notFound()
  return <html lang="en-IN"><body>{children}</body></html>
}
