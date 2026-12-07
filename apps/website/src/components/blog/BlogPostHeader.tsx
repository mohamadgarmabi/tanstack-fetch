import { withBase } from '@/lib/content'
import { CATEGORY_META, formatDate, type BlogPost } from './blog'

export function BlogPostHeader({ post }: { post: BlogPost }) {
  const meta = CATEGORY_META[post.category]
  return (
    <nav className={`blog-post-header is-${meta.tone}`} aria-label="Post">
      <a className="blog-post-back" href={withBase('/blog')}>
        <span aria-hidden="true">←</span> All posts
      </a>
      <a className="blog-badge" href={`${import.meta.env.BASE_URL}blog/?category=${meta.slug}`}>
        {meta.label}
      </a>
      <span className="blog-post-facts">
        <time dateTime={post.date}>{formatDate(post.date)}</time>
        <span aria-hidden="true">·</span>
        {post.readingMinutes} min read
      </span>
      {post.tags.length > 0 && (
        <span className="blog-post-tags">
          {post.tags.map((tag) => (
            <a key={tag} href={`${import.meta.env.BASE_URL}blog/?tags=${encodeURIComponent(tag)}`}>
              #{tag}
            </a>
          ))}
        </span>
      )}
    </nav>
  )
}
