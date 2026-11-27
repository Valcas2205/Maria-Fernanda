"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Check, Copy, Tag } from "lucide-react"

const COUPON_CODE = "BLACK26"

// Vigencia del cupón en hora de Venezuela (UTC-4, sin horario de verano).
// Debe coincidir con el cupón en Directus (`payment_coupons`).
const PROMO_START = Date.parse("2026-11-27T00:00:00-04:00")
const PROMO_END = Date.parse("2026-11-29T23:59:59-04:00")

function isPromoActive(now: number): boolean {
  return now >= PROMO_START && now <= PROMO_END
}

/**
 * Aviso de Black Friday. La fecha se revisa en el navegador (no en el build,
 * porque /tienda se genera estática) y el aviso se oculta solo al terminar la
 * promoción, aunque la clienta tenga la página abierta.
 */
export function BlackFridayBanner() {
  const [active, setActive] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const check = () => setActive(isPromoActive(Date.now()))
    check()
    const id = window.setInterval(check, 60_000)
    return () => window.clearInterval(id)
  }, [])

  if (!active) return null

  function copyCode() {
    navigator.clipboard
      .writeText(COUPON_CODE)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => {})
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative z-10 px-6 pt-6"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 rounded-2xl bg-[#1a1a1a] px-5 py-4 text-center text-white shadow-sm sm:flex-row sm:justify-between sm:text-left">
        <p className="flex items-center gap-2 text-sm md:text-base">
          <Tag size={18} className="flex-shrink-0 text-[#A7895C]" />
          <span>
            <strong className="font-serif text-[#A7895C]">Black Friday:</strong>{" "}
            11&nbsp;% de descuento con el cupón{" "}
            <strong>{COUPON_CODE}</strong> hasta el domingo.
          </span>
        </p>
        <button
          type="button"
          onClick={copyCode}
          className="flex flex-shrink-0 items-center gap-2 rounded-full bg-[#A7895C] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 active:scale-95"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "¡Copiado!" : `Copiar ${COUPON_CODE}`}
        </button>
      </div>
    </motion.section>
  )
}
