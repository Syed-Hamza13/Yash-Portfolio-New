import { useState, useCallback, useEffect, useMemo } from 'react'
import { Helmet } from 'react-helmet-async'
import ImageLightbox from '@/components/portfolio/ImageLightbox'
import { getPublishedProjects } from '@/services/projects'
import { getCategories } from '@/services/content'
import type { Project, Category } from '@/types'

// Category Section Definition interface
interface CategorySection {
  id: string
  title: string
  titleAccent: string
  sectionNum: string
  subtitle: string
  pillBadge: string
  bannerTitle: string
  bannerColor: 'yellow' | 'purple' | 'none' | string
  layout: 'logo-grid' | 'board-grid' | 'social-grid' | 'thumb-grid' | 'aplus-grid' | 'banner-grid' | 'custom-grid'
  items: PortfolioItem[]
}

interface PortfolioItem {
  id: string
  title: string
  slug: string
  image: string
  tag: string
  subtag?: string
  aspectRatio?: string
  likes?: string
  comments?: string
  handle?: string
}

// Core 6 Portfolio Categories definition (100% dynamic from Supabase)
const UI_CATEGORIES: CategorySection[] = [
  // 01 LOGO DESIGN
  {
    id: 'logos',
    title: 'Logo',
    titleAccent: 'Design',
    sectionNum: '01',
    subtitle: 'LOGO MARKS // SELECTED IDENTITIES',
    pillBadge: '00 MARKS',
    bannerTitle: 'LogoFolio',
    bannerColor: 'purple',
    layout: 'logo-grid',
    items: [],
  },

  // 02 BRAND BOARDS
  {
    id: 'branding',
    title: 'Brand',
    titleAccent: 'Boards',
    sectionNum: '02',
    subtitle: 'MOCKUPS // STATIONERY • PACKAGING • DIGITAL',
    pillBadge: '00 SYSTEMS',
    bannerTitle: 'Branding',
    bannerColor: 'yellow',
    layout: 'board-grid',
    items: [],
  },

  // 03 SOCIAL MEDIA CREATIVES
  {
    id: 'social',
    title: 'Social Media',
    titleAccent: 'Creatives',
    sectionNum: '03',
    subtitle: 'FEED // POSTS • STORIES • REELS • THUMBNAILS',
    pillBadge: '00 LIVE SLOTS',
    bannerTitle: 'Social Media',
    bannerColor: 'none',
    layout: 'social-grid',
    items: [],
  },

  // 04 THUMBNAILS
  {
    id: 'thumbnails',
    title: 'Thumbnails',
    titleAccent: '',
    sectionNum: '04',
    subtitle: 'CLICK-WORTHY COVERS // 16:9 • 1920×1080',
    pillBadge: '00 SLOTS',
    bannerTitle: 'Thumbnails',
    bannerColor: 'yellow',
    layout: 'thumb-grid',
    items: [],
  },

  // 05 A+ CONTENT
  {
    id: 'aplus',
    title: 'A+ Content',
    titleAccent: '',
    sectionNum: '05',
    subtitle: 'AMAZON PRODUCT LISTING // MODULE SLOTS • REAL RATIOS',
    pillBadge: '00 MODULE TYPES',
    bannerTitle: 'A+ Content',
    bannerColor: 'purple',
    layout: 'aplus-grid',
    items: [],
  },

  // 06 BANNERS
  {
    id: 'banners',
    title: 'Banners',
    titleAccent: '',
    sectionNum: '06',
    subtitle: 'WEBSITE HERO // AD BANNERS • 1920×820',
    pillBadge: '00 SLOTS',
    bannerTitle: 'Banners',
    bannerColor: 'yellow',
    layout: 'banner-grid',
    items: [],
  },
]

