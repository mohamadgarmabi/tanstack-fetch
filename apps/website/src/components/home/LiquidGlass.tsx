import type { CSSProperties, ElementType, ReactNode } from 'react'
import { GlassCard } from '@/components/liquid-glass'

/**
 * Liquid glass surface for the landing page, drawn by the real Liquid Glass UI engine:
 * the host element keeps its own markup (a link, a list item, a section) and a decorative
 * GlassCard fills it as the backdrop layer.
 */
interface Props {
  as?: ElementType
  className?: string
  radius?: number
  children?: ReactNode
  style?: CSSProperties
  [key: string]: unknown
}

export function LiquidGlass({
  as: Tag = 'div',
  className,
  radius = 16,
  children,
  style,
  ...rest
}: Props) {
  return (
    <Tag
      className={`liquid-glass ${className ?? ''}`}
      style={{ borderRadius: radius, ...style }}
      {...rest}
    >
      <GlassCard
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{ borderRadius: radius }}
      />
      {children}
    </Tag>
  )
}
