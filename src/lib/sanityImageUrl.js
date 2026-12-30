import { createImageUrlBuilder } from '@sanity/image-url';
import { client } from '@/sanityClient';

export const urlFor = (source) => createImageUrlBuilder(client).image(source);

function parseSanityDimensions(url, dimensions) {
  if (dimensions?.width && dimensions?.height) {
    return { width: Number(dimensions.width), height: Number(dimensions.height) }
  }
  if (!url || typeof url !== 'string') return null
  const [baseUrl] = url.split('?')
  const match = baseUrl.match(/-(\d+)x(\d+)\.[a-z0-9]+$/i)
  if (!match) return null
  return { width: Number(match[1]), height: Number(match[2]) }
}

function hasActiveCrop(crop) {
  if (!crop || typeof crop !== 'object') return false
  return (
    (Number(crop.top) || 0) > 0.001 ||
    (Number(crop.bottom) || 0) > 0.001 ||
    (Number(crop.left) || 0) > 0.001 ||
    (Number(crop.right) || 0) > 0.001
  )
}

function getCroppedFocalPoint(hotspot, crop) {
  if (!hotspot || typeof hotspot.x !== 'number' || typeof hotspot.y !== 'number') return null
  const left = Math.max(0, Number(crop?.left) || 0)
  const right = Math.max(0, Number(crop?.right) || 0)
  const top = Math.max(0, Number(crop?.top) || 0)
  const bottom = Math.max(0, Number(crop?.bottom) || 0)
  const spanX = Math.max(0.01, 1 - left - right)
  const spanY = Math.max(0.01, 1 - top - bottom)
  const x = Math.min(1, Math.max(0, (hotspot.x - left) / spanX))
  const y = Math.min(1, Math.max(0, (hotspot.y - top) / spanY))
  return { x, y }
}

export function getSanityObjectPosition(hotspot, crop) {
  const fp = getCroppedFocalPoint(hotspot, crop)
  if (!fp) return undefined
  return `${Math.round(fp.x * 100)}% ${Math.round(fp.y * 100)}%`
}

export function optimizeSanityUrl(
  url,
  { width = 480, height, fit, quality = 75, crop, hotspot, dimensions } = {}
) {
  if (!url || typeof url !== 'string') return url
  if (!url.includes('cdn.sanity.io')) return url

  const [baseUrl, queryStr] = url.split('?')
  const params = new URLSearchParams(queryStr || '')

  if (hasActiveCrop(crop) && !params.has('rect')) {
    const dims = parseSanityDimensions(baseUrl, dimensions)
    if (dims && dims.width > 0 && dims.height > 0) {
      const cLeft = Math.min(0.95, Math.max(0, Number(crop.left) || 0))
      const cRight = Math.min(0.95, Math.max(0, Number(crop.right) || 0))
      const cTop = Math.min(0.95, Math.max(0, Number(crop.top) || 0))
      const cBottom = Math.min(0.95, Math.max(0, Number(crop.bottom) || 0))
      const left = Math.round(cLeft * dims.width)
      const top = Math.round(cTop * dims.height)
      const rectW = Math.max(1, Math.round(dims.width - (cLeft + cRight) * dims.width))
      const rectH = Math.max(1, Math.round(dims.height - (cTop + cBottom) * dims.height))
      if (rectW < dims.width || rectH < dims.height) {
        params.set('rect', `${left},${top},${Math.min(rectW, dims.width - left)},${Math.min(rectH, dims.height - top)}`)
      }
    }
  }

  if (width && !params.has('w')) params.set('w', String(width))
  if (height && !params.has('h')) params.set('h', String(height))
  if (fit && !params.has('fit')) params.set('fit', fit)

  if (fit === 'crop' && hotspot && !params.has('fp-x')) {
    const fp = getCroppedFocalPoint(hotspot, crop)
    if (fp) {
      params.set('crop', 'focalpoint')
      params.set('fp-x', fp.x.toFixed(3))
      params.set('fp-y', fp.y.toFixed(3))
    }
  }

  if (!params.has('auto')) params.set('auto', 'format')
  if (quality && !params.has('q')) params.set('q', String(quality))

  return `${baseUrl}?${params.toString()}`
}

export function buildSanitySrcSet(url, widths = [800, 1280, 1920], quality = 82, options = {}) {
  if (!url || typeof url !== 'string' || !url.includes('cdn.sanity.io')) return undefined
  return widths
    .map((width) => `${optimizeSanityUrl(url, { ...options, width, quality })} ${width}w`)
    .join(', ')
}
