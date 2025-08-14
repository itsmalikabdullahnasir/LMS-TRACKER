import type { ObjectId } from "mongodb"

export interface User {
  _id?: ObjectId
  enrollmentId: string
  institute: string
  instituteId: string
  passwordEncrypted: string
  lastFetch?: Date
  fetchStatus: "idle" | "fetching" | "success" | "error" | "captcha_required"
  errorMessage?: string
  currentSemester?: string
  createdAt: Date
  updatedAt: Date
}

export interface Assignment {
  _id?: ObjectId
  userId: string
  courseId: string
  courseName: string
  assignmentNo: number
  title: string
  status: "Pending" | "Submitted" | "Overdue" | "Late Submission"
  marks: number | null
  totalMarks: number | null
  submissionDate?: Date
  deadline: Date
  description?: string
  semester?: string
  fetchedAt: Date
}

export interface FetchLog {
  _id?: ObjectId
  userId: string
  status: "success" | "error" | "captcha" | "timeout"
  message: string
  assignmentsFound: number
  timestamp: Date
}

export interface AutoFetchJob {
  _id?: ObjectId
  userId: string
  enabled: boolean
  interval: number // hours
  lastRun?: Date
  nextRun: Date
  createdAt: Date
}

export interface LoginRequest {
  enrollmentId: string
  password: string
  institute: string
  instituteId: string
}
