/** USD amount field stored and shown as dollars, validated to cents. */
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { formatUSD, toCents } from "@/lib/money";

export function MoneyInput({
  value,
  onValueChange,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value?: number;
  onValueChange?: (cents: number | null) => void;
}) {
  const [text, setText] = useState(value === undefined ? "" : (value / 100).toFixed(2));
  return (
    <Input
      inputMode="decimal"
      className="tabular text-right"
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        try {
          const cents = toCents(text);
          setText((cents / 100).toFixed(2));
          onValueChange?.(cents);
        } catch {
          onValueChange?.(null);
        }
      }}
      aria-describedby={props["aria-describedby"]}
      {...props}
    />
  );
}

export function moneyLabel(cents: number) {
  return formatUSD(cents);
}
