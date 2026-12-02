import { formatTenge } from "@/lib/finance/format";

export function Money({ value, className = "", signed = false }: { value: number; className?: string; signed?: boolean }) {
  // плюс — цветом текста, выделяется только минус (минимализм: один акцент на экране)
  const color = signed && value < 0 ? "text-negative" : "";
  return <span className={`${color} ${className} whitespace-nowrap`}>{formatTenge(value)}</span>;
}
