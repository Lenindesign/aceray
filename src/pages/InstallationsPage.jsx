import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Search, MapPin, ArrowRight, Sparkles, X, ChevronLeft, ChevronRight, Play, Pause } from 'lucide-react'
import { sanityFetch } from '@/sanityClient'
import { optimizeSanityUrl, buildSanitySrcSet, getSanityObjectPosition } from '@/lib/sanityImageUrl'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { removeSeoJsonLd, setSeoMetadata, createBreadcrumbJsonLd, ACERAY_ORGANIZATION_SCHEMA } from '@/lib/seo'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'

const INSTALLATIONS_CACHE_KEY = 'aceray_installations_v3'
const INSTALLATIONS_CACHE_TTL_MS = 15 * 60 * 1000
const INITIAL_VISIBLE_COUNT = 20
const LOAD_MORE_BATCH = 24
const THUMB_WIDTHS = [360, 560, 760]
const THUMB_SIZES = '(min-width: 1280px) 25vw, (min-width: 900px) 33vw, (min-width: 640px) 50vw, 100vw'
const LIGHTBOX_WIDTHS = [1000, 1400, 1800]
const LIGHTBOX_SIZES = '(min-width: 768px) 75vw, 100vw'

// Pre-loader cache for already-decoded URLs in the current session
const preloadedUrls = new Set()

function getThumbUrl(url, crop, hotspot) {
  return optimizeSanityUrl(url, { width: 560, quality: 75, crop, hotspot })
}

function getLightboxUrl(url, crop, hotspot) {
  return optimizeSanityUrl(url, { width: 1600, quality: 84, crop, hotspot })
}

function readCachedInstallations() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(INSTALLATIONS_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed?.items) || parsed.items.length === 0) return null
    if (Date.now() - (parsed.timestamp || 0) > INSTALLATIONS_CACHE_TTL_MS) return null
    return parsed
  } catch {
    return null
  }
}

function writeCachedInstallations(items) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(
      INSTALLATIONS_CACHE_KEY,
      JSON.stringify({ timestamp: Date.now(), items })
    )
  } catch {
    // Ignore storage quota / private-mode restrictions
  }
}

function InstallationImage({ src, srcSet, sizes, alt, className, eager = false, priority = false, dominantBg, objectPosition }) {
  const imgRef = useRef(null)
  const [loaded, setLoaded] = useState(() => preloadedUrls.has(src))

  useEffect(() => {
    const el = imgRef.current
    if (el && el.complete && el.naturalWidth > 0) {
      preloadedUrls.add(src)
      setLoaded(true)
    }
  }, [src])

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={dominantBg ? { backgroundColor: dominantBg } : undefined}
    >
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding={priority ? 'sync' : 'async'}
        style={objectPosition ? { objectPosition } : undefined}
        onLoad={() => {
          preloadedUrls.add(src)
          setLoaded(true)
        }}
        className={`${className} ${loaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-200 ease-out`}
      />
    </div>
  )
}

// Comprehensive list of line drawings, wire diagrams, dimensions, swatches, and spec sheets to block
const EXCLUDED_SPEC_PATTERNS = [
  /dimension/i, /dimensions/i, /dim[-_]?\d/i, /wire/i, /line[-_]?drawing/i,
  /drawing/i, /drawings/i, /tech/i, /technical/i, /diagram/i, /diagrams/i,
  /schema/i, /schematic/i, /cad/i, /revit/i, /3d/i, /dwg/i, /dxf/i, /vector/i,
  /swatch/i, /swatches/i, /palette/i, /measurement/i, /measurements/i,
  /spec/i, /specs/i, /specification/i, /specifications/i, /[-_]dim\./i
]

