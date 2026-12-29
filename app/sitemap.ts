import type { MetadataRoute } from 'next'
import { articles, catalogue, publicDocs, siteUrl } from '@/lib/content'

// Neither a build timestamp nor a publication date tells us when the content last changed.
// Omit optional lastmod until the CMS tracks significant changes across all page dependencies.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/', '/request-quote/', '/privacy/',
    ...publicDocs.map(d => '/' + d.slug + '/'),
    ...catalogue.map(p => '/products/' + p.slug + '/'),
    ...articles.map(d => '/blog/' + d.slug + '/'),
  ]
  return paths.map(path => ({url: siteUrl + path}))
}
