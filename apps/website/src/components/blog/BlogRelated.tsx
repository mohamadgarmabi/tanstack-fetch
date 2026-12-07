import { withBase } from '@/lib/content'
import { BlogCard } from './BlogCard'
import { relatedPosts, type BlogPost } from './blog'

export function BlogRelated({ post }: { post: BlogPost }) {
  const related = relatedPosts(post)
  if (!related.length) return null
  return (
    <section className="blog-related" aria-labelledby="blog-related-title">
      <div className="blog-related-head">
        <h2 id="blog-related-title">Keep reading</h2>
        <a href={withBase('/blog')}>Browse all posts →</a>
      </div>
      <div className="blog-grid is-compact">
        {related.map((item) => (
          <BlogCard key={item.url} post={item} />
        ))}
      </div>
    </section>
  )
}
