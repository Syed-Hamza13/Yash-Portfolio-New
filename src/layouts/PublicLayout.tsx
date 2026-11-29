import { useLocation, useOutlet } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { motion, AnimatePresence, type Variants } from 'framer-motion'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { useSiteData } from '@/hooks/useSiteData'
import LoadingState from '@/components/common/LoadingState'

const pageVariants: Variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? '100%' : '-100%',
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: {
      x: { type: 'spring', stiffness: 300, damping: 30, mass: 0.8 },
      opacity: { duration: 0.25, ease: 'easeOut' },
    },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? '-20%' : '20%',
    opacity: 0,
    transition: {
      x: { duration: 0.2, ease: 'easeIn' },
      opacity: { duration: 0.18, ease: 'easeIn' },
    },
  }),
}

const getRouteIndex = (pathname: string) => {
  if (pathname === '/') return 0
  if (pathname.startsWith('/work')) return 1
  return 0
}

export default function PublicLayout() {
  const location = useLocation()
  const { profile, content, socialLinks, loading } = useSiteData()
  const outlet = useOutlet({ profile, content, socialLinks })

  // Track previous route index to determine horizontal direction
  const prevPathRef = useRef(location.pathname)
  const prevIndex = getRouteIndex(prevPathRef.current)
  const currIndex = getRouteIndex(location.pathname)
  const direction = currIndex >= prevIndex ? 1 : -1

  useEffect(() => {
    prevPathRef.current = location.pathname
  }, [location.pathname])

  // Scroll to hash target
  const scrollToHash = () => {
    if (!location.hash) return
    const el = document.querySelector(location.hash)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  // Handle hash navigation (direct load or same-page change)
  useEffect(() => {
    if (location.hash) {
      const timer = setTimeout(scrollToHash, 150)
      return () => clearTimeout(timer)
    }
  }, [location.hash])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingState message="Loading portfolio..." />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0b0c16] flex flex-col justify-between overflow-x-hidden">
      <Navbar />
      <main className="relative w-full flex-1 overflow-x-hidden">
        <AnimatePresence
          mode="wait"
          initial={false}
          custom={direction}
          onExitComplete={() => {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
          }}
        >
          <motion.div
            key={location.pathname}
            custom={direction}
            variants={pageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            onAnimationComplete={() => {
              if (location.hash) {
                setTimeout(scrollToHash, 50)
              }
            }}
            className="w-full"
          >
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer
        footerText={content?.footer?.text}
        socialLinks={socialLinks}
        email={profile?.email}
      />
    </div>
  )
}
