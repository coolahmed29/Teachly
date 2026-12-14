/** Teachly wordmark. The image is the site logo; the mark is the text fallback. */
import Image from "next/image";

export function Logo({ tone = "light" }: { tone?: "light" | "dark" }) {
  const src = tone === "dark" ? "/brand/teachly-logo-footer.png" : "/brand/teachly-logo-updated.png";
  return <Image src={src} alt="Teachly" width={148} height={36} className="h-8 w-auto" priority />;
}

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <span className={light ? "font-display text-[22px] text-cream" : "font-display text-[22px] text-ink"}>
      Teachly<sup className="teachly-tm">TM</sup>
    </span>
  );
}
