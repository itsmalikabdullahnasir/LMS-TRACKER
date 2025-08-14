import { type NextRequest, NextResponse } from "next/server"
import { getUserFromRequest } from "@/lib/auth"
import { autoFetchService } from "@/lib/auto-fetch"
import { getDatabase } from "@/lib/mongodb"
import type { User } from "@/lib/models"
import { ObjectId } from "mongodb"

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { password, semester } = await request.json()
    if (!password) {
      return NextResponse.json({ error: "Password required for semester sync" }, { status: 400 })
    }

    if (!semester) {
      return NextResponse.json({ error: "Semester selection required" }, { status: 400 })
    }

    // Get user's institute ID from database
    const db = await getDatabase()
    const userDoc = await db.collection<User>("users").findOne({ _id: new ObjectId(user.userId) })

    if (!userDoc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    console.log(`Starting semester-specific fetch for ${userDoc.enrollmentId}, semester: ${semester}`)

    const result = await autoFetchService.semesterFetch(user.userId, password, userDoc.instituteId, semester)

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: result.message,
        assignmentsCount: result.assignmentsCount,
        semester: semester,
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
    console.error("Semester fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
