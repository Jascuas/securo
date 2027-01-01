import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { ShellLogo } from '@/components/shell-logo'
import { ConnectionLost } from '@/components/connection-lost'

type Phase = 'checking' | 'waking' | 'ready' | 'offline' | 'renew'

// A cached app shell can open while the server is asleep or the access
// gateway needs a fresh browser session. Keep credentials out of this probe.
export function ServerStart({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [phase, setPhase] = useState<Phase>(() =>
    /^\/(login\/?)?$/.test(window.location.pathname) ? 'checking' : 'ready',
  )
  const waiting = phase === 'checking' || phase === 'waking'

  useEffect(() => {
    if (!waiting) return
    const controller = new AbortController()
    const { signal } = controller
    const slow = window.setTimeout(() => setPhase('waking'), 800)
    const timeout = window.setTimeout(() => {
      controller.abort()
      setPhase('offline')
    }, 60_000)

    async function check() {
      try {
        const response = await fetch('/api/health', {
          cache: 'no-store', redirect: 'manual', signal,
        })
        if (signal.aborted) return
        if (response.type === 'opaqueredirect' || [401, 403].includes(response.status)) {
          setPhase('renew')
          return
        }
        const ok = response.ok && (await response.json())?.status === 'healthy'
        if (!signal.aborted) setPhase(ok ? 'ready' : 'offline')
      } catch {
        if (!signal.aborted) setPhase('offline')
      }
    }
    void check()
    return () => {
      controller.abort()
      window.clearTimeout(slow)
      window.clearTimeout(timeout)
    }
  }, [waiting])

  if (phase === 'ready') return children
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background p-6 text-center">
      {phase === 'offline' ? (
        <ConnectionLost onRetry={() => setPhase('checking')} />
      ) : (
        <>
          <div className="relative grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
            <ShellLogo size={32} />
            {waiting && <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary motion-safe:animate-spin" />}
          </div>
          {phase === 'renew' ? (
            <Button asChild><a href="/login?renew-access=1">{t('auth.renewAccess')}</a></Button>
          ) : (
            <p role="status" className="font-medium">
              {phase === 'waking' ? t('auth.waking') : t('common.loading')}
            </p>
          )}
        </>
      )}
    </main>
  )
}
