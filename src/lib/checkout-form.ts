import type { DeliveryMethod } from "./delivery";
import { isHomeOnlyWilaya, isNoDeliveryWilaya } from "./wilayas";

/**
 * The buyer's address form, shared by the checkout page and the order form on
 * the product page, so both send the database the same fields.
 */
export type CheckoutForm = {
  customer_name: string;
  phone: string;
  wilaya: string;
  commune: string;
  address: string;
  note: string;
  delivery_method: DeliveryMethod;
  stopdesk_id: string;
  stopdesk_name: string;
};

export const EMPTY_CHECKOUT_FORM: CheckoutForm = {
  customer_name: "",
  phone: "",
  wilaya: "",
  commune: "",
  address: "",
  note: "",
  delivery_method: "home",
  stopdesk_id: "",
  stopdesk_name: "",
};

/**
 * The form as it may be submitted, or null when the wilaya is not served.
 * Home-only wilayas (El M'Ghair) are forced to home delivery so a stale
 * pickup choice never reaches the database.
 */
export function submissionForm(form: CheckoutForm): CheckoutForm | null {
  if (isNoDeliveryWilaya(form.wilaya)) return null;
  return isHomeOnlyWilaya(form.wilaya)
    ? { ...form, delivery_method: "home", stopdesk_id: "", stopdesk_name: "" }
    : form;
}

export function toCustomer(form: CheckoutForm) {
  return {
    customer_name: form.customer_name,
    phone: form.phone,
    wilaya: form.wilaya,
    commune: form.commune || null,
    address: form.address,
    note: form.note || null,
    delivery_method: form.delivery_method,
    stopdesk_id: form.stopdesk_id || null,
    stopdesk_name: form.stopdesk_name || null,
  };
}
