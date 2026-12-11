import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** Text mark until the logo is approved: a wine square with an R. */
export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#5a1e1c",
        color: "#faf7f1",
        fontSize: 22,
        fontWeight: 700,
        borderRadius: 6,
      }}
    >
      R
    </div>,
    size,
  );
}
