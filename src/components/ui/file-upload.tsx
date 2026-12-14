/** File picker that reports the chosen file to the caller. */
import { labels } from "@/lib/messages";

export function FileUpload({
  accept,
  onFile,
}: {
  accept?: string;
  onFile: (file: File) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-[4px] border border-dashed border-input bg-white px-4 py-3 text-[14px] font-semibold text-ink">
      {labels.upload}
      <input
        className="sr-only"
        type="file"
        accept={accept}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
        }}
      />
    </label>
  );
}
