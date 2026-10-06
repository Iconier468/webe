import { connection } from "next/server"

import { isBlobEnabled, sweepExpiredBlobs } from "@/lib/blob-storage"

/**
 * Safety net, run on a schedule by Vercel Cron (see vercel.json): removes any
 * blob left behind when a visitor closed the tab mid-conversion.
 */
export async function GET(request: Request) {
  await connection()

  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 })
  }
  if (!isBlobEnabled()) return Response.json({ removed: 0 })

  try {
    return Response.json({ removed: await sweepExpiredBlobs() })
  } catch (error) {
    console.error("[cron] cleanup failed:", error)
    return Response.json({ error: "Cleanup failed" }, { status: 500 })
  }
}
