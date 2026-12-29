import pageCopy from '../content/page-copy.json' with { type: 'json' }

// Match whole seeded records only. Never replace a phrase inside a staff edit or a historical order.
const legacy: Record<string, string> = {
  products: "Power and control cables, service and aerial bunched cables up to 1.1 kV, covered conductors up to 33 kV, overhead conductors for lines up to 800 kV and galvanised earth wire, made at PCI's works in Dankuni, West Bengal.",
  cables: "PCI's power, control and service cables, including aerial bunched cable, LT XLPE cable and covered conductors up to 33 kV.",
  'about-us': 'PCI Cables Industries manufactures PVC and XLPE insulated power and control cables, service and aerial bunched cables up to 1.1 kV, covered conductors up to 33 kV, overhead conductors and earth wire at its works in Dankuni, West Bengal.',
}

export function currentSummary(slug: string, summary: string) {
  if (slug !== 'products' && slug !== 'cables' && slug !== 'about-us') return summary
  return legacy[slug] === summary.trim() ? pageCopy[slug].summary : summary
}
