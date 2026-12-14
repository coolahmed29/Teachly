/** User image or initials. */
import * as AvatarPrimitive from "@radix-ui/react-avatar";

export function Avatar({ src, name }: { src?: string | null; name: string }) {
  const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return (
    <AvatarPrimitive.Root className="inline-flex size-11 items-center justify-center overflow-hidden rounded-full bg-accent">
      <AvatarPrimitive.Image src={src ?? undefined} alt="" className="size-full object-cover" />
      <AvatarPrimitive.Fallback className="text-[13px] font-bold text-accent-foreground" delayMs={0}>
        {initials}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
