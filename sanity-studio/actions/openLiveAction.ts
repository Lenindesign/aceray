import {LaunchIcon} from '@sanity/icons'
import type {DocumentActionComponent} from 'sanity'

const SITE_BASE_URL =
  (typeof process !== 'undefined' && process.env?.SANITY_STUDIO_SITE_URL) ||
  'https://aceray.netlify.app'

function resolveLivePath(type: string, doc: Record<string, any> | null): string | null {
  if (!doc) return null
  const slug = doc.slug?.current

  switch (type) {
    case 'siteSettings':
      return '/'
    case 'product':
      return slug ? `/product/${slug}` : '/catalog'
    case 'productCategory':
      return slug ? `/catalog?cat=${encodeURIComponent(slug)}` : '/catalog'
    case 'family':
      return slug ? `/collections/${slug}` : '/collections'
    case 'designer':
      return slug ? `/designers/${slug}` : '/designers'
    case 'post':
      return slug ? `/blog/${slug}` : '/blog'
    default:
      return null
  }
}

export const openLiveAction: DocumentActionComponent = (props) => {
  const doc = props.published || props.draft
  const path = resolveLivePath(props.type, doc)

  if (!path) return null

  return {
    label: 'Open on Site',
    icon: LaunchIcon,
    title: `Open ${SITE_BASE_URL}${path} in a new tab`,
    onHandle: () => {
      window.open(`${SITE_BASE_URL}${path}`, '_blank', 'noopener,noreferrer')
      props.onComplete()
    },
  }
}
