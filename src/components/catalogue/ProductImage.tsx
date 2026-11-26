"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { Media } from "@/lib/catalogue/types";

/** Photos for a product, best first. Dimension diagrams come last so they are never the cover. */
export function productPhotos(media: Pick<Media, "media_url_or_path" | "media_role" | "alt_text">[]) {
  const rank = (m: { media_role: Media["media_role"] }) => (m.media_role === "primary" ? 0 : m.media_role === "dimension_diagram" ? 2 : 1);
  return [...media].sort((a, b) => rank(a) - rank(b));
}

const matClass = "relative overflow-hidden rounded-card bg-bone";

/** Cover photo for cards: fixed 4:3 mat, photo contained so the whole box is visible. */
export function ProductThumb({ media, name, className }: { media: Media[]; name: string; className?: string }) {
  const cover = productPhotos(media)[0];
  if (!cover) return null;
  return (
    <div className={cn(matClass, "aspect-[4/3]", className)}>
      <Image
        src={cover.media_url_or_path}
        alt={cover.alt_text ?? name}
        fill
        sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
        className="object-contain mix-blend-multiply p-2 sm:p-3"
      />
    </div>
  );
}

/** Large photo with a thumbnail row. Falls back to nothing when there is a single photo and no thumbnails to show. */
export function ProductGallery({ media, name, className }: { media: Media[]; name: string; className?: string }) {
  const photos = productPhotos(media);
  const [index, setIndex] = useState(0);
  if (photos.length === 0) return null;
  const current = photos[Math.min(index, photos.length - 1)];

  return (
    <div className={cn("space-y-3", className)}>
      <div className={cn(matClass, "aspect-[3/2] border border-rule sm:aspect-[4/3] lg:aspect-square xl:aspect-[4/3]")}>
        <Image
          key={current.media_url_or_path}
          src={current.media_url_or_path}
          alt={current.alt_text ?? name}
          fill
          sizes="(min-width: 1280px) 58vw, (min-width: 1024px) 50vw, 100vw"
          className="object-contain mix-blend-multiply p-4 sm:p-8"
          fetchPriority={index === 0 ? "high" : "auto"}
        />
      </div>
      {photos.length > 1 ? (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label={`${name} photos`}>
          {photos.map((p, i) => (
            <li key={p.media_url_or_path} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1} of ${photos.length}`}
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "relative block size-16 overflow-hidden rounded-control border bg-bone sm:size-20",
                  i === index ? "border-ink border-2" : "border-rule hover:border-ink",
                )}
              >
                <Image src={p.media_url_or_path} alt="" fill sizes="80px" className="object-contain mix-blend-multiply p-1" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
