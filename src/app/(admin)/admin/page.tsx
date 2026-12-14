/** Admin home: palette switch and a small reference table. */
"use client";

import { type LegacyColumnDef } from "@tanstack/react-table/legacy";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { usePalette } from "@/components/layout/portal-layout";
import { labels } from "@/lib/messages";

const palettes = [
  ["classic", "Teachly Classic"],
  ["navy", "Navy Blue"],
  ["bright", "Bright White"],
  ["royal", "Royal Blue"],
  ["emerald", "Emerald Green"],
  ["grey", "Neutral Grey"],
  ["amber", "Warm Amber"],
  ["burgundy", "Burgundy"],
  ["teal", "Teal"],
  ["purple", "Purple"],
  ["graphite", "Graphite Contrast"],
] as const;

const rows = [{ name: "Settings", status: labels.active }];
const columns: LegacyColumnDef<(typeof rows)[number]>[] = [
  { accessorKey: "name", header: labels.settings },
  { accessorKey: "status", header: labels.active, cell: ({ getValue }) => <StatusBadge tone="good">{String(getValue())}</StatusBadge> },
];

export default function AdminPage() {
  const setPalette = usePalette();
  return (
    <div>
      <p className="eyebrow">{labels.adminHome}</p>
      <h1 className="dash-title">{labels.welcomeAdmin}</h1>
      <h2 className="dash-h2 mt-6">{labels.palette}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {palettes.map(([id, name]) => (
          <button key={id} type="button" className="btn btn-line btn-auth" onClick={() => setPalette(id)}>
            {name}
          </button>
        ))}
      </div>
      <div className="mt-6 rounded-[var(--radius)] border border-border bg-white p-4">
        <DataTable columns={columns} data={rows} caption={labels.settings} />
      </div>
    </div>
  );
}
