import { PrimaryButton } from '../../components/AskButton'

export default function HomePage() {
  return (
    <main className="mx-auto max-w-[720px] px-6 py-20 sm:py-28">
      <h1 className="page-title">
        Ask me anything. No name needed.
      </h1>
      <p className="mt-6 max-w-[560px] text-[17px] leading-relaxed text-grey">
        Ask gives you one link. Share it anywhere. People can send you honest
        questions without showing who they are, and only you can read them.
      </p>
      <div className="mt-10 sm:max-w-[320px]">
        <PrimaryButton type="button" onClick={() => window.location.assign('/auth')}>
          Create your link
        </PrimaryButton>
        <a
          href="#how"
          className="mt-6 block text-center text-[17px] font-medium text-violet sm:text-left"
        >
          How it works
        </a>
      </div>

      <section id="how" className="mt-24 border-t border-line pt-12">
        <h2 className="section-title">How it works</h2>
        <ol className="mt-4">
          <li className="border-b border-line py-6">
            <p className="text-[17px] font-semibold text-ink">
              <span className="mr-3 font-normal text-grey">1</span>
              Create your link
            </p>
            <p className="mt-2 pl-8 text-[15px] leading-relaxed text-grey">
              Sign up and pick a username. Your link ends with /u/ and your
              username.
            </p>
          </li>
          <li className="border-b border-line py-6">
            <p className="text-[17px] font-semibold text-ink">
              <span className="mr-3 font-normal text-grey">2</span>
              Share it anywhere
            </p>
            <p className="mt-2 pl-8 text-[15px] leading-relaxed text-grey">
              Put it in your Instagram bio, your WhatsApp status, or send it to
              a friend.
            </p>
          </li>
          <li className="py-6">
            <p className="text-[17px] font-semibold text-ink">
              <span className="mr-3 font-normal text-grey">3</span>
              Read honest questions
            </p>
            <p className="mt-2 pl-8 text-[15px] leading-relaxed text-grey">
              People write to you without a name. Only you see the messages in
              your inbox.
            </p>
          </li>
        </ol>
      </section>

      <section className="mt-12 border-t border-line pt-12">
        <h2 className="section-title">Private by design</h2>
        <p className="mt-4 max-w-[560px] text-[17px] leading-relaxed text-grey">
          Senders never give a name, a phone number, or an email. Messages are
          kept only for the person they were sent to. You can delete any
          message at any time.
        </p>
      </section>
    </main>
  )
}
