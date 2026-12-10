import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { BlobSpec, blobTime, onFrame } from '../lib/blob.ts'
import { useDueffe, useMetro, useNothing } from '../lib/store.ts'
import { tile } from '../lib/theme.ts'

type Fill = { color: string } | { gradient: string[] }

type BlobProps = Fill & {
  seed?: number
  amplitude?: number
  animated?: boolean
  speed?: number
  /** Width of the outline: drawn instead of filling the blob. */
  stroke?: number
  /** Modern UI: paint the colour as it is (brand logos) instead of its solid tile version. */
  keepColor?: boolean
}

function useSize(ref: React.RefObject<Element | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    // SVG elements have no layout size of their own: measure the box they fill.
    const box = (el instanceof SVGElement ? el.parentElement : el) as HTMLElement
    const update = () => {
      setSize((s) => (s.w === box.offsetWidth && s.h === box.offsetHeight ? s : { w: box.offsetWidth, h: box.offsetHeight }))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(box)
    return () => observer.disconnect()
  }, [ref])
  return size
}

/** Draws a living blob filling its parent (Modifier.blob). Only the path changes each frame. */
export function BlobLayer(props: BlobProps) {
  const nothing = useNothing()
  const metro = useMetro()
  if (useDueffe()) return <DueffeSquircle {...props} />
  if (nothing) return <NothingDisc {...props} />
  if (metro) return <MetroTile {...props} />
  return <LivingBlob {...props} />
}

/** Dueffe: a squircle (27%) or a 22px gold banner with a slow sheen on wide boxes; gradients turn gold. */
function DueffeSquircle(props: BlobProps) {
  const gold = 'gradient' in props
  const fill = gold ? 'linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 30%, #FFB800))' : props.color
  const ref = useRef<HTMLDivElement>(null)
  const size = useSize(ref)
  const wide = size.w > 0 && Math.abs(size.w - size.h) >= 4
  return (
    <div ref={ref} aria-hidden className={gold ? 'df-sheen' : undefined} style={{
      position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: wide ? 22 : '27%', overflow: 'hidden',
      ...(props.stroke ? { border: `${props.stroke}px solid ${fill}` } : { background: fill }),
    }} />
  )
}

/** Nothing: a flat circle, or a thin ring; gradients turn into display ink. */
function NothingDisc(props: BlobProps) {
  const fill = 'gradient' in props ? 'var(--accent)' : props.color
  const ref = useRef<HTMLDivElement>(null)
  const size = useSize(ref)
  // Square boxes are circles; wide ones (hero, amount field) a 16px card, never an oval.
  const round = size.w > 0 && Math.abs(size.w - size.h) < 4
  return (
    <div ref={ref} aria-hidden style={{
      position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: round ? '50%' : 16,
      ...(props.stroke ? { border: `${props.stroke}px solid ${fill}` } : { background: fill }),
    }} />
  )
}

/** Modern UI: a flat, solid square tile, or a square outline; gradients turn into the flat accent. */
function MetroTile(props: BlobProps) {
  const fill = 'gradient' in props ? 'var(--accent)' : props.keepColor ? props.color : tile(props.color)
  return (
    <div aria-hidden style={{
      position: 'absolute', inset: 0, pointerEvents: 'none',
      ...(props.stroke ? { border: `${props.stroke}px solid ${fill}` } : { background: fill }),
    }} />
  )
}

function LivingBlob(props: BlobProps) {
  const { seed = 1, amplitude = 0.07, animated = true, speed = 1, stroke } = props
  const svg = useRef<SVGSVGElement>(null)
  const path = useRef<SVGPathElement>(null)
  const size = useSize(svg)
  const spec = useMemo(() => new BlobSpec(seed, 7, amplitude), [seed, amplitude])
  const gradientId = useId()

  useEffect(() => {
    const el = path.current
    if (!el || size.w === 0) return
    // An outline stays inside the box: the path is inset by half its width.
    const inset = stroke ? stroke / 2 : 0
    const draw = (time: number) => el.setAttribute('d', spec.path(size.w - inset * 2, size.h - inset * 2, animated ? time * speed : 0, inset, inset))
    draw(blobTime())
    if (!animated) return
    let stop: (() => void) | null = null
    // Blobs scrolled out of sight stop animating.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !stop) stop = onFrame(draw)
      else if (!entry.isIntersecting && stop) {
        stop()
        stop = null
      }
    })
    observer.observe(svg.current!)
    return () => {
      observer.disconnect()
      stop?.()
    }
  }, [spec, size.w, size.h, animated, speed, stroke])

  const gradient = 'gradient' in props ? props.gradient : null
  return (
    <svg ref={svg} className="blob-svg" aria-hidden>
      {gradient && (
        <defs>
          {/* Brush.linearGradient: from the top left corner to the bottom right one. */}
          <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={size.w} y2={size.h}>
            {gradient.map((c, i) => <stop key={i} offset={gradient.length === 1 ? 0 : i / (gradient.length - 1)} stopColor={c} />)}
          </linearGradient>
        </defs>
      )}
      {stroke
        ? <path ref={path} fill="none" stroke={(props as { color: string }).color} strokeWidth={stroke} />
        : <path ref={path} fill={gradient ? `url(#${gradientId})` : (props as { color: string }).color} />}
    </svg>
  )
}

