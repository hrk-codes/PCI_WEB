/**
 * PCI's milestones, oldest first: the published chronology (pcicablesindustries.com/achievements/) together with the
 * company news list (content/news-brief.ts), as one timeline. `first` marks a first for PCI.
 */
export type MilestoneKind = 'Company' | 'Order' | 'Delivered' | 'Export' | 'Event'

export type Milestone = {
  /** ISO date, month or year, for sorting and the <time> element. */
  date: string
  month?: string
  kind: MilestoneKind
  first?: boolean
  title: string
  detail: string
  link?: { label: string; href: string }
}

export const milestoneKinds: Record<MilestoneKind, string> = {
  Company: 'Company',
  Order: 'Order won',
  Delivered: 'Delivered',
  Export: 'Export',
  Event: 'Event',
}

/** The founding years share one chapter on the timeline. */
export const milestoneChapter = (date: string) => date.slice(0, 4) < '2020' ? '2013–19' : date.slice(0, 4)

/** One line for each chapter, shown beside its milestones. */
export const milestoneYears: Record<string, string> = {
  '2013–19': 'From the first cables to overhead conductors.',
  '2022': 'First exports, to Uganda and Nepal.',
  '2023': 'New alloys, rail projects and Nigeria.',
  '2024': 'Bigger orders and new conductor types.',
  '2025': 'ELECRAMA and the first 33 kV covered conductor.',
}

export const milestones: Milestone[] = [
  { date: '2013-09-06', month: '6 Sep', kind: 'Company', first: true, title: 'PCI Cables is founded', detail: 'The journey begins in Dankuni, West Bengal.' },
  { date: '2014', kind: 'Company', first: true, title: 'Cable manufacturing begins', detail: 'PCI starts manufacturing and supplying cables.' },
  { date: '2019', kind: 'Company', first: true, title: 'Conductors join the range', detail: 'PCI starts manufacturing and supplying overhead conductors.' },
  { date: '2022', kind: 'Delivered', first: true, title: 'First 61-strand conductor', detail: 'The first order for a 61-strand conductor is completed.' },
  { date: '2022-06', month: 'Jun', kind: 'Export', first: true, title: 'First conductor export', detail: 'Conductors for UETCL, Uganda.' },
  { date: '2022-10', month: 'Oct', kind: 'Export', first: true, title: 'First cable export', detail: 'Cables for the Nepal Electricity Authority.' },
  { date: '2023-07', month: 'Jul', kind: 'Delivered', first: true, title: 'First AL-59 conductor', detail: 'The first AL-59 aluminium alloy conductor order is completed.', link: { label: 'AL-59', href: '/products/al-59/' } },
  { date: '2023-09', month: 'Sep', kind: 'Order', first: true, title: 'First order from IRCON', detail: '₹31 million of AAC and ACSR conductor for the Delhi–Ghaziabad–Meerut Rapid Metro.' },
  { date: '2023-10', month: 'Oct', kind: 'Delivered', title: 'Conductor for the Rapid Metro', detail: 'The first consignment is dispatched for the Delhi–Ghaziabad–Meerut RRTS.' },
  { date: '2023-12', month: 'Dec', kind: 'Export', first: true, title: 'First 91-strand conductor', detail: '800 sq mm AAAC for the Transmission Company of Nigeria.' },
  { date: '2024-01', month: 'Jan', kind: 'Export', first: true, title: 'First GSW wire order', detail: 'Galvanised steel wire for a transmission project in Nigeria.' },
  { date: '2024-02', month: 'Feb', kind: 'Order', first: true, title: 'First ACSR Moose order', detail: 'From Jharkhand Urja Sancharan Nigam Ltd.', link: { label: 'ACSR', href: '/products/acsr/' } },
  { date: '2024-02', month: 'Feb', kind: 'Order', title: 'RVNL order for the Mumbai Metro', detail: 'ACSR (OPC/BEC) 93.3 sq mm conductor for Rail Vikas Nigam Ltd.', link: { label: 'Read the story', href: '/blog/received-order-from-rvnl/' } },
  { date: '2024-03', month: 'Mar', kind: 'Order', first: true, title: 'First ECO Panther order', detail: 'For a renewable energy project in Madhya Pradesh.', link: { label: 'Read the story', href: '/blog/first-order-of-eco-panther-conductor/' } },
  { date: '2024-06', month: 'Jun', kind: 'Delivered', title: 'ECO Panther order completed', detail: 'PCI completes its first ECO Panther conductor order.', link: { label: 'ECO Panther', href: '/products/eco-panther/' } },
  { date: '2024-08', month: 'Aug', kind: 'Order', title: '₹437.5 million from RVNL', detail: 'Conductors and earth wire for Rail Vikas Nigam Ltd.' },
  { date: '2024-12', month: 'Dec', kind: 'Delivered', first: true, title: 'First MVCC order', detail: 'Medium voltage covered conductor, ACS Rabbit (52.8 sq mm).', link: { label: 'MVCC', href: '/products/covered-conductor/' } },
  { date: '2025-02', month: 'Feb', kind: 'Event', title: 'PCI at ELECRAMA 2025', detail: 'Cables, conductors and earth wire on show at India Expo Mart, Greater Noida.', link: { label: 'Read the story', href: '/blog/pci-have-participated-at-elecrama-2025/' } },
  { date: '2025-09', month: 'Sep', kind: 'Delivered', first: true, title: 'First 33 kV covered conductor', detail: '33 kV, 353 sq mm covered conductor completed.', link: { label: 'MVCC', href: '/products/covered-conductor/' } },
]
