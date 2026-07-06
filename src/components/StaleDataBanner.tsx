interface StaleDataBannerProps {
  visible: boolean;
}

export function StaleDataBanner({ visible }: StaleDataBannerProps) {
  if (!visible) return null;

  return (
    <div className="mb-6 flex items-center gap-3 border border-ember/40 bg-ember/10 px-4 py-3">
      <span className="h-2 w-2 shrink-0 rounded-full bg-ember" />
      <p className="font-mono text-xs text-bone">
        RPC offline — showing the last snapshot received. Numbers below may not
        reflect the current chain state.
      </p>
    </div>
  );
}
