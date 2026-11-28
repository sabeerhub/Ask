import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import Header from './components/Header'
import AuthPage from './features/auth/AuthPage'
import HomePage from './features/home/HomePage'
import InboxPage from './features/inbox/InboxPage'
import SendPage from './features/send/SendPage'
import ClaimUsernamePage from './features/username/ClaimUsername'
import { getSupabase } from './lib/supabase'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [authChecked, setAuthChecked] = useState(false)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) {
      setAuthChecked(true)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setAuthChecked(true)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  async function handleSignOut() {
    const supabase = getSupabase()
    if (supabase) {
      await supabase.auth.signOut()
    }
    window.location.assign('/')
  }

  const path = window.location.pathname

  let page: React.ReactNode
  if (path === '/auth') {
    page = <AuthPage />
  } else if (path === '/claim') {
    page = user ? <ClaimUsernamePage userId={user.id} /> : <AuthPage />
  } else if (path === '/inbox') {
    page = user ? <InboxPage userId={user.id} /> : <AuthPage />
  } else if (path.startsWith('/u/')) {
    const username = decodeURIComponent(path.slice(3).split('/')[0] ?? '').toLowerCase()
    page = username ? <SendPage username={username} /> : <HomePage />
  } else {
    page = <HomePage />
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-white">
        <p className="px-6 py-24 text-center text-[17px] text-grey">Loading</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <Header signedIn={user !== null} onSignOut={() => void handleSignOut()} />
      {page}
      <footer className="border-t border-line">
        <p className="mx-auto max-w-[720px] px-6 py-8 text-[15px] text-grey">
          Ask. Honest questions, no names.
        </p>
      </footer>
    </div>
  )
}
