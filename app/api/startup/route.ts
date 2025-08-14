import { NextResponse } from "next/server"
import { autoFetchService } from "@/lib/auto-fetch"

export async function GET() {
  try {
    // Start the auto-fetch service
    await autoFetchService.startAutoFetch()

    return NextResponse.json({
      success: true,
      message: "Auto-fetch service started successfully",
    })
  } catch (error) {
    console.error("Failed to start auto-fetch service:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to start auto-fetch service",
      },
      { status: 500 },
    )
  }
}
