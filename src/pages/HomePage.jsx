import { useEffect, useState, useRef, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchSanityResult } from '@/lib/sanityHttp'
import { buildSanitySrcSet, optimizeSanityUrl, getSanityObjectPosition } from '@/lib/sanityImageUrl'
import { removeSeoJsonLd, setSeoMetadata, ACERAY_ORGANIZATION_SCHEMA, ACERAY_WEBSITE_SCHEMA } from '@/lib/seo'
import { PRIMARY_CATEGORIES } from '@/constants'
import ProductCard from '@/components/ProductCard'
import CommercialSeatingGuide from '@/components/CommercialSeatingGuide'
import PromotionalPublications from '@/components/PromotionalPublications'

const HERO_AUTOPLAY_MS = 5500
const HOME_SETTINGS_CACHE_KEY = 'aceray_home_settings_v2'

const FEATURED_QUERY = `*[_type == "product" && isFeatured == true && (defined(imageUrl) || defined(mainImage.asset))] | order(_updatedAt desc) [0..7] {
  _id, title, slug, designer, categories, imageUrl, mainImage{crop, hotspot, asset->{_id, url}}
}`

const SITE_SETTINGS_QUERY = `*[_type == "siteSettings" && _id == "siteSettings"][0]{
  heroSlides[]{
    title,
    designer,
    familySlug,
    productSlug,
    imageUrl,
    thumbUrl,
    "uploadedUrl": image.asset->url,
    "crop": image.crop,
    "hotspot": image.hotspot
  },
  categoryCards[]{
    subtitle,
    imageUrl,
    "uploadedUrl": image.asset->url,
    "crop": image.crop,
    "hotspot": image.hotspot,
    "categoryTitle": category->title,
    "categorySlug": category->slug.current
  }
}`

const DEFAULT_FEATURED_CATEGORIES = PRIMARY_CATEGORIES.map(({ label, subtitle, slug, image }) => ({
  title: label,
  subtitle,
  cat: slug,
  image,
}))

const DEFAULT_HERO_SLIDES = [
  { title: "ARTE", designer: "Balutto Associates", src: "/assets/migrated/0006s_0000_Arte-UU-horizontal-C.webp", thumbSrc: "/assets/migrated/thumbs/0006s_0000_Arte-UU-horizontal-C.webp", familySlug: "arte", productSlug: "arte-1u" },
  { title: "ALBA", designer: "E. & P. Ciani Design", src: "/assets/migrated/Alba-4.webp", thumbSrc: "/assets/migrated/thumbs/Alba-4.webp", familySlug: "alba", productSlug: "alba-1w" },
  { title: "CIAO", designer: "Massimo Iosa Ghini", src: "/assets/migrated/0002s_0000_Ciao-UU-horizontal-C.webp", thumbSrc: "/assets/migrated/thumbs/0002s_0000_Ciao-UU-horizontal-C.webp", familySlug: "ciao", productSlug: "ciao-1u" },
  { title: "SOLO-V", designer: "Gentian Elezi", src: "/assets/migrated/colo-v.webp", thumbSrc: "/assets/migrated/thumbs/colo-v.webp", familySlug: "solo", productSlug: "solo-v" },
  { title: "BORA", designer: "E. & P. Ciani Design", src: "/assets/migrated/0003s_0002_Bora-horizontal-A.webp", thumbSrc: "/assets/migrated/thumbs/0003s_0002_Bora-horizontal-A.webp", familySlug: "bora", productSlug: "bora-lbw" },
  { title: "MIRA-X3", designer: "A & T Studio", src: "/assets/migrated/mira-x3-2-1.webp", thumbSrc: "/assets/migrated/thumbs/mira-x3-2-1.webp", familySlug: "mira", productSlug: "mira-1s" },
  { title: "CORSO", designer: "Balutto Associates", src: "/assets/migrated/corso3.webp", thumbSrc: "/assets/migrated/thumbs/corso3.webp", familySlug: "corso", productSlug: "corso-1" },
  { title: "SPAZIO-R", designer: "A & T Studio", src: "/assets/migrated/Spazio-R-2M-2.webp", thumbSrc: "/assets/migrated/thumbs/Spazio-R-2M-2.webp", familySlug: "spazio", productSlug: "spazio-r" }
]

