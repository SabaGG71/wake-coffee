"use client"

import { useActionState, useState } from "react"
import { useSearchParams } from "next/navigation"
import { EyeIcon, EyeOffIcon, LoaderCircleIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { login, type LoginState } from "@/app/admin/login/actions"
import { btn } from "@/components/admin/ui"

const input =
  "h-11 w-full rounded-lg border border-ink/15 bg-white px-3.5 text-[0.9375rem] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-slate/50 focus:border-teal focus:ring-3 focus:ring-teal/20"

export function LoginForm() {
  const next = useSearchParams().get("next") ?? ""
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {})
  const [show, setShow] = useState(false)
  // Kept in state so a wrong password doesn't clear the username too
  // (React resets a form's uncontrolled fields after each submit).
  const [username, setUsername] = useState("")

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="username" className="mb-1.5 block text-sm font-medium text-ink">
          Username
        </label>
        <input
          id="username"
          name="username"
          autoComplete="username"
          required
          autoFocus
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className={input}
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            className={cn(input, "pr-11")}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate hover:text-ink"
            aria-label={show ? "Hide the password" : "Show the password"}
          >
            {show ? <EyeOffIcon className="size-[1.125rem]" /> : <EyeIcon className="size-[1.125rem]" />}
          </button>
        </div>
      </div>

      {state.error && (
        <p role="alert" className="rounded-lg bg-[#fef3f2] px-3.5 py-2.5 text-sm text-[#b42318]">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className={cn(btn.base, btn.primary, "h-11 w-full text-[0.9375rem]")}>
        {pending && <LoaderCircleIcon className="size-4 animate-spin" aria-hidden />}
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  )
}
