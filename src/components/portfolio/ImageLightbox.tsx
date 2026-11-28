import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence, type Variants } from 'framer-motion'

export interface LightboxItem {
  id: string
  title: string
  image: string
  tag?: string
  subtag?: string
}

interface ImageLightboxProps {
  isOpen: boolean
  items: LightboxItem[]
  currentIndex: number
  originRect: DOMRect | null
  onClose: () => void
  onNavigate: (index: number) => void
  onExited?: () => void
}

const FLIP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]
const OPEN_DURATION = 0.4
const CLOSE_DURATION = 0.32

export default function ImageLightbox({
  isOpen,
  items,
  currentIndex,
  originRect,
  onClose,
  onNavigate,
  onExited,
}: ImageLightboxProps) {
  const [direction, setDirection] = useState(0)
  const openTimeRef = useRef(0)
  // Firefox re-rasterizes backdrop-filter / shadows / 3D-layered elements on
  // every frame of a concurrent transform animation, which strobes. Heavy
  // paint effects are therefore only enabled once the overlay is idle.
  const [idleFx, setIdleFx] = useState(false)

  const currentItem = items[currentIndex]

  // Preload immediate neighbors
  useEffect(() => {
    if (!isOpen) return
    for (const i of [currentIndex - 1, currentIndex + 1]) {
      const neighbor = items[i]
      if (neighbor) {
        const img = new Image()
        img.src = neighbor.image
      }
    }
  }, [isOpen, currentIndex, items])

  const goNext = useCallback(() => {
    if (currentIndex < items.length - 1) {
      setDirection(1)
      onNavigate(currentIndex + 1)
    }
  }, [currentIndex, items.length, onNavigate])

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setDirection(-1)
      onNavigate(currentIndex - 1)
    }
  }, [currentIndex, onNavigate])

  useEffect(() => {
    if (isOpen) {
      openTimeRef.current = performance.now()
      document.body.style.overflow = 'hidden'
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) {
      setIdleFx(false)
      return
    }
    const t = window.setTimeout(() => setIdleFx(true), OPEN_DURATION * 1000 + 60)
    return () => window.clearTimeout(t)
  }, [isOpen])

  // When exit animation finishes completely, restore body overflow and notify parent
  const handleExitComplete = useCallback(() => {
    document.body.style.overflow = ''
    onExited?.()
  }, [onExited])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  const handleBackdropClick = useCallback(() => {
    if (performance.now() - openTimeRef.current < 350) return
    onClose()
  }, [onClose])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') goNext()
      else if (e.key === 'ArrowLeft') goPrev()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, goNext, goPrev])

  // Target Box: Centered, maintaining exact aspect ratio of the source artwork
  const targetBox = useMemo(() => {
    const winW = typeof window !== 'undefined' ? window.innerWidth : 1200
    const winH = typeof window !== 'undefined' ? window.innerHeight : 800

    let ar = 1
    if (originRect && originRect.width > 0 && originRect.height > 0) {
      ar = originRect.width / originRect.height
    }

    // Maximize artwork size in lightbox for crystal-clear viewing!
    // Reserve space for bottom metadata pill (36px) + gap (10px) + margin (16px) = ~62px
    const maxAvailableH = winH - 68
    let maxH: number
    let maxW: number

    if (ar <= 0.75) {
      // Tall portrait (Brand Boards ~0.56, A+ modules ~0.58)
      maxH = Math.min(winH * 0.88, maxAvailableH)
      maxW = Math.min(winW * 0.90, maxH * ar)
    } else if (ar < 1.15) {
      // Square / near-square (Logos 1:1, Social posts ~0.8-1.0)
      maxH = Math.min(winH * 0.84, winW * 0.88, maxAvailableH, 820)
      maxW = maxH * ar
    } else {
      // Landscape / Widescreen (Thumbnails 16:9 ~1.77, Banners 1920:820 ~2.34)
      maxW = Math.min(winW * 0.94, 1350)
      maxH = Math.min(winH * 0.84, maxAvailableH)
    }

    let w = maxW
    let h = maxW / ar
    if (h > maxH) {
      h = maxH
      w = maxH * ar
    }
    if (w > maxW) {
      w = maxW
      h = maxW / ar
    }

    // Center the artwork + metadata pill group vertically
    const totalBlockH = h + 46
    const top = Math.max((winH - totalBlockH) / 2, 14)
    const left = (winW - w) / 2

    return { w, h, top, left }
  }, [originRect])

  const flipTo = useCallback(
    (rect: DOMRect | null) => {
      if (!rect || rect.width <= 0 || rect.height <= 0) {
        return { x: 0, y: 20, scale: 0.95 }
      }
      const targetCx = targetBox.left + targetBox.w / 2
      const targetCy = targetBox.top + targetBox.h / 2
      const rectCx = rect.left + rect.width / 2
      const rectCy = rect.top + rect.height / 2
      const scale = rect.width / targetBox.w

      return {
        x: rectCx - targetCx,
        y: rectCy - targetCy,
        scale,
      }
    },
    [targetBox]
  )

  const getExitRect = useCallback((): DOMRect | null => {
    if (!currentItem) return originRect
    const cardEl = document.getElementById(`portfolio-card-${currentItem.id}`)
    if (cardEl) {
      const imgEl = cardEl.querySelector('img') || cardEl
      return imgEl.getBoundingClientRect()
    }
    return originRect
  }, [currentItem, originRect])

  const boxVariants: Variants = {
    initial: (rect: DOMRect | null) => ({
      ...flipTo(rect),
      opacity: 1,
    }),
    animate: {
      x: 0,
      y: 0,
      scale: 1,
      opacity: 1,
      transition: { duration: OPEN_DURATION, ease: FLIP_EASE },
    },
    exit: () => ({
      ...flipTo(getExitRect()),
      opacity: 1,
      transition: { duration: CLOSE_DURATION, ease: FLIP_EASE },
    }),
  }

  // Slide/crossfade variants ONLY used for internal item navigation (arrow clicks)
  const navVariants: Variants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 50 : dir < 0 ? -50 : 0,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: { duration: 0.22, ease: 'easeOut' },
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -50 : dir < 0 ? 50 : 0,
      opacity: 0,
      transition: { duration: 0.18, ease: 'easeIn' },
    }),
  }

  const controlTransition = { duration: 0.2, ease: 'easeOut' as const }
  const isLogo = currentItem?.tag === 'MARK' || currentItem?.subtag?.includes('LOGO')

  const lightboxContent = (
    <AnimatePresence mode="wait" onExitComplete={handleExitComplete}>
      {isOpen && currentItem && (
        <motion.div
          key="lightbox-root"
          className="fixed inset-0 z-[9999] select-none overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label={currentItem.title}
        >
          {/* Backdrop — solid dark canvas, no backdrop-filter (Firefox strobe bug) */}
          <motion.div
            className="absolute inset-0 bg-[#070812]/95"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.25, ease: 'easeOut' } }}
            exit={{ opacity: 0, transition: { duration: CLOSE_DURATION, ease: 'easeIn' } }}
            onClick={handleBackdropClick}
          />

          {/* Counter pill */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0, transition: controlTransition }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
            className="absolute top-4 left-4 sm:top-6 sm:left-6 z-50 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-white/80 text-xs font-mono tracking-widest uppercase shadow-xl"
          >
            {currentIndex + 1} / {items.length}
          </motion.div>

          {/* Close button */}
          <motion.button
            onClick={onClose}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1, transition: controlTransition }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-50 w-12 h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-colors duration-200 group cursor-pointer shadow-xl"
            aria-label="Close"
          >
            <svg
              className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </motion.button>

          {/* Prev arrow */}
          {currentIndex > 0 && (
            <motion.button
              onClick={goPrev}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0, transition: controlTransition }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-50 w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-transform duration-200 hover:scale-110 cursor-pointer shadow-2xl"
              aria-label="Previous artwork"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </motion.button>
          )}

          {/* Next arrow */}
          {currentIndex < items.length - 1 && (
            <motion.button
              onClick={goNext}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0, transition: controlTransition }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-50 w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-transform duration-200 hover:scale-110 cursor-pointer shadow-2xl"
              aria-label="Next artwork"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </motion.button>
          )}

          {/* Shared Element FLIP artwork box */}
          <motion.div
            custom={originRect}
            variants={boxVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            style={{
              position: 'absolute',
              left: targetBox.left,
              top: targetBox.top,
              width: targetBox.w,
              height: targetBox.h,
              transformOrigin: '50% 50%',
              willChange: 'transform',
            }}
            onClick={(e) => e.stopPropagation()}
            className={`z-40 overflow-hidden rounded-2xl flex items-center justify-center ${
              idleFx ? 'shadow-2xl' : ''
            } ${
              isLogo ? 'bg-white p-3 sm:p-5' : 'bg-[#121320] border border-white/10 p-1 sm:p-1.5'
            }`}
          >
            <div className="relative w-full h-full overflow-hidden flex items-center justify-center">
              <AnimatePresence custom={direction} initial={false} mode="sync">
                <motion.img
                  key={currentItem.id}
                  src={currentItem.image}
                  alt={currentItem.title}
                  draggable={false}
                  custom={direction}
                  variants={navVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="w-full h-full object-contain select-none rounded-xl"
                />
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Metadata pill */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: controlTransition }}
            exit={{ opacity: 0, y: 10, transition: { duration: 0.15 } }}
            style={{
              position: 'absolute',
              left: Math.max(targetBox.left + (targetBox.w - Math.min(Math.max(targetBox.w, 280), 520)) / 2, 16),
              top: targetBox.top + targetBox.h + 8,
              width: Math.min(Math.max(targetBox.w, 280), 520),
            }}
            className="z-40 flex items-center justify-center gap-3 px-4 py-2 rounded-full bg-white/15 border border-white/15 shadow-xl text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-white text-xs sm:text-sm font-semibold truncate">
              {currentItem.title}
            </span>
            {currentItem.subtag && (
              <span className="text-white/50 text-[11px] font-mono border-l border-white/20 pl-2.5 shrink-0">
                {currentItem.subtag}
              </span>
            )}
            {currentItem.tag && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-mono font-bold shrink-0 ${
                  isLogo ? 'bg-ink text-white' : 'bg-amber-400 text-ink'
                }`}
              >
                {currentItem.tag}
              </span>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )

  return typeof document !== 'undefined' ? createPortal(lightboxContent, document.body) : null
}
