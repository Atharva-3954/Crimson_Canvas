import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#1c1c1c",
        }}
      >
        <div
          style={{
            width: 108,
            height: 108,
            backgroundColor: "#e8392f",
            transform: "rotate(45deg)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "6px solid rgba(255, 255, 255, 0.25)",
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}
