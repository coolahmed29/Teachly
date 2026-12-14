/** Plus and minus control with a 44px target. */
import { Minus, Plus } from "lucide-react";

export function NumberStepper({
  value,
  min = 0,
  max = 99,
  onValueChange,
  label,
}: {
  value: number;
  min?: number;
  max?: number;
  onValueChange: (value: number) => void;
  label: string;
}) {
  return (
    <div className="inline-flex items-center gap-2">
      <button type="button" className="btn btn-line btn-auth size-11" aria-label={`${label} decrease`} onClick={() => onValueChange(Math.max(min, value - 1))}>
        <Minus className="size-4" aria-hidden />
      </button>
      <span className="tabular w-8 text-center text-[15px] font-semibold">{value}</span>
      <button type="button" className="btn btn-line btn-auth size-11" aria-label={`${label} increase`} onClick={() => onValueChange(Math.min(max, value + 1))}>
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
