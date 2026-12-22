import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "The terms and conditions for using the Roze Déco website and buying our furniture, home accessories and customized products.",
};

const sections: LegalSection[] = [
  {
    title: "General Conditions",
    blocks: [
      "Welcome to Roze Déco.",
      "These Terms & Conditions govern the use of our website and the purchase of our furniture, home accessories, decorative objects and customized products.",
      "By accessing our website and placing an order, you agree to these Terms & Conditions.",
      "Roze Déco reserves the right to update these conditions when necessary. Any modifications will not affect orders confirmed prior to such changes.",
    ],
  },
  {
    title: "Product Information",
    blocks: [
      "At Roze Déco, we strive to represent all product dimensions, materials, colors, textures and finishes as accurately as possible.",
      "However, customers acknowledge that:",
      [
        "Colors may vary slightly depending on screen settings, lighting and photography.",
        "Handmade and hand-finished products may present minor variations in color, texture, dimensions and finish.",
        "Minor variations inherent to the manufacturing process are part of the individual character of each piece and are not considered manufacturing defects, provided the product conforms to its description.",
        "Decorative accessories featured in product photographs are not included unless explicitly stated.",
      ],
      "Customers are responsible for reviewing product specifications before placing an order.",
    ],
  },
  {
    title: "Pricing and Availability",
    blocks: [
      "All prices are subject to change without prior notice. Price changes will not affect previously confirmed orders.",
      "All products are subject to availability.",
      "Should an ordered product become unavailable, Roze Déco will contact the customer to arrange an alternative product or a refund of the amount paid for the unavailable item.",
      "Applicable taxes, delivery charges and the total purchase amount will be communicated before order confirmation.",
    ],
  },
  {
    title: "Orders and Payment",
    blocks: [
      "Roze Déco accepts the following payment methods:",
      ["Cash on delivery.", "Online card payment."],
      "Customers are responsible for providing accurate contact information, delivery addresses and order specifications.",
      "Customers will have the opportunity to review and correct their order details before confirming their purchase.",
      "All orders are subject to confirmation and product availability.",
    ],
  },
  {
    title: "Order Cancellation and Modification",
    blocks: [
      "Standard orders may be cancelled or modified within 24 hours of order confirmation, provided the order has not already been dispatched.",
      "Cancellation or modification requests must be communicated directly to Roze Déco through its official contact channels.",
      "Requests submitted after the initial 24-hour period are subject to the status of the order and applicable consumer protection rights.",
      "Customized orders are subject to the additional conditions outlined in Section 8.",
    ],
  },
  {
    title: "Shipping and Delivery",
    blocks: [
      "Roze Déco delivers throughout Lebanon.",
      "The estimated standard delivery timeframe is 7 to 14 working days following order confirmation, excluding weekends and public holidays.",
      "Customized and made-to-order products may require additional production and delivery time, which will be communicated separately.",
      "Delivery fees will be communicated prior to order confirmation.",
      "While Roze Déco makes every reasonable effort to respect delivery schedules, delays may occur due to production requirements, transportation difficulties or circumstances beyond our reasonable control.",
      "All furniture is delivered fully assembled.",
      "Customers are responsible for ensuring that:",
      [
        "Delivery addresses and contact information are accurate.",
        "Purchased furniture is suitable for the intended space.",
        "Doorways, staircases, elevators and other access points can accommodate the furniture.",
        "The delivery location is reasonably accessible.",
      ],
      "Special delivery requirements must be communicated in advance. Additional handling or redelivery charges, where applicable, must be communicated and agreed upon.",
    ],
  },
  {
    title: "Returns, Refunds and Exchanges",
    blocks: [
      { h: "7.1 Refund Policy" },
      "Roze Déco maintains a strict no-refund policy, except where otherwise required by applicable law.",
      "Due to the handmade nature, delicate materials and individual finishes of our products, each item requires appropriate handling, transportation and care.",
      "Roze Déco is not responsible for damage, scratches, breakage or deterioration caused by improper handling, transportation, storage or use by the customer following successful delivery or collection.",
      { h: "7.2 Exchange Policy" },
      "Eligible products may be exchanged within seven (7) calendar days from the date of delivery or collection.",
      "Exchanges are processed exclusively in person at our physical store.",
      "The following conditions apply:",
      [
        "Valid proof of purchase must be presented.",
        "Products must be unused, undamaged and in their original condition.",
        "All products are subject to inspection and approval before an exchange is accepted.",
        "Exchanges are subject to stock availability.",
        "Customers are responsible for transporting products to and from the store.",
        "Roze Déco does not provide collection or delivery services for discretionary exchanges.",
        "Customized, personalized and made-to-order products are not eligible for discretionary exchanges.",
        "No refunds are issued in connection with discretionary exchanges.",
      ],
      "Roze Déco reserves the right to decline discretionary exchanges that do not meet these conditions.",
      { h: "7.3 Statutory Consumer Rights" },
      "The above policies do not restrict mandatory consumer rights under Lebanese legislation, including applicable withdrawal rights for eligible online purchases.",
      "Where a statutory right to a refund, return or replacement applies, the request will be handled in accordance with applicable law.",
    ],
  },
  {
    title: "Customized and Made-to-Order Products",
    blocks: [
      "Customized products include items manufactured or modified according to specific customer requirements, including special colors, dimensions, materials, finishes or design specifications.",
      "A 50% advance deposit is required to confirm customized orders and initiate production.",
      "The remaining 50% must be settled no later than delivery or collection.",
      "Customers are responsible for reviewing and approving all agreed product specifications before production begins.",
      "Once production has commenced, cancellation or modification requests may be refused where legally permitted.",
      "In the event of a customer-requested cancellation, Roze Déco reserves the right to retain the deposit against costs already incurred, where permitted by law.",
      "Customized and made-to-order products are not eligible for discretionary returns, refunds or exchanges.",
      "This exclusion does not apply to verified manufacturing defects, incorrect specifications attributable to Roze Déco or mandatory consumer protection rights.",
    ],
  },
  {
    title: "Damaged, Defective or Incorrect Products",
    blocks: [
      "Customers are encouraged to inspect their purchases upon delivery or collection.",
      "Should a product arrive damaged, defective or different from the confirmed order, customers are requested to contact Roze Déco as soon as possible, preferably within 24 hours.",
      "Customers may be requested to provide:",
      [
        "Proof of purchase or order number.",
        "Photographs of the affected product.",
        "Photographs of the packaging, where relevant.",
        "A description of the issue.",
      ],
      "Roze Déco accepts responsibility for verified manufacturing defects, incorrectly supplied products and damage attributable to its delivery service, in accordance with applicable law.",
      "Following assessment, eligible claims will be resolved through repair, replacement or another remedy required by applicable law.",
      "Roze Déco shall not be held responsible for damage caused by the customer or a third party acting on the customer’s behalf following successful delivery or collection.",
      "The recommended 24-hour reporting period does not invalidate mandatory consumer protection rights.",
    ],
  },
  {
    title: "Product Warranty",
    blocks: [
      "Roze Déco provides coverage for verified manufacturing defects in accordance with applicable legal guarantee obligations.",
      "No additional commercial warranty is provided unless expressly stated for a specific product.",
      "Warranty coverage does not extend to damage resulting from:",
      [
        "Normal wear and tear.",
        "Accidental damage after delivery or collection.",
        "Improper transportation, handling or storage.",
        "Scratches, stains or breakage caused by the customer.",
        "Improper use of products.",
        "Exposure to excessive heat, humidity, water or direct sunlight where unsuitable for the product.",
        "Inappropriate cleaning products or methods.",
        "Excessive weight or pressure.",
        "Unauthorized repairs, alterations or modifications.",
        "Failure to follow product care and maintenance instructions.",
      ],
      "Natural variations associated with materials and handmade production are not considered manufacturing defects, provided the product conforms to its description.",
      "Nothing in this section excludes mandatory legal guarantees or consumer protection rights.",
    ],
  },
  {
    title: "Product Care and Maintenance",
    blocks: [
      "Customers are responsible for ensuring that products are used, handled and maintained appropriately.",
      "Unless otherwise specified:",
      [
        "Products are intended for indoor use.",
        "Products should be protected from unsuitable environmental conditions.",
        "Harsh chemicals, abrasive cleaning products and unsuitable solvents should be avoided.",
        "Products should not be subjected to excessive weight or pressure.",
        "Decorative objects should only be used for their intended purpose.",
        "Furniture and decorative objects should be handled carefully during transportation and repositioning.",
      ],
      "Specific care instructions provided with individual products must be followed.",
      "Roze Déco shall not be responsible for damage or deterioration attributable to improper care, misuse or unsuitable environmental exposure, subject to applicable law.",
    ],
  },
  {
    title: "Intellectual Property and Design Protection",
    blocks: [
      "All original product designs, concepts, photographs, logos, graphics, written content, branding and visual materials owned by Roze Déco are protected under applicable intellectual property legislation.",
      "Unauthorized copying, reproduction, manufacturing, distribution, commercial imitation or commercial use of protected designs and website content is prohibited without prior written authorization from Roze Déco.",
      "The purchase of a Roze Déco product does not grant the customer ownership of any intellectual property rights associated with its design.",
    ],
  },
  {
    title: "Website Use",
    blocks: [
      "Customers agree to use the Roze Déco website for lawful purposes only.",
      "Unauthorized access, fraudulent transactions, intentional interference with website functionality and unauthorized commercial use of website content are prohibited.",
      "Roze Déco reserves the right to refuse fraudulent or abusive transactions where permitted by law.",
    ],
  },
  {
    title: "Privacy and Personal Information",
    blocks: [
      "Roze Déco respects the privacy and confidentiality of its customers.",
      "Personal information collected through the website may be processed for legitimate purposes, including:",
      [
        "Order processing and confirmation.",
        "Payment processing.",
        "Shipping and delivery.",
        "Customer communication and assistance.",
        "Compliance with applicable legal obligations.",
      ],
      "Personal information will be handled in accordance with applicable data protection legislation.",
      "For further information regarding the collection, processing and protection of personal information, please refer to our Privacy Policy.",
    ],
  },
  {
    title: "Force Majeure",
    blocks: [
      "Roze Déco shall not be held responsible for delays or failures to perform contractual obligations to the extent that they result from circumstances beyond its reasonable control.",
      "These circumstances may include natural disasters, transportation disruptions, governmental restrictions, civil unrest, production interruptions or other exceptional events beyond its reasonable control.",
      "Affected customers will be informed, and appropriate arrangements will be made in accordance with applicable law.",
    ],
  },
  {
    title: "Limitation of Liability",
    blocks: [
      "To the extent permitted by law, Roze Déco shall not be held responsible for damage or loss attributable to product misuse, improper handling, inappropriate transportation by the customer, unauthorized modifications or failure to follow product care instructions.",
      "Customers are responsible for maintaining their purchased products in suitable conditions following delivery or collection.",
      "Nothing in these Terms & Conditions excludes or limits any liability, guarantee or consumer right that cannot legally be excluded or restricted.",
    ],
  },
  {
    title: "Governing Law and Dispute Resolution",
    blocks: [
      "These Terms & Conditions are governed by the applicable laws and regulations of the Republic of Lebanon.",
      "In the event of a dispute, customers are encouraged to contact Roze Déco directly to seek an amicable resolution.",
      "Unresolved disputes shall be subject to the competent Lebanese authorities and courts, without prejudice to mandatory consumer protection rights.",
    ],
  },
];

export default function TermsPage() {
  return <LegalPage title="Terms & Conditions" sections={sections} />;
}
