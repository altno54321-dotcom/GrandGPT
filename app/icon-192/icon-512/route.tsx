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
          border: "18px solid #00F0FF",
          borderRadius: "108px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "290px",
            height: "290px",
            borderRadius: "999px",
            background: "linear-gradient(180deg, #FFD166 0%, #FF5E7E 50%, #FF2E93 100%)",
            fontSize: "165px",
            fontWeight: 900,
            color: "#FFFFFF",
          }}
        >
          VI
        </div>
        <div
          style={{
            display: "flex",
            marginTop: "24px",
            padding: "8px 28px",
            borderRadius: "20px",
            background: "#090514",
            border: "4px solid #00F0FF",
            fontSize: "58px",
            fontWeight: 900,
            letterSpacing: "3px",
          }}
        >
          <span style={{ color: "#FFFFFF" }}>GRAND</span>
          <span style={{ color: "#FF2E93" }}>GPT</span>
        </div>
      </div>
    ),
    { width: 512, height: 512 }
  );
}
