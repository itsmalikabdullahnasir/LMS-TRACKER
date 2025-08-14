import { type NextRequest, NextResponse } from "next/server"
import { getUserFromRequest } from "@/lib/auth"
import { getDatabase } from "@/lib/mongodb"
import type { User } from "@/lib/models"
import { ObjectId } from "mongodb"

export async function GET(request: NextRequest) {
  try {
    const user = getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user's institute ID from database
    const db = await getDatabase()
    const userDoc = await db.collection<User>("users").findOne({ _id: new ObjectId(user.userId) })

    if (!userDoc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Return hardcoded semesters for now (you can make this dynamic later)
    const semesters = [
      { id: "current", name: "Summer-2025", value: "Summer-2025" },
      { id: "spring2025", name: "Spring-2025", value: "Spring-2025" },
      { id: "fall2024", name: "Fall-2024", value: "Fall-2024" },
      { id: "summer2024", name: "Summer-2024", value: "Summer-2024" },
      { id: "spring2024", name: "Spring-2024", value: "Spring-2024" },
      { id: "fall2023", name: "Fall-2023", value: "Fall-2023" },
    ]

    return NextResponse.json({ semesters })
  } catch (error) {
    console.error("Semesters fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
