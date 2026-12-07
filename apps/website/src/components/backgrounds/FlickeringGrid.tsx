import { useEffect, useRef } from 'react'

/**
 * Canvas grid of flickering squares, ported from Inspira UI's FlickeringGrid.
 * Pauses off-screen and renders a single static frame for reduced motion.
 */
interface Props {
  squareSize?: number
  gridGap?: number
  flickerChance?: number
  color?: string
  maxOpacity?: number
  className?: string
}

const toRgbaPrefix = (hex: string) => {
  const value = Number.parseInt(hex.replace(/^#/, ''), 16)
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255},`
}

export function FlickeringGrid({ squareSize = 4, gridGap = 6, flickerChance = 0.3, color = '#000000', maxOpacity = 0.3, className }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = canvas.current
    const box = container.current
    const ctx = el?.getContext('2d')
    if (!el || !box || !ctx) return
    let grid = { cols: 0, rows: 0, dpr: 1, squares: new Float32Array(0) }
    let frame: number | undefined
    let last = 0
    let inView = false
    const prefix = toRgbaPrefix(color)

    const draw = () => {
      const { cols, rows, dpr, squares } = grid
      const cell = (squareSize + gridGap) * dpr
      const size = squareSize * dpr
      ctx.clearRect(0, 0, el.width, el.height)
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          ctx.fillStyle = `${prefix}${squares[i * rows + j]})`
          ctx.fillRect(i * cell, j * cell, size, size)
        }
    }
    const setup = () => {
      const { clientWidth: width, clientHeight: height } = box
      const dpr = window.devicePixelRatio || 1
      const cell = squareSize + gridGap
      el.width = width * dpr
      el.height = height * dpr
      el.style.width = `${width}px`
      el.style.height = `${height}px`
      const cols = Math.ceil(width / cell)
      const rows = Math.ceil(height / cell)
      const squares = new Float32Array(cols * rows)
      for (let i = 0; i < squares.length; i++) squares[i] = Math.random() * maxOpacity
      grid = { cols, rows, dpr, squares }
      draw()
    }
    const tick = (time: number) => {
      if (!inView) return
      const delta = last ? (time - last) / 1000 : 0
      last = time
      const { squares } = grid
      for (let i = 0; i < squares.length; i++) if (Math.random() < flickerChance * delta) squares[i] = Math.random() * maxOpacity
      draw()
      frame = requestAnimationFrame(tick)
    }

    setup()
    const resize = new ResizeObserver(setup)
    resize.observe(box)
    let intersect: IntersectionObserver | undefined
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      intersect = new IntersectionObserver(([entry]) => {
        inView = entry?.isIntersecting ?? false
        if (frame) cancelAnimationFrame(frame)
        last = 0
        if (inView) frame = requestAnimationFrame(tick)
      })
      intersect.observe(el)
    }
    return () => {
      if (frame) cancelAnimationFrame(frame)
      resize.disconnect()
      intersect?.disconnect()
    }
  }, [squareSize, gridGap, flickerChance, color, maxOpacity])

  return (
    <div ref={container} className={`flickering-grid${className ? ` ${className}` : ''}`} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  )
}
