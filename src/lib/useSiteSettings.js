import { useEffect, useState } from 'react'
import { fetchSanityResult } from '@/lib/sanityHttp'

const SITE_SETTINGS_QUERY = `*[_type == "siteSettings" && _id == "siteSettings"][0]{
  siteTitle,
  paymentUrl,
  contactEmail,
  contactPhone,
  officeAddress,
  headerLinks[]{
    label,
    url,
    hasProductsDropdown,
    enabled
  },
  dropdownCategories[]->{
    title,
    "slug": slug.current
  },
  dropdownCollections[]->{
    title,
    "slug": slug.current
  },
  dropdownResourceLinks[]{
    label,
    url,
    enabled
  },
  footerResourceLinks[]{
    label,
    url,
    enabled
  },
  footerCompanyLinks[]{
    label,
    url,
    enabled
  }
}`

let cachedSettings = null
let inflightPromise = null

export function loadSiteSettings() {
  if (cachedSettings) return Promise.resolve(cachedSettings)
  if (!inflightPromise) {
    inflightPromise = fetchSanityResult(SITE_SETTINGS_QUERY)
      .then((result) => {
        if (result) cachedSettings = result
        return result
      })
      .catch(() => null)
  }
  return inflightPromise
}

export function isExternalHref(url = '') {
  return /^(https?:|mailto:|tel:)/i.test(String(url).trim())
}

export function useSiteSettings() {
  const [settings, setSettings] = useState(cachedSettings)

  useEffect(() => {
    let active = true
    loadSiteSettings().then((data) => {
      if (active && data) setSettings(data)
    })
    return () => {
      active = false
    }
  }, [])

  return settings
}
