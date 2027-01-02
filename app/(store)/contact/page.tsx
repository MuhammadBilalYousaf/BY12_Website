import PageHead from "@/components/store/page-head"
import ContactForm from "@/components/store/contact-form"
import { WhatsApp } from "@/components/store/icons"
import { ADDRESS, EMAIL, PHONE, PHONE_LINK, whatsapp } from "@/lib/contact"

export default function ContactPage() {
  return (
    <>
      <PageHead title="Talk to us" path="/contact" crumbs={[{ label: "Contact" }]} intro="Need help choosing, or have a question about an order? WhatsApp is the quickest way to reach us." />
      <div className="wrap grid gap-14 pb-20 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-20">
        <div>
          <a href={whatsapp("Hi BY12, I have a question.")} target="_blank" rel="noopener" className="btn btn-green w-full"><WhatsApp /> Message us on WhatsApp</a>
          <dl className="mt-8 border-t border-line">
            <div className="border-b border-line py-4"><dt className="font-semibold">Phone</dt><dd><a href={PHONE_LINK} className="link inline-flex min-h-11 items-center">{PHONE}</a></dd></div>
            <div className="border-b border-line py-4"><dt className="font-semibold">Email</dt><dd><a href={`mailto:${EMAIL}`} className="link inline-flex min-h-11 items-center break-all">{EMAIL}</a></dd></div>
            <div className="border-b border-line py-4"><dt className="font-semibold">Address</dt><dd>{ADDRESS}</dd></div>
          </dl>
        </div>
        <ContactForm />
      </div>
    </>
  )
}
