import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { hashPassword, generateToken } from "@/lib/auth"
import { autoFetchService } from "@/lib/auto-fetch"
import type { User } from "@/lib/models"

export async function POST(request: NextRequest) {
  try {
    const { enrollmentId, password, institute, instituteId } = await request.json()

    console.log("Login attempt:", { enrollmentId, institute, instituteId })

    if (!enrollmentId || !password || !instituteId) {
      console.log("Missing credentials:", {
        enrollmentId: !!enrollmentId,
        password: !!password,
        instituteId: !!instituteId,
      })
      return NextResponse.json(
        {
          error: "Missing credentials or institute selection",
        },
        { status: 400 },
      )
    }

    const db = await getDatabase()
    const usersCollection = db.collection<User>("users")

    console.log("Checking for existing user...")

    // Check if user exists
    let user = await usersCollection.findOne({
      enrollmentId,
      instituteId,
    })

    console.log("Existing user found:", !!user)

    if (!user) {
      console.log("Creating new user...")
      // Create new user
      const hashedPassword = await hashPassword(password)

      const newUser = {
        enrollmentId,
        institute,
        instituteId,
        passwordEncrypted: hashedPassword,
        fetchStatus: "idle" as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      console.log("Inserting user:", { enrollmentId, institute, instituteId })

      const result = await usersCollection.insertOne(newUser)

      console.log("User created with ID:", result.insertedId)

      user = {
        _id: result.insertedId,
        ...newUser,
      }
    } else {
      console.log("Using existing user:", user._id)
    }

    // Verify user object has required fields
    if (!user._id) {
      console.error("User object missing _id:", user)
      return NextResponse.json({ error: "User creation failed" }, { status: 500 })
    }

    console.log("Starting manual fetch for user:", user._id.toString())

    // Start manual fetch with institute ID
    const fetchResult = await autoFetchService.manualFetch(user._id.toString(), password, instituteId)

    console.log("Fetch result:", { success: fetchResult.success, message: fetchResult.message })

    if (fetchResult.success) {
      // Generate JWT token
      const token = generateToken(user._id.toString())

      const response = NextResponse.json({
        success: true,
        user: {
          id: user._id,
          enrollmentId: user.enrollmentId,
          institute: user.institute,
          fetchStatus: "success",
        },
        message:
          fetchResult.assignmentsCount === 0
            ? "Login successful! No assignments uploaded yet by your instructors."
            : `Login successful! Found ${fetchResult.assignmentsCount} assignments across your courses.`,
        assignmentsCount: fetchResult.assignmentsCount || 0,
      })

      // Set HTTP-only cookie
      response.cookies.set("auth-token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 30 * 24 * 60 * 60, // 30 days
      })

      console.log("Login successful")
      return response
    } else {
      console.log("Fetch failed:", fetchResult.message)
      return NextResponse.json(
        {
          error: fetchResult.message,
          captchaRequired: fetchResult.message.includes("Captcha"),
        },
        { status: 401 },
      )
    }
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json(
      {
        error: "Internal server error: " + (error instanceof Error ? error.message : "Unknown error"),
      },
      { status: 500 },
    )
  }
}
