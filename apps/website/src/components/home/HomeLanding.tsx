import { useEffect, useRef } from 'react'
import { HomeHero } from './HomeHero'
import { HomeShowcase } from './HomeShowcase'
import { HomeBlocks } from './HomeBlocks'
import { HomeBand } from './HomeBand'
import { HomeWhy } from './HomeWhy'
import { HomeQuick } from './HomeQuick'
import { HomeFeatures } from './HomeFeatures'
import { HomePackages } from './HomePackages'
import { HomeAgents } from './HomeAgents'
import { HomePlay } from './HomePlay'
import { HomeBlitz } from './HomeBlitz'
import { HomeCompare } from './HomeCompare'
import { HomeClose } from './HomeClose'

export function HomeLanding() {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const onPointerMove = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>('.fx-spotlight')
      if (!card) return
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`)
      card.style.setProperty('--my', `${event.clientY - rect.top}px`)
    }

    root.addEventListener('pointermove', onPointerMove, { passive: true })

    // Pause CSS animations in sections that are scrolled out of view.
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        entry.target.classList.toggle('is-offscreen', !entry.isIntersecting)
      }
    })
    root
      .querySelectorAll('.home-wrap > *')
      .forEach((section: Element) => observer?.observe(section))

    return () => {
      root.removeEventListener('pointermove', onPointerMove)
      observer?.disconnect()
    }
  }, [])

  return (
    <main ref={rootRef} className="home-landing">
      <div className="home-wrap">
        <HomeHero />
        <HomeShowcase />
        <HomeBlocks />
        <HomeBand />
        <HomeWhy />
        <HomeQuick />
        <HomeFeatures />
        <HomePackages />
        <HomeAgents />
        <HomePlay />
        <HomeBlitz />
        <HomeCompare />
        <HomeClose />
      </div>
    </main>
  )
}
