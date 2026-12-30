import Image from "next/image";

/** Original transparent mark. Adjacent text provides the accessible name. */
export default function BrandMark({ className }: { className: string }) {
  return (
    <Image
      unoptimized
      src="/Boxofficezoneicon.png"
      width={150}
      height={129}
      alt=""
      className={`brand-mark object-contain ${className}`}
    />
  );
}
