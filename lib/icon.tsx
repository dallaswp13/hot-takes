import { ImageResponse } from "next/og";

export function tierIcon(size: number) {
  const pad = Math.round(size * 0.14);
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, background: "#0b0b0c", display: "flex", padding: pad }}>
        <div style={{ flex: 1, background: "#ff7f7f", borderRadius: size * 0.16, display: "flex", alignItems: "center", justifyContent: "center", color: "#0b0b0c", fontSize: size * 0.5, fontWeight: 900 }}>
          S
        </div>
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=31536000, immutable" } },
  );
}