type BlobBoxProps = BlobProps & {
  size?: number
  width?: number | string
  height?: number | string
  style?: CSSProperties
  className?: string
  children?: ReactNode
}

/** A box with a blob behind its centered content. */
export function BlobBox({ size, width, height, style, className, children, ...blob }: BlobBoxProps) {
  return (
    <div
      className={'blob-box center ' + (className ?? '')}
      style={{ width: width ?? size, height: height ?? size, flexShrink: 0, ...style }}
    >
      <BlobLayer {...blob} />
      <div className="blob-content center">{children}</div>
    </div>
  )
}

/** A frozen blob outline as a CSS clip path, handy for pictures (BlobShape). */
export function useBlobClip(seed: number, size: number, amplitude = 0.07): string {
  return useMemo(() => `path('${new BlobSpec(seed, 7, amplitude).path(size, size, 0)}')`, [seed, size, amplitude])
}

/** Android pixels to CSS pixels: the app draws some motions in raw pixels on a ~2.75x screen. */
export const PX = 1 / 2.75

/** Soft floating blobs used as page backdrop; [aurora]: in Dueffe, draw the Aurora here (screens above the app's own). */
export function BackdropBlobs(props: { colors: string[]; alpha: number; aurora?: boolean }) {
  const nothing = useNothing()
  const metro = useMetro()
  // Dueffe: the app draws one Aurora behind every screen; only the layers that cover it draw their own.
  if (useDueffe()) return props.aurora ? <DueffeAurora /> : null
  // Nothing: a faint dot-matrix grid instead of the floating blobs.
  if (nothing) return <div aria-hidden className="dot-grid" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.9 }} />
  return metro ? null : <LivingBackdrop {...props} />
}

const seed = (i: number) => { const v = Math.sin(i * 12.9898) * 43758.547; return v - Math.floor(v) }
const dust = Array.from({ length: 34 }, (_, i) => ({ x: seed(i * 3 + 1), y: seed(i * 7 + 2), s: 0.35 + seed(i * 11 + 3), r: 0.6 + seed(i * 5 + 4) * 1.8 }))

/**
 * Aurora of the Dueffe design system, as in Dueffe Home: three gold and amber nebulae drifting in 32s and 34 grains
 * of ivory dust rising and twinkling, on the near-black page.
 */
export function DueffeAurora() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const blob = (x: number, y: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    const draw = (time: number) => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr)
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
      const a = ((time / 32) % 1) * Math.PI * 2
      ctx.fillStyle = '#050505'
      ctx.fillRect(0, 0, w, h)
      blob(w * (0.18 + 0.14 * Math.cos(a)), h * 0.06 + 50 * dpr * Math.sin(a * 2), w * 0.95, 'rgba(255,184,0,0.22)')
      blob(w * (0.95 + 0.08 * Math.sin(a)), h * (0.38 + 0.05 * Math.cos(a)), w * 0.75, 'rgba(255,216,77,0.14)')
      blob(w * (0.35 + 0.2 * Math.sin(a + 1.3)), h * (0.92 + 0.04 * Math.sin(a * 3)), w * 1.05, 'rgba(138,90,0,0.12)')
      const phase = a / (Math.PI * 2)
      for (const d of dust) {
        const y = (((d.y - phase * d.s) % 1) + 1) % 1
        const tw = 0.5 + 0.5 * Math.sin(a * 6 * d.s + d.x * 20)
        ctx.fillStyle = `rgba(255,240,173,${0.08 + 0.28 * tw * (1 - y * 0.6)})`
        ctx.beginPath()
        ctx.arc(w * d.x + 14 * dpr * Math.sin(a * 2 + d.y * 9), h * y, d.r * dpr * 1.6, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    if (reduced) { draw(0); return }
    return onFrame(draw)
  }, [])
  return <canvas ref={ref} aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
}

function LivingBackdrop({ colors, alpha }: { colors: string[]; alpha: number }) {
  const ref = useRef<SVGSVGElement>(null)
  const paths = useRef<(SVGPathElement | null)[]>([])
  const size = useSize(ref)
  const specs = useMemo(() => colors.map((_, i) => new BlobSpec(100 + i * 7, 7, 0.12)), [colors.length])

  useEffect(() => {
    if (size.w === 0) return
    return onFrame((time) => {
      const t = time * 0.35
      specs.forEach((spec, i) => {
        const w = size.w * (0.7 + 0.15 * i)
        const cx = size.w * (i % 2 === 0 ? 0.05 : 0.95) + Math.sin(t * 0.7 + i) * PX * 30
        const cy = size.h * (0.08 + 0.35 * i) + Math.cos(t * 0.5 + i * 2) * PX * 40
        paths.current[i]?.setAttribute('d', spec.path(w, w, t + i, cx - w / 2, cy - w / 2))
      })
    })
  }, [specs, size.w, size.h])

  return (
    <svg ref={ref} className="blob-svg" aria-hidden style={{ position: 'absolute' }}>
      {colors.map((c, i) => <path key={i} ref={(el) => { paths.current[i] = el }} fill={c} fillOpacity={alpha} />)}
    </svg>
  )
}
