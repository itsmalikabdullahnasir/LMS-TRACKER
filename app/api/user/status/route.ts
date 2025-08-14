import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { getUserFromRequest } from "@/lib/auth"
import type { User, FetchLog } from "@/lib/models"

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const db = await getDatabase()

    // Get user status
    const userDoc = await db.collection<User>("users").findOne({ _id: user.userId as any })

    if (!userDoc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Get recent fetch logs
    const recentLogs = await db
      .collection<FetchLog>("fetch_logs")
      .find({ userId: user.userId })
      .sort({ timestamp: -1 })
      .limit(5)
      .toArray()

    return NextResponse.json({
      fetchStatus: userDoc.fetchStatus || "idle",
      lastFetch: userDoc.lastFetch,
      errorMessage: userDoc.errorMessage,
      currentSemester: userDoc.currentSemester || "Summer-2025",
      recentLogs,
    })
  } catch (error) {
    console.error("Status fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
