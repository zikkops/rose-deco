import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Roze Déco collects, uses, stores and protects your personal information.",
};

const sections: LegalSection[] = [
  {
    title: "Introduction",
    blocks: [
      "At Roze Déco, we respect your privacy and are committed to protecting your personal information.",
      "This Privacy Policy explains how personal information is collected, used, stored and protected when you visit our website, place an order or communicate with us.",
    ],
  },
  {
    title: "Personal Information We Collect",
    blocks: [
      "When you visit our website or place an order, we may collect the following information:",
      [
        "Full name.",
        "Email address.",
        "Phone number.",
        "Billing and delivery addresses.",
        "Order details and purchase history.",
        "Payment-related information.",
        "Customer inquiries and correspondence.",
        "Product customization requirements.",
        "Technical information relating to your device and website activity.",
      ],
      "Our website operates exclusively through guest checkout. Customers are not required to create a personal account or register an account to complete a purchase.",
      "Certain personal information is required to process and deliver your order. Failure to provide the necessary information may prevent us from completing your purchase.",
      "Providing information for optional marketing communications is voluntary.",
    ],
  },
  {
    title: "How We Use Your Information",
    blocks: [
      "Personal information may be used for the following purposes:",
      [
        "Processing and confirming orders.",
        "Processing payments.",
        "Coordinating shipping and delivery.",
        "Providing order confirmations and delivery updates.",
        "Managing customized and made-to-order products.",
        "Responding to customer inquiries.",
        "Managing exchanges, complaints and warranty claims.",
        "Maintaining and improving website functionality.",
        "Preventing fraudulent transactions.",
        "Complying with legal and accounting obligations.",
        "Sending promotional emails to customers who have agreed to receive them.",
      ],
      "Personal information will only be processed for legitimate and specified purposes.",
    ],
  },
  {
    title: "Payment Information",
    blocks: [
      "Roze Déco accepts cash on delivery and online card payments.",
      "Online card payments are processed through our designated third-party payment service provider.",
      "Payment information is handled in accordance with the applicable privacy and security practices of the payment provider.",
      "Customers should never provide sensitive card information through email, WhatsApp, social media or other unofficial communication channels.",
    ],
  },
  {
    title: "Shipping and Delivery Partners",
    blocks: [
      "Roze Déco works with external delivery service providers to fulfill orders throughout Lebanon.",
      "To facilitate delivery, relevant customer information may be shared with the designated delivery company, including:",
      [
        "Customer name.",
        "Phone number.",
        "Delivery address.",
        "Relevant order details.",
        "Delivery instructions.",
        "Amount payable upon delivery, where applicable.",
      ],
      "Information shared with delivery partners is limited to what is reasonably necessary to complete the delivery.",
    ],
  },
  {
    title: "Sharing Personal Information",
    blocks: [
      "Roze Déco does not sell or rent customers’ personal information.",
      "Personal information may be shared, where necessary, with authorized third parties, including:",
      [
        "Delivery and transportation service providers.",
        "Payment processing providers.",
        "Website hosting providers.",
        "Website development and technical maintenance providers.",
        "Email communication service providers.",
        "Accounting and professional service providers.",
        "Competent authorities where legally required.",
      ],
      "Third-party access to personal information is limited to legitimate business purposes and applicable legal obligations.",
      "Where service providers process information outside Lebanon, appropriate measures will be taken in accordance with applicable data protection requirements.",
    ],
  },
  {
    title: "Cookies and Website Technologies",
    blocks: [
      "Our website may use cookies and similar technologies to support its functionality, security and performance.",
      "Essential cookies may be used to:",
      [
        "Maintain shopping cart functionality.",
        "Support the checkout process.",
        "Remember browsing preferences.",
        "Maintain website security.",
      ],
      "If analytics or advertising technologies are implemented, information about their purposes and related privacy choices will be made available to website visitors.",
      "Customers may manage their cookie preferences through their browser settings and any available website cookie controls.",
      "Disabling essential cookies may affect certain website functions.",
    ],
  },
  {
    title: "Email Marketing Communications",
    blocks: [
      "With the customer’s permission, Roze Déco may send promotional emails regarding:",
      ["New collections.", "Product launches.", "Special offers.", "Seasonal promotions.", "Brand announcements."],
      "Subscribing to marketing communications is entirely optional and is not a condition of purchase.",
      "Customers may unsubscribe at any time by using the unsubscribe link included in promotional emails or by contacting Roze Déco directly.",
      "Roze Déco does not send promotional messages through SMS or WhatsApp under this policy.",
      "Unsubscribing from marketing communications does not affect essential communications regarding existing orders, payments, delivery arrangements or customer service.",
    ],
  },
  {
    title: "Data Security",
    blocks: [
      "Roze Déco takes appropriate technical and organizational measures to protect personal information against unauthorized access, disclosure, alteration, misuse, destruction or loss.",
      "Access to customer information is restricted to authorized individuals and service providers who require such information for legitimate business purposes.",
      "While reasonable precautions are taken to safeguard personal information, no online transmission or electronic storage system can guarantee absolute security.",
    ],
  },
  {
    title: "Data Retention",
    blocks: [
      "Personal information is retained only for as long as reasonably necessary to fulfill the purposes outlined in this Privacy Policy.",
      "These purposes may include:",
      [
        "Order processing and record keeping.",
        "Customer support.",
        "Exchange and warranty claims.",
        "Accounting and tax obligations.",
        "Fraud prevention.",
        "Resolution of complaints and disputes.",
        "Compliance with applicable legal requirements.",
      ],
      "When personal information is no longer required, it will be securely deleted or anonymized, where appropriate.",
    ],
  },
  {
    title: "Customer Privacy Rights",
    blocks: [
      "In accordance with applicable Lebanese legislation, customers may exercise their rights concerning their personal information, including:",
      [
        "Requesting access to their personal information.",
        "Requesting corrections to inaccurate or incomplete information.",
        "Objecting to certain uses of their personal information, where applicable.",
        "Unsubscribing from promotional emails.",
        "Requesting deletion of personal information where permitted by law.",
      ],
      "Customers may exercise these rights by contacting Roze Déco through its official communication channels.",
      "Roze Déco may request reasonable verification of identity before processing certain privacy-related requests.",
      "Certain information may be retained where necessary to comply with legal obligations, complete existing transactions or resolve disputes.",
    ],
  },
  {
    title: "Third-Party Websites and External Links",
    blocks: [
      "Our website may contain links to third-party websites, social media platforms or external services.",
      "Roze Déco is not responsible for the independent privacy practices, content or security measures of external websites.",
      "Customers are encouraged to review the privacy policies of third-party platforms before providing personal information.",
    ],
  },
  {
    title: "Changes to This Privacy Policy",
    blocks: [
      "Roze Déco reserves the right to update this Privacy Policy to reflect changes in business practices, website functionality, service providers or applicable legal requirements.",
      "Updated versions will be published on our website with the corresponding revision date.",
    ],
  },
  {
    title: "Governing Law",
    blocks: [
      "This Privacy Policy is governed by the applicable laws of the Republic of Lebanon, including Law No. 81/2018 concerning electronic transactions and personal data protection.",
    ],
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" sections={sections} />;
}
