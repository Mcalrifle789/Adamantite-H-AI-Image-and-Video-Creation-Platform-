import Image from "next/image";

/**
 * The "Adamantite H" wordmark, taken from the approved reference art: a serif
 * logotype rendered as a glowing red-and-white wireframe mesh with the HUD
 * underline and "Agent" tag.
 *
 * The effect - a plexus/constellation glow inside the glyphs - cannot be
 * reproduced faithfully as CSS text, so the rendered art is used directly. It
 * sits on a near-black field in the source; `mix-blend-mode: screen` drops that
 * field out against the site's dark ground so only the glow composites, with no
 * visible rectangle and no need for a cut-out alpha.
 *
 *   full  -> Adamantite H + Agent + HUD bracket (landing hero)
 *   title -> Adamantite H only (auth pages, compact brand moments)
 */
export default function Wordmark({
  variant = "full",
  priority = false,
  className = "",
}: {
  variant?: "full" | "title";
  priority?: boolean;
  className?: string;
}) {
  const asset =
    variant === "full"
      ? { src: "/brand/wordmark-full.png", w: 1600, h: 469 }
      : { src: "/brand/wordmark.png", w: 1200, h: 202 };

  return (
    <Image
      src={asset.src}
      alt="Adamantite H"
      width={asset.w}
      height={asset.h}
      priority={priority}
      unoptimized
      sizes="(max-width: 768px) 92vw, 720px"
      className={`h-auto w-full select-none ${className}`}
      style={{ mixBlendMode: "screen" }}
    />
  );
}
