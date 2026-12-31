/** How each Site pages record in the staff area connects to the public website. */

/** Old WordPress pages and posts no longer on this website; their records stay in the database but out of the staff list. */
export const retiredRecords = ['epc', 'news', 'received-order-from-rvnl']

/** Pages whose main content is designed in the code: staff edit the heading and introduction, not a page body. */
const designed = ['home', 'products', 'cables', 'conductors', 'earth-wire', 'management', 'press-releases', 'turnover', 'blog', 'request-quote', 'contact-us', 'career', 'vendor-registration', 'privacy']
export const hasBody = (slug: unknown) => !designed.includes(String(slug))

export function publicPath(slug: string, kind: string) {
  if (kind === 'home') return '/'
  if (kind === 'product') return '/products/' + slug.replace(/^product:/, '') + '/'
  return (kind === 'article' ? '/blog/' : '/') + slug + '/'
}
