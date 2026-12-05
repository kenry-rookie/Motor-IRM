import Link from "next/link";

/**
 * A titled group of big link cards (Administración, Ajustes): one card per
 * screen, with a line that says what is there.
 */
export function OptionGroup({
  title,
  hint,
  options,
}: {
  title: string;
  hint?: string;
  options: readonly { href: string; label: string; hint: string }[];
}) {
  if (options.length === 0) return null;
  return (
    <section className="mb-8">
      <h2 className="font-display text-xl font-semibold text-neutral-50">{title}</h2>
      {hint && <p className="mb-3 text-sm text-neutral-400">{hint}</p>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {options.map((o) => (
          <li key={o.href}>
            <Link
              href={o.href}
              className="block h-full min-h-24 rounded-xl border border-neutral-800 bg-neutral-900 p-5 transition-colors hover:border-neutral-600"
            >
              <p className="font-display text-lg font-semibold text-neutral-50">{o.label} →</p>
              <p className="mt-1 text-sm text-neutral-400">{o.hint}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
