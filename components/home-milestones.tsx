import { MilestoneRun } from './milestone-run'
import { Kicker, TextLink } from './site'
import styles from './home-milestones.module.css'

// A selection from the company chronology on /achievements/.
const stops = [
  { year: '2013', label: 'Founded in Dankuni' },
  { year: '2014', label: 'Cable production begins' },
  { year: '2019', label: 'Overhead conductors added' },
  { year: '2022', label: 'First exports' },
  { year: '2026', label: 'First major HTLS order' },
]

export function HomeMilestones() {
  return <section className={`section ${styles.milestones}`} aria-labelledby="home-milestones">
    <div className="wrap section-top">
      <div>
        <Kicker>Company milestones</Kicker>
        <h2 id="home-milestones">From Dankuni to the grid.</h2>
      </div>
      <TextLink href="/achievements/">All milestones</TextLink>
    </div>
    <MilestoneRun stops={stops}/>
  </section>
}
