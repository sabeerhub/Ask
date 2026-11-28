import { useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import Header from './components/Header'
import AuthPage from './features/auth/AuthPage'
import HomePage from './features/home/HomePage'
import InboxPage from './features/inbox/InboxPage'
import SendPage from './features/send/SendPage'
import ClaimUsernamePage from './features/username/ClaimUsername'
import { onAuthChange, signOutUser } from './lib/firebase'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [authChecked, setAuthChecked] = useState(false)

  useEffect(() => {
    const unsubscribe = onAuthChange((currentUser) => {
      setUser(currentUser)
      setAuthChecked(true)
    })
    return () => {
      unsubscribe()
    }
  }, [])

  async function handleSignOut() {
    try {
      await signOutUser()
    } catch {
      // Signing out is best effort. Go home either way.
    }
    window.location.assign('/')
  }

  const path = window.location.pathname

  let page: React.ReactNode
  if (path === '/auth') {
    page = <AuthPage />
  } else if (path === '/claim') {
    page = user ? <ClaimUsernamePage userId={user.uid} /> : <AuthPage />
  } else if (path === '/inbox') {
    page = user ? <InboxPage userId={user.uid} /> : <AuthPage />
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
        <div className="mx-auto flex max-w-[800px] flex-col gap-2 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[15px] font-semibold tracking-tight text-ink">Ask</p>
          <p className="text-[15px] text-grey">Honest questions, no names.</p>
        </div>
      </footer>
    </div>
  )
}
