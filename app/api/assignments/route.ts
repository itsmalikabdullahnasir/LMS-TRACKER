import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { getUserFromRequest } from "@/lib/auth"
import type { Assignment } from "@/lib/models"

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      console.log("Unauthorized request to assignments API")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    console.log(`Fetching assignments for user: ${user.userId}`)

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const search = searchParams.get("search")
    const course = searchParams.get("course")

    console.log("Query params:", { status, search, course })

    const db = await getDatabase()
    const assignmentsCollection = db.collection<Assignment>("assignments")

    const query: any = { userId: user.userId }

    // Apply status filter
    if (status && status !== "all") {
      const now = new Date()
      const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)

      switch (status) {
        case "upcoming":
          query.deadline = { $gte: now, $lte: threeDaysFromNow }
          query.status = { $ne: "Submitted" }
          break
        case "overdue":
          query.deadline = { $lt: now }
          query.status = { $ne: "Submitted" }
          break
        case "submitted":
          query.status = "Submitted"
          break
      }
    }

    // Apply search filter
    if (search) {
      query.$or = [{ title: { $regex: search, $options: "i" } }, { courseName: { $regex: search, $options: "i" } }]
    }

    // Apply course filter
    if (course && course !== "all") {
      query.courseName = course
    }

    console.log("MongoDB query:", JSON.stringify(query))

    const assignments = await assignmentsCollection.find(query).sort({ deadline: 1 }).toArray()
    console.log(`Found ${assignments.length} assignments`)

    // Get unique courses for filter dropdown
    const courses = await assignmentsCollection.distinct("courseName", { userId: user.userId })
    console.log(`Found ${courses.length} unique courses`)

    return NextResponse.json({ assignments, courses })
  } catch (error) {
    console.error("Assignments fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
