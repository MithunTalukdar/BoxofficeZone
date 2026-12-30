"use client";

import { useEffect, useRef, useState } from "react";
import { DESIGN_MAX_FILES, MARKETING_ASSET_ACCEPT, MAX_CREATIVE_BYTES } from "@/lib/marketing-assets";

export function DesignReferences({ files, onChange, disabled }: {
  files: File[];
  onChange: (files: File[]) => void;
  disabled: boolean;
}) {
  const [error, setError] = useState("");
  function add(selected: File[]) {
    if (!selected.length) return;
    if (files.length + selected.length > DESIGN_MAX_FILES) {
      setError("Choose up to five reference images.");
      return;
    }
    if (selected.some(file => !MARKETING_ASSET_ACCEPT.split(",").includes(file.type) || !file.size || file.size > MAX_CREATIVE_BYTES)) {
      setError("Choose JPG, PNG, WebP, AVIF or GIF images up to 1 MB each.");
      return;
    }
    setError("");
    onChange([...files, ...selected]);
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3">
      <legend className="text-xs font-bold text-slate-700 dark:text-slate-200">
        Reference images (optional) · {files.length}/{DESIGN_MAX_FILES}
      </legend>
      <div className="flex flex-wrap gap-2">
        {files.map((file, index) => (
          <div className="relative size-20 overflow-hidden rounded-xl border border-slate-400/40" key={index + "-" + file.name}>
            <Preview file={file} />
            <button type="button" aria-label={"Remove image " + (index + 1)}
              onClick={() => { setError(""); onChange(files.filter((_, i) => i !== index)); }}
              className="absolute right-0 top-0 size-8 rounded-bl-xl bg-slate-950/90 text-white">×</button>
          </div>
        ))}
      </div>
      <label className="block rounded-xl border border-dashed border-slate-400/70 p-3 text-xs text-slate-700 dark:text-slate-200">
        Add images · 1 MB each
        <input type="file" multiple accept={MARKETING_ASSET_ACCEPT} disabled={files.length >= DESIGN_MAX_FILES}
          className="mt-2 block w-full min-w-0 file:mr-2 file:rounded-lg file:bg-primary file:px-3 file:py-2 file:text-white"
          onChange={event => { add(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
      </label>
      {error && <p role="alert" className="text-xs text-red-700 dark:text-red-300">{error}</p>}
    </fieldset>
  );
}

function Preview({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} alt={file.name} className="size-full object-cover" />;
}
