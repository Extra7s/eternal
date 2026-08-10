import Hero from '../components/Hero'
import TextDivider from '../components/TextDivider'
import WatchSequence from '../components/WatchSequence'
import MoveWithIntention from '../components/MoveWithIntention'
import CraftPanels from '../components/CraftPanels'
import WatchParts from '../components/WatchParts'
import FloatingWatch from '../components/FloatingWatch'
import Priorities from '../components/Priorities'

/**
 * SECTION ORDER MATTERS.
 *
 * <FloatingWatch /> is a zero-height pinned overlay that flies over the sections
 * *above* it and lands in the empty column of <Priorities />. Move it and the
 * flight path changes. Everything else is a normal document-flow section.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <TextDivider />
      <WatchSequence />
      <MoveWithIntention />
      <CraftPanels />
      <WatchParts />
      <FloatingWatch />
      <Priorities />
    </>
  )
}