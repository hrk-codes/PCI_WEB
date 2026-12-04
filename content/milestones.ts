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
  detail?: string
  link?: { label: string; href: string }
}

export const milestoneKinds: Record<MilestoneKind, string> = {
  Company: 'Company',
  Order: 'Order',
  Delivered: 'Delivery',
  Export: 'Export',
  Event: 'Event',
}

/** The founding years share one chapter on the timeline. */
export const milestoneChapter = (date: string) => date.slice(0, 4) < '2020' ? '2013–19' : date.slice(0, 4)

/** One line for each chapter, shown beside its milestones. */
export const milestoneYears: Record<string, string> = {
  '2013–19': 'Founding and manufacturing',
  '2022': 'First exports',
  '2023': 'New alloys and rail projects',
  '2024': 'New orders and conductor types',
  '2025': 'Exhibition and 33 kV milestone',
  '2026': 'High-temperature conductors',
}

export const milestones: Milestone[] = [
  { date: '2013-09-06', month: '6 Sep', kind: 'Company', first: true, title: 'PCI Cables is founded', detail: 'Dankuni, West Bengal.' },
  { date: '2014', kind: 'Company', first: true, title: 'Cable manufacturing begins' },
  { date: '2019', kind: 'Company', first: true, title: 'Overhead conductor manufacturing begins' },
  { date: '2022', kind: 'Delivered', first: true, title: 'First 61-strand conductor completed' },
  { date: '2022-06', month: 'Jun', kind: 'Export', first: true, title: 'First conductor export', detail: 'UETCL, Uganda.' },
  { date: '2022-10', month: 'Oct', kind: 'Export', first: true, title: 'First cable export', detail: 'Nepal Electricity Authority.' },
  { date: '2023-07', month: 'Jul', kind: 'Delivered', first: true, title: 'First AL-59 conductor completed', link: { label: 'AL-59', href: '/products/al-59/' } },
  { date: '2023-09', month: 'Sep', kind: 'Order', first: true, title: 'First order from IRCON', detail: '₹3.1 crore of AAC and ACSR for the Delhi–Ghaziabad–Meerut RRTS.' },
  { date: '2023-10', month: 'Oct', kind: 'Delivered', title: 'First RRTS consignment dispatched', detail: 'Delhi–Ghaziabad–Meerut corridor.' },
  { date: '2023-12', month: 'Dec', kind: 'Export', first: true, title: 'First 91-strand conductor', detail: '800 mm² AAAC for the Transmission Company of Nigeria.' },
  { date: '2024-01', month: 'Jan', kind: 'Export', first: true, title: 'First galvanised steel wire order', detail: 'Transmission project in Nigeria.' },
  { date: '2024-02', month: 'Feb', kind: 'Order', first: true, title: 'First ACSR Moose order', detail: 'Jharkhand Urja Sancharan Nigam Ltd.', link: { label: 'ACSR', href: '/products/acsr/' } },
  { date: '2024-02', month: 'Feb', kind: 'Order', title: 'RVNL order for Mumbai Metro', detail: '93.3 mm² ACSR (OPC/BEC) for Rail Vikas Nigam Ltd.', link: { label: 'Read update', href: '/blog/received-order-from-rvnl/' } },
  { date: '2024-03', month: 'Mar', kind: 'Order', first: true, title: 'First ECO Panther order', detail: 'Renewable energy project in Madhya Pradesh.', link: { label: 'Read update', href: '/blog/first-order-of-eco-panther-conductor/' } },
  { date: '2024-06', month: 'Jun', kind: 'Delivered', title: 'First ECO Panther order completed', link: { label: 'ECO Panther', href: '/products/eco-panther/' } },
  { date: '2024-08', month: 'Aug', kind: 'Order', title: '₹43.75 crore order from RVNL', detail: 'Conductors and earth wire.' },
  { date: '2024-12', month: 'Dec', kind: 'Delivered', first: true, title: 'First MVCC order completed', detail: '52.8 mm² ACS Rabbit covered conductor.', link: { label: 'MVCC', href: '/products/covered-conductor/' } },
  { date: '2025-02', month: 'Feb', kind: 'Event', title: 'PCI at ELECRAMA 2025', detail: 'Cables, conductors and earth wire at India Expo Mart, Greater Noida.', link: { label: 'Read update', href: '/blog/pci-have-participated-at-elecrama-2025/' } },
  { date: '2025-09', month: 'Sep', kind: 'Delivered', first: true, title: 'First 33 kV covered conductor completed', detail: '353 mm² conductor.', link: { label: 'MVCC', href: '/products/covered-conductor/' } },
  {
    date: '2026',
    kind: 'Order',
    first: true,
    title: 'First major HTLS conductor order',
    detail: 'High-temperature, low-sag conductors help increase transmission capacity by carrying more current while limiting sag at elevated temperatures.',
    link: { label: 'HTLS range', href: '/conductors/#htls' },
  },
]
