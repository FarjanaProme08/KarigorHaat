import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, Scale } from "lucide-react";

export default function FairFeeSection() {
  return (
    <section
      id="fair-fee-structure"
      className="py-20 px-6 bg-linear-to-b from-slate-50 to-white dark:from-slate-950 dark:to-background border-y border-border"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-800 dark:text-indigo-200 mb-4">
            <Scale className="h-3.5 w-3.5" />
            Transparent Craft Economics
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">
            Women&apos;s Empowerment &amp; Fair Fee Structure
          </h2>
          <p className="text-base md:text-lg text-slate-700 dark:text-slate-300">
            KarigorHaat ensures fair earnings for every artisan while accelerating
            financial independence for verified women-led craft studios and rural cooperatives.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          {/* Standard Tier */}
          <div className="bg-white dark:bg-card rounded-2xl border border-slate-200 dark:border-border p-8 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-100 dark:bg-muted text-slate-800 dark:text-slate-200">
                  Standard Artisan Tier
                </span>
                <span className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">
                  10% Fee
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                Open Marketplace Access
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 mb-6">
                Transparent 10% platform commission per completed order—no hidden listing
                charges or monthly subscriptions.
              </p>
              <ul className="space-y-3 text-sm text-slate-800 dark:text-slate-200">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <span>90% net payout directly on every completed order</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <span>Full portfolio storefront, custom orders &amp; live buyer chat</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <span>SSLCommerz checkout protection &amp; courier tracking integration</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Women Subsidized Tier */}
          <div className="bg-linear-to-br from-indigo-50 via-white to-orange-50 dark:from-indigo-950/40 dark:via-card dark:to-orange-950/30 rounded-2xl border-2 border-indigo-500/40 dark:border-indigo-400/40 p-8 shadow-md flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-orange-600 text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                  Heritage Preservation Grant
                </span>
                <span className="text-2xl font-bold text-orange-700 dark:text-orange-300">
                  5% Fee
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                Verified Women Artisan &amp; Women-Led Collective Tier
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 mb-6">
                Subsidized <strong>5% platform commission</strong> (with{" "}
                <strong>0% introductory fee on first 5–10 orders</strong> under
                our Women&apos;s Empowerment &amp; Heritage Preservation Grant).
              </p>
              <ul className="space-y-3 text-sm text-slate-800 dark:text-slate-200">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
                  <span>95% net payout (100% on initial onboarding grant orders)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
                  <span>Dedicated itemized fee breakdown on Artisan Earnings &amp; Payouts</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
                  <span>Priority inclusion in Women-Led Craft Collective showcases</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Anti-Misuse Trust Note + CTA */}
        <div className="bg-slate-900 text-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-slate-800">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="w-11 h-11 rounded-xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-6 w-6 text-orange-300" />
            </div>
            <div>
              <h4 className="text-base font-semibold text-white mb-1">
                Anti-Misuse &amp; Payout Integrity Verification
              </h4>
              <p className="text-sm text-slate-200 leading-relaxed">
                To ensure subsidies reach genuine women artisans, the registered artisan&apos;s
                verified NID name must match their bKash/Nagad/bank{" "}
                <code className="px-1.5 py-0.5 rounded bg-slate-800 text-orange-200 text-xs">
                  payoutAccountName
                </code>
                , and the tier is activated only after Admin or Cooperative Lead approval.
              </p>
            </div>
          </div>

          <Link
            href="/signup-artisan"
            className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-indigo-500 to-orange-500 hover:from-indigo-600 hover:to-orange-600 text-white font-semibold px-7 py-3.5 text-sm shadow-lg transition shrink-0"
          >
            Apply as an Artisan
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
