import { useEffect, useState, useCallback, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LayoutGrid, List } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { sanityFetch } from '@/sanityClient'
import ProductCard from '@/components/ProductCard'
import DragScrollNav from '@/components/DragScrollNav'
import { CATEGORIES, getCategorySlug } from '@/constants'
import { FAVORITES_CHANGED_EVENT, getFavoriteSlugs } from '@/lib/favorites'
import { removeSeoJsonLd, setSeoMetadata, createBreadcrumbJsonLd, ACERAY_ORGANIZATION_SCHEMA } from '@/lib/seo'
const PAGE_SIZE = 24
const HAS_PRODUCT_IMAGE = `(defined(imageUrl) || defined(mainImage.asset))`

function toTitleCase(value) {
  return value.replace(/\b[a-z]/g, (char) => char.toUpperCase())
}

function getCatalogCategoryMatch(value) {
  const matchedCategory = CATEGORIES.find((category) => getCategorySlug(category) === value)
  const readableValue = matchedCategory || value.replace(/-/g, ' ')
  const titleValue = toTitleCase(readableValue)

  return {
    candidates: Array.from(new Set([matchedCategory, readableValue, titleValue].filter(Boolean))),
    lower: readableValue.toLowerCase(),
  }
}

function orderProductsBySlug(products = [], slugs = []) {
  const bySlug = new Map(products.map((product) => [product.slug?.current || product.slug, product]))
  return slugs.map((slug) => bySlug.get(slug)).filter(Boolean)
}

