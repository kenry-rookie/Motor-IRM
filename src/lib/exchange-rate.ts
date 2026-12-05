"use client";

import { useEffect, useRef, useState } from "react";

import { useGeneralSettings } from "~/app/_components/use-settings";

/**
 * The exchange rate a dollar payment starts with, so the counter doesn't type
 * «36.62» every time. Only a starting value: the person can always change it,
 * and the server stores the rate of each payment.
 *
 * DEC-070: first the «tipo de cambio sugerido del día» of Ajustes → Cobros;
 * when the owners left it empty, the last rate typed at this computer.
 */
const KEY = "motor-irm.tipo-de-cambio";

export function rememberedRate(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function rememberRate(rate: string) {
  if (!/^\d{1,6}(\.\d{1,4})?$/.test(rate.trim()) || Number(rate) <= 0) return;
  try {
    window.localStorage.setItem(KEY, rate.trim());
  } catch {
    /* without storage it just isn't remembered */
  }
}

/** The rate to start a dollar payment with: Ajustes first, then this computer's last one. */
export function useSuggestedRate(): () => string {
  const suggested = useGeneralSettings().data?.suggestedRate ?? "";
  return () => suggested || rememberedRate();
}

/** [rate, setRate]: starts with the suggested rate and remembers what is typed. */
export function useExchangeRate() {
  const suggested = useGeneralSettings().data?.suggestedRate;
  const [rate, setRate] = useState("");
  const typed = useRef(false);
  useEffect(() => {
    // Until the person types, follow the suggestion (it may arrive after the first render).
    const fromSettings = suggested ?? "";
    if (!typed.current) setRate(fromSettings === "" ? rememberedRate() : fromSettings);
  }, [suggested]);
  return [
    rate,
    (v: string) => {
      typed.current = true;
      setRate(v);
      rememberRate(v);
    },
  ] as const;
}
