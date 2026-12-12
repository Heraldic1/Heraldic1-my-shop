import { describe, expect, it } from "vitest";
import { EMPTY_CHECKOUT_FORM, submissionForm } from "./checkout-form";
import { WILAYAS, carrierWilaya, isHomeOnlyWilaya, isNoDeliveryWilaya } from "./wilayas";

describe("wilayas", () => {
  it("lists the 69 wilayas, numbered 1 to 69", () => {
    expect(WILAYAS).toHaveLength(69);
    expect(WILAYAS.map((w) => w.code)).toEqual(Array.from({ length: 69 }, (_, i) => i + 1));
    expect(WILAYAS.find((w) => w.code === 59)?.fr).toBe("Aflou");
    expect(WILAYAS.find((w) => w.code === 69)?.fr).toBe("El Abiodh Sidi Cheikh");
  });

  it("sends the carrier the parent of a 2026 wilaya, and every other name as is", () => {
    expect(carrierWilaya("Aflou")).toBe("Laghouat");
    expect(carrierWilaya("Messaad")).toBe("Djelfa");
    expect(carrierWilaya("Bou Saada")).toBe("M'Sila");
    expect(carrierWilaya("Alger")).toBe("Alger");
  });
});

describe("wilaya delivery availability", () => {
  it("marks Bordj Badji Mokhtar, In Guezzam and Djanet as not served", () => {
    expect(isNoDeliveryWilaya("Bordj Badji Mokhtar")).toBe(true);
    expect(isNoDeliveryWilaya("In Guezzam")).toBe(true);
    expect(isNoDeliveryWilaya("Djanet")).toBe(true);
    expect(isNoDeliveryWilaya("جانت")).toBe(true);
    expect(isNoDeliveryWilaya("Alger")).toBe(false);
    expect(isNoDeliveryWilaya("")).toBe(false);
  });

  it("marks El M'Ghair as home delivery only", () => {
    expect(isHomeOnlyWilaya("El M'Ghair")).toBe(true);
    expect(isHomeOnlyWilaya("المغير")).toBe(true);
    expect(isHomeOnlyWilaya("Oran")).toBe(false);
  });

  it("blocks submission to a wilaya with no delivery", () => {
    const form = { ...EMPTY_CHECKOUT_FORM, wilaya: "Djanet" };
    expect(submissionForm(form)).toBeNull();
  });

  it("forces home delivery for El M'Ghair", () => {
    const form = {
      ...EMPTY_CHECKOUT_FORM,
      wilaya: "El M'Ghair",
      delivery_method: "stopdesk" as const,
      stopdesk_id: "42",
      stopdesk_name: "Office",
    };
    const result = submissionForm(form);
    expect(result?.delivery_method).toBe("home");
    expect(result?.stopdesk_id).toBe("");
  });

  it("passes a served wilaya through unchanged", () => {
    const form = { ...EMPTY_CHECKOUT_FORM, wilaya: "Alger" };
    expect(submissionForm(form)).toBe(form);
  });
});
