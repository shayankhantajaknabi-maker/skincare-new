"use client";

import { useState } from "react";

type ProductGalleryProps = {
  images: string[];
  productName: string;
  badge?: string;
};

export default function ProductGallery({
  images,
  productName,
  badge,
}: ProductGalleryProps) {
  const cleanImages = images.filter(
    (img) => typeof img === "string" && img.trim() !== ""
  );

  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex =
    cleanImages.length > 0
      ? Math.min(activeIndex, cleanImages.length - 1)
      : 0;

  const activeImage = cleanImages[safeIndex] || "";

  return (
    <div className="mx-auto w-full max-w-[520px] sm:max-w-[420px] lg:mx-[-78px] lg:max-w-[420px] xl:max-w-[430px]">
      <div
        className="
          relative
          flex
          h-[360px]
          w-full
          items-center
          justify-center
          overflow-hidden
          rounded-[24px]
          border
          border-[#123529]/[0.07]
          bg-white
          px-4
          py-4
          shadow-[0_14px_40px_rgba(18,53,41,0.045)]

          sm:h-[390px]
          sm:px-3
          sm:py-3

          lg:h-[410px]
          xl:h-[420px]
        "
      >
        {badge ? (
          <span
            className="
              absolute
              left-5
              top-5
              z-10
              rounded-full
              bg-[#005746]
              px-3
              py-1.5
              text-[9px]
              font-bold
              uppercase
              tracking-[0.08em]
              text-white
            "
          >
            {badge}
          </span>
        ) : null}

        {activeImage ? (
          <img
            src={activeImage}
            alt={
              cleanImages.length > 1
                ? `${productName} - view ${safeIndex + 1}`
                : productName
            }
            className="
              block
              h-auto
              w-auto
              object-contain
              object-center
              max-h-[390px]
              max-w-[95%]
              sm:max-h-[430px]
              sm:max-w-[95%]
              lg:max-h-[460px]
              lg:max-w-[95%]
              xl:max-h-[480px]
              xl:max-w-[95%]
            "
          />
        ) : (
          <div className="flex h-[210px] w-[170px] flex-col items-center justify-center rounded-2xl bg-[#f4f6f4] text-center text-[#123529]">
            <strong className="text-3xl font-semibold">ON</strong>

            <span className="mt-2 text-[10px] uppercase tracking-[0.18em]">
              ORINOCA
            </span>
          </div>
        )}
      </div>

      {cleanImages.length > 1 ? (
        <div
          className="mt-3 flex flex-wrap items-center gap-2.5"
          role="list"
          aria-label={`${productName} gallery thumbnails`}
        >
          {cleanImages.map((imgUrl, index) => {
            const isSelected = index === safeIndex;

            return (
              <button
                key={`${imgUrl}-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`View ${productName} image ${index + 1}`}
                aria-pressed={isSelected}
                className={`flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-white p-1.5 transition sm:h-[74px] sm:w-[74px] ${
                  isSelected
                    ? "border-[#005746] ring-2 ring-[#005746]/15 shadow-sm"
                    : "border-[#123529]/10 opacity-75 hover:border-[#123529]/30 hover:opacity-100"
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`${productName} thumbnail ${index + 1}`}
                  className="max-h-full max-w-full w-auto h-auto object-contain"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
