'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'

interface ProjectCardProps {
  href: string
  title: string
  description: string
  techStack: string[]
  cover: string | null
  meta: string
  cta: string
}

export function ProjectCard({ href, title, description, techStack, cover, meta, cta }: ProjectCardProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      viewport={{ once: true }}
      className="relative h-full"
    >
      <Link
        href={href}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onMouseMove={handleMouseMove}
        className="relative flex h-full flex-col bg-card border border-muted rounded-lg cursor-pointer overflow-hidden group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {/* Animated border light effect */}
        {isHovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 pointer-events-none rounded-lg border-2 border-transparent"
            style={{
              background: `radial-gradient(600px at ${mousePosition.x}px ${mousePosition.y}px, rgba(203, 41, 87, 0.18), transparent 80%)`,
            }}
          />
        )}

        {/* Animated glow shadow */}
        <motion.div
          animate={{
            boxShadow: isHovered
              ? '0 0 30px rgba(203, 41, 87, 0.3), inset 0 0 30px rgba(203, 41, 87, 0.1)'
              : '0 0 0px rgba(203, 41, 87, 0)',
          }}
          transition={{ duration: 0.3 }}
          className="absolute inset-0 z-20 rounded-lg pointer-events-none"
        />

        {/* Border animation */}
        <motion.div
          animate={{
            borderColor: isHovered ? 'rgb(203, 41, 87)' : 'var(--muted)',
          }}
          transition={{ duration: 0.3 }}
          className="absolute inset-0 z-20 rounded-lg border border-inherit pointer-events-none"
        />

        {/* Cover */}
        <div className="relative aspect-[16/10] overflow-hidden border-b border-muted bg-muted/30">
          {cover ? (
            <Image
              src={cover}
              alt=""
              fill
              unoptimized
              sizes="(min-width: 1024px) 384px, (min-width: 768px) 50vw, 100vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,rgba(203,41,87,0.25),transparent_60%)]">
              <span className="px-6 text-center text-2xl font-bold text-primary/70">{title}</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-1 flex-col p-6">
          {meta && <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-secondary">{meta}</p>}
          <motion.h3
            animate={{ color: isHovered ? 'rgb(203, 41, 87)' : 'var(--primary)' }}
            transition={{ duration: 0.2 }}
            className="text-lg font-semibold mb-3"
          >
            {title}
          </motion.h3>

          <p className="text-sm text-foreground leading-relaxed mb-4 line-clamp-3">
            {description}
          </p>

          <div className="mt-auto space-y-3">
            <motion.div
              className="flex flex-wrap gap-2"
              animate={{ opacity: isHovered ? 1 : 0.8 }}
            >
              {techStack.slice(0, 4).map((tech, index) => (
                <motion.span
                  key={tech}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05, duration: 0.3 }}
                  viewport={{ once: true }}
                  className="px-2 py-1 bg-muted text-secondary text-xs rounded border border-muted group-hover:border-primary group-hover:bg-[rgba(203,41,87,0.15)] transition-colors duration-300"
                >
                  {tech}
                </motion.span>
              ))}
              {techStack.length > 4 && (
                <span className="px-2 py-1 text-xs text-secondary">
                  +{techStack.length - 4}
                </span>
              )}
            </motion.div>

            <div className="pt-3 border-t border-muted">
              <motion.p
                animate={{ color: isHovered ? 'rgb(203, 41, 87)' : 'var(--primary)' }}
                transition={{ duration: 0.2 }}
                className="flex items-center gap-1 text-xs font-medium"
              >
                {cta}
                <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </motion.p>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
