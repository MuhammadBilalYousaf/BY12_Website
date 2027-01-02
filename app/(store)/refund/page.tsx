import Policy from "@/components/store/policy"

export default function RefundPage() {
  return <Policy title="Returns and refunds" path="/refund" updated="2 January 2027" intro="You have 7 days from delivery to return an unopened perfume. If we made a mistake, we put it right at our cost." sections={[
    { title: "What you can return", list: ["Unopened products in their original sealed packaging", "Products that arrived damaged or defective", "The wrong product", "Products with a manufacturing defect", "Items that do not match their description on this website"] },
    { title: "What we cannot take back", list: ["Opened or used perfumes, for hygiene reasons", "Products without their original packaging", "Items damaged after delivery", "Products returned more than 7 days after delivery", "Gift cards and promotional items", "Products marked Final Sale or Non-Returnable"] },
    { title: "How to return something", steps: ["Contact us within 7 days of receiving your order.", "Send your order number and the reason. If it arrived damaged, include photos.", "We reply within 24 to 48 hours with return instructions if it is approved.", "Pack the item in its original packaging, send it to our address and keep the tracking number.", "We inspect it within 2 to 3 business days of receiving it.", "If approved, we send your refund within 5 to 7 business days."] },
    { title: "How you get your money back", list: ["Bank transfer: we pay into the account you give us.", "Store credit: issued as soon as your return is approved.", "Exchange: choose another item. If it costs more, you pay the difference."] },
    { title: "Good to know", list: ["You pay for return shipping, unless the product is defective or we made an error.", "Include everything that came in the box.", "We may refund part of the price if an item shows signs of use or parts are missing."] },
  ]} />
}
