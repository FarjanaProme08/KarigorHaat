export type CommissionTier = "standard" | "women_subsidized";

export interface PlatformFeeBreakdown {
  rate: number;
  feeAmount: number;
  netPayout: number;
}

const COMMISSION_RATES: Record<CommissionTier, number> = {
  standard: 0.1,
  women_subsidized: 0.05,
};

/**
 * Calculates platform commission fee and net artisan payout for a given subtotal and tier.
 */
export function calculatePlatformFee(
  subtotal: number,
  tier: CommissionTier = "standard",
): PlatformFeeBreakdown {
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    throw new RangeError("Subtotal must be a finite non-negative number");
  }

  const rate = COMMISSION_RATES[tier];
  if (rate === undefined) {
    throw new RangeError(`Unsupported commission tier: ${String(tier)}`);
  }

  const feeAmount = Math.round(subtotal * rate * 100) / 100;
  const netPayout = Math.round((subtotal - feeAmount) * 100) / 100;

  return {
    rate,
    feeAmount,
    netPayout,
  };
}
