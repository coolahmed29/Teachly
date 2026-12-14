/** Button variants for marketing, auth, and portal surfaces. */
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/cn";

const variants = {
  primary: "btn-primary",
  ink: "btn-ink",
  line: "btn-line",
  "brand-green": "bg-brand text-white hover:opacity-90",
  "mint-cta": "bg-mint text-ink border-2 border-ink",
  "teacher-purple": "bg-teacher text-white",
} as const;

export function Button({
  variant = "primary",
  radius,
  className,
  asChild,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  radius?: "auth" | "portal" | "pill";
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      type={asChild ? undefined : type}
      className={cn(
        "btn px-4 text-[15px] disabled:opacity-50",
        variants[variant],
        radius === "auth" && "btn-auth",
        className,
      )}
      {...props}
    />
  );
}
