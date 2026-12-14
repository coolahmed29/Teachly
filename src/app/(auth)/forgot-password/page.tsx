/** Request a password reset email. */
"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { labels } from "@/lib/messages";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  return (
    <div>
      <h1 className="text-[24px] font-bold text-ink">{labels.resetPassword}</h1>
      {sent ? <p role="status" className="mt-4 text-[15px]">{labels.resetSent}</p> : (
        <form
          className="mt-6 grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            await authClient.requestPasswordReset({
              email: String(data.get("email") ?? ""),
              redirectTo: "/sign-in",
            });
            setSent(true);
          }}
        >
          <label className="grid gap-1 text-[13px] font-semibold text-ink">
            {labels.email}
            <Input type="email" name="email" autoComplete="email" required />
          </label>
          <Button type="submit" radius="auth" variant="ink" className="h-[51px] w-full">{labels.sendResetLink}</Button>
        </form>
      )}
    </div>
  );
}
