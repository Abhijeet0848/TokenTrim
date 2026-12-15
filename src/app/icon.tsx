import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#059669",
          color: "#ffffff",
          borderRadius: "6px",
          fontSize: "15px",
          fontWeight: 800,
          fontFamily: "sans-serif",
        }}
      >
        TT
      </div>
    ),
    { ...size }
  );
}
