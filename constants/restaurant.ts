export const RESTAURANT = {
  name: "Swaad Garma Garam",
  nameShort: "SGG",
  tagline: "Veg & Non-Veg",
  taglineFull: "Elevating street flavors to a premium dining experience.",
  description:
    "Experience the authentic heat of Kolkata's finest veg & non-veg delicacies, delivered steaming hot to your doorstep.",
  address: "10D, Rani Sankari Ln, Jatin Das Park, Patuapara, Bhowanipore",
  city: "Kolkata",
  state: "West Bengal",
  pincode: "700026",
  fullAddress:
    "10D, Rani Sankari Ln, Jatin Das Park, Patuapara, Bhowanipore, Kolkata, West Bengal 700026",
  phone: "+91 82404 60922",
  phoneRaw: "918240460922",
  email: "contact@swaadgarmagaram.in",
  hours: "10:30 AM – 10:30 PM",
  hoursDaily: "Daily: 10:30 AM – 10:30 PM",
  breakfastSlot: "10:30 AM – 11:30 AM",
  services: ["Fast Delivery", "Takeaway", "Outdoor Seating"],
  atmosphere: "Casual • Family Friendly • Groups",
  paymentMode: "Cash on Delivery only",
  deliveryArea: "South Kolkata",
  googleMapsUrl:
    "https://maps.app.goo.gl/krYAqkAX5X7CUfd36",
  deliveryFee: 45,
  taxRate: 0.05,
  adminRouteSlug: "sgg-kitchen-portal",
} as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  approved: "Approved",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export const MENU_CATEGORIES = [
  "Breakfast",
  "Starters",
  "Main Course",
  "Biryani & Rice",
  "Breads",
  "Desserts",
  "Beverages",
  "Combo Meals",
] as const;
