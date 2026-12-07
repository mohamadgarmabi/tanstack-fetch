import { Link } from '@tanstack/react-router'
import { withBase } from '@/lib/content'
import { CATEGORY_META, formatDate, type BlogPost } from './blog'

export function BlogCard({ post, featured }: { post: BlogPost; featured?: boolean }) {
  const meta = CATEGORY_META[post.category]
  return (
    <article className={`blog-card is-${meta.tone}${featured ? ' is-featured' : ''}`}>
      <Link className="blog-card-link" to={post.url} aria-label={post.title}>
        <div className="blog-card-media">
          {post.cover ? (
            <img src={withBase(post.cover)} alt="" loading="lazy" decoding="async" />
          ) : (
            <div className="blog-card-art" aria-hidden="true">
              <span className="blog-card-art-glyph">{meta.glyph}</span>
              <span className="blog-card-art-tags">
                {post.tags.slice(0, 3).map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </span>
            </div>
          )}
          <span className="blog-badge">{meta.label}</span>
        </div>
        <div className="blog-card-body">
          <p className="blog-card-meta">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span aria-hidden="true">·</span>
            <span>{post.readingMinutes} min read</span>
          </p>
          <h3 className="blog-card-title">{post.title}</h3>
          <p className="blog-card-desc">{post.description}</p>
          {post.tags.length > 0 && (
            <ul className="blog-card-tags" aria-label="Tags">
              {post.tags.map((tag) => (
                <li key={tag}>#{tag}</li>
              ))}
            </ul>
          )}
          <span className="blog-card-cta">
            Read the post <span aria-hidden="true">→</span>
          </span>
        </div>
      </Link>
    </article>
  )
}
