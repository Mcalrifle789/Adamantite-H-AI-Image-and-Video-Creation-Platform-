import { configuredProviders } from "@/lib/oauth";

/**
 * Microsoft sign-in.
 *
 * Plain links, not fetch calls: OIDC needs a full top-level navigation to the
 * provider, and an XHR cannot produce one. Rendered on the server so an
 * unconfigured provider never reaches the browser at all - the same
 * degrade-quietly rule the generation and billing integrations follow.
 */
export default function OAuthButtons({
  mode,
}: {
  mode: "login" | "register";
}) {
  const providers = configuredProviders();
  if (providers.length === 0) return null;

  const verb = mode === "register" ? "Sign up" : "Sign in";

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-2.5">
        {providers.map((p) => (
          <a
            key={p.id}
            href={`/api/auth/oauth/${p.id}`}
            className="btn-ghost flex items-center justify-center gap-3 rounded-md px-4 py-2.5 text-sm font-semibold"
          >
            <MicrosoftMark />
            {verb} with {p.label}
          </a>
        ))}
      </div>

      <div
        className="text-chrome-faint font-label my-6 flex items-center gap-3 text-xs tracking-[0.2em] uppercase"
        aria-hidden="true"
      >
        <span className="bg-edge h-px flex-1" />
        or
        <span className="bg-edge h-px flex-1" />
      </div>
    </div>
  );
}

/* Brand marks are inlined so a blocked CDN cannot leave an unlabelled button. */

function MicrosoftMark() {
  return (
    <svg viewBox="0 0 18 18" className="h-4 w-4" aria-hidden="true">
      <path fill="#F25022" d="M0 0h8.55v8.55H0z" />
      <path fill="#7FBA00" d="M9.45 0H18v8.55H9.45z" />
      <path fill="#00A4EF" d="M0 9.45h8.55V18H0z" />
      <path fill="#FFB900" d="M9.45 9.45H18V18H9.45z" />
    </svg>
  );
}
