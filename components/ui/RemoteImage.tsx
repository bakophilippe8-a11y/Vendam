"use client";

import Image from "next/image";

type Props = {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
};

/**
 * Image optimisée pour les photos Supabase Storage.
 * Le parent doit être positionné (relative) car on utilise `fill`.
 * Les data URLs (placeholder temporaire) sont laissées telles quelles.
 */
export default function RemoteImage({ src, alt, className, sizes = "(max-width: 768px) 100vw, 33vw" }: Props) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      className={className}
      unoptimized={src.startsWith("data:")}
    />
  );
}
