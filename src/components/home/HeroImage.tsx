import { getImageProps } from "next/image";
import { cn } from "@/lib/cn";

const alt =
  "Stacked kraft corrugated delivery boxes and mailer boxes with a white box sealed with lime tape, next to paper food bowls, a food tray, a burger box and paper cups in a carrier";

/**
 * Hero photo with art direction: a tall crop on phones, a wide crop from 768px up.
 * Both files are plain product photos with no text, so they work for any language.
 */
export function HeroImage({ className }: { className?: string }) {
  const common = { alt, quality: 80, fetchPriority: "high" as const };

  const {
    props: { srcSet: wide },
  } = getImageProps({
    ...common,
    src: "/images/hero/home-desktop.jpg",
    width: 1024,
    height: 824,
    sizes: "(min-width: 1024px) 58vw, 100vw",
  });

  const {
    props: { srcSet: tall, ...img },
  } = getImageProps({
    ...common,
    src: "/images/hero/home-mobile.jpg",
    width: 824,
    height: 1024,
    sizes: "100vw",
  });

  return (
    <div
      className={cn(
        "overflow-hidden rounded-card border border-rule bg-flute",
        "aspect-[4/5] md:aspect-[5/4]",
        className,
      )}
    >
      <picture>
        <source media="(min-width: 768px)" srcSet={wide} />
        {/* Alt text is passed through `img` above. */}
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img {...img} srcSet={tall} className="settle block h-full w-full object-cover object-center" />
      </picture>
    </div>
  );
}
