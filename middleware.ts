export const config = {
  matcher: ['/building', '/building/:path*'],
}

export default function middleware(request: Request): Response | undefined {
  const user = process.env.BUILDING_USER
  const password = process.env.BUILDING_PASSWORD

  if (!user || !password) {
    return new Response('Building auth is not configured.', { status: 503 })
  }

  const expected = `Basic ${btoa(`${user}:${password}`)}`
  if (request.headers.get('authorization') !== expected) {
    return new Response('Authentication required.', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="beeletronic-building", charset="UTF-8"',
      },
    })
  }

  return undefined
}
