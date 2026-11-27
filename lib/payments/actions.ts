"use server"

import { getApiBaseUrl, getCheckoutDomain } from "./config"
import type {
  CheckoutContext,
  CheckoutCoupon,
  CouponPreview,
  CheckoutSurface,
  ContactPayload,
  PaymentPayload,
} from "./types"

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string | string[] }
    if (typeof data.message === "string") return data.message
    if (Array.isArray(data.message)) return data.message.join("; ")
  } catch {
    // ignore
  }
  return `Error ${res.status}: ${res.statusText}`
}

type IssueCheckoutTokenInput = {
  subscriptionId: string
  timePeriod: string
  surface: CheckoutSurface
  amountUsd?: number
  couponCode?: string
  shippingUsd?: number
}

export type IssuedCheckoutToken = {
  token: string
  expiresAt: string
  amountUsd: number | null
  coupon: CheckoutCoupon | null
}

async function requestCheckoutToken(
  input: IssueCheckoutTokenInput,
): Promise<
  | { ok: true; data: IssuedCheckoutToken }
  | { ok: false; status: number; message: string }
> {
  const apiUrl = getApiBaseUrl()
  const res = await fetch(`${apiUrl}/payments/checkout-token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-waas-internal-secret": process.env.WAAS_INTERNAL_SECRET!
    },
    cache: "no-store",
    body: JSON.stringify({ ...input, domain: getCheckoutDomain() }),
  })
  if (!res.ok) {
    return { ok: false, status: res.status, message: await parseError(res) }
  }
  const data = (await res.json()) as {
    token: string
    expiresAt: string
    amountUsd?: number | null
    coupon?: CheckoutCoupon | null
  }
  return {
    ok: true,
    data: {
      token: data.token,
      expiresAt: data.expiresAt,
      amountUsd: data.amountUsd ?? null,
      coupon: data.coupon ?? null,
    },
  }
}

export async function issueCheckoutTokenAction(
  input: IssueCheckoutTokenInput,
): Promise<IssuedCheckoutToken> {
  const result = await requestCheckoutToken(input)
  if (!result.ok) throw new Error(result.message)
  return result.data
}

/**
 * Igual que issueCheckoutTokenAction, pero devuelve el error como dato en vez
 * de lanzarlo. En producción Next.js oculta el mensaje de los errores lanzados
 * desde un server action, y el carrito necesita mostrar el motivo exacto
 * cuando el backend rechaza un cupón (400 «El cupón ya venció.», etc.).
 */
export async function tryIssueCheckoutTokenAction(
  input: IssueCheckoutTokenInput,
): Promise<
  | ({ ok: true } & IssuedCheckoutToken)
  | { ok: false; status: number; message: string }
> {
  const result = await requestCheckoutToken(input)
  return result.ok ? { ok: true, ...result.data } : result
}

export async function validateCouponAction(input: {
  code: string
  subtotalUsd: number
}): Promise<CouponPreview> {
  const res = await fetch(`${getApiBaseUrl()}/payments/coupons/validate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-waas-internal-secret": process.env.WAAS_INTERNAL_SECRET!,
    },
    cache: "no-store",
    body: JSON.stringify({ ...input, domain: getCheckoutDomain() }),
  })
  if (!res.ok) {
    // Devolvemos el error como dato: un throw llegaría sin mensaje en producción.
    return { valid: false, reason: "error", message: await parseError(res) }
  }
  return (await res.json()) as CouponPreview
}

export async function getCheckoutContextAction(
  token: string,
): Promise<CheckoutContext> {
  const apiUrl = getApiBaseUrl()
  const domain = getCheckoutDomain()
  const url =
    `${apiUrl}/payments/checkout-context` +
    `?token=${encodeURIComponent(token)}` +
    `&domain=${encodeURIComponent(domain)}`
  const res = await fetch(url, {
    cache: "no-store",
    headers: {
      "x-waas-internal-secret": process.env.WAAS_INTERNAL_SECRET!
    }
  })
  if (!res.ok) {
    throw new Error(await parseError(res))
  }
  return (await res.json()) as CheckoutContext
}

export async function upsertCheckoutCustomerAction(
  token: string,
  payload: ContactPayload,
): Promise<{ customerId: string }> {
  const apiUrl = getApiBaseUrl()
  const res = await fetch(`${apiUrl}/payments/customers/upsert`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-waas-internal-secret": process.env.WAAS_INTERNAL_SECRET!
    },
    cache: "no-store",
    body: JSON.stringify({ token, domain: getCheckoutDomain(), ...payload }),
  })
  if (!res.ok) {
    throw new Error(await parseError(res))
  }
  return (await res.json()) as { customerId: string }
}

export async function submitCheckoutPaymentAction(
  token: string,
  payload: PaymentPayload,
): Promise<{ paymentId: string; status: "pending" | "verifying" | "approved" }> {
  const apiUrl = getApiBaseUrl()
  const res = await fetch(`${apiUrl}/payments/submit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-waas-internal-secret": process.env.WAAS_INTERNAL_SECRET!
    },
    cache: "no-store",
    body: JSON.stringify({ token, domain: getCheckoutDomain(), ...payload }),
  })
  if (!res.ok) {
    throw new Error(await parseError(res))
  }
  return (await res.json()) as { paymentId: string; status: "pending" | "approved" }
}
