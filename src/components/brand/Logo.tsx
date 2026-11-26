import { cn } from "@/lib/cn";

type Tone = "positive" | "reversed";

// Faces are drawn in a 100 × 100 local square, then mapped onto the isometric faces with affine transforms,
// so the H and P follow the face angles.
const LEFT_FACE = "matrix(0.433 0.25 0 0.5 6.7 25)";
const RIGHT_FACE = "matrix(0.433 -0.25 0 0.5 50 50)";
const TOP_FACE = "matrix(0.433 -0.25 0.433 0.25 6.7 25)";

const H_PATH = "M20 20h20v22h20V20h20v60H60V58H40v22H20z";
const P_PATH = "M22 20h40a16 16 0 0 1 16 16v8a16 16 0 0 1-16 16H42v20H22zM42 36v8h18v-8z";

export function BoxMark({ tone = "positive", className, title }: { tone?: Tone; className?: string; title?: string }) {
  const face = tone === "positive" ? "var(--color-ink)" : "var(--color-bone)";
  const cut = tone === "positive" ? "var(--color-bone)" : "var(--color-ink)";
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <path d="M50 0 93.3 25 93.3 75 50 100 6.7 75 6.7 25z" fill={face} />
      <g transform={TOP_FACE}>
        <rect x="0" y="40" width="100" height="20" fill="var(--color-lime)" />
      </g>
      <g transform={LEFT_FACE}>
        <path d={H_PATH} fill={cut} />
      </g>
      <g transform={RIGHT_FACE}>
        <path d={P_PATH} fill={cut} fillRule="evenodd" />
      </g>
      <path d="M6.7 25 50 50 93.3 25M50 50v50" fill="none" stroke={cut} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

type LogoProps = {
  variant?: "horizontal" | "stacked" | "monogram" | "mark";
  tone?: Tone;
  className?: string;
};

/** Brand lockups from docs/DESIGN.md §5.2. Pair with a link carrying aria-label="Hindustan Packaging home". */
export function Logo({ variant = "horizontal", tone = "positive", className }: LogoProps) {
  const text = tone === "positive" ? "text-ink" : "text-bone";

  if (variant === "mark") return <BoxMark tone={tone} className={cn("h-8 w-8", className)} />;

  if (variant === "monogram") {
    return (
      <span className={cn("inline-flex items-center gap-2", text, className)}>
        <BoxMark tone={tone} className="h-8 w-8" />
        <span className="font-display text-xl leading-none tracking-[-0.03em]" style={{ fontVariationSettings: '"wdth" 90' }}>
          HindPack
        </span>
      </span>
    );
  }

  if (variant === "stacked") {
    return (
      <span className={cn("inline-flex flex-col items-start gap-3", text, className)}>
        <BoxMark tone={tone} className="h-14 w-14" />
        <span className="font-display text-2xl uppercase leading-[0.9] tracking-[-0.02em]" style={{ fontVariationSettings: '"wdth" 125' }}>
          Hindustan
          <br />
          Packaging
        </span>
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5", text, className)}>
      <BoxMark tone={tone} className="h-9 w-9" />
      <span
        className="font-display whitespace-nowrap text-[1.15rem] uppercase leading-none tracking-[-0.02em]"
        style={{ fontVariationSettings: '"wdth" 125' }}
      >
        Hindustan Packaging
      </span>
    </span>
  );
}
