import { getDatabase } from "./mongodb"
import { BahriaLMSScraper } from "./scraper"
import type { User, Assignment, FetchLog } from "./models"
import { ObjectId } from "mongodb"

export class AutoFetchService {
  private static instance: AutoFetchService
  private isRunning = false
  private intervalId: NodeJS.Timeout | null = null

  static getInstance(): AutoFetchService {
    if (!AutoFetchService.instance) {
      AutoFetchService.instance = new AutoFetchService()
    }
    return AutoFetchService.instance
  }

  async startAutoFetch() {
    if (this.isRunning) return

    this.isRunning = true
    console.log("Starting auto-fetch service...")

    // Run immediately
    await this.runFetchCycle()

    // Set up interval (every 30 minutes)
    this.intervalId = setInterval(
      async () => {
        await this.runFetchCycle()
      },
      30 * 60 * 1000,
    ) // 30 minutes
  }

  async stopAutoFetch() {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
    this.isRunning = false
    console.log("Auto-fetch service stopped")
  }

  private async runFetchCycle() {
    try {
      console.log("Running auto-fetch cycle...")
      const db = await getDatabase()

      // Get all users who need updates
      const users = await db
        .collection<User>("users")
        .find({
          $or: [
            { lastFetch: { $exists: false } },
            { lastFetch: { $lt: new Date(Date.now() - 2 * 60 * 60 * 1000) } }, // 2 hours ago
          ],
        })
        .toArray()

      console.log(`Found ${users.length} users to update`)

      for (const user of users) {
        try {
          // For auto-fetch, we'll skip users who don't have recent successful logins
          // This is a security measure since we don't store passwords in plain text
          console.log(`Skipping auto-fetch for ${user.enrollmentId} - requires manual refresh`)

          // Update status to indicate manual refresh needed
          await db.collection<User>("users").updateOne(
            { _id: user._id },
            {
              $set: {
                fetchStatus: "idle",
                errorMessage: "Manual refresh required",
                updatedAt: new Date(),
              },
            },
          )

          await new Promise((resolve) => setTimeout(resolve, 1000)) // 1 second delay between users
        } catch (error) {
          console.error(`Error processing user ${user.enrollmentId}:`, error)
        }
      }
    } catch (error) {
      console.error("Auto-fetch cycle error:", error)
    }
  }

  async manualFetch(
    userId: string,
    password: string,
    instituteId?: string,
  ): Promise<{ success: boolean; message: string; assignmentsCount?: number }> {
    return this.semesterFetch(userId, password, instituteId)
  }

  async semesterFetch(
    userId: string,
    password: string,
    instituteId?: string,
    semester?: string,
  ): Promise<{ success: boolean; message: string; assignmentsCount?: number }> {
    const db = await getDatabase()
    const scraper = new BahriaLMSScraper()

    try {
      console.log("Looking up user:", userId)

      // Convert string ID to ObjectId for MongoDB query
      let objectId: ObjectId
      try {
        objectId = new ObjectId(userId)
      } catch (err) {
        console.error("Invalid user ID format:", userId)
        return { success: false, message: "Invalid user ID format" }
      }

      const user = await db.collection<User>("users").findOne({ _id: objectId })

      if (!user) {
        console.error("User not found in database:", userId)
        return { success: false, message: "User not found" }
      }

      console.log("Found user:", { enrollmentId: user.enrollmentId, institute: user.institute })

      // Use provided instituteId or get from user record
      const userInstituteId = instituteId || user.instituteId

      console.log(
        `Starting ${semester ? "semester-specific" : "manual"} fetch for ${user.enrollmentId} at institute ${userInstituteId}${semester ? `, semester: ${semester}` : ""}`,
      )

      // Update status to fetching
      await db
        .collection<User>("users")
        .updateOne({ _id: user._id }, { $set: { fetchStatus: "fetching", updatedAt: new Date() } })

      const result = await scraper.scrapeAssignments(user.enrollmentId, password, userInstituteId, semester)

      console.log("Scraping result:", { success: result.success, assignmentsCount: result.assignments?.length || 0 })

      if (result.success) {
        // If semester is specified, clear only assignments for that semester
        // For now, we'll clear all assignments (you can enhance this later to be semester-specific)
        await db.collection<Assignment>("assignments").deleteMany({ userId })

        if (result.assignments.length > 0) {
          await db.collection<Assignment>("assignments").insertMany(
            result.assignments.map((assignment) => ({
              ...assignment,
              userId,
              fetchedAt: new Date(),
              semester: semester || "current", // Add semester info
            })),
          )
        }

        await db.collection<User>("users").updateOne(
          { _id: user._id },
          {
            $set: {
              fetchStatus: "success",
              lastFetch: new Date(),
              updatedAt: new Date(),
              errorMessage: undefined,
              currentSemester: semester || "current", // Track current semester
            },
          },
        )

        // Log successful fetch
        await db.collection<FetchLog>("fetch_logs").insertOne({
          userId,
          status: "success",
          message: `Successfully fetched ${result.assignments.length} assignments${semester ? ` for ${semester}` : ""}`,
          assignmentsFound: result.assignments.length,
          timestamp: new Date(),
        })

        console.log(`${semester ? "Semester" : "Manual"} fetch completed successfully`)

        return {
          success: true,
          message: `Successfully fetched ${result.assignments.length} assignments${semester ? ` for ${semester}` : ""}`,
          assignmentsCount: result.assignments.length,
        }
      } else {
        console.log("Scraping failed:", result.error)

        await db.collection<User>("users").updateOne(
          { _id: user._id },
          {
            $set: {
              fetchStatus: result.captchaRequired ? "captcha_required" : "error",
              errorMessage: result.error,
              updatedAt: new Date(),
            },
          },
        )

        // Log error
        await db.collection<FetchLog>("fetch_logs").insertOne({
          userId,
          status: result.captchaRequired ? "captcha" : "error",
          message: result.error || "Unknown error",
          assignmentsFound: 0,
          timestamp: new Date(),
        })

        return {
          success: false,
          message: result.error || "Failed to fetch assignments",
        }
      }
    } catch (error) {
      console.error(`${semester ? "Semester" : "Manual"} fetch error:`, error)

      try {
        await db.collection<User>("users").updateOne(
          { _id: new ObjectId(userId) },
          {
            $set: {
              fetchStatus: "error",
              errorMessage: error instanceof Error ? error.message : "Unknown error",
              updatedAt: new Date(),
            },
          },
        )
      } catch (updateError) {
        console.error("Failed to update user status:", updateError)
      }

      return {
        success: false,
        message: error instanceof Error ? error.message : "Unknown error",
      }
    } finally {
      await scraper.close()
    }
  }
}

// Initialize auto-fetch service
export const autoFetchService = AutoFetchService.getInstance()
