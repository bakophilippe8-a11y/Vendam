import Link from "next/link";

type Props = {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  href?: string;
  alerte?: boolean;
};

export default function StatCard({ label, value, icon, href, alerte }: Props) {
  const content = (
    <>
      <div className={alerte ? "text-amber-600" : "text-orange-600"}>{icon}</div>
      <div className="text-3xl font-black text-[#1A1730] mt-3">{value}</div>
      <div className="text-sm font-semibold text-gray-600 mt-1">{label}</div>
    </>
  );
  const className = `card p-5 rounded-2xl border shadow-sm transition hover:shadow-md ${
    alerte ? "border-amber-300 bg-amber-50" : "border-gray-200 bg-white"
  }`;
  return href ? (
    <Link href={href} className={className}>{content}</Link>
  ) : (
    <div className={className}>{content}</div>
  );
}
