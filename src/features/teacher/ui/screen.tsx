/** Shared loading, error, and page heading for teacher screens. */
"use client";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { labels } from "@/lib/messages";

export function Screen({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl gap-4">
      <h1 className="dash-title">{title}</h1>
      {children}
    </div>
  );
}

export function LoadingBlock() {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label={labels.loading}>
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="grid gap-3">
      <Banner tone="danger">{message}</Banner>
      <Button type="button" variant="line" radius="auth" onClick={onRetry}>
        {labels.tryAgain}
      </Button>
    </div>
  );
}
