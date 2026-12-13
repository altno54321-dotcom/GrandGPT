import { ImageResponse } from "next/og";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #14072B 0%, #3A0A4F 55%, #090514 100%)",
          border: "8px solid #00F0FF",
          borderRadius: "40px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "110px",
            height: "110px",
            borderRadius: "999px",
            background: "linear-gradient(180deg, #FFD166 0%, #FF2E93 100%)",
            fontSize: "62px",
            fontWeight: 900,
            color: "#FFFFFF",
          }}
        >
          VI
        </div>
        <div
          style={{
            display: "flex",
            marginTop: "10px",
            fontSize: "24px",
            fontWeight: 900,
            letterSpacing: "1px",
          }}
        >
          <span style={{ color: "#FFFFFF" }}>GRAND</span>
          <span style={{ color: "#FF2E93" }}>GPT</span>
        </div>
      </div>
    ),
    { width: 192, height: 192 }
  );
}