function readCachedHomeSettings() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(HOME_SETTINGS_CACHE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeCachedHomeSettings(payload) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(HOME_SETTINGS_CACHE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota / private-mode restrictions
  }
}

export default function HomePage() {
  const initialCache = readCachedHomeSettings()
  const [heroSlides, setHeroSlides] = useState(
    Array.isArray(initialCache?.heroSlides) && initialCache.heroSlides.length > 0
      ? initialCache.heroSlides
      : DEFAULT_HERO_SLIDES
  )
  const [featuredCategories, setFeaturedCategories] = useState(
    Array.isArray(initialCache?.featuredCategories) && initialCache.featuredCategories.length > 0
      ? initialCache.featuredCategories
      : DEFAULT_FEATURED_CATEGORIES
  )
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [heroIndex, setHeroIndex] = useState(0)
  const [dragDeltaX, setDragDeltaX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [isInView, setIsInView] = useState(true)
  const [isTabVisible, setIsTabVisible] = useState(
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden'
  )
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  const bannerRef = useRef(null)
  const thumbDockRef = useRef(null)
  const swipeStartRef = useRef(null)
  const swipeLastRef = useRef(null)
  const pointerIdRef = useRef(null)
  const isSwipingRef = useRef(false)
  const wheelGestureRef = useRef(null)
  const wheelResetTimerRef = useRef(null)
  const wheelCooldownUntilRef = useRef(0)
  const autoplayTimerRef = useRef(null)

  const navigate = useNavigate()

  const isAutoplayPaused =
    prefersReducedMotion ||
    isDragging ||
    isHovered ||
    !isInView ||
    !isTabVisible ||
    heroSlides.length <= 1

  // Select slide helper
  const selectSlide = useCallback((nextIndex) => {
    const total = heroSlides.length || 1
    const normalized = (nextIndex + total) % total
    setHeroIndex(normalized)
  }, [heroSlides.length])

  // Autoplay loop control with pause/resume support
  const startAutoplay = useCallback(() => {
    clearInterval(autoplayTimerRef.current)
    autoplayTimerRef.current = null
    if (isAutoplayPaused) return
    autoplayTimerRef.current = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length)
    }, HERO_AUTOPLAY_MS)
  }, [isAutoplayPaused, heroSlides.length])

  const stopAutoplay = useCallback(() => {
    if (autoplayTimerRef.current) {
      clearInterval(autoplayTimerRef.current)
      autoplayTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    startAutoplay()
    return () => stopAutoplay()
  }, [startAutoplay, stopAutoplay])

  // Pause autoplay & Ken Burns when hero scrolls off-screen
  useEffect(() => {
    const el = bannerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.15 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Pause autoplay when browser tab is hidden
  useEffect(() => {
    const handleVisibility = () => setIsTabVisible(document.visibilityState !== 'hidden')
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  // Smoothly center the active thumbnail inside the horizontal dock without scrolling the page
  useEffect(() => {
    const dock = thumbDockRef.current
    if (!dock) return
    const activeBtn = dock.querySelector('.hero-thumb-dot.active')
    if (!activeBtn) return
    const dockRect = dock.getBoundingClientRect()
    const btnRect = activeBtn.getBoundingClientRect()
    const targetLeft = dock.scrollLeft + (btnRect.left - dockRect.left) - dock.clientWidth / 2 + btnRect.width / 2
    dock.scrollTo({ left: Math.max(0, targetLeft), behavior: prefersReducedMotion ? 'auto' : 'smooth' })
  }, [heroIndex, heroSlides.length, prefersReducedMotion])

  // Active Smooth Parallax Scroll Effect
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let animFrameId
    function onScroll() {
      if (animFrameId) cancelAnimationFrame(animFrameId)
      animFrameId = requestAnimationFrame(() => {
        const windowHeight = window.innerHeight

        const bgTargets = document.querySelectorAll('.parallax-bg')
        bgTargets.forEach((el) => {
          const rect = el.getBoundingClientRect()
          if (rect.top < windowHeight && rect.bottom > 0) {
            const centerDelta = (rect.top + rect.height / 2) - windowHeight / 2
            const yPos = centerDelta * -0.16
            el.style.transform = `translateY(${yPos.toFixed(1)}px) scale(1.15)`
          }
        })

        const floatTargets = document.querySelectorAll('.parallax-float')
        floatTargets.forEach((el) => {
          const rect = el.getBoundingClientRect()
          if (rect.top < windowHeight && rect.bottom > 0) {
            const centerDelta = (rect.top + rect.height / 2) - windowHeight / 2
            const yPos = centerDelta * -0.12
            el.style.transform = `translateY(${yPos.toFixed(1)}px)`
          }
        })
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (animFrameId) cancelAnimationFrame(animFrameId)
    }
  }, [])

  useEffect(() => {
    fetchSanityResult(SITE_SETTINGS_QUERY)
      .then((settings) => {
        if (!settings) return

        let nextSlides = null
        let nextCategories = null

        if (Array.isArray(settings.heroSlides) && settings.heroSlides.length > 0) {
          const mappedSlides = settings.heroSlides
            .map((slide) => {
              const rawSource = slide.uploadedUrl || slide.imageUrl
              const src = slide.uploadedUrl
                ? optimizeSanityUrl(slide.uploadedUrl, { width: 1600, quality: 82, crop: slide.crop, hotspot: slide.hotspot })
                : slide.imageUrl
              const srcSet = slide.uploadedUrl
                ? buildSanitySrcSet(slide.uploadedUrl, [800, 1280, 1920], 82, { crop: slide.crop, hotspot: slide.hotspot })
                : undefined
              const thumbSrc = slide.uploadedUrl
                ? optimizeSanityUrl(slide.uploadedUrl, { width: 120, height: 120, fit: 'crop', quality: 78, crop: slide.crop, hotspot: slide.hotspot })
                : (slide.thumbUrl || src)
              const objectPosition = getSanityObjectPosition(slide.hotspot, slide.crop)
              return {
                title: slide.title,
                designer: slide.designer || '',
                src,
                srcSet,
                rawSource,
                thumbSrc,
                objectPosition,
                familySlug: slide.familySlug,
                productSlug: slide.productSlug,
              }
            })
            .filter((slide) => slide.title && slide.src && slide.familySlug)

          if (mappedSlides.length > 0) {
            nextSlides = mappedSlides
            setHeroSlides(mappedSlides)
            setHeroIndex((prev) => (prev >= mappedSlides.length ? 0 : prev))
          }
        }

        if (Array.isArray(settings.categoryCards) && settings.categoryCards.length > 0) {
          const mappedCategories = settings.categoryCards
            .map((card) => ({
              title: card.categoryTitle,
              subtitle: card.subtitle || (card.categoryTitle ? `Explore ${card.categoryTitle}` : ''),
              cat: card.categorySlug,
              image: card.uploadedUrl
                ? optimizeSanityUrl(card.uploadedUrl, { width: 900, quality: 80, crop: card.crop, hotspot: card.hotspot })
                : card.imageUrl,
            }))
            .filter((card) => card.title && card.cat && card.image)

          if (mappedCategories.length > 0) {
            nextCategories = mappedCategories
            setFeaturedCategories(mappedCategories)
          }
        }

        if (nextSlides || nextCategories) {
          writeCachedHomeSettings({
            heroSlides: nextSlides || heroSlides,
            featuredCategories: nextCategories || featuredCategories,
          })
        }
      })
      .catch(() => {
        // Keep bundled defaults if siteSettings fails to load
      })
  }, [])

  useEffect(() => {
    fetchSanityResult(FEATURED_QUERY)
      .then((items) => {
        const prodList = items || []
        setProducts(prodList)

        const productItemList = {
          '@type': 'ItemList',
          name: 'Aceray Featured Commercial Seating Highlights',
          numberOfItems: prodList.length,
          itemListElement: prodList.map((p, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            item: {
              '@type': 'Product',
              name: p.title,
              url: `https://aceray.com/product/${p.slug?.current || p.slug}`,
              image: p.imageUrl || p.mainImage?.asset?.url,
              brand: { '@type': 'Brand', name: 'Aceray' },
              offers: {
                '@type': 'Offer',
                priceCurrency: 'USD',
                price: '0.00',
                availability: 'https://schema.org/InStock',
                url: `https://aceray.com/product/${p.slug?.current || p.slug}`,
              },
              ...(p.designer ? { designer: { '@type': 'Person', name: p.designer } } : {}),
            },
          })),
        }

        setSeoMetadata({
          title: 'Aceray | Premium Commercial & Hospitality Seating',
          description: 'Explore Aceray commercial seating, lounge furniture, table bases, designer collections, finishes, and installation resources for hospitality and contract interiors.',
          path: '/',
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              ACERAY_WEBSITE_SCHEMA,
              ACERAY_ORGANIZATION_SCHEMA,
              productItemList,
            ],
          },
        })
      })
      .catch(console.error)
      .finally(() => setLoading(false))

    removeSeoJsonLd('product-jsonld')
  }, [])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mediaQuery.matches)

    const handleMotionPreferenceChange = (event) => {
      setPrefersReducedMotion(event.matches)
    }

    mediaQuery.addEventListener('change', handleMotionPreferenceChange)
    return () => mediaQuery.removeEventListener('change', handleMotionPreferenceChange)
  }, [])

  // Pointer event handlers for touch / mouse swipe (matching FullscreenImageViewer logic)
  const handlePointerDown = useCallback((event) => {
    if (event.button !== 0) return
    if (event.target.closest('.hero-thumb-dot') || event.target.closest('button')) return

    stopAutoplay()

    if (event.currentTarget.setPointerCapture) {
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch (_) { }
    }

    pointerIdRef.current = event.pointerId
    swipeStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
    }
    swipeLastRef.current = { x: event.clientX, y: event.clientY }
    isSwipingRef.current = false
    setIsDragging(true)
  }, [stopAutoplay])

  const handlePointerMove = useCallback((event) => {
    const start = swipeStartRef.current
    if (!start) return

    const deltaX = event.clientX - start.x
    const deltaY = event.clientY - start.y
    swipeLastRef.current = { x: event.clientX, y: event.clientY }

    if (Math.abs(deltaX) > 6) {
      isSwipingRef.current = true
    }

    // Pass vertical gestures through to allow natural page scrolling
    if (Math.abs(deltaY) > Math.abs(deltaX) * 1.25 && !isSwipingRef.current) return

    const containerWidth = bannerRef.current?.clientWidth || window.innerWidth || 1000
    const maxOffset = containerWidth * 0.4
    const clampedOffset = Math.max(-maxOffset, Math.min(maxOffset, deltaX))
    setDragDeltaX(clampedOffset)
  }, [])

  const handlePointerUp = useCallback((event) => {
    const start = swipeStartRef.current
    const end = swipeLastRef.current ?? { x: event.clientX, y: event.clientY }

    if (pointerIdRef.current !== null && event.currentTarget.releasePointerCapture) {
      try {
        event.currentTarget.releasePointerCapture(pointerIdRef.current)
      } catch (_) { }
    }
    pointerIdRef.current = null
    swipeStartRef.current = null
    swipeLastRef.current = null

    if (start) {
      const deltaX = end.x - start.x
      const deltaY = end.y - start.y
      const elapsed = Math.max(event.timeStamp - start.time, 1)
      const velocity = Math.abs(deltaX) / elapsed
      const containerWidth = bannerRef.current?.clientWidth || window.innerWidth || 1000
      const threshold = Math.min(64, containerWidth * 0.14)

      const isHorizontalSwipe =
        Math.abs(deltaX) > Math.abs(deltaY) * 1.1 &&
        (Math.abs(deltaX) >= threshold || (Math.abs(deltaX) >= 20 && velocity >= 0.30))

      if (isHorizontalSwipe) {
        selectSlide(heroIndex + (deltaX < 0 ? 1 : -1))
      }
    }

    setIsAnimating(true)
    setDragDeltaX(0)
    setIsDragging(false)

    setTimeout(() => {
      setIsAnimating(false)
      isSwipingRef.current = false
    }, 350)

    startAutoplay()
  }, [heroIndex, selectSlide, startAutoplay])

  const handlePointerCancel = useCallback((event) => {
    if (pointerIdRef.current !== null && event.currentTarget.releasePointerCapture) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId)
      } catch (_) { }
    }
    pointerIdRef.current = null
    swipeStartRef.current = null
    swipeLastRef.current = null

    setIsAnimating(true)
    setDragDeltaX(0)
    setIsDragging(false)
    setTimeout(() => {
      setIsAnimating(false)
      isSwipingRef.current = false
    }, 350)
    startAutoplay()
  }, [startAutoplay])

  // Trackpad / Wheel horizontal swipe handler (matching FullscreenImageViewer logic)
  const handleWheel = useCallback((event) => {
    const width = bannerRef.current?.clientWidth ?? window.innerWidth
    const deltaScale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width : 1
    const deltaX = event.deltaX * deltaScale
    const deltaY = event.deltaY * deltaScale
    const isHorizontalGesture = Math.abs(deltaX) > Math.abs(deltaY) * 1.2 && Math.abs(deltaX) > 4

    if (!isHorizontalGesture) return

    stopAutoplay()

    const now = performance.now()
    if (now < wheelCooldownUntilRef.current) return

    if (!wheelGestureRef.current || now - wheelGestureRef.current.lastTime > 240) {
      wheelGestureRef.current = { offsetX: 0, lastTime: now }
    }

    wheelGestureRef.current.offsetX += deltaX
    wheelGestureRef.current.lastTime = now

    const threshold = Math.min(64, width * 0.14)
    const maxOffset = width * 0.3
    const visualOffset = Math.max(-maxOffset, Math.min(maxOffset, -wheelGestureRef.current.offsetX))
    setIsDragging(true)
    setDragDeltaX(visualOffset)

    if (Math.abs(wheelGestureRef.current.offsetX) >= threshold) {
      const direction = wheelGestureRef.current.offsetX > 0 ? 1 : -1
      wheelCooldownUntilRef.current = now + 650
      selectSlide(heroIndex + direction)
      wheelGestureRef.current = null
      setIsDragging(false)
      setDragDeltaX(0)
      startAutoplay()
      return
    }

    if (wheelResetTimerRef.current) clearTimeout(wheelResetTimerRef.current)
    wheelResetTimerRef.current = setTimeout(() => {
      wheelGestureRef.current = null
      wheelResetTimerRef.current = null
      setIsDragging(false)
      setDragDeltaX(0)
      startAutoplay()
    }, 180)
  }, [heroIndex, selectSlide, startAutoplay, stopAutoplay])

  useEffect(() => {
    const banner = bannerRef.current
    if (!banner) return
    banner.addEventListener('wheel', handleWheel, { passive: true })
    return () => banner.removeEventListener('wheel', handleWheel)
  }, [handleWheel])

  const handleBannerClick = (e) => {
    if (isSwipingRef.current) {
      e.preventDefault()
      e.stopPropagation()
      return
    }
    navigate(`/collections/${currentSlide.familySlug}`)
  }

  const handleBannerKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      selectSlide(heroIndex + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      selectSlide(heroIndex - 1)
    }
  }

  const currentSlide = heroSlides[heroIndex] || heroSlides[0]
  const prevHeroIndex = (heroIndex - 1 + heroSlides.length) % heroSlides.length
  const nextHeroIndex = (heroIndex + 1) % heroSlides.length

  return (
    <div className="home-page">
      {/* Consolidated Primary H1 for Page Level SEO & AIO */}
      <h1 className="sr-only">Aceray | Premium Commercial &amp; Hospitality Seating</h1>

      {/* Hero Banner with Gesture Engine, Continuous Drag & Flick/Swipe Detection */}
      <div className="hero-container container">
        <section
          ref={bannerRef}
          className={`hero-banner ${isDragging ? 'is-dragging' : ''} ${isAnimating ? 'is-animating' : ''} ${isAutoplayPaused ? 'is-paused' : ''}`}
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured Collections"
          tabIndex={0}
          onKeyDown={handleBannerKeyDown}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocusCapture={() => setIsHovered(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setIsHovered(false)
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onClick={handleBannerClick}
          title={`Explore ${currentSlide.title} Collection`}
          style={{
            touchAction: 'pan-y',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            '--hero-duration': `${HERO_AUTOPLAY_MS}ms`,
          }}
        >
          {/* Preloaded Horizontal Slide Track for Seamless Dragging & Snapping */}
          <div
            className={`hero-slide-track ${isDragging ? 'dragging' : ''}`}
            style={{
              transform: `translate3d(calc(-${heroIndex * 100}% + ${dragDeltaX}px), 0, 0)`,
            }}
          >
            {heroSlides.map((slide, idx) => {
              const isActive = idx === heroIndex
              const isAdjacent = idx === prevHeroIndex || idx === nextHeroIndex
              const isFirst = idx === 0

              return (
                <div
                  key={`${slide.title}-${idx}`}
                  className={`hero-slide-item ${isActive ? 'active' : ''}`}
                  aria-hidden={!isActive}
                >
                  <img
                    src={slide.src}
                    srcSet={slide.srcSet}
                    sizes={slide.srcSet ? '(max-width: 768px) 100vw, min(1280px, 96vw)' : undefined}
                    alt={`${slide.title} commercial seating collection${slide.designer ? ` designed by ${slide.designer}` : ''} for Aceray`}
                    className="hero-bg-slide-img"
                    style={slide.objectPosition ? { objectPosition: slide.objectPosition } : undefined}
                    loading={isFirst || isActive || isAdjacent ? 'eager' : 'lazy'}
                    fetchPriority={isFirst ? 'high' : 'low'}
                    decoding={isFirst ? 'sync' : 'async'}
                    width="1920"
                    height="1080"
                    draggable={false}
                  />
                </div>
              )
            })}
          </div>
          <div className="hero-overlay" />

          {/* Prev / Next Navigation Chevrons */}
          {heroSlides.length > 1 && (
            <>
              <button
                type="button"
                className="hero-nav-arrow hero-nav-prev"
                aria-label="Previous collection"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation()
                  selectSlide(heroIndex - 1)
                }}
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="hero-nav-arrow hero-nav-next"
                aria-label="Next collection"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation()
                  selectSlide(heroIndex + 1)
                }}
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}

          {/* Hero Content & Active Slide Info */}
          <div
            className="hero-content"
            style={{
              transform: isDragging && dragDeltaX !== 0 ? `translateX(${dragDeltaX * 0.4}px)` : undefined,
              transition: isDragging ? 'none' : undefined,
            }}
          >
            <div className="hero-slide-info" key={currentSlide.title}>
              <span className="hero-slide-tag">COLLECTION</span>
              <h2 className="hero-slide-title">{currentSlide.title}</h2>
              {currentSlide.designer && (
                <p className="hero-slide-designer">
                  Designed by {currentSlide.designer.replace(/^(?:designed\s+by|design)\s*:?\s*/i, '')}
                </p>
              )}
            </div>
          </div>

          {/* Frosted Thumbnail Dock with Radial Progress */}
          <div className="hero-bottom-wrap">
            <div className="hero-thumb-dock" ref={thumbDockRef}>
              <div className="hero-slide-indicators hero-thumb-markers">
                {heroSlides.map((slide, idx) => {
                  const isActive = idx === heroIndex
                  return (
                    <button
                      key={`${slide.title}-${idx}`}
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation()
                        setHeroIndex(idx)
                      }}
                      className={`hero-thumb-dot ${isActive ? 'active' : ''}`}
                      aria-label={`Go to slide ${idx + 1}: ${slide.title}`}
                      aria-current={isActive ? 'true' : undefined}
                      title={`${slide.title}${slide.designer ? ` — ${slide.designer}` : ''}`}
                    >
                      <img
                        src={slide.thumbSrc || slide.src}
                        alt={`${slide.title} seating collection`}
                        width="48"
                        height="48"
                        loading={idx < 4 ? 'eager' : 'lazy'}
                        fetchPriority="low"
                        decoding="async"
                        className="hero-thumb-img"
                        draggable={false}
                      />
                      {isActive && !prefersReducedMotion && (
                        <svg
                          key={`ring-${heroIndex}`}
                          className="hero-thumb-ring"
                          viewBox="0 0 56 56"
                          aria-hidden="true"
                        >
                          <circle className="hero-thumb-ring-track" cx="28" cy="28" r="26" />
                          <circle className="hero-thumb-ring-fill" cx="28" cy="28" r="26" />
                        </svg>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Product by Category Section */}
      <section className="home-section category-section container">
        <h2 className="section-title">Products by Category</h2>
        <p className="section-subtitle">Curated collections created for enduring performance and visual elegance.</p>

        <div className="category-card-grid">
          {featuredCategories.map(({ title, subtitle, cat, image }) => (
            <div key={cat} className="category-card">
              <Link to={`/catalog?cat=${cat}`}>
                <img
                  src={optimizeSanityUrl(image, { width: 600, quality: 75 })}
                  alt={`Aceray ${title}`}
                  width="400"
                  height="500"
                  loading="lazy"
                  decoding="async"
                />
                <div className="category-card-overlay" aria-hidden="true" />
                <div className="category-info">
                  <h3 className="category-title">{title}</h3>
                  <span className="category-link">{subtitle}</span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Asymmetric Feature Showcase */}
      <section className="feature-showcase home-feature">
        <div className="container">
          <div className="feature-grid">
            <div className="feature-image parallax-container">
              <img
                src="/assets/migrated/Epoca_Ambiente_almea_web-jpg.webp"
                alt="Aceray commercial seating installation in premier venue"
                width="700"
                height="394"
                loading="lazy"
                decoding="async"
                className="home-craft-image parallax-bg"
              />
            </div>
            <div className="feature-text">
              <span className="tag">Unmatched Craftsmanship</span>
              <h2>Designed for Distinction. Built for Longevity.</h2>
              <p>Built by master craftsmen using sustainably sourced hardwoods, precision steel bases, and high-performance commercial upholstery. Every Aceray design brings extraordinary comfort and character to high-traffic environments.</p>
              <Link to="/installations" className="btn-primary">
                View Installation Gallery
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Customer / Catalog Favorites Section */}
      <section className="home-section products-section container">
        <h2 className="section-title">Featured Highlights</h2>
        <p className="section-subtitle">Discover our latest released contemporary furniture models.</p>

        {loading ? (
          <div className="products-grid">
            {[...Array(8)].map((_, i) => (
              <div key={i}>
                <Skeleton className="aspect-square rounded-xs mb-3" />
                <Skeleton className="h-4 w-3/4 mb-1.5" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="products-grid">
            {products.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        )}

        <div className="products-section-actions">
          <Link to="/catalog" className="btn-outline">
            View All Products
          </Link>
        </div>
      </section>

      {/* Promotional Publications Module (A BOOK & Aceray 2026 Catalog) */}
      <PromotionalPublications />

      {/* Commercial Furniture Specification & Buying Guide (SEO & AIO Optimization) */}
      <CommercialSeatingGuide />

    </div>
  )
}
