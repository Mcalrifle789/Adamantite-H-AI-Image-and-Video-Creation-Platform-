import Link from "next/link";

/**
 * The logotype from the mockup: "Adam" and the trailing "H" in crimson with a
 * glow, "antite" in chrome white. Rendered as live text rather than an image so
 * it stays crisp at any size and remains selectable and readable to screen
 * readers, which get the plain string via aria-label.
 */
export default function Logo({
  size = "md",
  href = "/",
  subtitle,
}: {
  size?: "sm" | "md" | "lg" | "xl";
  href?: string | null;
  subtitle?: string;
}) {
  const scale = {
    sm: "text-2xl",
    md: "text-4xl",
    lg: "text-6xl",
    xl: "text-7xl sm:text-8xl",
  }[size];

  // The animated accent rule only earns its keep at the larger sizes.
  const showRule = size === "lg" || size === "xl";

  const mark = (
    <span
      className={`logotype font-display ${scale}`}
      aria-label="Adamantite H"
    >
      <span aria-hidden="true" className="seg-crimson">
        Adam
      </span>
      <span aria-hidden="true" className="seg-chrome">
        antite
      </span>
      <span aria-hidden="true" className="seg-crimson">
        {" "}
        H
      </span>
    </span>
  );

  const block = (
    <span className="inline-flex flex-col items-center">
      {mark}
      {showRule ? (
        <span
          aria-hidden="true"
          className="logo-rule mt-3 w-[78%] rounded-full"
        />
      ) : null}
      {subtitle ? (
        <span className="font-display seg-crimson mt-2 text-lg tracking-[0.4em] uppercase">
          {subtitle}
        </span>
      ) : null}
    </span>
  );

  if (!href) return block;

  return (
    <Link href={href} className="inline-flex rounded-sm">
      {block}
    </Link>
  );
}
