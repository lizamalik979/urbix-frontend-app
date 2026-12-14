/** The parts of Razorpay Checkout (checkout.js) the checkout page uses. */

export type RazorpayResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

export type RazorpayOptions = {
  key: string;
  /** Minor units (paise), as the API returns it. */
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description?: string;
  /** `method` opens the window on that payment method ("upi", "card", "netbanking", …). */
  prefill?: { name?: string; email?: string; contact?: string; method?: string };
  notes?: Record<string, string>;
  theme?: { color?: string };
  handler: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void; escape?: boolean };
};

export type RazorpayInstance = {
  open: () => void;
  /** A failed attempt: the window stays open so the shopper can try again. */
  on: (event: "payment.failed", callback: (response: { error?: { description?: string } }) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}
