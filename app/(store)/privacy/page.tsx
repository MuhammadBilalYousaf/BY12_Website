import Policy from "@/components/store/policy"

export default function PrivacyPage() {
  return <Policy title="Privacy policy" path="/privacy" updated="2 January 2027" intro="This page explains what we collect when you visit or order, why we need it, and what you can ask us to do with it." sections={[
    { title: "What we collect", list: ["Your name, phone number, delivery address and, if you give it, email address when you order or create an account.", "If you pay in advance, the payment screenshot you upload. We do not ask for or store card details.", "What you type into checkout, contact and application forms, even if you do not finish them, so that we can help with an unfinished order.", "Pages and products you view, through cookies and similar storage.", "Your email preferences if you join our newsletter."] },
    { title: "How we use it", list: ["To prepare, deliver and support your order.", "To check advance payments against our account.", "To reply when you contact us.", "To send offers and news, if you signed up for them.", "To improve the website and products.", "To prevent fraud and misuse."] },
    { title: "How we protect it", list: ["The connection to this website is encrypted.", "Order details and payment screenshots are shown only to you and to BY12 staff who need them.", "We limit who can open customer information and review that access."] },
    { title: "Who we share it with", list: ["Couriers, so that they can deliver your order.", "The services that run our website, database, file storage, email and analytics.", "We never sell your personal information."] },
    { title: "Cookies", list: ["Essential storage keeps your bag, sign-in and saved perfumes working.", "Analytics helps us see which pages are useful.", "You can block or clear cookies in your browser settings."] },
    { title: "What you can ask for", list: ["A copy of the personal information we hold about you.", "A correction, at any time.", "Deletion of your account and its information.", "To stop marketing emails. Every newsletter has an unsubscribe link."] },
    { title: "How long we keep it", body: ["We keep personal information for as long as we need it for the purposes above, or for as long as the law requires. Order records are kept for at least 5 years for legal and accounting reasons."] },
    { title: "Children", body: ["This website is not meant for children under 13, and we do not knowingly collect their information. If you think a child has given us personal information, please tell us."] },
    { title: "Changes", body: ["If we change this policy, we post the new version here with a new date."] },
  ]} />
}
