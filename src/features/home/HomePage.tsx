export default function HomePage() {
  return (
    <main className="mx-auto max-w-[800px] px-6">
      <section className="pb-16 pt-20 sm:pb-24 sm:pt-32">
        <p className="eyebrow">Anonymous questions</p>
        <h1 className="hero-title mt-6">
          Ask me anything.
          <br />
          <span className="soft">No name needed.</span>
        </h1>
        <p className="lead mt-8 max-w-[600px]">
          One link. Share it anywhere. People ask you honest questions, and
          only you can read them.
        </p>
        <div className="mt-12 max-w-[360px]">
          <a href="/auth" className="btn-primary">
            Create your link
          </a>
        </div>
        <p className="small-text mt-5">
          Free. No account needed to send a question.
        </p>
      </section>

      <section id="how" className="border-t border-line py-16 sm:py-24">
        <p className="eyebrow">How it works</p>
        <h2 className="section-title mt-5 max-w-[480px]">
          Three quiet steps. Nothing more.
        </h2>
        <ol className="mt-12">
          <li className="flex gap-6 border-b border-line py-10 first:pt-0 sm:gap-10">
            <span className="w-10 shrink-0 text-[28px] font-bold leading-none tracking-tight text-violet">
              01
            </span>
            <div>
              <p className="text-[22px] font-bold leading-snug tracking-tight text-ink">
                Create your link
              </p>
              <p className="body-text mt-3 max-w-[520px]">
                Sign up and pick a username. Your link ends with /u/ and your
                username.
              </p>
            </div>
          </li>
          <li className="flex gap-6 border-b border-line py-10 sm:gap-10">
            <span className="w-10 shrink-0 text-[28px] font-bold leading-none tracking-tight text-violet">
              02
            </span>
            <div>
              <p className="text-[22px] font-bold leading-snug tracking-tight text-ink">
                Share it anywhere
              </p>
              <p className="body-text mt-3 max-w-[520px]">
                Put it in your Instagram bio, your WhatsApp status, or send it
                to a friend.
              </p>
            </div>
          </li>
          <li className="flex gap-6 py-10 sm:gap-10">
            <span className="w-10 shrink-0 text-[28px] font-bold leading-none tracking-tight text-violet">
              03
            </span>
            <div>
              <p className="text-[22px] font-bold leading-snug tracking-tight text-ink">
                Read honest questions
              </p>
              <p className="body-text mt-3 max-w-[520px]">
                People write to you without a name. Only you see the messages
                in your inbox.
              </p>
            </div>
          </li>
        </ol>
      </section>

      <section className="border-t border-line py-16 sm:py-24">
        <p className="eyebrow">Private by design</p>
        <h2 className="section-title mt-5 max-w-[520px]">
          Your questions stay yours.
        </h2>
        <p className="lead mt-6 max-w-[600px]">
          Senders never give a name, a phone number, or an email. Messages are
          kept only for the person they were sent to.
        </p>
        <div className="mt-12">
          <div className="flex items-baseline justify-between gap-6 border-b border-line py-6">
            <p className="text-[19px] font-semibold tracking-tight text-ink">No names</p>
            <p className="small-text text-right">Never asked. Never shown.</p>
          </div>
          <div className="flex items-baseline justify-between gap-6 border-b border-line py-6">
            <p className="text-[19px] font-semibold tracking-tight text-ink">No phone numbers</p>
            <p className="small-text text-right">Nothing to leak.</p>
          </div>
          <div className="flex items-baseline justify-between gap-6 py-6">
            <p className="text-[19px] font-semibold tracking-tight text-ink">Delete anytime</p>
            <p className="small-text text-right">Any message, in one tap.</p>
          </div>
        </div>
        <div className="mt-14 max-w-[360px]">
          <a href="/auth" className="btn-primary">
            Create your link
          </a>
        </div>
      </section>
    </main>
  )
}
