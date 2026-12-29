import { createImageUrlBuilder } from '@sanity/image-url';
import { client } from '@/sanityClient';

export const urlFor = (source) => createImageUrlBuilder(client).image(source);

export function optimizeSanityUrl(url, { width = 480, height, fit, quality = 75 } = {}) {
  if (!url || typeof url !== 'string') return url
  if (!url.includes('cdn.sanity.io')) return url

  const [baseUrl, queryStr] = url.split('?')
  const params = new URLSearchParams(queryStr || '')
  if (width && !params.has('w')) params.set('w', String(width))
  if (height && !params.has('h')) params.set('h', String(height))
  if (fit && !params.has('fit')) params.set('fit', fit)
  if (!params.has('auto')) params.set('auto', 'format')
  if (quality && !params.has('q')) params.set('q', String(quality))

  return `${baseUrl}?${params.toString()}`
}

export function buildSanitySrcSet(url, widths = [800, 1280, 1920], quality = 82) {
  if (!url || typeof url !== 'string' || !url.includes('cdn.sanity.io')) return undefined
  return widths
    .map((width) => `${optimizeSanityUrl(url, { width, quality })} ${width}w`)
    .join(', ')
}
