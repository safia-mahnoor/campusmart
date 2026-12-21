"use client";
import Image from "next/image";
import { useState } from "react";
export default function ImageGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [active, setActive] = useState(0);
  return (
    <div>
      <div className="detail-image">
        <Image
          src={images[active] ?? "/images/books.png"}
          alt={title}
          fill
          sizes="(max-width:760px) 90vw,550px"
          priority
        />
      </div>
      {images.length > 1 && (
        <div className="thumbnails">
          {images.map((url, i) => (
            <button
              key={url}
              aria-label={`Show image ${i + 1} of ${title}`}
              aria-pressed={active === i}
              onClick={() => setActive(i)}
            >
              <Image src={url} alt="" width={65} height={65} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
