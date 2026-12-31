import Link from 'next/link'
import { Arrow, Picture } from '@/components/site'
import { catalogue, families, editedMany } from '@/lib/content'
type Item = typeof catalogue[number]
export function productImage(product: Item) {
  const imageName = product.slug === 'aerial-bunched-cable' ? 'aerial-bunched-cable-seamless' : product.slug === 'control-cable' ? 'control-cable-copper' : ['pvc-power-cable', 'lt-xlpe-cable'].includes(product.slug) ? `${product.slug}-sector` : product.slug
  return `/media/products/${imageName}.webp`
}

export async function ProductGrid({ items, feature = false }: { items: Item[]; feature?: boolean }) {
  const titles = await editedMany(items.map(item => 'product:'+item.slug))
  return <div className={'product-grid '+(feature?'feature-grid':'')}>{items.map(item=><Link className="product-card" key={item.slug} href={'/products/'+item.slug+'/'}>
    <div className="product-image"><Picture src={productImage(item)} alt="" sizes="(max-width: 700px) 50vw, 25vw"/></div>
    <div className="product-label">{feature && <small>{families[item.family]}</small>}<strong>{titles.get('product:'+item.slug)?.title || item.name}</strong><Arrow diagonal/></div>
  </Link>)}</div>
}
export const articleImages: Record<string,string> = { 'pci-have-participated-at-elecrama-2025':'event.webp', 'received-order-from-rvnl':'rail.webp', 'first-order-of-eco-panther-conductor':'eco-news.webp' }
