'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../../utils/supabase/client'

// Logs the user out after N minutes without any activity.
// N is set by the admin in Settings > Security (0 = off).
export default function IdleLogout() {
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    let timer: ReturnType<typeof setTimeout> | undefined
    let mins = 0

    const fire = async () => {
      await supabase.auth.signOut()
      router.replace('/')
    }
    const reset = () => {
      if (timer) clearTimeout(timer)
      if (mins > 0) timer = setTimeout(fire, mins * 60000)
    }

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click']
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))

    supabase
      .from('shop_settings')
      .select('idle_minutes')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        mins = Number(data?.idle_minutes) || 0
        reset()
      })

    return () => {
      if (timer) clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [router])

  return null
}
