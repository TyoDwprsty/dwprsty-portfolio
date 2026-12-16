'use client'

import { useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import CodeXmlIcon from './ui/code-xml-icon'
import { LivingMark, type LivingMarkHandle } from './brand'
import ReactIcon from './social-icon/React'
import NextJsIcon from './social-icon/NextJs'
import TypeScriptIcon from './social-icon/TypeScript'
import NodeJsIcon from './social-icon/nodejs'
import TailwindCSSIcon from './social-icon/TailwindCSS'

interface BioInspectionModalProps {
  isOpen: boolean
  onClose: () => void
}

export function BioInspectionModal({ isOpen, onClose }: BioInspectionModalProps) {
  const [rotationY, setRotationY] = useState(0)
  const [rotationX, setRotationX] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const eye = useRef<LivingMarkHandle>(null)

  // A blink as the card lands, to show the eye is alive.
  useEffect(() => {
    if (!isOpen) return
    const t = window.setTimeout(() => eye.current?.blink(), 700)
    return () => window.clearTimeout(t)
  }, [isOpen])

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  // 3D tilt follows the mouse on hover, or a finger while it is dragged across
  // the card. Touch used to fire a lone synthetic mousemove on tap with no
  // mouseleave, which left the card stuck at an angle on phones.
  const tiltTo = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const clamp = (n: number) => Math.max(-1, Math.min(1, n))
    // -1 … 1 from the card's center; clamped because a captured finger can leave the card.
    const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1)
    const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1)
    const max = e.pointerType === 'mouse' ? 25 : 12

    setRotationY(nx * max)
    setRotationX(-ny * max)
  }

  const resetTilt = () => {
    setRotationY(0)
    setRotationX(0)
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return
    e.currentTarget.setPointerCapture(e.pointerId)
    tiltTo(e)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' || e.currentTarget.hasPointerCapture(e.pointerId)) tiltTo(e)
  }

  const techStack = ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Node.js', 'PostgreSQL']

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl"
          >
            {/* 3D Card Container */}
            <div
              ref={containerRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={resetTilt}
              onPointerCancel={resetTilt}
              onPointerLeave={resetTilt}
              className="relative cursor-grab touch-none select-none active:cursor-grabbing"
              style={{
                perspective: '1000px',
              }}
            >
              {/* 3D Rotating Card */}
              <motion.div
                animate={{
                  rotateY: rotationY,
                  rotateX: rotationX,
                }}
                transition={{ type: 'spring', stiffness: 100, damping: 15 }}
                className="w-full"
                style={{
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Front of card: in the flow (not absolute) so it grows with its content on narrow screens */}
                <div
                  className="relative min-h-96 bg-gradient-to-br from-card to-background border border-muted rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-2xl"
                  style={{
                    backfaceVisibility: 'hidden',
                  }}
                >
                  {/* Ambient light effect */}
                  <motion.div
                    animate={{
                      boxShadow: `
                        inset ${rotationY * 2}px ${rotationX * 2}px 30px rgba(203, 41, 87, 0.15),
                        0 0 40px rgba(203, 41, 87, 0.2)
                      `,
                    }}
                    className="absolute inset-0 rounded-2xl pointer-events-none"
                  />

                  {/* Header */}
                  <div className="flex items-start justify-between gap-4">
                  <div>
                    <motion.h2
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="text-3xl sm:text-4xl font-bold text-primary mb-2"
                    >
                      Dwi Prasetyo
                    </motion.h2>
                    <motion.p
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className="text-lg text-secondary mb-4"
                    >
                      Full Stack Developer
                    </motion.p>
                  </div>
                    {/* The mark's eye looks where the card is tilted. Solid tile: LivingMark needs a flat surface. */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.6, rotate: -8 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      transition={{ delay: 0.25, type: 'spring', stiffness: 260, damping: 18 }}
                      className="grid size-14 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-card shadow-[0_0_24px_-8px_rgba(203,41,87,0.45)] sm:size-16"
                    >
                      <LivingMark
                        ref={eye}
                        look={{ x: rotationY / 15, y: -rotationX / 15 }}
                        surface="var(--card)"
                        className="h-8 sm:h-9"
                      />
                    </motion.div>
                  </div>

                  {/* Bio and Tech Stack */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="space-y-4"
                  >
                    <p className="text-sm text-foreground leading-relaxed">
                      Passionate about building beautiful, performant web experiences with modern technologies.
                    </p>

                    <div>
                      <p className="text-xs font-semibold font-mono text-primary uppercase tracking-wider mb-2">
                        Tech Stack
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {techStack.map((tech) => {
                          const getSkillIcon = (name: string) => {
                            switch (name) {
                              case 'React':
                                return <ReactIcon size={12} className="text-primary group-hover:text-accent mr-1" />
                              case 'Next.js':
                                return <NextJsIcon size={12} className="text-primary group-hover:text-accent mr-1" />
                              case 'Node.js':
                                return <NodeJsIcon size={12} className="text-primary group-hover:text-accent mr-1" />
                              case 'Tailwind CSS':
                                return <TailwindCSSIcon size={12} className="text-primary group-hover:text-accent mr-1" />
                              case 'TypeScript':
                                return <TypeScriptIcon size={12} className="text-primary group-hover:text-accent mr-1" />
                              default:
                                return <CodeXmlIcon size={12} className="text-primary group-hover:text-accent mr-1" />
                            }
                          }
                          return (
                            <span
                              key={tech}
                              className="flex items-center px-2 py-1 bg-primary/10 text-secondary text-xs rounded-full border border-primary/30"
                            >
                              {getSkillIcon(tech)}
                              {tech}
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  </motion.div>

                  {/* Hint */}
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="text-xs text-muted-foreground text-center mt-4"
                  >
                  </motion.p>
                </div>
              </motion.div>

            </div>

            {/* Close Button */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={onClose}
              className="absolute -top-10 right-0 p-2 text-secondary hover:text-primary transition-colors"
            >
              <X size={24} />
            </motion.button>

            {/* Info Text */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-center text-xs text-muted-foreground mt-6"
            >
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
