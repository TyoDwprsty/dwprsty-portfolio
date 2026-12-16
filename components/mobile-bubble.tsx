'use client'

import { motion, useReducedMotion, type PanInfo } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { LivingMark, type LivingMarkHandle, type Look } from './brand'

/** Bubble size and its distance from the screen edges, in px (matches size-16 and bottom-6/right-6). */
const SIZE = 64
const GAP = 24

/** Places the eye glances at when nothing is happening. */
const GLANCES: Look[] = [
  { x: -0.9, y: -0.3 },
  { x: 0.9, y: -0.2 },
  { x: 0.2, y: 0.9 },
  { x: -0.5, y: 0.7 },
  { x: 0, y: -1 },
]

const unit = (x: number, y: number): Look => {
  const len = Math.hypot(x, y) || 1
  return { x: x / len, y: y / len }
}

/**
 * Floating logo on phones. The eye in the mark is alive: it glances around and
 * blinks now and then, follows the bubble while it is dragged, looks the way the
 * page scrolls, and after the bubble snaps to an edge it looks back at the page.
 */
export function MobileBubble({ onOpen }: { onOpen: () => void }) {
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [look, setLook] = useState<Look>({ x: -0.35, y: 0 })
  const eye = useRef<LivingMarkHandle>(null)
  // Resting gaze points into the page: left while docked right, right while docked left.
  const rest = useRef<Look>({ x: -0.35, y: 0 })
  const busyUntil = useRef(0)
  const backTimer = useRef<number | undefined>(undefined)
  const reduced = useReducedMotion()

  /** Look somewhere for a moment, then return to resting. */
  const glance = (to: Look, ms: number) => {
    setLook(to)
    busyUntil.current = Date.now() + ms
    window.clearTimeout(backTimer.current)
    backTimer.current = window.setTimeout(() => setLook(rest.current), ms)
  }

  // Idle life: a glance or a blink every few seconds.
  useEffect(() => {
    if (reduced) return
    let timer: number
    const tick = () => {
      if (Date.now() > busyUntil.current) {
        if (Math.random() < 0.45) eye.current?.blink()
        else glance(GLANCES[Math.floor(Math.random() * GLANCES.length)], 900)
      }
      timer = window.setTimeout(tick, 2600 + Math.random() * 2800)
    }
    timer = window.setTimeout(tick, 1800)
    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(backTimer.current)
    }
  }, [reduced])

  // Follow the scroll direction.
  useEffect(() => {
    if (reduced) return
    let lastY = window.scrollY
    let lastDir = 0
    const onScroll = () => {
      const y = window.scrollY
      const dir = Math.sign(y - lastY)
      lastY = y
      if (!dir) return
      if (dir !== lastDir || Date.now() > busyUntil.current) {
        lastDir = dir
        glance({ x: rest.current.x * 0.6, y: dir * 0.9 }, 700)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [reduced])

  const onDrag = (_: unknown, info: PanInfo) => {
    const { x, y } = info.velocity
    if (Math.hypot(x, y) > 120) glance(unit(x, y), 600)
  }

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const left = info.point.x < window.innerWidth / 2
    // Offsets are from the starting spot at bottom-right; jitter forces a re-animate
    // when the target is unchanged.
    const x = (left ? -(window.innerWidth - SIZE - GAP * 2) : 0) + Math.random() * 0.0001
    const minY = -(window.innerHeight - SIZE - GAP * 2)
    const y = Math.max(minY, Math.min(0, info.offset.y)) + Math.random() * 0.0001
    setPosition({ x, y })

    rest.current = { x: left ? 0.35 : -0.35, y: 0 }
    glance({ x: left ? 1 : -1, y: 0 }, 1200)
    window.setTimeout(() => eye.current?.blink(), 450)
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1, x: position.x, y: position.y }}
      transition={{
        opacity: { duration: 0.6, delay: 0.3 },
        scale: { type: 'spring', stiffness: 260, damping: 18, delay: 0.3 },
        x: { type: 'spring', stiffness: 300, damping: 25 },
        y: { type: 'spring', stiffness: 300, damping: 25 },
      }}
      drag
      dragMomentum={false}
      whileDrag={{ scale: 1.08 }}
      onDrag={onDrag}
      onDragEnd={onDragEnd}
      className="fixed right-6 bottom-6 z-40 cursor-grab touch-none active:cursor-grabbing"
    >
      {/* Gentle float, on its own layer so it never fights the drag position. */}
      <motion.div
        animate={reduced ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <motion.button
          type="button"
          aria-label="Open profile"
          onClick={() => {
            eye.current?.blink()
            onOpen()
          }}
          whileTap={{ scale: 0.92 }}
          className="relative grid size-16 place-items-center rounded-full border border-primary/25 bg-card shadow-[0_12px_32px_-12px_rgba(0,0,0,0.55)]"
        >
          {/* Breathing brand glow */}
          <motion.span
            aria-hidden="true"
            animate={
              reduced
                ? undefined
                : {
                    boxShadow: [
                      '0 0 0 0 rgba(203, 41, 87, 0.28), 0 0 22px rgba(203, 41, 87, 0.18)',
                      '0 0 0 6px rgba(203, 41, 87, 0), 0 0 34px rgba(203, 41, 87, 0.3)',
                      '0 0 0 0 rgba(203, 41, 87, 0), 0 0 22px rgba(203, 41, 87, 0.18)',
                    ],
                  }
            }
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-0 rounded-full"
          />
          <LivingMark ref={eye} look={look} surface="var(--card)" className="h-9" priority />
        </motion.button>
      </motion.div>
    </motion.div>
  )
}
