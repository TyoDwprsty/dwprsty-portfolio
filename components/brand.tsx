'use client'

import Image from 'next/image'
import { motion, useAnimate } from 'framer-motion'
import { forwardRef, useImperativeHandle } from 'react'

/*
 * Brand assets in /public/images. Every asset comes in two files:
 *   *-dark.png   light glyph, for the dark theme
 *   *-light.png  dark glyph, for the light theme
 * Both are rendered and CSS shows the one for the current theme (the `dark:`
 * variant keys off the class on <html>), so there is no hydration flash and the
 * theme ripple reveals the right one.
 */
const ASSETS = {
  logo: { w: 1600, h: 407, alt: 'Dprasetyo' }, // mark + "prasetyo"
  wordmark: { w: 1600, h: 407, alt: 'dprasetyo' },
  mark: { w: 1024, h: 998, alt: 'Dprasetyo' }, // the D with the eye
} as const

type Asset = keyof typeof ASSETS

/** Theme-aware brand image. Size it with a height class, e.g. `h-7`. */
export function BrandImage({
  asset,
  className = '',
  priority = false,
}: {
  asset: Asset
  className?: string
  priority?: boolean
}) {
  const { w, h, alt } = ASSETS[asset]
  const common = { width: w, height: h, priority, draggable: false } as const
  return (
    <span className={`relative inline-flex shrink-0 select-none ${className}`}>
      <Image {...common} src={`/images/${asset}-light.png`} alt={alt} className="h-full w-auto dark:hidden" />
      <Image {...common} src={`/images/${asset}-dark.png`} alt={alt} className="hidden h-full w-auto dark:block" />
    </span>
  )
}

// The eye inside mark-*.png (1024×998 px), measured from the files.
const EYE = { cx: 525, cy: 498, r: 175 }
const PUPIL = { cx: 541.5, cy: 487.5, r: 77 }
const GLINT = { cx: 582.5, cy: 444, r: 30 }
/** How far the pupil may travel from rest, in image px (keeps it inside the iris). */
const LOOK_RANGE = 70

export type Look = { x: number; y: number }

export interface LivingMarkHandle {
  blink: () => void
}

/**
 * The brand mark with a live eye: the iris is redrawn on top of the image so
 * the pupil can look around (`look`, -1…1 on each axis) and the eye can blink.
 *
 * `surface` must be the solid color behind the mark: it covers the eye baked
 * into the PNG, so the redrawn eye can close without showing it.
 */
export const LivingMark = forwardRef<
  LivingMarkHandle,
  { look?: Look; surface?: string; className?: string; priority?: boolean }
>(function LivingMark({ look = { x: 0, y: 0 }, surface = 'var(--card)', className = '', priority }, ref) {
  const [scope, animate] = useAnimate()

  useImperativeHandle(ref, () => ({
    blink: () => {
      if (!scope.current) return
      animate(scope.current, { scaleY: [1, 0.08, 1] }, { duration: 0.24, times: [0, 0.45, 1], ease: 'easeInOut' })
    },
  }))

  const len = Math.hypot(look.x, look.y)
  const k = len > 1 ? 1 / len : 1 // keep the pupil on the iris for diagonal looks
  const dx = look.x * k * LOOK_RANGE
  const dy = look.y * k * LOOK_RANGE
  const spring = { type: 'spring', stiffness: 260, damping: 22 } as const

  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      <BrandImage asset="mark" className="h-full" priority={priority} />
      <svg
        viewBox={`0 0 ${ASSETS.mark.w} ${ASSETS.mark.h}`}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {/* style, not the fill attribute: var() is only reliable in CSS */}
        <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r + 4} style={{ fill: surface }} />
        <motion.g ref={scope} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
          <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r + 1} fill="#cb2957" />
          <motion.circle
            cx={PUPIL.cx}
            cy={PUPIL.cy}
            r={PUPIL.r}
            fill="#0a0a0a"
            initial={false}
            animate={{ x: dx, y: dy }}
            transition={spring}
          />
          {/* The glint moves a little less than the pupil, which reads as a round eyeball. */}
          <motion.circle
            cx={GLINT.cx}
            cy={GLINT.cy}
            r={GLINT.r}
            fill="#fefcfc"
            initial={false}
            animate={{ x: dx * 0.8, y: dy * 0.8 }}
            transition={spring}
          />
        </motion.g>
      </svg>
    </span>
  )
})
