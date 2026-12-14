/** Filterable listbox. Options are buttons so the control stays keyboard reachable. */
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { labels } from "@/lib/messages";

export function Combobox({
  options,
  value,
  onValueChange,
  placeholder,
  label,
}: {
  options: { value: string; label: string }[];
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  label: string;
}) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return options.filter((option) => option.label.toLowerCase().includes(needle)).slice(0, 8);
  }, [options, query]);
  return (
    <div>
      <label className="mb-1 block text-[13px] font-semibold text-ink" htmlFor={label}>
        {label}
      </label>
      <Input id={label} value={query} placeholder={placeholder ?? labels.search} onChange={(event) => setQuery(event.target.value)} role="combobox" aria-expanded="true" aria-autocomplete="list" />
      <ul className="mt-1 max-h-48 overflow-auto rounded-[4px] border border-border bg-white" role="listbox">
        {visible.length === 0 ? <li className="px-3 py-2 text-[14px] text-slate-text">{labels.noResults}</li> : null}
        {visible.map((option) => (
          <li key={option.value}>
            <button type="button" role="option" aria-selected={option.value === value} className="min-h-11 w-full px-3 text-left text-[15px] hover:bg-accent" onClick={() => { onValueChange(option.value); setQuery(option.label); }}>
              {option.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
