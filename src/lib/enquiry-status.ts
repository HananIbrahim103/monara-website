/** Custom enquiry status flow (cake & hamper). */
export const CAKE_STATUSES = ["enquiry_sent", "maker_replied", "quote_confirmed", "payment_link_sent", "confirmed", "in_production", "out_for_delivery", "delivered"] as const;
export const CAKE_STATUS_LABELS: Record<string, [string, string]> = {
  enquiry_sent: ["Enquiry sent", "تم إرسال الطلب"],
  maker_replied: ["Cake maker replied", "ردّ صانع الكيك"],
  quote_confirmed: ["Quote confirmed", "تم تأكيد السعر"],
  payment_link_sent: ["Deposit / payment link sent", "أُرسل رابط الدفع"],
  confirmed: ["Confirmed", "مؤكد"],
  in_production: ["In production", "قيد التحضير"],
  out_for_delivery: ["Ready / out for delivery", "جاهز / خرج للتوصيل"],
  delivered: ["Delivered", "تم التسليم"],
};
