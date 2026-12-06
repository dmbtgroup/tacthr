import "server-only";
import { db } from "./db";

export type PriceFreq = "YEARLY" | "HALF" | "QUARTER" | "MONTH";
export const PRICE_FREQS: PriceFreq[] = ["YEARLY", "HALF", "QUARTER", "MONTH"];

/** One staff range with its yearly prices per evaluation frequency. */
export type Band = {
  id: string;
  minStaff: number;
  /** null: "or more". */
  maxStaff: number | null;
  toman: Record<PriceFreq, number>;
  usd: Record<PriceFreq, number>;
};

export type Prices = { discount: number; bands: Band[] };

/** The public prices, smallest range first. */
export async function getPrices(): Promise<Prices> {
  const [settings, rows] = await Promise.all([
    db.priceSettings.findUnique({ where: { id: 1 } }),
    db.priceBand.findMany({ orderBy: { minStaff: "asc" } }),
  ]);
  return {
    discount: settings?.discount ?? 0,
    bands: rows.map((r) => ({
      id: r.id,
      minStaff: r.minStaff,
      maxStaff: r.maxStaff,
      toman: { YEARLY: r.tomanYearly, HALF: r.tomanHalf, QUARTER: r.tomanQuarter, MONTH: r.tomanMonth },
      usd: { YEARLY: r.usdYearly, HALF: r.usdHalf, QUARTER: r.usdQuarter, MONTH: r.usdMonth },
    })),
  };
}

/** The staff count a range's price per person is shown at: its top, or twice its start when open-ended. */
export function bandTop(b: { minStaff: number; maxStaff: number | null }) {
  return b.maxStaff ?? Math.max(b.minStaff, (b.minStaff - 1) * 2);
}

/** The lowest and highest yearly price, for the home page and search engines. */
export function priceSpan(p: Prices, currency: "toman" | "usd") {
  const all = p.bands.flatMap((b) => PRICE_FREQS.map((f) => b[currency][f]));
  return all.length ? { low: Math.min(...all), high: Math.max(...all), count: all.length } : null;
}
