import type { CSSProperties } from 'react'
import { TabBar } from 'glisse'
import { HeaderButton, HeaderGlassButton } from './AskButton'

type HeaderProps = {
  signedIn: boolean
  onSignOut: () => void
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
    </svg>
  )
}

function InboxIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 13h5l2 3h4l2-3h5" />
      <path d="M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
    </svg>
  )
}

function SignOutIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  )
}

export default function Header({ signedIn, onSignOut }: HeaderProps) {
  const path = window.location.pathname
  const tab = path === '/inbox' ? 'inbox' : path === '/' ? 'home' : null

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-[720px] items-center justify-between gap-3 px-6">
        <a href="/" aria-label="Ask home" className="shrink-0">
          <img src="/ask-wordmark.svg" alt="Ask" className="h-7 w-auto" />
        </a>
        {signedIn ? (
          <div className="flex min-w-0 items-center gap-2">
            <TabBar
              aria-label="Main"
              style={{ '--lg-tab-width': '72px' } as CSSProperties}
              items={[
                { value: 'home', label: 'Home', icon: <HomeIcon />, href: '/' },
                { value: 'inbox', label: 'Inbox', icon: <InboxIcon />, href: '/inbox' },
              ]}
              value={tab}
              onValueChange={(value) => {
                window.location.assign(value === 'inbox' ? '/inbox' : '/')
              }}
            />
            <HeaderGlassButton
              type="button"
              icon={<SignOutIcon />}
              aria-label="Sign out"
              onClick={onSignOut}
            />
          </div>
        ) : (
          <HeaderButton type="button" onClick={() => window.location.assign('/auth')}>
            Sign in
          </HeaderButton>
        )}
      </div>
    </header>
  )
}
