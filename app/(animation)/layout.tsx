import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import './preview.css'

export default function AnimationLayout({ children }: { children: ReactNode }) {
  // Render stages and reviews for local work only; the published site answers 404 here.
  if (process.env.NODE_ENV === 'production') notFound()
  return <html lang="en-IN"><body>{children}</body></html>
}
