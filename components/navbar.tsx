'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Menu, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { ThemeToggle } from './theme-toggle'
import { BrandImage } from './brand'
import { MobileMenu } from './mobile-menu'
import { useLanguage } from '@/context/language-context'
import type { TranslationKey } from '@/lib/i18n'
import { GLIDE_EVENT, smoothScrollTo, type GlideDetail } from '@/lib/smooth-scroll'

export function LanguageToggle() {
  const { lang, setLang } = useLanguage()
  const isId = lang === 'id'

  return (
    <button
      onClick={() => setLang(isId ? 'en' : 'id')}
      className="relative flex items-center w-[4.5rem] h-8 rounded-full bg-muted/50 shadow-inner border border-border p-1 cursor-pointer overflow-hidden transition-colors hover:bg-muted/80"
      aria-label="Toggle language"
    >
      {/* Sliding Knob */}
      <motion.div
        layout
        className="absolute w-6 h-6 rounded-full bg-background shadow-md border border-border flex items-center justify-center z-10 overflow-hidden"
        animate={{
          left: isId ? "calc(100% - 28px)" : "4px",
        }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={lang}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
            className="w-full h-full"
          >
            {isId ? (
              // Indonesia Flag
              <div className="w-full h-full flex flex-col">
                <div className="w-full h-1/2 bg-[#ce1126]"></div>
                <div className="w-full h-1/2 bg-white"></div>
              </div>
            ) : (
              // UK Flag
              <div className="w-full h-full bg-[#012169] relative overflow-hidden flex items-center justify-center">
                <div className="absolute w-[150%] h-[4px] bg-white rotate-45"></div>
                <div className="absolute w-[150%] h-[4px] bg-white -rotate-45"></div>
                <div className="absolute w-[150%] h-[2px] bg-[#C8102E] rotate-45"></div>
                <div className="absolute w-[150%] h-[2px] bg-[#C8102E] -rotate-45"></div>
                <div className="absolute w-full h-[6px] bg-white"></div>
                <div className="absolute h-full w-[6px] bg-white"></div>
                <div className="absolute w-full h-[3px] bg-[#C8102E]"></div>
                <div className="absolute h-full w-[3px] bg-[#C8102E]"></div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Text inside the pill */}
      <div className="w-full flex justify-between items-center px-1.5 z-0">
        <span className={`text-[11px] font-bold transition-opacity ${isId ? 'opacity-100 text-foreground' : 'opacity-0'}`}>ID</span>
        <span className={`text-[11px] font-bold transition-opacity ${isId ? 'opacity-0' : 'opacity-100 text-foreground'}`}>EN</span>
      </div>
    </button>
  )
}

const SECTIONS = ['home', 'about', 'projects', 'contact']

/** The section under the observer's line, 40% down the viewport. */
function sectionAtLine(): string | null {
  const line = window.innerHeight * 0.4
  for (const id of SECTIONS) {
    const r = document.getElementById(id)?.getBoundingClientRect()
    if (r && r.top <= line && r.bottom > line) return id
  }
  return null
}

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const closeMenu = useCallback(() => setIsOpen(false), [])
  const [activeSection, setActiveSection] = useState('home')
  const { t } = useLanguage()
  // While the page glides to a section (from the menu, the hero buttons, anywhere),
  // the sections it passes must not take the highlight: it goes straight to the
  // target. The number tells glides apart.
  const glide = useRef(0)
  const gliding = useRef(false)

  useEffect(() => {
    const onGlide = (e: Event) => {
      const detail = (e as CustomEvent<GlideDetail>).detail
      if (detail.phase === 'start') {
        glide.current++
        gliding.current = true
        setActiveSection(detail.id)
        return
      }
      const id = glide.current
      const { arrived } = detail
      // A frame later, so observer reports from the glide's last frames are skipped too.
      requestAnimationFrame(() => {
        if (id !== glide.current) return // a newer glide owns the highlight
        gliding.current = false
        // Stopped halfway by the visitor: highlight where the page actually is.
        if (!arrived) setActiveSection((current) => sectionAtLine() ?? current)
      })
    }
    window.addEventListener(GLIDE_EVENT, onGlide)
    return () => window.removeEventListener(GLIDE_EVENT, onGlide)
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (gliding.current) return
        const visibleSection = entries.find((entry) => entry.isIntersecting)
        if (visibleSection) {
          setActiveSection(visibleSection.target.id)
        }
      },
      {
        rootMargin: '-40% 0px -60% 0px',
      }
    )

    SECTIONS.forEach((id) => {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    })

    return () => observer.disconnect()
  }, [])


  // The highlight follows through GLIDE_EVENT above.
  const scrollToSection = (sectionId: string) => {
    if (smoothScrollTo(sectionId)) setIsOpen(false)
  }

  const navItems: { id: string; labelKey: TranslationKey }[] = [
    { id: 'home', labelKey: 'nav_home' },
    { id: 'about', labelKey: 'nav_about' },
    { id: 'projects', labelKey: 'nav_projects' },
    { id: 'contact', labelKey: 'nav_contact' },
  ]

  return (
    <>
      {/* Desktop Navbar - Modern centered style */}
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
        className="hidden md:flex fixed top-6 left-1/2 -translate-x-1/2 z-50 h-14 items-center"
      >
        <div className="bg-background/80 backdrop-blur border border-muted rounded-full px-6 h-full flex items-center justify-between shadow-lg w-[500px]">
          {/* Desktop Menu */}
          <div className="flex items-center justify-between w-full">
            <div className="flex gap-2 items-center">
              {navItems.map((item, index) => (
                <motion.button
                  key={item.id}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + index * 0.1, duration: 0.5 }}
                  onClick={() => scrollToSection(item.id)}
                  className={`relative w-20 text-center text-sm font-medium transition-colors duration-300 ${activeSection === item.id ? 'text-primary' : 'text-secondary hover:text-primary'}`}
                >
                  <span className="relative z-10">
                    {t(item.labelKey)}
                  </span>

                  {/* Underline animation */}
                  {activeSection === item.id && (
                    <motion.div
                      layoutId="navbar-underline"
                      className="absolute -bottom-1.5 left-2 right-2 h-0.5 bg-primary rounded-full"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </motion.button>
              ))}
            </div>
            
            {/* Controls */}
            <div className="flex items-center gap-3">
              <LanguageToggle />
              <ThemeToggle iconSize={18} />
            </div>
          </div>
        </div>
      </motion.nav>

      {/* Mobile Navbar */}
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
        className="md:hidden fixed top-0 left-0 right-0 z-50 bg-background/50 backdrop-blur-lg border-b border-muted/50 shadow-sm rounded-b-3xl"
      >
        <div className="px-4 py-2">
          <div className="flex justify-between items-center h-14">
            <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="flex items-center"
          >
            <button
              type="button"
              onClick={() => scrollToSection('home')}
              aria-label="Back to top"
              className="flex cursor-pointer items-center"
            >
              <BrandImage asset="logo" className="h-8" priority />
            </button>
          </motion.div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2">
            {/* Language Toggle Mobile */}
            <LanguageToggle />
            
            {/* Theme Toggle Button Mobile */}
            <ThemeToggle iconSize={20} />

            {/* Mobile Menu Button */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 text-secondary hover:text-primary transition-colors"
              onClick={() => setIsOpen(!isOpen)}
            >
              <AnimatePresence mode="wait">
                {isOpen ? (
                  <motion.div
                    key="close"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <X size={24} />
                  </motion.div>
                ) : (
                  <motion.div
                    key="menu"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Menu size={24} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>
        </div>
      </motion.nav>

      <MobileMenu
        open={isOpen}
        onClose={closeMenu}
        items={navItems}
        active={activeSection}
        onNavigate={scrollToSection}
      />
    </>
  )
}
