import { type NextRequest, NextResponse } from "next/server"
import { getUserFromRequest } from "@/lib/auth"
import { autoFetchService } from "@/lib/auto-fetch"
import { getDatabase } from "@/lib/mongodb"

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { password } = await request.json()
    if (!password) {
      return NextResponse.json({ error: "Password required for refresh" }, { status: 400 })
    }

    // Get user's institute ID from database
    const db = await getDatabase()
    const userDoc = await db.collection("users").findOne({ _id: user.userId as any })

    if (!userDoc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const result = await autoFetchService.manualFetch(user.userId, password, userDoc.instituteId)

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: result.message,
        assignmentsCount: result.assignmentsCount,
      })
    } else {
      return NextResponse.json(
        {
          success: false,
          error: result.message,
        },
        { status: 400 },
      )
    }
  } catch (error) {
    console.error("Refresh error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
