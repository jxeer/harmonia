// Logo wraps the bundled SVG so it picks up the actual asset. Pass `className`
// to control sizing (the SVG is square — w-* and h-* will lock it to that ratio).
export function HarmoniaMark({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <img
      src="/src/assets/harmonia-logo.svg"
      alt="Harmonia"
      className={className}
      aria-hidden="true"
    />
  );
}
