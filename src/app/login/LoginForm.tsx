"use client";

import { useActionState, useState } from "react";
import { sendMagicLink, signIn, signUp } from "./actions";
import { FormMessage } from "@/components/FormMessage";

type Mode = "signin" | "signup" | "magic";

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<Mode>("signin");
  const [inState, inAction, inPending] = useActionState(signIn, undefined);
  const [upState, upAction, upPending] = useActionState(signUp, undefined);
  const [mlState, mlAction, mlPending] = useActionState(sendMagicLink, undefined);

  const action = mode === "signin" ? inAction : mode === "signup" ? upAction : mlAction;
  const state = mode === "signin" ? inState : mode === "signup" ? upState : mlState;
  const pending = inPending || upPending || mlPending;

  return (
    <div className="card p-6">
      <div className="mb-5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 text-sm font-medium">
        {(
          [
            ["signin", "Sign in"],
            ["signup", "Create account"],
            ["magic", "Email link"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-md py-1.5 ${mode === m ? "bg-white shadow-sm" : "text-slate-600"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        {mode === "signup" && (
          <div>
            <label className="label" htmlFor="display_name">Your name</label>
            <input id="display_name" name="display_name" className="input" required autoComplete="name" />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="input" required autoComplete="email" />
        </div>
        {mode !== "magic" && (
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              className="input"
              required
              minLength={8}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
          </div>
        )}
        <FormMessage state={state} />
        <button className="btn-primary w-full" disabled={pending}>
          {pending ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Email me a link"}
        </button>
      </form>
    </div>
  );
}
