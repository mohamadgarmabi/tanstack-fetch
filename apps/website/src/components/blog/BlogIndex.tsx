import { useEffect, useMemo, useRef, useState } from 'react'
import { BlogCard } from './BlogCard'
import { BLOG_CATEGORIES, CATEGORY_META, categoryBySlug, posts } from './blog'

const normalize = (value: string) => value.toLowerCase().normalize('NFKD')

export function BlogIndex() {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest')
  const [ready, setReady] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)

  const categories = BLOG_CATEGORIES.map((label) => ({
    ...CATEGORY_META[label],
    count: posts.filter((post) => post.category === label).length,
  }))

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const post of posts) {
      if (activeCategory && CATEGORY_META[post.category].slug !== activeCategory) continue
      for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag, count]) => ({ tag, count }))
  }, [activeCategory])

  const filtered = useMemo(() => {
    const terms = normalize(query).split(/\s+/).filter(Boolean)
    const result = posts.filter((post) => {
      if (activeCategory && CATEGORY_META[post.category].slug !== activeCategory) return false
      if (activeTags.some((tag) => !post.tags.includes(tag))) return false
      if (!terms.length) return true
      const haystack = normalize([post.title, post.description, post.category, ...post.tags].join(' '))
      return terms.every((term) => haystack.includes(term))
    })
    return sortOrder === 'oldest' ? [...result].reverse() : result
  }, [query, activeCategory, activeTags, sortOrder])

  const hasFilters = Boolean(query.trim() || activeCategory || activeTags.length)
  const featured = !hasFilters && sortOrder === 'newest' ? filtered[0] : undefined
  const gridPosts = featured ? filtered.slice(1) : filtered
  const activeMeta = categoryBySlug(activeCategory)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setQuery(params.get('q') ?? '')
    setActiveCategory(categoryBySlug(params.get('category'))?.slug ?? null)
    setActiveTags((params.get('tags') ?? '').split(',').filter(Boolean))
    setSortOrder(params.get('sort') === 'oldest' ? 'oldest' : 'newest')
    setReady(true)
    const onKey = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement | null)?.closest('input, textarea, [contenteditable="true"]')
      if (event.key === '/' && !typing) {
        event.preventDefault()
        searchInput.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!ready) return
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (activeCategory) params.set('category', activeCategory)
    if (activeTags.length) params.set('tags', activeTags.join(','))
    if (sortOrder === 'oldest') params.set('sort', 'oldest')
    const search = params.toString()
    const next = `${window.location.pathname}${search ? `?${search}` : ''}`
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(window.history.state, '', next)
  }, [ready, query, activeCategory, activeTags, sortOrder])

  const selectCategory = (slug: string | null) => {
    const next = activeCategory === slug ? null : slug
    setActiveCategory(next)
    const available = new Set(
      posts.filter((post) => !next || CATEGORY_META[post.category].slug === next).flatMap((post) => post.tags),
    )
    setActiveTags((tags) => tags.filter((tag) => available.has(tag)))
  }
  const toggleTag = (tag: string) => setActiveTags((tags) => (tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag]))
  const reset = () => {
    setQuery('')
    setActiveCategory(null)
    setActiveTags([])
    setSortOrder('newest')
  }

  return (
    <div className="blog-hub">
      <header className="blog-hero">
        <p className="blog-eyebrow">The tanstack-fetch blog</p>
        <h1 className="blog-hero-title">
          Typed fetching, <span>one article at a time</span>
        </h1>
        <p className="blog-hero-lead">
          Tutorials, framework deep dives, and release notes about data fetching with TanStack Query and <strong>tanstack-fetch</strong>.
        </p>
        <dl className="blog-hero-stats">
          <div>
            <dt>Articles</dt>
            <dd>{posts.length}</dd>
          </div>
          {categories.map((category) => (
            <div key={category.slug}>
              <dt>{category.label}</dt>
              <dd>{category.count}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="blog-controls" aria-label="Filter posts">
        <div className="blog-toolbar">
          <label className="blog-search">
            <span className="visually-hidden">Search posts</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input ref={searchInput} value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder="Search titles, topics, frameworks…" autoComplete="off" />
            <kbd aria-hidden="true">/</kbd>
          </label>
          <label className="blog-sort">
            <span className="visually-hidden">Sort order</span>
            <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        </div>

        <div className="blog-categories" role="group" aria-label="Categories">
          <button type="button" className={`blog-pill${!activeCategory ? ' is-active' : ''}`} aria-pressed={!activeCategory} onClick={() => selectCategory(null)}>
            All <span className="blog-pill-count">{posts.length}</span>
          </button>
          {categories.map((category) => (
            <button
              key={category.slug}
              type="button"
              className={`blog-pill is-${category.tone}${activeCategory === category.slug ? ' is-active' : ''}`}
              aria-pressed={activeCategory === category.slug}
              onClick={() => selectCategory(category.slug)}
            >
              <span className="blog-pill-glyph" aria-hidden="true">{category.glyph}</span>
              {category.label} <span className="blog-pill-count">{category.count}</span>
            </button>
          ))}
        </div>

        <div className="blog-tags" role="group" aria-label="Tags">
          {tagCounts.map(({ tag, count }) => (
            <button key={tag} type="button" className={`blog-tag${activeTags.includes(tag) ? ' is-active' : ''}`} aria-pressed={activeTags.includes(tag)} onClick={() => toggleTag(tag)}>
              #{tag} <span>{count}</span>
            </button>
          ))}
        </div>

        <p className="blog-result-line" aria-live="polite">
          <span>
            {filtered.length} {filtered.length === 1 ? 'post' : 'posts'}
            {activeMeta && <> in <strong>{activeMeta.label}</strong></>}
            {activeTags.length > 0 && <> tagged <strong>{activeTags.map((tag) => `#${tag}`).join(' + ')}</strong></>}
          </span>
          {hasFilters && (
            <button type="button" className="blog-reset" onClick={reset}>Clear filters</button>
          )}
        </p>
        {activeMeta && <p className="blog-category-blurb">{activeMeta.blurb}</p>}
      </section>

      {featured && <BlogCard post={featured} featured />}
      {gridPosts.length > 0 ? (
        <div className="blog-grid">
          {gridPosts.map((post) => (
            <BlogCard key={post.url} post={post} />
          ))}
        </div>
      ) : (
        !featured && (
          <div className="blog-empty">
            <p className="blog-empty-title">No posts match those filters.</p>
            <p>Try a different keyword or remove a tag.</p>
            <button type="button" className="blog-reset" onClick={reset}>Show all posts</button>
          </div>
        )
      )}
    </div>
  )
}
