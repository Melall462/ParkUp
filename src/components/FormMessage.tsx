import type { ActionState } from "@/lib/types";

export function FormMessage({ state }: { state: ActionState }) {
  if (state?.error) {
    return <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>;
  }
  if (state?.ok) {
    return <p role="status" className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800">{state.ok}</p>;
  }
  return null;
}
