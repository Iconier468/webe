import { ImageResponse } from "next/og"

import { APP_NAME } from "@/lib/constants"

export const alt = `${APP_NAME} – Convert Images to WEBP Online`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const FORMATS = ["JPG", "PNG", "AVIF", "BMP", "TIFF", "GIF"]

export default function OpengraphImage() {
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
          background: "radial-gradient(900px 420px at 50% -40px, #e3defc, #f9f9fc 70%)",
          color: "#1d1d2b",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 34, fontWeight: 600 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "#5b4cf0",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 34,
            }}
          >
            W
          </div>
          {APP_NAME}
        </div>
        <div style={{ display: "flex", marginTop: 40, fontSize: 76, fontWeight: 700, letterSpacing: -2 }}>
          <span>Convert Images to</span>
          <span style={{ color: "#5b4cf0", marginLeft: 20 }}>WEBP</span>
        </div>
        <div style={{ display: "flex", gap: 14, marginTop: 44 }}>
          {FORMATS.map((format) => (
            <div
              key={format}
              style={{
                padding: "10px 22px",
                borderRadius: 999,
                background: "white",
                border: "1px solid #e2e2ec",
                fontSize: 26,
                color: "#5c5c70",
              }}
            >
              {format}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  )
}
