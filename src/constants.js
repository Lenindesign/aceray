// Centralized constants for the Aceray project

// Primary browsing categories shown in navigation, homepage cards, catalog bar, and footer
export const PRIMARY_CATEGORIES = [
  {
    label: 'Guest Seating',
    slug: 'guest-seating',
    subtitle: 'Explore Guest Seating',
    image: 'https://cdn.sanity.io/images/xm9au2qy/production/054fbffa1a0463309c052104e5822df887e02e5a-1143x1040.jpg',
    aliases: ['guest-seating'],
  },
  {
    label: 'Lounge Seating',
    slug: 'lounge',
    subtitle: 'Explore Lounge Seating',
    image: 'https://cdn.sanity.io/images/xm9au2qy/production/f87e213f402f817ad77772ad8f8cbd834825b3d3-1440x1568.jpg',
    aliases: ['lounge', 'lounge-seating'],
  },
  {
    label: 'Tables & Table Tops',
    slug: 'tables-bases',
    subtitle: 'Explore Tables & Tops',
    image: 'https://cdn.sanity.io/images/xm9au2qy/production/214d8d81f5e305483594f8855a87ded3e69bdd4b-1200x1200.jpg?rect=220,210,750,937',
    aliases: ['tables-bases', 'tables', 'table-tops', 'tables-table-tops'],
  },
  {
    label: 'Occasional Seating',
    slug: 'occasional-seating',
    subtitle: 'Explore Occasional Seating',
    image: 'https://cdn.sanity.io/images/xm9au2qy/production/04a5026350bda8f393832cad2c803236cd4743d0-1032x1141.webp',
    aliases: ['occasional-seating', 'occasional', 'low-stools-ottomans'],
  },
  {
    label: 'Outdoor Living',
    slug: 'outdoors',
    subtitle: 'Explore Outdoor Living',
    image: 'https://cdn.sanity.io/images/xm9au2qy/production/d33dc5f444f69b04e476f7e4b738a1e2cd853108-1152x1152.jpg',
    aliases: ['outdoors', 'outdoor', 'outdoor-living'],
  },
  {
    label: 'C2M - Cool 2 Mix',
    slug: 'c2m',
    subtitle: 'Explore C2M - Cool 2 Mix',
    image: 'https://cdn.sanity.io/images/xm9au2qy/production/b0f83000201f44d4303f94168bac6c4d73e6e78e-1200x1200.jpg',
    aliases: ['c2m', 'cool-2-mix', 'c2m-cool-2-mix', 'cool2mix'],
  },
]

export function findPrimaryCategory(slug = '') {
  const normalized = String(slug || '').toLowerCase()
  return PRIMARY_CATEGORIES.find(
    (category) => category.slug === normalized || category.aliases.includes(normalized)
  )
}

// Granular Sanity product-type taxonomy labels (used for document classification & legacy URLs)
export const CATEGORIES = [
  'Side Chairs',
  'Armchairs',
  'Lounge Seating',
  'Barstools',
  'Counter Stools',
  'Low Stools / Ottomans',
  'Benches',
  'Tables & Bases',
  'Outdoors'
];

export const CATEGORY_SLUGS = {
  'Low Stools / Ottomans': 'low-stools-ottomans',
  'Tables & Bases': 'tables-bases',
  Outdoors: 'outdoors',
}

export function getCategorySlug(category) {
  return CATEGORY_SLUGS[category] || category.toLowerCase().replace(/\s+/g, '-')
}
