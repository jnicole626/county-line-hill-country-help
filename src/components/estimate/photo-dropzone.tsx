import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { PHOTO_LIMITS } from "@/lib/booking-schema";
import { cn } from "@/lib/utils";

export function PhotoDropzone({ files, onChange }: { files: File[]; onChange: (f: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  const add = (incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    const images = list.filter((f) => f.type.startsWith("image/"));
    const sized = images.filter((f) => f.size <= PHOTO_LIMITS.maxBytes);
    const room = PHOTO_LIMITS.maxFiles - files.length;
    const accepted = sized.slice(0, Math.max(0, room));
    const issues: string[] = [];
    if (images.length < list.length) issues.push("only photos can be attached");
    if (sized.length < images.length) issues.push("each photo must be under 10 MB");
    if (sized.length > accepted.length) issues.push(`up to ${PHOTO_LIMITS.maxFiles} photos`);
    setProblem(issues.length ? `Some files were skipped: ${issues.join(", ")}.` : null);
    if (accepted.length) onChange([...files, ...accepted]);
  };

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        add(e.dataTransfer.files);
      }}
      className={cn(
        "rounded-card border-2 border-dashed bg-tan/30 p-5 transition-colors",
        dragging ? "border-forest bg-tan/60" : "border-pine/40",
      )}
    >
      <div className="grid grid-cols-[auto_1fr] items-center gap-4 sm:flex sm:gap-5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-forest">
          <svg width="20" height="20" fill="none" className="stroke-gold" strokeWidth="2" aria-hidden>
            <path d="M10 14V4M6 8l4-4 4 4M3 16h14" />
          </svg>
        </span>
        <p className="min-w-0 flex-1 text-sm font-medium text-char/80">
          Attach photos of your yard, equipment, or project for faster confirmation
        </p>
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={files.length >= PHOTO_LIMITS.maxFiles}
          className="col-span-2 shrink-0 rounded-full border border-forest px-4 py-2 text-sm font-semibold text-forest transition-colors hover:bg-surface disabled:opacity-50 sm:col-span-1"
        >
          Browse
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          aria-label="Attach photos"
          onChange={(e) => {
            if (e.target.files) add(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {files.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-3">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="relative">
              {previews[i] && (
                <img src={previews[i]} alt={f.name} className="h-20 w-20 rounded-lg border border-tan object-cover" />
              )}
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                className="absolute -top-2 -right-2 grid h-6 w-6 place-items-center rounded-full bg-char text-cream"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
          <li className="self-center text-xs text-char/60">
            {files.length} of {PHOTO_LIMITS.maxFiles} photos
          </li>
        </ul>
      )}
      {problem && <p className="mt-3 text-xs font-medium text-destructive">{problem}</p>}
    </section>
  );
}
