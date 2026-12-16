'use client'

import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import { ArrowUpRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '@/context/language-context'
import type { TranslationKey } from '@/lib/i18n'
import { LivingMark, type LivingMarkHandle, type Look } from './brand'
import GithubIcon from './social-icon/GitHub'
import LinkedInIcon from './social-icon/LinkedIn'
import MailFilledIcon from './social-icon/Mail'

const EASE = [0.22, 1, 0.36, 1] as const

const CONTACTS = [
  { label: 'Email', href: 'mailto:dwi@dprasetyo.com', Icon: MailFilledIcon },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/dwi-prasetyo-b0b416240/', Icon: LinkedInIcon },
  { label: 'GitHub', href: 'https://github.com/Tyodwprsty', Icon: GithubIcon },
] as const

/** Where the eye looks for menu item `i`: down and a little right, lower for later items. */
const lookAt = (i: number): Look => ({ x: 0.35, y: Math.min(1, 0.35 + i * 0.22) })
const LOOK_CONTACTS: Look = { x: 0.2, y: 1 }

/**
 * Mobile navigation sheet: the brand mark at the top (its eye looks at whatever
 * you touch), numbered sections, and quick contact links. Drag it down to close.
 */
export function MobileMenu({
  open,
  onClose,
  items,
  active,
  onNavigate,
}: {
  open: boolean
  onClose: () => void
  items: { id: string; labelKey: TranslationKey }[]
  active: string
  onNavigate: (id: string) => void
}) {
  const { t } = useLanguage()
  const eye = useRef<LivingMarkHandle>(null)
  const activeIndex = Math.max(0, items.findIndex((item) => item.id === active))
  // null = rest on the active section
  const [touched, setTouched] = useState<Look | null>(null)
  const look = touched ?? lookAt(activeIndex)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const blink = window.setTimeout(() => eye.current?.blink(), 550)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(blink)
    }
  }, [open, onClose])

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
          />

          <motion.div
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={onDragEnd}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto rounded-t-[28px] border-t border-muted bg-card pb-[max(env(safe-area-inset-bottom),20px)] shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.6)] md:hidden"
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1 w-11 rounded-full bg-muted" />
            </div>

            {/* Brand */}
            <div className="flex items-center gap-3 px-6 pt-3 pb-5">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl border border-primary/25 bg-background shadow-[0_0_22px_-8px_rgba(203,41,87,0.5)]">
                <LivingMark ref={eye} look={look} surface="var(--background)" className="h-7" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-base leading-tight font-bold text-foreground">Dwi Prasetyo</p>
                <p className="font-mono text-xs text-primary">{t('menu_role')}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('menu_close')}
                className="grid size-10 cursor-pointer place-items-center rounded-full border border-muted text-secondary transition-colors hover:border-primary hover:text-primary"
              >
                <X size={18} />
              </button>
            </div>

            {/* Sections */}
            <nav className="px-3">
              {items.map((item, i) => {
                const isActive = item.id === active
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 + i * 0.06, duration: 0.45, ease: EASE }}
                    onPointerDown={() => setTouched(lookAt(i))}
                    onPointerLeave={() => setTouched(null)}
                    onPointerCancel={() => setTouched(null)}
                    onClick={() => onNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className="group relative flex w-full cursor-pointer items-center gap-4 rounded-2xl px-4 py-3.5 text-left transition-colors active:bg-muted/40"
                  >
                    {isActive && (
                      <motion.span
                        layoutId="mobile-menu-active"
                        className="absolute inset-y-2 left-0 w-1 rounded-full bg-primary shadow-[0_0_14px_var(--primary)]"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span className={`font-mono text-xs tabular-nums ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`flex-1 text-[26px] leading-none font-bold tracking-[-0.02em] transition-colors ${
                        isActive ? 'text-primary' : 'text-foreground group-active:text-primary'
                      }`}
                    >
                      {t(item.labelKey)}
                    </span>
                    <ArrowUpRight
                      size={20}
                      className={`transition-all duration-300 ${
                        isActive ? 'text-primary opacity-100' : 'text-muted-foreground opacity-0 group-active:opacity-100'
                      }`}
                    />
                  </motion.button>
                )
              })}
            </nav>

            {/* Contacts */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 + items.length * 0.06, duration: 0.45, ease: EASE }}
              className="mx-6 mt-4 border-t border-muted pt-5"
            >
              <p className="mb-3 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                {t('menu_connect')}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {CONTACTS.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target={href.startsWith('mailto:') ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    onPointerDown={() => setTouched(LOOK_CONTACTS)}
                    onPointerLeave={() => setTouched(null)}
                    className="flex flex-col items-center gap-1.5 rounded-2xl border border-muted bg-background/60 py-3 text-xs font-semibold text-secondary transition-colors hover:border-primary hover:text-primary"
                  >
                    <Icon size={20} className="text-primary" />
                    {label}
                  </a>
                ))}
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
