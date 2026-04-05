import emailjs from "@emailjs/browser";
import { Order } from "@/types";
import { RESTAURANT } from "@/constants/restaurant";
import { formatOTP } from "@/lib/otp";

const SERVICE_ID  = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!;
const TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!;
const PUBLIC_KEY  = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY!;

let initialised = false;
function init() {
  if (!initialised) { emailjs.init(PUBLIC_KEY); initialised = true; }
}

async function send(params: Record<string, string>): Promise<void> {
  init();
  try {
    await emailjs.send(SERVICE_ID, TEMPLATE_ID, params);
  } catch (err) {
    console.error("EmailJS send error:", err);
  }
}

// ─── Order Confirmed With OTP ─────────────────────────────────────────────────
// Sent ONLY once: when a delivery agent ACCEPTS the assigned order.
// This is the single customer-facing email in the entire flow.

export async function sendOrderConfirmedWithOTPEmail(
  order: Order,
  otpCode: string,
  agentName: string,
  customerETA: number
): Promise<void> {
  const itemsList = order.items
    .map((i) => `${i.name} × ${i.quantity}  —  ₹${(i.price * i.quantity).toLocaleString("en-IN")}`)
    .join("\n");

  const formattedOTP = formatOTP(otpCode);

  await send({
    to_email:          order.email,
    to_name:           order.customerName,
    order_id:          order.orderId,
    items_list:        itemsList,
    total_amount:      `₹${order.totalAmount.toLocaleString("en-IN")}`,
    payment_method:    "Cash on Delivery (COD)",
    estimated_time:    `${customerETA} minutes`,
    delivery_agent:    agentName,
    otp_code:          formattedOTP,
    delivery_address:  order.deliveryAddress
      ? `${order.deliveryAddress.addressLine}, ${order.deliveryAddress.mapAddress}`
      : "See order details",
    restaurant_name:   RESTAURANT.name,
    restaurant_phone:  RESTAURANT.phone,
    email_type:        "order_confirmed_otp",
    subject:           `🛵 Your Swaad is on the way! OTP: ${formattedOTP} | Order #${order.orderId}`,
    message: [
      `Great news, ${order.customerName}! Your order has been confirmed and ${agentName} is heading your way.`,
      ``,
      `🔐 YOUR DELIVERY OTP: ${formattedOTP}`,
      `Please share this OTP with the delivery agent upon receiving your order.`,
      ``,
      `⏰ Estimated arrival: ${customerETA} minutes`,
      `💵 Amount to pay: ₹${order.totalAmount.toLocaleString("en-IN")} (Cash on Delivery)`,
    ].join("\n"),
  });
}

// ─── Stubs — kept for import compatibility only ───────────────────────────────
// No emails are sent at any other stage.

export async function sendOrderApprovedEmail(_order: Order, _eta: number): Promise<void> {}
export async function sendOrderRejectedEmail(_order: Order, _reason?: string): Promise<void> {}
export async function sendOrderConfirmationEmail(_order: Order): Promise<void> {}
export async function sendDeliveryStatusEmail(_order: Order): Promise<void> {}
