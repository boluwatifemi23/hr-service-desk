"use client";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { decide } from "@/lib/actions";
import { Modal } from "@/components/Modal";

export function DecisionButtons({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const act = (d: "approve" | "reject") =>
    start(async () => {
      const r = await decide(id, d, reason);
      if (!r.ok) return setError(r.error ?? "Something went wrong.");
      setOpen(false);
      setReason("");
      setError("");
      router.refresh();
    });

  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={() => { setError(""); setOpen(true); }} disabled={pending} className="min-h-11 rounded-xl border border-line bg-white px-4 font-semibold text-danger transition hover:bg-red-50 disabled:opacity-50">Reject</button>
      <motion.button whileTap={{ scale: 0.96 }} onClick={() => act("approve")} disabled={pending} className="min-h-11 rounded-xl bg-pine-800 px-5 font-semibold text-white transition hover:bg-pine-700 disabled:opacity-50">
        {pending && !open ? "Saving…" : label}
      </motion.button>
      {error && !open && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
      <Modal open={open} onClose={() => setOpen(false)} title={`Reject ${id}?`}>
        <label htmlFor="reason" className="text-sm text-muted">The requester sees this reason, so make it clear what they can do next.</label>
        <textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={4} autoFocus
          placeholder="For example: your leave overlaps the Q1 sales kick-off on 20 January. Please pick dates after the 22nd."
          className="mt-3 w-full rounded-xl border border-line p-3 text-[15px] outline-none focus:border-pine-500 focus:ring-2 focus:ring-pine-100" />
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button onClick={() => setOpen(false)} className="min-h-11 rounded-xl border border-line px-4 font-semibold">Cancel</button>
          <button onClick={() => act("reject")} disabled={pending} className="min-h-11 rounded-xl bg-danger px-4 font-semibold text-white disabled:opacity-60">{pending ? "Rejecting…" : "Reject request"}</button>
        </div>
      </Modal>
    </div>
  );
}
