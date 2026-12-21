export const helpArticles = [
  {
    slug: ["buying"],
    title: "Buying on CampusMart",
    body: [
      "Browse the marketplace or search by title, category and price. Open a product to see its description, seller and live stock.",
      "Press Reserve item, sign in if asked, then confirm your quantity. Your order appears in Account → Orders. Arrange campus pickup directly with the seller.",
    ],
  },
  {
    slug: ["selling"],
    title: "Open your campus store",
    body: [
      "Register as a vendor and choose a store name. An admin must approve the store before you can publish listings.",
      "Create a listing with a price, stock level, category and up to five images. Publish now refreshes public cached pages immediately.",
    ],
  },
  {
    slug: ["orders", "refunds"],
    title: "Orders, cancellations and refunds",
    body: [
      "Orders move from Reserved to Confirmed to Completed. Reserved and confirmed orders can be cancelled; the stock is returned once.",
      "CampusMart does not process online payments. If you paid the seller separately, agree any refund directly with them and keep proof of collection.",
    ],
  },
  {
    slug: ["safety"],
    title: "Meet safely on campus",
    body: [
      "Choose a public campus location during normal hours and inspect the item before paying. Do not share passwords or bank codes.",
      "Report concerning listings to the platform administrator. Suspended stores cannot publish or accept new reservations.",
    ],
  },
  {
    slug: ["accounts", "privacy"],
    title: "Your account and privacy",
    body: [
      "Your order history and wishlist require a session. Vendors can see only orders for their own store; buyers cannot open another buyer’s order URL.",
      "Use a unique password. Sign out on a shared machine. Demo accounts are for local development only.",
    ],
  },
] as const;
