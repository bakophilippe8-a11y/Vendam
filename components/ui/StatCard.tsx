import Link from "next/link";

type Tone = "orange" | "green" | "blue" | "violet" | "amber";

const TONES: Record<Tone, { icon: string; bg: string }> = {
  orange: { icon: "text-orange-600", bg: "bg-orange-50" },
  green: { icon: "text-green-600", bg: "bg-green-50" },
  blue: { icon: "text-blue-600", bg: "bg-blue-50" },
  violet: { icon: "text-violet-600", bg: "bg-violet-50" },
  amber: { icon: "text-amber-700", bg: "bg-amber-50" },
};

type Props = {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  sub?: string;
  tone?: Tone;
  href?: string;
  alerte?: boolean;
  highlight?: boolean;
};

/** Carte de statistique partagée entre le dashboard vendeur et le back-office. */
export default function StatCard({
  label,
  value,
  icon,
  sub,
  tone = "orange",
  href,
  alerte,
  highlight,
}: Props) {
  const t = TONES[tone];
  const className = [
    "card rounded-2xl border p-5 shadow-sm transition-all",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400",
    alerte || highlight ? "border-amber-300 ring-2 ring-amber-500/10 shadow-md" : "border-gray-200 hover:shadow-lg",
  ].join(" ");

  const content = (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-gray-600">{label}</span>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${t.bg} ${t.icon}`} aria-hidden="true">
          {icon}
        </span>
      </div>
      <div className="stat-value mt-2 tracking-tight">{value}</div>
      {sub && (
        <div className="mt-2 flex items-center gap-1 border-t border-gray-100 pt-2 text-xs font-semibold text-gray-500">
          {sub}
        </div>
      )}
    </>
  );

  return href ? (
    <Link href={href} className={`${className} no-underline`}>{content}</Link>
  ) : (
    <div className={className}>{content}</div>
  );
}