export default function PortfolioPage() {
  const [activeTab, setActiveTab] = useState<'ALL' | 'POSTS' | 'STORIES' | 'REELS' | 'THUMBNAILS'>('ALL')
  const [dbCategories, setDbCategories] = useState<Category[]>([])
  const [dbProjects, setDbProjects] = useState<Project[]>([])

  // Fetch published works and categories from Supabase
  useEffect(() => {
    Promise.all([
      getCategories().catch((err) => {
        console.warn('Failed to load categories from Supabase:', err)
        return []
      }),
      getPublishedProjects().catch((err) => {
        console.warn('Failed to load portfolio projects from Supabase:', err)
        return []
      }),
    ]).then(([cats, projs]) => {
      if (cats && cats.length > 0) setDbCategories(cats)
      if (projs && projs.length > 0) setDbProjects(projs)
    })
  }, [])

  const mapProject = useCallback((p: Project): PortfolioItem => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    image: p.cover_image || '',
    tag: p.tag || 'WORK',
    subtag: p.subtag || undefined,
    aspectRatio: p.aspect_ratio || undefined,
    likes: p.likes || undefined,
    comments: p.comments || undefined,
    handle: p.handle || undefined,
  }), [])

  const isCoreCategory = useCallback((slugOrName: string) => {
    const s = (slugOrName || '').toLowerCase()
    return (
      s.includes('logo') ||
      s.includes('brand') ||
      s.includes('social') ||
      s.includes('thumb') ||
      s.includes('aplus') ||
      s.includes('a-plus') ||
      s.includes('banner')
    )
  }, [])

  // Dynamically merge DB projects with UI categories (user uploads first + presets)
  const categories = useMemo<CategorySection[]>(() => {
    if (dbProjects.length === 0) {
      return UI_CATEGORIES
    }

    return UI_CATEGORIES.map((cat, idx) => {
      const matched = dbProjects.filter((p) => {
        const catSlug = (p.category?.slug || p.category_id || '').toLowerCase()
        if (idx === 0) return catSlug.includes('logo')
        if (idx === 1) return catSlug.includes('brand')
        if (idx === 2) return catSlug.includes('social')
        if (idx === 3) return catSlug.includes('thumb')
        if (idx === 4) return catSlug.includes('aplus') || catSlug.includes('a-plus')
        if (idx === 5) return catSlug.includes('banner')
        return false
      })

      if (matched.length > 0) {
        // Once real artworks are uploaded for this category from Admin,
        // completely remove development mockups and show ONLY real uploaded artworks!
        const userItems = matched.map(mapProject)
        const parts = cat.pillBadge.split(' ')
        const suffix = parts.length > 1 ? parts.slice(1).join(' ') : 'ITEMS'
        return {
          ...cat,
          pillBadge: `${userItems.length.toString().padStart(2, '0')} ${suffix}`,
          items: userItems,
        }
      }

      return cat
    })
  }, [dbProjects, mapProject])

  // Custom categories created dynamically from Admin (e.g. Ads, Packaging, Posters, etc.)
  const customCategories = useMemo<CategorySection[]>(() => {
    // 1. Gather all non-core categories from dbCategories
    const customList = dbCategories.filter(
      (c) => !isCoreCategory(c.slug) && !isCoreCategory(c.name)
    )

    // 2. Also check if dbProjects has any project with a custom category not yet in customList
    dbProjects.forEach((p) => {
      if (p.category && !isCoreCategory(p.category.slug) && !isCoreCategory(p.category.name)) {
        if (!customList.some((c) => c.id === p.category!.id || c.slug === p.category!.slug)) {
          customList.push(p.category as Category)
        }
      }
    })

    return customList
      .map((c, index) => {
        const matched = dbProjects.filter(
          (p) =>
            p.category_id === c.id ||
            (p.category?.slug && p.category.slug.toLowerCase() === c.slug.toLowerCase())
        )
        const secNum = (7 + index).toString().padStart(2, '0')
        return {
          id: c.slug || `custom-cat-${c.id}`,
          title: c.name,
          titleAccent: '',
          sectionNum: secNum,
          subtitle: c.description || `${c.name.toUpperCase()} // RECENT WORKS & CREATIVES`,
          pillBadge: `${matched.length.toString().padStart(2, '0')} ITEMS`,
          bannerTitle: c.name,
          bannerColor: 'yellow' as const,
          layout: 'custom-grid' as const,
          items: matched.map(mapProject),
        }
      })
      .filter((cat) => cat.items.length > 0)
  }, [dbCategories, dbProjects, isCoreCategory, mapProject])

  // Combined sections for top navigation (only active categories with artworks)
  const allSections = useMemo(() => {
    const activeCore = categories.filter((c) => c.items.length > 0)
    const activeCustom = customCategories.filter((c) => c.items.length > 0)
    return [
      ...activeCore.map((c) => ({ id: c.id, sectionNum: c.sectionNum, title: c.title })),
      ...activeCustom.map((c) => ({ id: c.id, sectionNum: c.sectionNum, title: c.title })),
    ]
  }, [categories, customCategories])

  // Lightbox state
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxItems, setLightboxItems] = useState<PortfolioItem[]>([])
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const [originRect, setOriginRect] = useState<DOMRect | null>(null)
  const [activeItemId, setActiveItemId] = useState<string | null>(null)

  const openLightbox = useCallback((items: PortfolioItem[], index: number, e?: React.MouseEvent<HTMLElement>) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    const item = items[index]
    const cardEl = document.getElementById(`portfolio-card-${item.id}`)
    const imgEl = cardEl?.querySelector('img') || cardEl
    const rect = imgEl ? imgEl.getBoundingClientRect() : null

    setLightboxItems(items)
    setLightboxIndex(index)
    setOriginRect(rect)
    setActiveItemId(item.id)
    setLightboxOpen(true)
  }, [])

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false)
  }, [])

  const navigateLightbox = useCallback((index: number) => {
    setLightboxIndex(index)
    if (lightboxItems[index]) {
      setActiveItemId(lightboxItems[index].id)
    }
  }, [lightboxItems])

  const handleLightboxExited = useCallback(() => {
    setActiveItemId(null)
    setOriginRect(null)
  }, [])

  return (
    <div className="bg-[#0b0c16] text-white min-h-screen selection:bg-amber-400 selection:text-ink font-sans">
      <Helmet>
        <title>Portfolio & Work Catalogue — Yash Chourey</title>
        <meta
          name="description"
          content="Official portfolio of Yash Chourey: Logo Design, Brand Boards, Social Media Creatives, Thumbnails, A+ Content, and High-Impact Banners."
        />
      </Helmet>

      {/* ======================================================== */}
      {/* 1. TOP HEADER / LOGOFOLIO HERO (Directly from ui.jpeg)   */}
      {/* ======================================================== */}
      <section className="relative pt-24 pb-20 px-4 sm:px-6 lg:px-8 border-b border-white/5 overflow-hidden">
        {/* Subtle grid backdrop */}
        <div 
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)`,
            backgroundSize: '40px 40px'
          }}
        />

        {/* Top mini-bar from ui.jpeg */}
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono tracking-widest uppercase text-white/50 pb-8 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>PORTFOLIO / 2026</span>
          </div>

          <div className="hidden md:flex items-center gap-4 lg:gap-6 text-white/70 py-1 flex-wrap">
            {allSections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="hover:text-amber-400 transition-colors uppercase whitespace-nowrap text-[11px]"
              >
                {sec.sectionNum} {sec.title}
              </a>
            ))}
          </div>

          <a
            href="#logos"
            className="px-3.5 py-1.5 rounded-full bg-amber-400 text-ink font-bold text-[11px] flex items-center gap-1.5 hover:bg-amber-300 transition-all"
          >
            <span>SCROLL</span>
            <span>↓</span>
          </a>
        </div>

        {/* Big 3D LogoFolio Banner */}
        <div className="max-w-5xl mx-auto text-center mt-12 relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/70 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>SELECTED WORK  //  LOGOS • BRANDING • SOCIAL</span>
          </div>

          {/* Decorative Corner Framing from ui.jpeg */}
          <div className="relative py-8">
            <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-amber-400/60" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-amber-400/60" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-amber-400/60" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-amber-400/60" />

            <h1 className="font-display font-extrabold tracking-tight text-white select-none leading-none" style={{ fontSize: 'clamp(3.5rem, 12vw, 9.5rem)' }}>
              Logo<span className="text-[#05c46b] drop-shadow-[0_12px_24px_rgba(5,196,107,0.4)]">Folio</span>
            </h1>
          </div>

          <p className="text-sm sm:text-base text-white/60 mt-6 max-w-xl mx-auto leading-relaxed">
            Identity systems, logo marks and social creatives — crafted end to end.
          </p>

          {/* Metric Stats Pills */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-8">
            <div className="px-5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center gap-3">
              <span className="font-display font-bold text-amber-400 text-lg">
                {(categories[0]?.items.length || 8).toString().padStart(2, '0')}
              </span>
              <span className="text-xs font-mono uppercase tracking-wider text-white/70">LOGO MARKS</span>
            </div>
            <div className="px-5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center gap-3">
              <span className="font-display font-bold text-amber-400 text-lg">
                {(categories[1]?.items.length || 6).toString().padStart(2, '0')}
              </span>
              <span className="text-xs font-mono uppercase tracking-wider text-white/70">BRAND SYSTEMS</span>
            </div>
            <div className="px-5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center gap-3">
              <span className="font-display font-bold text-amber-400 text-lg">
                {allSections.length.toString().padStart(2, '0')}
              </span>
              <span className="text-xs font-mono uppercase tracking-wider text-white/70">CATEGORIES</span>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 2. DYNAMIC SLANTED RIBBON RUNNER FROM UI.JPEG            */}
      {/* ======================================================== */}
      <div className="relative py-4 overflow-hidden border-y border-white/5 my-2">
        <div className="bg-amber-400 text-ink py-2.5 font-display font-bold text-xs sm:text-sm tracking-wider uppercase flex whitespace-nowrap overflow-hidden select-none -rotate-[1deg] scale-105 shadow-md">
          <div className="flex animate-marquee gap-8 items-center">
            <span>BRANDING</span> • <span>SOCIAL MEDIA CREATIVES</span> • <span>VISUAL IDENTITY</span> • <span>LOGO DESIGN</span> • <span>BRANDING</span> • <span>SOCIAL MEDIA CREATIVES</span> • <span>VISUAL IDENTITY</span> • <span>LOGO DESIGN</span> • <span>BRANDING</span> • <span>SOCIAL MEDIA CREATIVES</span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. SECTION 01: LOGO DESIGN                               */}
      {/* ======================================================== */}
      {categories[0]?.items.length > 0 && (
        <section id="logos" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-4 border-b border-white/10">
            <div>
              <span className="text-xs font-mono text-amber-400 font-bold block mb-1">01</span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Logo Design
              </h2>
              <p className="text-xs font-mono tracking-widest uppercase text-white/50 mt-1">
                LOGO MARKS // SELECTED IDENTITIES
              </p>
            </div>
            <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/80 self-start sm:self-auto">
              • {categories[0]?.pillBadge || '00 MARKS'}
            </span>
          </div>

          {/* 4x2 Grid of Pure White Rounded Tiles */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {categories[0]?.items.map((item, idx) => (
              <button
                key={item.id}
                id={`portfolio-card-${item.id}`}
                onClick={(e) => openLightbox(categories[0].items, idx, e)}
                className={`group block rounded-3xl overflow-hidden bg-[#121320] border border-white/10 p-3 hover:border-amber-400/50 hover:shadow-xl transition-[border-color,box-shadow,transform,opacity] duration-200 text-left cursor-pointer ${
                  activeItemId === item.id ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              >
                <div className="aspect-square rounded-2xl overflow-hidden bg-white flex items-center justify-center p-3 relative">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="mt-3 px-2 flex items-center justify-between text-xs font-mono">
                  <span className="text-white/60 tracking-wider text-[11px]">{item.subtag}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-bold">
                    {item.tag}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* 4. YELLOW BANNER BREAK: BRANDING                         */}
      {/* ======================================================== */}
      {categories[1]?.items.length > 0 && (
        <>
          <div id="branding" className="relative my-12 bg-amber-400 text-ink py-20 px-4 text-center overflow-hidden">
            <div 
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(#000000 1px, transparent 1px), linear-gradient(90deg, #000000 1px, transparent 1px)`,
                backgroundSize: '36px 36px'
              }}
            />
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-ink text-white text-[11px] font-mono uppercase mb-4">
              <span>• 02 // BRAND IDENTITY SYSTEMS</span>
            </div>
            <h2 className="font-display font-extrabold text-5xl sm:text-7xl md:text-8xl tracking-tight text-white select-none drop-shadow-[0_8px_0_#2b2b4d]">
              Brand<span className="text-ink">ing</span>
            </h2>
          </div>

          {/* 5. SECTION 02: BRAND BOARDS */}
          <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-4 border-b border-white/10">
              <div>
                <span className="text-xs font-mono text-amber-400 font-bold block mb-1">02</span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  Brand Boards
                </h2>
                <p className="text-xs font-mono tracking-widest uppercase text-white/50 mt-1">
                  MOCKUPS // STATIONERY • PACKAGING • DIGITAL
                </p>
              </div>
              <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/80 self-start sm:self-auto">
                • {categories[1]?.pillBadge || '00 SYSTEMS'}
              </span>
            </div>

            {/* 3x2 Grid of Compact, Balanced Brand System Boards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 max-w-5xl mx-auto">
              {categories[1]?.items.map((item, idx) => (
                <button
                  key={item.id}
                  id={`portfolio-card-${item.id}`}
                  onClick={(e) => openLightbox(categories[1].items, idx, e)}
                  className={`group block rounded-3xl overflow-hidden bg-[#121320] border border-white/10 p-2 sm:p-2.5 hover:border-amber-400/50 hover:shadow-2xl transition-[border-color,box-shadow,transform,opacity] duration-200 text-left cursor-pointer ${
                    activeItemId === item.id ? 'opacity-0 pointer-events-none' : 'opacity-100'
                  }`}
                >
                  <div className="aspect-[745/1330] rounded-2xl overflow-hidden bg-black/40 relative">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-contain group-hover:scale-102 transition-transform duration-500"
                    />
                  </div>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ======================================================== */}
      {/* 6. SECTION 03: SOCIAL MEDIA CREATIVES                    */}
      {/* ======================================================== */}
      {categories[2]?.items.length > 0 && (
        <section id="social" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-white/5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-4 border-b border-white/10">
            <div>
              <span className="text-xs font-mono text-amber-400 font-bold block mb-1">03</span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Social Media Creatives
              </h2>
              <p className="text-xs font-mono tracking-widest uppercase text-white/50 mt-1">
                FEED // POSTS • STORIES • REELS • THUMBNAILS
              </p>
            </div>
            <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/80 self-start sm:self-auto">
              • {categories[2]?.pillBadge || '00 LIVE SLOTS'}
            </span>
          </div>

          {/* Filter Pills from ui.jpeg */}
          <div className="flex flex-wrap items-center gap-2 mb-10">
            {(['ALL', 'POSTS', 'STORIES', 'REELS', 'THUMBNAILS'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-mono tracking-wider transition-all ${
                  activeTab === tab
                    ? 'bg-amber-400 text-ink font-bold shadow-md'
                    : 'bg-white/5 text-white/70 hover:bg-white/10'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* 4x4 Grid of Phone/Post Frames */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-6xl mx-auto">
            {categories[2]?.items.map((item, idx) => (
              <button
                key={item.id}
                id={`portfolio-card-${item.id}`}
                onClick={(e) => openLightbox(categories[2].items, idx, e)}
                className={`group block rounded-3xl overflow-hidden bg-[#121320] border border-white/10 p-2 sm:p-3 hover:border-amber-400/50 hover:shadow-xl transition-[border-color,box-shadow,transform,opacity] duration-200 text-left cursor-pointer ${
                  activeItemId === item.id ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              >
                {/* Instagram Phone Mock Frame */}
                <div className="rounded-2xl overflow-hidden bg-[#0c0d15] border border-white/5 flex flex-col">
                  {/* Simulated Post Top Bar */}
                  <div className="px-3 py-2 flex items-center justify-between text-[11px] text-white/80 border-b border-white/5">
                    <span className="font-mono">{item.handle || '@yashchourey'}</span>
                    <span>•••</span>
                  </div>
                  {/* Post Image */}
                  <div className="aspect-[4/5] overflow-hidden bg-black relative">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  {/* Simulated Post Bottom Action Bar */}
                  <div className="px-3 py-2 flex items-center justify-between text-[11px] text-white/60">
                    <div className="flex items-center gap-2">
                      <span>♡</span>
                      <span>💬</span>
                      <span>↗</span>
                    </div>
                    <span className="text-[10px] font-mono">{item.likes} likes</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* 7. YELLOW BANNER BREAK: THUMBNAILS                       */}
      {/* ======================================================== */}
      {categories[3]?.items.length > 0 && (
        <>
          <div id="thumbnails" className="relative my-12 bg-amber-400 text-ink py-20 px-4 text-center overflow-hidden">
            <div 
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(#000000 1px, transparent 1px), linear-gradient(90deg, #000000 1px, transparent 1px)`,
                backgroundSize: '36px 36px'
              }}
            />
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-ink text-white text-[11px] font-mono uppercase mb-4">
              <span>• 04 // THUMBNAIL DESIGN</span>
            </div>
            <h2 className="font-display font-extrabold text-5xl sm:text-7xl md:text-8xl tracking-tight text-white select-none drop-shadow-[0_8px_0_#2b2b4d]">
              Thumb<span className="text-[#05c46b]">nails</span>
            </h2>
          </div>

          {/* 8. SECTION 04: THUMBNAILS (16:9 Grid) */}
          <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-4 border-b border-white/10">
              <div>
                <span className="text-xs font-mono text-amber-400 font-bold block mb-1">04</span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  Thumbnails
                </h2>
                <p className="text-xs font-mono tracking-widest uppercase text-white/50 mt-1">
                  CLICK-WORTHY COVERS // 16:9 • 1920×1080
                </p>
              </div>
              <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/80 self-start sm:self-auto">
                • {categories[3]?.pillBadge || '00 SLOTS'}
              </span>
            </div>

            {/* 2x2 Grid of 16:9 Cinematic Video Thumbnails */}
            <div className="grid sm:grid-cols-2 gap-6 sm:gap-8">
              {categories[3]?.items.map((item, idx) => (
                <button
                  key={item.id}
                  id={`portfolio-card-${item.id}`}
                  onClick={(e) => openLightbox(categories[3].items, idx, e)}
                  className={`group block rounded-3xl overflow-hidden bg-[#121320] border border-white/10 p-3 hover:border-amber-400/50 hover:shadow-2xl transition-[border-color,box-shadow,transform,opacity] duration-200 text-left cursor-pointer ${
                    activeItemId === item.id ? 'opacity-0 pointer-events-none' : 'opacity-100'
                  }`}
                >
                  <div className="aspect-video rounded-2xl overflow-hidden bg-black relative">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                  </div>
                  <div className="mt-3 px-2 flex items-center justify-between text-xs font-mono">
                    <span className="text-white/60 tracking-wider text-[11px]">{item.subtag}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-ink text-[10px] font-bold">
                      {item.tag}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ======================================================== */}
      {/* 9. PURPLE BANNER BREAK: A+ CONTENT                       */}
      {/* ======================================================== */}
      {categories[4]?.items.length > 0 && (
        <>
          <div id="aplus" className="relative my-12 bg-[#3f3b77] text-white py-20 px-4 text-center overflow-hidden">
            <div 
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)`,
                backgroundSize: '36px 36px'
              }}
            />
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/40 text-white text-[11px] font-mono uppercase mb-4">
              <span>• 05 // AMAZON LISTING • A+ CONTENT</span>
            </div>
            <h2 className="font-display font-extrabold text-5xl sm:text-7xl md:text-8xl tracking-tight text-white select-none drop-shadow-[0_8px_0_#1b183a]">
              A+ <span className="text-amber-400">Content</span>
            </h2>
          </div>

          {/* 10. SECTION 05: A+ CONTENT */}
          <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-4 border-b border-white/10">
              <div>
                <span className="text-xs font-mono text-amber-400 font-bold block mb-1">05</span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  A+ Content
                </h2>
                <p className="text-xs font-mono tracking-widest uppercase text-white/50 mt-1">
                  AMAZON PRODUCT LISTING // MODULE SLOTS • REAL RATIOS
                </p>
              </div>
              <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/80 self-start sm:self-auto">
                • {categories[4]?.pillBadge || '00 MODULE TYPES'}
              </span>
            </div>

            {/* 4x2 Grid of Product Module Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-5xl mx-auto">
              {categories[4]?.items.map((item, idx) => (
                <button
                  key={item.id}
                  id={`portfolio-card-${item.id}`}
                  onClick={(e) => openLightbox(categories[4].items, idx, e)}
                  className={`group block rounded-3xl overflow-hidden bg-[#121320] border border-white/10 p-2 sm:p-2.5 hover:border-amber-400/50 hover:shadow-xl transition-[border-color,box-shadow,transform,opacity] duration-200 text-left cursor-pointer ${
                    activeItemId === item.id ? 'opacity-0 pointer-events-none' : 'opacity-100'
                  }`}
                >
                  <div className="aspect-[570/980] rounded-2xl overflow-hidden bg-black relative">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-contain group-hover:scale-102 transition-transform duration-500"
                    />
                  </div>
                  <div className="mt-2.5 px-1.5 flex items-center justify-between text-xs font-mono">
                    <span className="text-white/60 tracking-wider text-[11px]">{item.subtag}</span>
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-bold">
                      {item.tag}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ======================================================== */}
      {/* 11. YELLOW BANNER BREAK: BANNERS                         */}
      {/* ======================================================== */}
      {categories[5]?.items.length > 0 && (
        <>
          <div id="banners" className="relative my-12 bg-amber-400 text-ink py-20 px-4 text-center overflow-hidden">
            <div 
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(#000000 1px, transparent 1px), linear-gradient(90deg, #000000 1px, transparent 1px)`,
                backgroundSize: '36px 36px'
              }}
            />
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-ink text-white text-[11px] font-mono uppercase mb-4">
              <span>• 06 // WEB & AD BANNERS</span>
            </div>
            <h2 className="font-display font-extrabold text-5xl sm:text-7xl md:text-8xl tracking-tight text-white select-none drop-shadow-[0_8px_0_#2b2b4d]">
              Banner<span className="text-[#05c46b]">s</span>
            </h2>
          </div>

          {/* 12. SECTION 06: BANNERS (Ultra-wide billboard cards) */}
          <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-32">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-4 border-b border-white/10">
              <div>
                <span className="text-xs font-mono text-amber-400 font-bold block mb-1">06</span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  Banners
                </h2>
                <p className="text-xs font-mono tracking-widest uppercase text-white/50 mt-1">
                  WEBSITE HERO // AD BANNERS • 1920×820
                </p>
              </div>
              <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/80 self-start sm:self-auto">
                • {categories[5]?.pillBadge || '00 SLOTS'}
              </span>
            </div>

            {/* Stack of Ultra-wide Banners */}
            <div className="space-y-8">
              {categories[5]?.items.map((item, idx) => (
                <button
                  key={item.id}
                  id={`portfolio-card-${item.id}`}
                  onClick={(e) => openLightbox(categories[5].items, idx, e)}
                  className={`group block w-full rounded-3xl overflow-hidden bg-[#121320] border border-white/10 p-3 sm:p-4 hover:border-amber-400/50 hover:shadow-2xl transition-[border-color,box-shadow,transform,opacity] duration-200 text-left cursor-pointer ${
                    activeItemId === item.id ? 'opacity-0 pointer-events-none' : 'opacity-100'
                  }`}
                >
                  <div className="aspect-[1920/820] rounded-2xl overflow-hidden bg-black relative">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-700"
                    />
                  </div>
                  <div className="mt-3 px-2 flex items-center justify-between text-xs font-mono">
                    <span className="text-white/60 tracking-wider text-[11px]">{item.subtag}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-ink text-[10px] font-bold">
                      {item.tag}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ======================================================== */}
      {/* 13. DYNAMIC SECTIONS: NEW ADMIN CATEGORIES (e.g. Ads)     */}
      {/* ======================================================== */}
      {customCategories.map((cat, idx) => {
        const bannerBgs = [
          'bg-gradient-to-r from-emerald-950 via-[#0e2a22] to-emerald-950',
          'bg-gradient-to-r from-[#20183b] via-[#2d2252] to-[#20183b]',
          'bg-gradient-to-r from-[#1b2238] via-[#242e4c] to-[#1b2238]',
        ]
        const bgClass = bannerBgs[idx % bannerBgs.length]

        return (
          <div key={cat.id} id={cat.id} className="border-t border-white/5">
            {/* Category Banner Break */}
            <div className={`relative my-12 ${bgClass} text-white py-20 px-4 text-center overflow-hidden border-y border-white/10`}>
              <div 
                className="absolute inset-0 opacity-15 pointer-events-none"
                style={{
                  backgroundImage: `linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)`,
                  backgroundSize: '36px 36px'
                }}
              />
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/40 text-white text-[11px] font-mono uppercase mb-4 border border-white/10">
                <span>• {cat.sectionNum} // {cat.title.toUpperCase()}</span>
              </div>
              <h2 className="font-display font-extrabold text-5xl sm:text-7xl md:text-8xl tracking-tight text-white select-none drop-shadow-[0_8px_0_#0a0b12]">
                {cat.title}
              </h2>
            </div>

            {/* Category Grid Section */}
            <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-4 border-b border-white/10">
                <div>
                  <span className="text-xs font-mono text-amber-400 font-bold block mb-1">
                    {cat.sectionNum}
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                    {cat.title}
                  </h2>
                  <p className="text-xs font-mono tracking-widest uppercase text-white/50 mt-1">
                    {cat.subtitle}
                  </p>
                </div>
                <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-white/80 self-start sm:self-auto">
                  • {cat.pillBadge}
                </span>
              </div>

              {/* Responsive Artwork Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 max-w-6xl mx-auto">
                {cat.items.map((item, itemIdx) => (
                  <button
                    key={item.id}
                    id={`portfolio-card-${item.id}`}
                    onClick={(e) => openLightbox(cat.items, itemIdx, e)}
                    className={`group block rounded-3xl overflow-hidden bg-[#121320] border border-white/10 p-3 hover:border-amber-400/50 hover:shadow-2xl transition-[border-color,box-shadow,transform,opacity] duration-200 text-left cursor-pointer ${
                      activeItemId === item.id ? 'opacity-0 pointer-events-none' : 'opacity-100'
                    }`}
                  >
                    <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-black/60 relative flex items-center justify-center p-2">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-contain group-hover:scale-103 transition-transform duration-500"
                      />
                    </div>
                    <div className="mt-3 px-2 flex items-center justify-between text-xs font-mono">
                      <span className="text-white/80 font-medium tracking-wide truncate max-w-[200px]">
                        {item.title}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-ink text-[10px] font-bold shrink-0">
                        {item.tag || 'WORK'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )
      })}

      {/* Empty State when no artworks exist */}
      {allSections.length === 0 && (
        <div className="py-32 text-center text-white/50 font-mono text-sm max-w-md mx-auto px-4">
          <p className="text-white text-base font-display font-semibold">No artworks published yet</p>
          <p className="mt-2 text-xs text-white/40">
            Sign in to the Admin panel to add your logos, branding boards, social creatives, and more.
          </p>
        </div>
      )}

      {/* ======================================================== */}
      {/* 14. BOTTOM BAR (Directly from ui.jpeg footer)             */}
      {/* ======================================================== */}
      <footer className="border-t border-white/10 py-6 px-4 sm:px-8 bg-black/60">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-white/60">
          <div>
            PORTFOLIO / 2026 // LOGOS • BRANDING • SOCIAL • THUMBNAILS • A+ • BANNERS
          </div>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="px-4 py-2 rounded-full bg-amber-400 text-ink font-bold flex items-center gap-1.5 hover:bg-amber-300 transition-all"
          >
            <span>BACK TO TOP</span>
            <span>↑</span>
          </button>
        </div>
      </footer>

      {/* ======================================================== */}
      {/* LIGHTBOX OVERLAY                                          */}
      {/* ======================================================== */}
      <ImageLightbox
        isOpen={lightboxOpen}
        items={lightboxItems}
        currentIndex={lightboxIndex}
        originRect={originRect}
        onClose={closeLightbox}
        onNavigate={navigateLightbox}
        onExited={handleLightboxExited}
      />
    </div>
  )
}
