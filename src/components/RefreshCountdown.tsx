interface RefreshCountdownProps {
  seconds: number;
}

export function RefreshCountdown({ seconds }: RefreshCountdownProps) {
  return (
    <p className="font-mono text-[11px] text-dim">
      Next refresh in {seconds}s
    </p>
  );
}