function isSpecOrLineDrawingAsset(assetObj) {
  if (!assetObj) return true
  const strToTest = [
    assetObj.originalFilename,
    assetObj.title,
    assetObj.altText,
    assetObj.url ? assetObj.url.split('/').pop() : ''
  ].filter(Boolean).join(' ')

  if (!strToTest) return false
  return EXCLUDED_SPEC_PATTERNS.some((pattern) => pattern.test(strToTest))
}

function isVerifiedInstallationAsset(assetObj) {
  if (!assetObj || !assetObj.url) return false
  return !isSpecOrLineDrawingAsset(assetObj)
}

// Helper to format clean project name from image filename or product title
function formatProjectName(url, originalFilename, productTitle) {
  const filename = originalFilename || url?.split('/').pop() || ''
  const nameWithoutExt = filename.replace(/\.[^/.]+$/, '')

  // Filter out hex hashes or dimension strings like 1200x1200
  if (/^[a-f0-9]{16,}/i.test(nameWithoutExt) || /\d{3,4}x\d{3,4}/i.test(nameWithoutExt)) {
    return `${productTitle} Project Installation`
  }

  // Remove generic suffixes or clean hyphenated names
  let cleaned = nameWithoutExt
    .replace(/[-_]/g, ' ')
    .replace(/\b(frontview|backview|sideview|topview|highres|scaled|jpg|png|webp|1200x1200|800x800)\b/gi, '')
    .trim()

  if (cleaned.toUpperCase() === productTitle.toUpperCase() || cleaned.length < 3 || /^[a-f0-9]+$/i.test(cleaned)) {
    return `${productTitle} Project Installation`
  }

  return cleaned
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

const CATEGORY_FILTERS = ['All', 'Chairs & Armchairs', 'Barstools & Stools', 'Lounge & Sofas', 'Tables & Bases']
const MASONRY_TILE_VARIANTS = [
  'installation-card--portrait',
  'installation-card--square',
  'installation-card--landscape',
  'installation-card--tall',
  'installation-card--square',
  'installation-card--portrait',
  'installation-card--landscape',
]

function getMasonryTileVariant(index) {
  return MASONRY_TILE_VARIANTS[index % MASONRY_TILE_VARIANTS.length]
}

export default function InstallationsPage() {
  const initialCache = useMemo(() => readCachedInstallations(), [])
  const [items, setItems] = useState(() => initialCache?.items || [])
  const [loading, setLoading] = useState(() => !initialCache)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT)
  const sentinelRef = useRef(null)
  const touchStartXRef = useRef(null)

  useEffect(() => {
    setSeoMetadata({
      title: 'Installation Gallery | Aceray Commercial Furniture',
      description: 'Browse Aceray hospitality and commercial furniture installations, product applications, designer seating, and project imagery for contract interiors.',
      path: '/installations',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'ImageGallery',
            name: 'Aceray Installation Gallery',
            description: 'Commercial furniture installation images and project examples from Aceray.',
            url: 'https://aceray.com/installations',
            publisher: { '@id': 'https://aceray.com/#organization' },
          },
          createBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Installation Gallery', path: '/installations' },
          ]),
          ACERAY_ORGANIZATION_SCHEMA,
        ],
      },
    })
    removeSeoJsonLd('product-jsonld')

    // Skip network refetch when fresh session cache is under 5 minutes old
    if (initialCache && Date.now() - (initialCache.timestamp || 0) < 5 * 60 * 1000) {
      return
    }

    let cancelled = false

    async function fetchInstallations() {
      if (!initialCache) setLoading(true)
      try {
        const query = `{
          "products": *[_type == "product" && count(gallery[
            isInstallation == true ||
            asset->isInstallation == true ||
            "installation" in asset->opt.media.tags[]->name.current ||
            "installation" in asset->tags[]->name.current ||
            "installation" in asset->tags[]->title ||
            "installation" in asset->tags[]
          ]) > 0] {
            _id, title, "slug": slug.current, designer, categories,
            "galleryAssets": gallery[
              isInstallation == true ||
              asset->isInstallation == true ||
              "installation" in asset->opt.media.tags[]->name.current ||
              "installation" in asset->tags[]->name.current ||
              "installation" in asset->tags[]->title ||
              "installation" in asset->tags[]
            ]{
              "url": asset->url,
              "originalFilename": asset->originalFilename,
              "title": asset->title,
              "dominantBg": asset->metadata.palette.dominant.background,
              "crop": crop,
              "hotspot": hotspot,
              "projectName": coalesce(projectName, asset->projectName)
            }
          },
          "taggedAssets": *[_type == "sanity.imageAsset" && (
            isInstallation == true ||
            "installation" in opt.media.tags[]->name.current ||
            "installation" in tags[]->name.current ||
            "installation" in tags[]->title ||
            "installation" in tags[]
          )] {
            _id,
            "url": url,
            originalFilename,
            title,
            "dominantBg": metadata.palette.dominant.background,
            projectName
          }
        }`

        const data = await sanityFetch(query)
        if (cancelled) return

        const allPhotos = []
        const addedUrls = new Set()

        // 1. Process products with gallery images tagged 'installation' in CMS
        data?.products?.forEach((product) => {
          const category = product.categories?.[0] || 'Seating'
          ;(product.galleryAssets || []).forEach((assetObj, idx) => {
            if (assetObj?.url && !addedUrls.has(assetObj.url)) {
              addedUrls.add(assetObj.url)
              allPhotos.push({
                id: `${product._id}-${idx}`,
                url: assetObj.url,
                dominantBg: assetObj.dominantBg || '',
                crop: assetObj.crop || null,
                hotspot: assetObj.hotspot || null,
                productTitle: product.title,
                productSlug: product.slug,
                designer: product.designer || 'Aceray Design Team',
                category,
                projectName: assetObj.projectName || formatProjectName(assetObj.url, assetObj.originalFilename, product.title),
              })
            }
          })
        })

        // 2. Process standalone Media Library assets tagged 'installation' in CMS
        data?.taggedAssets?.forEach((assetObj, idx) => {
          if (assetObj?.url && !addedUrls.has(assetObj.url)) {
            addedUrls.add(assetObj.url)
            const cleanTitle = assetObj.title || assetObj.originalFilename?.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') || 'Aceray Installation'
            allPhotos.push({
              id: `asset-${assetObj._id || idx}`,
              url: assetObj.url,
              dominantBg: assetObj.dominantBg || '',
              productTitle: cleanTitle,
              productSlug: '',
              designer: 'Aceray Design Team',
              category: 'Seating',
              projectName: assetObj.projectName || formatProjectName(assetObj.url, assetObj.originalFilename, cleanTitle),
            })
          }
        })

        // Shuffle for varied visual masonry display, then cache in sessionStorage
        const shuffled = allPhotos.sort(() => 0.5 - Math.random())
        setItems(shuffled)
        writeCachedInstallations(shuffled)
      } catch (err) {
        console.error('Failed to load installation showcase:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchInstallations()
    return () => {
      cancelled = true
    }
  }, [initialCache])

  // Filter items based on search query and category
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        !searchQuery.trim() ||
        item.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.productTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.designer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase())

      let matchesCategory = true
      if (activeCategory === 'Chairs & Armchairs') {
        matchesCategory = /chair|armchair|seating/i.test(item.category) || /chair|armchair|side/i.test(item.productTitle)
      } else if (activeCategory === 'Barstools & Stools') {
        matchesCategory = /stool|barstool|counter/i.test(item.category) || /stool|barstool|counter/i.test(item.productTitle)
      } else if (activeCategory === 'Lounge & Sofas') {
        matchesCategory = /lounge|sofa|pouf|bench/i.test(item.category) || /lounge|sofa|bench/i.test(item.productTitle)
      } else if (activeCategory === 'Tables & Bases') {
        matchesCategory = /table|base/i.test(item.category) || /table|base/i.test(item.productTitle)
      }

      return matchesSearch && matchesCategory
    })
  }, [items, searchQuery, activeCategory])

  const visibleItems = useMemo(() => {
    return filteredItems.slice(0, visibleCount)
  }, [filteredItems, visibleCount])

  const selectedItem =
    selectedIndex !== null && filteredItems.length > 0
      ? filteredItems[selectedIndex % filteredItems.length]
      : null

  const closeModal = useCallback(() => {
    setSelectedIndex(null)
    setIsPlaying(false)
  }, [])

  const goToPrev = useCallback(() => {
    if (filteredItems.length <= 1) return
    setSelectedIndex((prev) => (prev === null ? 0 : (prev - 1 + filteredItems.length) % filteredItems.length))
  }, [filteredItems.length])

  const goToNext = useCallback(() => {
    if (filteredItems.length <= 1) return
    setSelectedIndex((prev) => (prev === null ? 0 : (prev + 1) % filteredItems.length))
  }, [filteredItems.length])

  // Reset modal if filter changes invalidate the active index
  useEffect(() => {
    if (selectedIndex !== null && selectedIndex >= filteredItems.length) {
      closeModal()
    }
  }, [filteredItems.length, selectedIndex, closeModal])

  // Preload adjacent optimized lightbox slides for instant next/previous transitions
  useEffect(() => {
    if (selectedIndex === null || filteredItems.length <= 1) return
    const nextIdx = (selectedIndex + 1) % filteredItems.length
    const prevIdx = (selectedIndex - 1 + filteredItems.length) % filteredItems.length
    ;[filteredItems[nextIdx], filteredItems[prevIdx]].forEach((neighbor) => {
      if (!neighbor?.url) return
      const optimized = getLightboxUrl(neighbor.url, neighbor.crop, neighbor.hotspot)
      if (!preloadedUrls.has(optimized)) {
        const img = new Image()
        img.src = optimized
        img.onload = () => preloadedUrls.add(optimized)
      }
    })
  }, [selectedIndex, filteredItems])

  // Keyboard navigation while lightbox is open (ArrowLeft / ArrowRight / Space)
  useEffect(() => {
    if (selectedIndex === null) return
    function handleKeyDown(e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopPropagation()
        goToNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        e.stopPropagation()
        goToPrev()
      } else if (e.key === ' ' && e.target?.tagName !== 'BUTTON' && e.target?.tagName !== 'A') {
        e.preventDefault()
        setIsPlaying((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [selectedIndex, goToNext, goToPrev])

  // Optional slideshow auto-advance (4.5s)
  useEffect(() => {
    if (!isPlaying || selectedIndex === null || filteredItems.length <= 1) return
    const timer = setInterval(goToNext, 4500)
    return () => clearInterval(timer)
  }, [isPlaying, selectedIndex, filteredItems.length, goToNext])

  // IntersectionObserver Sentinel for automatic infinite scroll
  useEffect(() => {
    if (!sentinelRef.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCount < filteredItems.length) {
          setVisibleCount((prev) => Math.min(prev + LOAD_MORE_BATCH, filteredItems.length))
        }
      },
      { rootMargin: '900px 0px' }
    )
    observer.observe(sentinelRef.current)
    return () => observer.disconnect()
  }, [visibleCount, filteredItems.length])

  return (
    <div className="installations-page min-h-screen bg-[var(--color-bg-card)] text-[var(--color-text-main)]">
      {/* Compact Editorial Gallery Header + Filter Bar */}
      <header className="installations-header">
        <div className="container">
          <div className="installations-header-top">
            <div className="installations-title-group">
              <h1 className="installations-title">
                Installation Gallery
              </h1>
              {!loading && (
                <span className="installations-count-text">
                  {filteredItems.length} {filteredItems.length === 1 ? 'photo' : 'photos'}
                </span>
              )}
            </div>

            <div className="installations-search-wrap">
              <Search className="installations-search-icon" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search projects, hotels, products..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setVisibleCount(INITIAL_VISIBLE_COUNT)
                }}
                className="installations-search-input"
                aria-label="Search installation gallery"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="installations-search-clear"
                  aria-label="Clear search"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>

          <div className="installations-filter-bar" role="region" aria-label="Filter installations by category">
            <div className="installations-filter-pills">
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat)
                    setVisibleCount(INITIAL_VISIBLE_COUNT)
                  }}
                  className={`installations-pill ${activeCategory === cat ? 'active' : ''}`}
                  aria-pressed={activeCategory === cat}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Masonry Image Gallery Section */}
      <section className="container installations-section">
        {loading ? (
          <div className="installations-masonry-grid">
            {[...Array(12)].map((_, i) => (
              <Skeleton
                key={i}
                className={`installation-skeleton-tile ${getMasonryTileVariant(i)}`}
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-[16px] border border-gray-200 p-8 max-w-xl mx-auto my-12">
            <Sparkles className="size-10 text-[var(--color-primary)] mx-auto mb-4 opacity-60" />
            <h3 className="text-xl font-medium text-gray-800 font-heading uppercase">No installations found</h3>
            <p className="text-sm text-gray-500 mt-2 font-sans">
              Try adjusting your search query or choosing a different filter category.
            </p>
            <Button
              onClick={() => {
                setSearchQuery('')
                setActiveCategory('All')
              }}
              className="btn-primary mt-6"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <>
            {/* Masonry Columns */}
            <div className="installations-masonry-grid">
              {visibleItems.map((item, index) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedIndex(index)}
                  className={`installation-card ${getMasonryTileVariant(index)}`}
                >
                  <div className="installation-card-img-wrap">
                    <InstallationImage
                      src={getThumbUrl(item.url, item.crop, item.hotspot)}
                      srcSet={buildSanitySrcSet(item.url, THUMB_WIDTHS, 75, { crop: item.crop, hotspot: item.hotspot })}
                      sizes={THUMB_SIZES}
                      alt={`${item.projectName} - ${item.productTitle}`}
                      className="installation-card-img"
                      eager={index < 8}
                      priority={index < 4}
                      dominantBg={item.dominantBg}
                      objectPosition={getSanityObjectPosition(item.hotspot, item.crop)}
                    />
                    <div className="installation-card-overlay">
                      <span className="installation-card-badge">
                        {item.productTitle}
                      </span>
                      <h4 className="installation-card-title">
                        {item.projectName}
                      </h4>
                      <p className="installation-card-meta">
                        <MapPin className="size-3 text-[var(--color-primary)]" />
                        <span>Featured Product: {item.productTitle}</span>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Infinite Scroll Sentinel & Load More */}
            {visibleCount < filteredItems.length && (
              <div ref={sentinelRef} className="text-center pt-12">
                <Button
                  onClick={() => setVisibleCount((prev) => Math.min(prev + LOAD_MORE_BATCH, filteredItems.length))}
                  className="btn-primary px-8 py-3 text-sm rounded-full tracking-wider uppercase"
                >
                  Load More Installations ({filteredItems.length - visibleCount} remaining)
                </Button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Interactive Slideshow Lightbox Dialog Modal (Shadcn UI) */}
      <Dialog open={!!selectedItem} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="installation-lightbox-dialog">
          {selectedItem && (
            <div className="installation-lightbox-grid">
              {/* High-Res Image Column with Slideshow Controls */}
              <div
                className="installation-lightbox-media"
                onTouchStart={(e) => {
                  touchStartXRef.current = e.touches[0]?.clientX ?? null
                }}
                onTouchEnd={(e) => {
                  const startX = touchStartXRef.current
                  touchStartXRef.current = null
                  if (startX === null) return
                  const deltaX = (e.changedTouches[0]?.clientX ?? startX) - startX
                  if (Math.abs(deltaX) >= 48) {
                    if (deltaX < 0) goToNext()
                    else goToPrev()
                  }
                }}
              >
                <img
                  key={selectedItem.id}
                  src={getLightboxUrl(selectedItem.url, selectedItem.crop, selectedItem.hotspot)}
                  srcSet={buildSanitySrcSet(selectedItem.url, LIGHTBOX_WIDTHS, 84, { crop: selectedItem.crop, hotspot: selectedItem.hotspot })}
                  sizes={LIGHTBOX_SIZES}
                  alt={selectedItem.projectName}
                  className="installation-lightbox-img"
                  style={getSanityObjectPosition(selectedItem.hotspot, selectedItem.crop) ? { objectPosition: getSanityObjectPosition(selectedItem.hotspot, selectedItem.crop) } : undefined}
                />

                {filteredItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="installation-lightbox-arrow installation-lightbox-arrow-prev"
                      onClick={goToPrev}
                      aria-label="Previous installation photo"
                      title="Previous (←)"
                    >
                      <ChevronLeft className="size-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="installation-lightbox-arrow installation-lightbox-arrow-next"
                      onClick={goToNext}
                      aria-label="Next installation photo"
                      title="Next (→)"
                    >
                      <ChevronRight className="size-5" aria-hidden="true" />
                    </button>

                    <div className="installation-lightbox-controls">
                      <span className="installation-lightbox-counter">
                        {selectedIndex + 1} / {filteredItems.length}
                      </span>
                      <button
                        type="button"
                        className="installation-lightbox-play-btn"
                        onClick={() => setIsPlaying((prev) => !prev)}
                        aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
                        title={isPlaying ? 'Pause slideshow (Space)' : 'Play slideshow (Space)'}
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="size-3.5" aria-hidden="true" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="size-3.5" aria-hidden="true" />
                            <span>Slideshow</span>
                          </>
                        )}
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Information Column */}
              <div className="installation-lightbox-info">
                <div className="installation-lightbox-body">
                  <DialogHeader className="installation-lightbox-header">
                    <Badge className="installation-lightbox-badge">
                      {selectedItem.category}
                    </Badge>
                    <DialogTitle className="installation-lightbox-title">
                      {selectedItem.projectName}
                    </DialogTitle>
                    <DialogDescription className="installation-lightbox-description">
                      Featured in luxury hospitality and commercial installations.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="installation-lightbox-specs">
                    <div className="installation-lightbox-spec-item">
                      <span className="installation-lightbox-spec-label">Product Model:</span>
                      <span className="installation-lightbox-spec-val">{selectedItem.productTitle}</span>
                    </div>
                    <div className="installation-lightbox-spec-item">
                      <span className="installation-lightbox-spec-label">Designer:</span>
                      <span className="installation-lightbox-spec-val">{selectedItem.designer}</span>
                    </div>
                  </div>
                </div>

                {/* CTAs */}
                <div className="installation-lightbox-ctas">
                  {selectedItem.productSlug && (
                    <Button asChild className="btn-primary installation-lightbox-button">
                      <Link
                        to={`/product/${selectedItem.productSlug}`}
                        onClick={closeModal}
                      >
                        <span>View Product Page</span>
                        <ArrowRight className="installation-lightbox-button-icon" />
                      </Link>
                    </Button>
                  )}

                  <Button asChild variant={selectedItem.productSlug ? 'outline' : 'default'} className={`${selectedItem.productSlug ? 'btn-outline' : 'btn-primary'} installation-lightbox-button`}>
                    <Link
                      to={`/contact?intent=quote&product=${encodeURIComponent(selectedItem.productTitle)}${selectedItem.productSlug ? `&slug=${encodeURIComponent(selectedItem.productSlug)}` : ''}`}
                      onClick={closeModal}
                    >
                      <span>Request Quote / Specs</span>
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
