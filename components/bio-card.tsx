'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { BioInspectionModal } from './bio-inspection-modal'
import { BrandImage } from './brand'
import { MobileBubble } from './mobile-bubble'
import CodeXmlIcon from './ui/code-xml-icon'
import ReactIcon from './social-icon/React'
import NextJsIcon from './social-icon/NextJs'
import TypeScriptIcon from './social-icon/TypeScript'
import NodeJsIcon from './social-icon/nodejs'
import TailwindCSSIcon from './social-icon/TailwindCSS'

export function BioCard() {
  const [isInspecting, setIsInspecting] = useState(false)
  // null until measured, so phones never flash the desktop card on first paint
  const [isMobile, setIsMobile] = useState<boolean | null>(null)

  useEffect(() => {
    // Check if mobile
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  return (
    <>
      {/* Mobile Bubble */}
      {isMobile && <MobileBubble onOpen={() => setIsInspecting(true)} />}

      {/* Desktop Compact Card */}
      {isMobile === false && (
        <motion.div
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="fixed right-6 bottom-6 z-40"
        >
          <motion.div
            whileHover={{
              boxShadow: '0 0 30px rgba(203, 41, 87, 0.3)',
            }}
            onClick={() => setIsInspecting(true)}
            className="bg-card border border-muted rounded-xl p-5 backdrop-blur cursor-pointer w-64 shadow-lg hover:shadow-xl transition-shadow"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <BrandImage asset="mark" className="h-9" />
                <div>
                  <h3 className="text-lg font-bold text-primary">Dwi Prasetyo</h3>
                  <p className="text-xs text-secondary">Full Stack Developer</p>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-foreground line-clamp-2">
                Building beautiful web experiences with modern tech.
              </p>

              <div className="space-y-2">
                <p className="text-xs font-semibold font-mono text-primary uppercase tracking-wider">Tech Stack</p>
                <div className="flex flex-wrap gap-1.5">
                  {['React', 'Next.js', 'TypeScript', 'Node.js'].map((tech) => {
                    const getSkillIcon = (name: string) => {
                      switch (name) {
                        case 'React':
                          return <ReactIcon size={12} className="text-primary mr-1" />
                        case 'Next.js':
                          return <NextJsIcon size={12} className="text-primary mr-1" />
                        case 'Node.js':
                          return <NodeJsIcon size={12} className="text-primary mr-1" />
                        case 'Tailwind CSS':
                          return <TailwindCSSIcon size={12} className="text-primary mr-1" />
                        case 'TypeScript':
                          return <TypeScriptIcon size={12} className="text-primary mr-1" />
                        default:
                          return <CodeXmlIcon size={12} className="text-primary mr-1" />
                      }
                    }
                    return (
                      <span
                        key={tech}
                        className="flex items-center px-2 py-0.5 bg-primary/10 text-secondary text-xs rounded border border-primary/30"
                      >
                        {getSkillIcon(tech)}
                        {tech}
                      </span>
                    )
                  })}
                </div>
              </div>

              <button className="w-full py-2 bg-primary text-primary-foreground rounded-lg text-xs font-semibold hover:bg-accent transition-colors">
                View Profile
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* 3D Inspection Modal */}
      <BioInspectionModal isOpen={isInspecting} onClose={() => setIsInspecting(false)} />
    </>
  )
}
