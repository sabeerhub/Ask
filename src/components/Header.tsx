type HeaderProps = {
  signedIn: boolean
  onSignOut: () => void
}

export default function Header({ signedIn, onSignOut }: HeaderProps) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-[800px] items-center justify-between px-6">
        <a href="/" aria-label="Ask home">
          <img src="/ask-wordmark.svg" alt="Ask" className="h-8 w-auto" />
        </a>
        <nav className="flex items-center gap-8 text-[15px]">
          <a href="/" className="text-grey hover:text-ink">
            Home
          </a>
          {signedIn ? (
            <>
              <a href="/inbox" className="text-grey hover:text-ink">
                Inbox
              </a>
              <button
                type="button"
                onClick={onSignOut}
                className="font-medium text-grey hover:text-ink"
              >
                Sign out
              </button>
            </>
          ) : (
            <a href="/auth" className="font-semibold text-violet">
              Sign in
            </a>
          )}
        </nav>
      </div>
    </header>
  )
}