function getCategoryFilter(value) {
  if (!value) return { expression: '', params: {} }

  if (value === 'guest-seating') {
    return {
      expression: `("Side Chairs" in categories || "Armchairs" in categories || "Side Chairs RTS" in categories || count((categories[])[lower(@) match "*side chair*"]) > 0 || count((categories[])[lower(@) match "*armchair*"]) > 0)`,
      params: {},
    }
  }

  if (value === 'occasional-seating' || value === 'occasional' || value === 'low-stools-ottomans') {
    return {
      expression: `("Low Stools / Ottomans" in categories || "Low Stools" in categories || "Ottomans" in categories || "Benches" in categories || "Bench" in categories || count((categories[])[lower(@) match "*ottoman*"]) > 0 || count((categories[])[lower(@) match "*low stool*"]) > 0 || count((categories[])[lower(@) match "bench*"]) > 0)`,
      params: {},
    }
  }

  if (value === 'lounge') {
    return { expression: `("Lounge Seating" in categories || "Lounge Seating RTS" in categories)`, params: {} }
  }

  if (value === 'outdoor' || value === 'outdoors') {
    return { expression: `("Outdoors" in categories || "Outdoor Powder Coat Steel" in categories || "Outdoor Powder Coat Steel 2" in categories || count((categories[])[lower(@) match "outdoor*"]) > 0)`, params: {} }
  }

  if (value === 'ready-to-ship') {
    return { expression: `("Ready to Ship" in categories || "Ready to Ship" in tags || "Lounge Seating RTS" in categories)`, params: {} }
  }

  if (value === 'benches') {
    return { expression: `("Benches" in categories || "Bench" in categories || count((categories[])[lower(@) match "bench*"]) > 0)`, params: {} }
  }

  if (value === 'tables-bases' || value === 'tables' || value === 'table-tops') {
    return { expression: `("Tables" in categories || "Tables & Bases" in categories || "Table Bases" in categories || "Table Tops" in categories || "Bar Height Table Base" in categories || count((categories[])[lower(@) match "*table*"]) > 0 || count((categories[])[lower(@) match "*base*"]) > 0)`, params: {} }
  }

  const categoryMatch = getCatalogCategoryMatch(value)
  return {
    expression: `count((categories[])[@ in $catCandidates || lower(@) == $catLower]) > 0`,
    params: {
      catCandidates: categoryMatch.candidates,
      catLower: categoryMatch.lower,
    },
  }
}

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const cat = searchParams.get('cat') || ''
  const q = searchParams.get('q') || ''
  const tag = searchParams.get('tag') || ''
  const designer = searchParams.get('designer') || ''
  const isNew = searchParams.get('new') === '1'
  const isFavorites = tag === 'favorites'

  const [products, setProducts] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [categoryCounts, setCategoryCounts] = useState({})
  const [viewMode, setViewMode] = useState('grid')

  const fetchProducts = useCallback((pageNum = 0) => {
    setLoading(true)
    const offset = pageNum * PAGE_SIZE
    const limit = offset + PAGE_SIZE

    if (isFavorites) {
      const favoriteSlugs = getFavoriteSlugs()
      const pageSlugs = favoriteSlugs.slice(offset, limit)

      if (pageSlugs.length === 0) {
        if (pageNum === 0) {
          setProducts([])
          setTotal(0)
        }
        setPage(pageNum)
        setLoading(false)
        return
      }

      const favoritesQuery = `*[
        _type == "product" &&
        ${HAS_PRODUCT_IMAGE} &&
        slug.current in $favoriteSlugs
      ] {
        _id, title, slug, categories, imageUrl, mainImage{asset-> {_id, url}}, designer, madeIn, overallWidth, overallDepth, overallHeight, seatHeight, materials, features, tags
      }`

      sanityFetch(favoritesQuery, { favoriteSlugs: pageSlugs })
        .then((items) => {
          const orderedItems = orderProductsBySlug(items || [], pageSlugs)
          setProducts(pageNum === 0 ? orderedItems : (prev) => [...prev, ...orderedItems])
          setTotal(favoriteSlugs.length)
          setPage(pageNum)
        })
        .catch(console.error)
        .finally(() => setLoading(false))
      return
    }

    let filters = `_type == "product" && ${HAS_PRODUCT_IMAGE}`
    const queryParams = {}

    if (cat) {
      const categoryFilter = getCategoryFilter(cat)
      if (categoryFilter.expression) filters += ` && ${categoryFilter.expression}`
      Object.assign(queryParams, categoryFilter.params)
    }

    if (isNew) {
      filters += ` && ("What's New" in categories || isNewArrival == true || "New" in categories)`
    }

    if (designer) {
      filters += ` && designer == $designer`
      queryParams.designer = designer
    }

    if (tag) {
      filters += ` && count((tags[])[lower(@) match $tag]) > 0`
      queryParams.tag = tag.toLowerCase() + '*'
    }

    if (q) {
      filters += ` && (
        title match $term ||
        designer match $term ||
        description match $term ||
        count((categories[])[@ match $term]) > 0 ||
        count((tags[])[@ match $term]) > 0 ||
        slug.current match $term
      )`
      queryParams.term = q + '*'
    }

    const itemsQuery = `*[${filters}] | order(title asc) [${offset}...${limit}] {
       _id, title, slug, categories, imageUrl, mainImage{asset-> {_id, url}}, designer, madeIn, overallWidth, overallDepth, overallHeight, seatHeight, materials, features, tags
    }`

    const countQuery = `count(*[${filters}])`

    Promise.all([
      sanityFetch(itemsQuery, queryParams),
      pageNum === 0 ? sanityFetch(countQuery, queryParams) : Promise.resolve(total),
    ])
      .then(([items, count]) => {
        setProducts(pageNum === 0 ? items : (prev) => [...prev, ...items])
        if (pageNum === 0) setTotal(count)
        setPage(pageNum)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [cat, q, tag, designer, isNew, isFavorites, total])

  const hasMore = total > 0 && products.length < total

  // IntersectionObserver for infinite scrolling
  const loadMoreRef = useRef(null)
  useEffect(() => {
    if (!hasMore || loading) return
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          fetchProducts(page + 1)
        }
      })
    }, { root: null, rootMargin: '200px', threshold: 0 })
    const current = loadMoreRef.current
    if (current) observer.observe(current)
    return () => {
      if (current) observer.unobserve(current)
    }
  }, [hasMore, loading, page, fetchProducts])

  useEffect(() => {
    let title = 'Commercial Furniture Products | Aceray'
    let description = 'Browse Aceray commercial furniture by category, designer, collection, finish, and product type.'

    if (isFavorites) {
      title = 'Favorite Products | Aceray'
      description = 'View your saved favorite Aceray commercial seating and table specifications.'
    } else if (isNew) {
      title = "What's New | New Arrival Commercial Seating | Aceray"
      description = 'Browse the latest Aceray commercial seating and table releases for hospitality and corporate interiors.'
    } else if (designer) {
      title = `Products Designed by ${designer} | Aceray Commercial Furniture`
      description = `Explore Aceray commercial contract seating designed by ${designer}, including dining chairs, lounge, and tables.`
    } else if (cat) {
      const lowerCat = cat.toLowerCase()
      if (lowerCat === 'guest-seating') {
        title = 'Commercial Guest Seating | Dining Chairs & Armchairs | Aceray'
        description = 'Browse Aceray commercial hospitality guest seating, luxury dining side chairs, and armchairs for restaurants, clubs, and hotels.'
      } else if (lowerCat === 'occasional-seating' || lowerCat === 'occasional') {
        title = 'Occasional Seating & Low Stools | Ottomans & Benches | Aceray'
        description = 'Explore Aceray commercial occasional seating, modern ottomans, poufs, and low stools for hospitality lobbies and lounge spaces.'
      } else if (lowerCat === 'lounge') {
        title = 'Hospitality Lounge Chairs & Executive Seating | Aceray'
        description = 'Explore commercial hospitality lounge chairs, club seating, and executive swivel armchairs for hotels and corporate spaces.'
      } else if (lowerCat === 'side-chairs') {
        title = 'Hospitality Stacking Chairs & Commercial Dining Seating | Aceray'
        description = 'Browse solid wood and metal commercial side chairs, high-turn hospitality dining seating, and stackable restaurant chairs.'
      } else if (lowerCat === 'armchairs') {
        title = 'Commercial Dining Armchairs & Hospitality Seating | Aceray'
        description = 'Premium commercial armchairs crafted for fine dining, corporate conference rooms, and hotel restaurants.'
      } else if (lowerCat === 'barstools') {
        title = 'Commercial Barstools & Counter Height Stools | Aceray'
        description = 'High-durability 30" commercial barstools and 24" counter stools with footrest kickplates for hospitality bars.'
      } else if (lowerCat.includes('table') || lowerCat.includes('base')) {
        title = 'Contract Table Bases & ADA-Compliant Bases | Aceray'
        description = 'Heavy cast iron and steel commercial table base systems, ADA-compliant table bases, and weather-resistant tops.'
      } else if (lowerCat === 'outdoors') {
        title = 'Outdoor Hospitality Seating & All-Weather Tables | Aceray'
        description = 'Rust-proof aluminum outdoor dining chairs, UV-protected synthetic weaves, and weather-resistant patio furniture.'
      } else {
        title = `${toTitleCase(cat.replace(/-/g, ' '))} | Aceray Commercial Furniture`
      }
    } else if (tag && !isFavorites) {
      title = `${toTitleCase(tag.replace(/-/g, ' '))} Commercial Furniture | Aceray`
    }

    const catalogPath = `/catalog${searchParams.toString() ? `?${searchParams.toString()}` : ''}`
    setSeoMetadata({
      title,
      description,
      path: catalogPath,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: title.replace(' | Aceray', ''),
            description,
            publisher: { '@id': 'https://aceray.com/#organization' },
          },
          createBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Catalog', path: '/catalog' },
            ...(cat ? [{ name: toTitleCase(cat.replace(/-/g, ' ')), path: catalogPath }] : []),
          ]),
          ACERAY_ORGANIZATION_SCHEMA,
        ],
      },
    })
    removeSeoJsonLd('product-jsonld')
    fetchProducts(0)
  }, [cat, q, tag, designer, isNew, isFavorites, searchParams])

  useEffect(() => {
    let cancelled = false
    const allProductsQuery = `count(*[_type == "product" && ${HAS_PRODUCT_IMAGE}])`
    const categoryCountRequests = CATEGORIES.map((category) => {
      const slug = getCategorySlug(category)
      const categoryFilter = getCategoryFilter(slug)
      const countQuery = `count(*[_type == "product" && ${HAS_PRODUCT_IMAGE} && ${categoryFilter.expression}])`

      return sanityFetch(countQuery, categoryFilter.params)
        .then((count) => [slug, count || 0])
        .catch(() => [slug, 0])
    })

    Promise.all([
      sanityFetch(allProductsQuery).catch(() => 0),
      ...categoryCountRequests,
    ]).then(([allProductsCount, ...categoryEntries]) => {
      if (cancelled) return

      setCategoryCounts({
        all: allProductsCount || 0,
        favorites: getFavoriteSlugs().length,
        ...Object.fromEntries(categoryEntries),
      })
    })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    function handleFavoritesChange() {
      setCategoryCounts((current) => ({
        ...current,
        favorites: getFavoriteSlugs().length,
      }))

      if (isFavorites) fetchProducts(0)
    }

    window.addEventListener(FAVORITES_CHANGED_EVENT, handleFavoritesChange)
    window.addEventListener('storage', handleFavoritesChange)
    return () => {
      window.removeEventListener(FAVORITES_CHANGED_EVENT, handleFavoritesChange)
      window.removeEventListener('storage', handleFavoritesChange)
    }
  }, [isFavorites, fetchProducts])

  function setFilter(key, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('q') // reset search on cat change
    next.delete('tag')
    next.delete('new')
    setSearchParams(next)
  }

  function setFavoritesFilter() {
    setSearchParams({ tag: 'favorites' })
  }

  function clearDesignerFilter() {
    const next = new URLSearchParams(searchParams)
    next.delete('designer')
    setSearchParams(next)
  }

  return (
    <div className="catalog-page">
      {/* Horizontal Category Subnavigation Bar */}
      <div className="catalog-subnav-sticky">
        <div className="catalog-subnav-container">
          <DragScrollNav className="catalog-subnav-bar" ariaLabel="Product categories">
            <button
              type="button"
              onClick={() => setFilter('cat', '')}
              className={`catalog-subnav-btn ${!cat && !tag && !isNew && !q ? 'active' : ''}`}
            >
              <span>All Products</span>
              {categoryCounts.all ? (
                <span className="catalog-subnav-count">{categoryCounts.all}</span>
              ) : null}
            </button>
            {CATEGORIES.map((c) => {
              const slug = getCategorySlug(c)
              const active = cat === slug || (slug.startsWith('outdoor') && (cat === 'outdoor' || cat === 'outdoors'))
              return (
                <button
                  type="button"
                  key={c}
                  onClick={() => setFilter('cat', slug)}
                  className={`catalog-subnav-btn ${active ? 'active' : ''}`}
                >
                  <span>{c}</span>
                  {categoryCounts[slug] ? (
                    <span className="catalog-subnav-count">{categoryCounts[slug]}</span>
                  ) : null}
                </button>
              )
            })}
            <button
              type="button"
              onClick={setFavoritesFilter}
              className={`catalog-subnav-btn ${isFavorites ? 'active' : ''}`}
            >
              <span>Favorites</span>
              {categoryCounts.favorites ? (
                <span className="catalog-subnav-count">{categoryCounts.favorites}</span>
              ) : null}
            </button>
          </DragScrollNav>
        </div>
      </div>

      <div className="catalog-content-container">
        {/* Main Column */}
        <div className="catalog-main-content w-full flex flex-col gap-4">
          {/* Header */}
          <div className="catalog-heading">
            <h1 className="catalog-title">
              {isNew ? "What's New" : designer ? `Designed by ${designer}` : cat ? cat.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : tag ? tag.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'All Products'}
            </h1>

            <div className="catalog-view-toggle" role="group" aria-label="Catalog view layout toggle">
              <button
                type="button"
                className={`catalog-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                title="Grid view"
              >
                <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className={`catalog-view-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
                aria-label="List view"
                title="List view"
              >
                <List className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Grid */}
          <div>
            {q && (
              <p className="catalog-results-note">
                Showing results for <strong>"{q}"</strong>
                <button onClick={() => setFilter('q', '')}>clear</button>
              </p>
            )}

            {designer && (
              <p className="catalog-results-note">
                Showing products designed by <strong>{designer}</strong>
                <button onClick={clearDesignerFilter}>clear</button>
              </p>
            )}

            {loading && products.length === 0 ? (
              <div className={viewMode === 'list' ? 'catalog-list-container flex flex-col gap-4' : 'catalog-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'}>
                {[...Array(12)].map((_, i) => (
                  <div key={i} className={viewMode === 'list' ? 'p-4 border border-[var(--color-border)] rounded-[var(--radius-card)] flex gap-4 items-center' : ''}>
                    <Skeleton className={viewMode === 'list' ? 'w-32 h-32 rounded-md flex-shrink-0' : 'aspect-square rounded-sm mb-3'} />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-3/4 mb-1.5" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="catalog-empty">
                <h2 className="catalog-empty-title">
                  {isFavorites ? 'No favorites yet' : 'No products found'}
                </h2>
                <p className="catalog-empty-copy">
                  {isFavorites
                    ? 'Use the heart button on product cards to save pieces here for quick reference.'
                    : 'Try another category or clear the current filters to browse the full Aceray collection.'}
                </p>
                <button
                  onClick={() => setSearchParams({})}
                  className="btn-outline"
                >
                  {isFavorites ? 'Browse All Products' : 'Clear Filters'}
                </button>
              </div>
            ) : (
              <>
                <div className={viewMode === 'list' ? 'catalog-list-container flex flex-col gap-4' : 'catalog-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'}>
                  {products.map((p) => <ProductCard key={p._id} product={p} layout={viewMode} />)}
                </div>

              <div ref={loadMoreRef}></div>
{hasMore && (
                <div className="catalog-load-more">
                  <button
                    onClick={() => fetchProducts(page + 1)}
                    disabled={loading}
                    className="btn-outline"
                  >
                    {loading ? 'Loading…' : `Load More (${total - products.length} remaining)`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  </div>
)
}
