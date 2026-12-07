import { useState, useRef, useEffect } from 'react'
import { withBase } from '@/lib/content'
import { highlightTypeScript } from './home-highlight'
import { showcase } from './home.content'
import { HomeIcon } from './HomeIcon'
import { LiquidGlass } from './LiquidGlass'

const ICON_BY_TAB: Record<
  string,
  | 'query'
  | 'arrow'
  | 'error'
  | 'shield'
  | 'refresh'
  | 'devtools'
  | 'server'
  | 'stream'
  | 'bolt'
  | 'upload'
  | 'link'
  | 'code'
> = {
  query: 'query',
  migrate: 'arrow',
  errors: 'error',
  status: 'shield',
  refresh: 'refresh',
  devtools: 'devtools',
  ssr: 'server',
  sse: 'stream',
  realtime: 'bolt',
  upload: 'upload',
  trpc: 'link',
  openapi: 'code',
}

export function HomeShowcase() {
  const [activeId, setActiveId] = useState(showcase[0]?.id ?? 'query')
  const [fileIndex, setFileIndex] = useState(0)
  const [panelKey, setPanelKey] = useState(0)
  const layoutRef = useRef<HTMLDivElement>(null)

  const active = showcase.find((item) => item.id === activeId) ?? showcase[0]
  const activeFile = active?.files[fileIndex] ?? active?.files[0]

  const highlighted = activeFile ? highlightTypeScript(activeFile.code) : ''
  const highlightedOutput = active ? highlightTypeScript(active.output.code) : ''

  const migrateHref = withBase('/guide/migrate')

  // Picking a tab after scrolling into a long snippet brings the new one in from its first line.
  const scrollToPanelStart = () => {
    if (!layoutRef.current) return
    const navHeight =
      Number.parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--vp-nav-height'),
      ) || 64
    const top = layoutRef.current.getBoundingClientRect().top + window.scrollY - navHeight - 16
    if (window.scrollY <= top + 1) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  const selectTab = (id: string) => {
    if (id === activeId) return
    setActiveId(id)
    setFileIndex(0)
    setPanelKey((k) => k + 1)
    scrollToPanelStart()
  }

  const selectFile = (index: number) => {
    setFileIndex(index)
    setPanelKey((k) => k + 1)
    scrollToPanelStart()
  }

  return (
    <section className="home-showcase" aria-label="What tanstack-fetch gives you">
      <div className="home-section-head">
        <p className="home-eyebrow">What you get</p>
        <h2>One client, every call site.</h2>
        <p className="home-lead">
          Replace axios, ky, ofetch, or raw fetch with one
          <code>createFetch</code>
          client — same
          <code>queryFn</code>
          shape on React, Vue, Nuxt, Next.js, Solid, Angular, Svelte, and SvelteKit.
          <a href={withBase('/guide/migrate')}>Migrate guide + CLI</a>
        </p>
      </div>

      <div ref={layoutRef} className="sc-layout">
        <div
          className="sc-nav"
          role="tablist"
          aria-orientation="vertical"
          aria-label="Capabilities"
        >
          {showcase.map((item) => (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              className={`sc-nav-item${item.id === activeId ? ' is-active' : ''}`}
              aria-selected={item.id === activeId}
              aria-controls="sc-panel"
              onClick={() => selectTab(item.id)}
            >
              <span className="sc-nav-icon">
                <HomeIcon name={ICON_BY_TAB[item.id] ?? 'code'} />
              </span>
              <span className="sc-nav-text">{item.label}</span>
            </button>
          ))}
        </div>

        <LiquidGlass
          id="sc-panel"
          className="sc-window"
          role="tabpanel"
          aria-labelledby={`tab-${activeId}`}
          radius={22}
          scale={-70}
        >
          <div className="sc-window-bar">
            <span className="sc-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <div className="sc-files">
              {active?.files.map((file, index) => (
                <button
                  key={file.name}
                  type="button"
                  className={`sc-file${index === fileIndex ? ' is-active' : ''}`}
                  title={file.name}
                  onClick={() => selectFile(index)}
                >
                  <HomeIcon name="code" />
                  <span className="sc-file-name">{file.name}</span>
                </button>
              ))}
            </div>
            <span className="sc-lang">TS</span>
          </div>

          {active && <p className="sc-lead">{active.lead}</p>}

          <div key={panelKey} className="sc-body home-split-anim">
            <pre className="sc-code">
              <code dangerouslySetInnerHTML={{ __html: highlighted }} />
            </pre>
            <div className="sc-output">
              <div className="sc-output-bar">
                <span className="sc-output-dot" aria-hidden="true" />
                {active?.output.name}
                <em>output</em>
              </div>
              <pre>
                <code dangerouslySetInnerHTML={{ __html: highlightedOutput }} />
              </pre>
            </div>
          </div>
        </LiquidGlass>
      </div>
    </section>
  )
}
