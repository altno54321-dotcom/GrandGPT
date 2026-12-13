import { NextRequest } from "next/server";
import { ImageResponse } from "next/og";

export async function GET(req: NextRequest) {
  const raw = Number(req.nextUrl.searchParams.get("size") || "512");
  const size = raw === 192 || raw === 180 ? raw : 512;
  const scale = size / 512;
  const px = (n: number) => `${Math.round(n * scale)}px`;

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
          background:
            "linear-gradient(135deg, #14072B 0%, #3A0A4F 55%, #090514 100%)",
          border:
            size === 180
              ? "none"
              : `${Math.max(4, Math.round(16 * scale))}px solid #00F0FF`,
          borderRadius: size === 180 ? "0px" : px(108),
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: px(285),
            height: px(285),
            borderRadius: "999px",
            background:
              "linear-gradient(180deg, #FFD166 0%, #FF5E7E 50%, #FF2E93 100%)",
            fontSize: px(160),
            fontWeight: 900,
            color: "#FFFFFF",
          }}
        >
          VI
        </div>
        <div
          style={{
            display: "flex",
            marginTop: px(22),
            padding: `${px(8)} ${px(26)}`,
            borderRadius: px(20),
            background: "#090514",
            border: `${Math.max(2, Math.round(4 * scale))}px solid #00F0FF`,
            fontSize: px(54),
            fontWeight: 900,
            letterSpacing: px(2),
          }}
        >
          <span style={{ color: "#FFFFFF" }}>GRAND</span>
          <span style={{ color: "#FF2E93" }}>GPT</span>
        </div>
      </div>
    ),
    { width: size, height: size }
  );
}
