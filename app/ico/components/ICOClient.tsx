"use client";

import { useMemo, useState } from "react";
import ContributionForm from "./ContributionForm";

type ICOClientProps = {
  priceUsd: number;
  allocationB21: number;
};

export default function ICOClient({ priceUsd, allocationB21 }: ICOClientProps) {
  const [contributedUsd, setContributedUsd] = useState(0);

  const contributedB21 = useMemo(() => {
    if (!(priceUsd > 0)) return 0;
    return contributedUsd / priceUsd;
  }, [contributedUsd, priceUsd]);

  const progress = useMemo(() => {
    if (!(allocationB21 > 0)) return 0;
    return Math.max(0, Math.min(1, contributedB21 / allocationB21));
  }, [allocationB21, contributedB21]);

  const onContribute = (amountUsd: number) => {
    if (!(amountUsd > 0)) return;
    setContributedUsd((v) => v + amountUsd);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      <div className="glass-panel rounded-sm p-8">
        <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-full px-3 py-1 mb-6">
          <span className="text-xs font-bold text-green-400">ICO Live</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-heading font-bold text-white mb-4">
          ICO Participation
        </h1>
        <p className="text-brand-gray mb-6 text-sm leading-relaxed">
          Participate only if you understand the risks. This page shows a demo contribution flow
          and a live progress indicator.
        </p>

        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Round Price</span>
            <span className="font-bold text-white">${priceUsd.toFixed(3)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Allocation</span>
            <span className="font-bold text-white">{allocationB21.toLocaleString()} B21</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Contributed</span>
            <span className="font-bold text-white">{Math.floor(contributedB21).toLocaleString()} B21</span>
          </div>
          <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
            <div className="h-full bg-green-500" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <div className="text-xs text-gray-500">
            {Math.round(progress * 100)}% filled
          </div>
        </div>
      </div>

      <ContributionForm onContribute={onContribute} price={priceUsd} />
    </div>
  );
}
