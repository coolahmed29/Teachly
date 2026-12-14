/** Auth routes share the split account-type layout. */
import { Suspense } from "react";
import { AuthLayout } from "@/components/layout/auth-layout";

export default function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <AuthLayout>{children}</AuthLayout>
    </Suspense>
  );
}
