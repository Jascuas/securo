import { describe, expect, it } from 'vitest'
import { navigateFallbackDenylist } from './navigation.ts'

describe('offline navigation fallback', () => {
  it.each([
    '/cdn-cgi/access/authorized?state=example',
    '/cdn-cgi/access/logout',
    '/cdn-cgi',
    '/cdn-cgi?test',
    '/api/health',
    '/login?renew-access=1',
    '/i/example',
  ])('leaves %s to the network', (path) => {
    expect(navigateFallbackDenylist.some((pattern) => pattern.test(path))).toBe(true)
  })

  it.each(['/', '/login', '/transactions?q=/cdn-cgi/', '/oauth/callback', '/cdn-cgi-example'])(
    'keeps the app shell available for %s',
    (path) => {
      expect(navigateFallbackDenylist.some((pattern) => pattern.test(path))).toBe(false)
    },
  )
})
