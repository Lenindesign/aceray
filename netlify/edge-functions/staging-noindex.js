const PRODUCTION_HOSTS = new Set(['aceray.com', 'www.aceray.com'])

export default async function handler(request, context) {
  const url = new URL(request.url)

  // Allow search indexing only on the live production domain
  if (PRODUCTION_HOSTS.has(url.hostname)) {
    return context.next()
  }

  // On staging/preview hosts (e.g. aceray.netlify.app, beta.aceray.com),
  // block crawlers via both robots.txt and X-Robots-Tag header.
  if (url.pathname === '/robots.txt') {
    return new Response('User-agent: *\nDisallow: /\n', {
      status: 200,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'x-robots-tag': 'noindex, nofollow',
        'cache-control': 'no-store',
      },
    })
  }

  const response = await context.next()
  const headers = new Headers(response.headers)
  headers.set('X-Robots-Tag', 'noindex, nofollow')

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}
