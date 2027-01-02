import PageHead from "@/components/store/page-head"
import TesterForm from "@/components/store/tester-form"

export default function TesterRequestPage() {
  return (
    <>
      <PageHead title="Become a BY12 tester" path="/tester-request" crumbs={[{ label: "Testers", href: "/testers" }, { label: "Become a tester" }]} intro="We ask a small group of people to wear new perfumes before they launch and tell us honestly what they think." />
      <div className="wrap grid gap-14 pb-20 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
        <TesterForm />
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="subtitle">How it works</h2>
          <ol className="mt-3 border-t border-line">{["Tell us a little about yourself.", "We read every application and write to people who suit the next round.", "You wear the scent for a few days and tell us what you noticed."].map((t, i) => <li key={t} className="grid grid-cols-[2rem_1fr] border-b border-line py-4"><span className="display text-2xl text-gold" aria-hidden="true">{i + 1}</span>{t}</li>)}</ol>
        </aside>
      </div>
    </>
  )
}
