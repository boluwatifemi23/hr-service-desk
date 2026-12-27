"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { uploadDoc } from "@/lib/actions";

/** Pick a file from the phone; in the demo only its name is kept. */
export function UploadDoc({ kind }: { kind: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <>
      <input ref={input} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) start(async () => { await uploadDoc(kind, f.name); setDone(true); router.refresh(); });
      }} />
      <button disabled={pending || done} onClick={() => input.current?.click()} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-pine-800 px-3 text-sm font-semibold text-white disabled:opacity-60">
        <Upload size={15} />{pending ? "Uploading…" : done ? "Sent to HR" : "Upload"}
      </button>
    </>
  );
}
