"use client";

import { useActionState, useState, useTransition } from "react";
import { cancelBooking, respondToBooking, submitReview } from "@/app/host/actions";
import { FormMessage } from "./FormMessage";
import type { ActionState } from "@/lib/types";

export function RespondButtons({ bookingId }: { bookingId: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionState>(undefined);
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button className="btn-primary" disabled={pending}
          onClick={() => start(async () => setResult(await respondToBooking(bookingId, true)))}>Approve</button>
        <button className="btn-secondary" disabled={pending}
          onClick={() => start(async () => setResult(await respondToBooking(bookingId, false)))}>Decline</button>
      </div>
      <FormMessage state={result} />
    </div>
  );
}

export function CancelButton({ bookingId, label = "Cancel booking" }: { bookingId: string; label?: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionState>(undefined);
  return (
    <div className="space-y-2">
      <button
        className="btn-danger"
        disabled={pending}
        onClick={() => {
          if (confirm("Cancel this booking? Cancellations lower your trust score.")) {
            start(async () => setResult(await cancelBooking(bookingId)));
          }
        }}
      >
        {label}
      </button>
      <FormMessage state={result} />
    </div>
  );
}

export function ReviewForm({ bookingId, subjectName }: { bookingId: string; subjectName: string }) {
  const [state, action, pending] = useActionState(submitReview.bind(null, bookingId), undefined);
  const [rating, setRating] = useState(0);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-2 rounded-lg bg-slate-50 p-3">
      <p className="text-sm font-medium">How was {subjectName}?</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)} className={`text-2xl ${n <= rating ? "text-amber-500" : "text-slate-300"}`}>★</button>
        ))}
      </div>
      <input type="hidden" name="rating" value={rating} />
      <textarea name="comment" rows={2} className="input" maxLength={1000} placeholder="Optional comment" />
      <FormMessage state={state} />
      <button className="btn-primary" disabled={pending || rating === 0}>{pending ? "Posting…" : "Post review"}</button>
    </form>
  );
}
