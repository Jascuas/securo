import { act, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { renderWithProviders, t } from '@/test/utils'
import { ServerStart } from './server-start'

const health = () => Response.json({ status: 'healthy' })
function start(path = '/login') {
  window.history.replaceState(null, '', path)
  return renderWithProviders(<ServerStart><input aria-label="Password" /></ServerStart>)
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

it.each(['/', '/login'])('waits through a cold start on %s before mounting auth', async path => {
  vi.useFakeTimers()
  let resolve!: (value: Response) => void
  const pending = new Promise<Response>(done => { resolve = done })
  const fetcher = vi.fn().mockReturnValue(pending)
  vi.stubGlobal('fetch', fetcher)
  start(path)
  expect(fetcher).toHaveBeenCalledWith('/api/health', expect.objectContaining({
    redirect: 'manual', cache: 'no-store',
  }))
  expect(screen.queryByText(t('auth.waking'))).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(17_000))
  expect(screen.getByRole('status')).toHaveTextContent(t('auth.waking'))
  expect(screen.queryByLabelText('Password')).toBeNull()
  await act(async () => resolve(health()))
  expect(screen.getByLabelText('Password')).toBeVisible()
  expect(fetcher).toHaveBeenCalledTimes(1)
})

it('offers a network navigation on an access redirect without replaying credentials', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ type: 'opaqueredirect', status: 0 }))
  start('/login?next=ignored')
  expect(await screen.findByRole('link')).toHaveAttribute('href', '/login?renew-access=1')
  expect(screen.queryByLabelText('Password')).toBeNull()
})

it('allows a retry after an outage without accepting an HTML login page as health', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('<html/>')).mockResolvedValue(health()))
  const { user } = start()
  await user.click(await screen.findByRole('button', { name: t('common.retry') }))
  expect(await screen.findByLabelText('Password')).toBeVisible()
})

it('stops a stalled request and cancels outstanding work on teardown', async () => {
  vi.useFakeTimers()
  const fetcher = vi.fn().mockReturnValue(new Promise(() => {}))
  vi.stubGlobal('fetch', fetcher)
  const { unmount } = start()
  await act(() => vi.advanceTimersByTimeAsync(60_000))
  expect(fetcher.mock.calls[0][1].signal.aborted).toBe(true)
  expect(screen.getByRole('button', { name: t('common.retry') })).toBeVisible()
  unmount()
})

it('leaves callbacks alone', () => {
  const fetcher = vi.fn()
  vi.stubGlobal('fetch', fetcher)
  start('/oauth/callback')
  expect(screen.getByLabelText('Password')).toBeVisible()
  expect(fetcher).not.toHaveBeenCalled()
})
