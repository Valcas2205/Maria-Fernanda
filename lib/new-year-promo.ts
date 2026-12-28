import type { Product } from "./products"

// Descuento de año nuevo: solo productos físicos, sin código.
const PERCENT_OFF = 10

// Termina el domingo 3 de enero de 2027 a medianoche, hora de Venezuela (UTC-4).
const PROMO_END = Date.parse("2027-01-04T00:00:00-04:00")

// Quien ya está en el checkout conserva el precio unos minutos más: pudo haber
// pagado el monto rebajado justo antes de medianoche y falta que confirme.
const CHECKOUT_GRACE_MS = 30 * 60_000

export const NEW_YEAR_PROMO_LABEL = `Año nuevo: ${PERCENT_OFF} % de descuento hasta el 3 de enero`

export function isNewYearPromoActive(now: number, inCheckout: boolean): boolean {
  return now < PROMO_END + (inCheckout ? CHECKOUT_GRACE_MS : 0)
}

export function applyNewYearPromo(product: Product): Product {
  if (product.type !== "physical") return product
  return {
    ...product,
    price: Math.round(product.price * (100 - PERCENT_OFF)) / 100,
    originalPrice: product.price,
  }
}
