import { ImageResponse } from "next/og";

// The Hot Takes flame: red-orange outer flame, amber core, closed "happy" eyes.
const FLAME = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" fill="#0b0b0c"/>
<g transform="translate(9 7) scale(0.82)">
<path d="M50 8 C60 26 82 36 80 62 C79 81 66 92 50 92 C34 92 21 81 20 62 C19 47 28 40 33 27 C37 37 41 41 44 43 C44 31 45 19 50 8 Z" fill="#ff4d3d"/>
<path d="M50 40 C56 50 68 56 67 70 C66 82 59 88 50 88 C41 88 34 82 33 70 C33 60 40 57 43 50 C45 54 47 55 48 56 C48 50 48 46 50 40 Z" fill="#ffa531"/>
<path d="M38 67 Q42 61 46 67 M54 67 Q58 61 62 67" fill="none" stroke="#2a0800" stroke-width="3.4" stroke-linecap="round"/>
</g></svg>`;

export const FLAME_SVG = FLAME;

export function tierIcon(size: number) {
  const src = `data:image/svg+xml;base64,${Buffer.from(FLAME).toString("base64")}`;
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} width={size} height={size} alt="" />,
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
