import Image from "next/image";

export function ListingPhoto({
  src,
  alt,
  priority = false,
  sizes = "(max-width: 768px) 100vw, 50vw",
}: {
  src?: string | null;
  alt: string;
  priority?: boolean;
  sizes?: string;
}) {
  if (!src) {
    return (
      <div className="grid h-full w-full place-items-center bg-[#e6e0d4] p-6 text-center">
        <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
          Photo not on file. This is a placeholder, not a picture of the home.
        </p>
      </div>
    );
  }

  const local = src.startsWith("/");
  const knownHost = src.startsWith("https://peacehomerental.com/");
  if (!local && !knownHost) {
    return (
      // Owner-supplied https URLs are not passed through the image optimizer.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} className="h-full w-full object-cover" />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className="object-cover"
      unoptimized={!local}
    />
  );
}
