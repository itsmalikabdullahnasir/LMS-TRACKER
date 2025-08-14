"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { BookOpen, Search, Database, CheckCircle, Clock, GraduationCap, Zap } from "lucide-react"

interface SemesterLoaderProps {
  isVisible: boolean
  onComplete?: () => void
  selectedSemester?: string
}

interface ScrapingUpdate {
  phase: string
  courseName?: string
  assignmentsFound?: number
  totalCourses?: number
  currentCourse?: number
  message: string
}

export function SemesterLoader({ isVisible, onComplete, selectedSemester }: SemesterLoaderProps) {
  const [currentUpdate, setCurrentUpdate] = useState<ScrapingUpdate>({
    phase: "initializing",
    message: "Preparing to switch semester...",
  })
  const [progress, setProgress] = useState(0)
  const [totalAssignments, setTotalAssignments] = useState(0)
  const [scrapedCourses, setScrapedCourses] = useState<string[]>([])

  useEffect(() => {
    if (!isVisible) {
      setCurrentUpdate({ phase: "initializing", message: "Preparing to switch semester..." })
      setProgress(0)
      setTotalAssignments(0)
      setScrapedCourses([])
      return
    }

    // Simulate the real scraping process with realistic timing
    const simulateScrapingProcess = () => {
      const phases = [
        {
          phase: "connecting",
          message: "🔐 Authenticating with university systems...",
          duration: 3000,
          progress: 5,
        },
        {
          phase: "navigating",
          message: "🌐 Navigating to Learning Management System...",
          duration: 4000,
          progress: 15,
        },
        {
          phase: "semester_selection",
          message: `📚 Selecting ${selectedSemester || "target semester"}...`,
          duration: 6000,
          progress: 25,
        },
        {
          phase: "loading_courses",
          message: "📋 Loading course list for semester...",
          duration: 8000,
          progress: 35,
        },
      ]

      // Sample courses that will be "scraped"
      const sampleCourses = [
        "Operating Systems",
        "Operating Systems Lab",
        "Database Management Systems",
        "Database Management Systems Lab",
        "Software Design & Architecture",
        "Software Design & Architecture Lab",
        "Entrepreneurship",
        "Understanding of Quran III",
        "Data Structures & Algorithms",
      ]

      let phaseIndex = 0
      let courseIndex = 0
      let totalFound = 0

      const runPhase = () => {
        if (phaseIndex < phases.length) {
          const phase = phases[phaseIndex]
          setCurrentUpdate({
            phase: phase.phase,
            message: phase.message,
          })
          setProgress(phase.progress)

          setTimeout(() => {
            phaseIndex++
            runPhase()
          }, phase.duration)
        } else {
          // Start course scraping simulation
          scrapeCourses()
        }
      }

      const scrapeCourses = () => {
        if (courseIndex < sampleCourses.length) {
          const course = sampleCourses[courseIndex]
          const assignmentsInCourse = Math.floor(Math.random() * 20) + 1 // 1-20 assignments

          setCurrentUpdate({
            phase: "scraping",
            courseName: course,
            currentCourse: courseIndex + 1,
            totalCourses: sampleCourses.length,
            assignmentsFound: assignmentsInCourse,
            message: `🔍 Scanning ${course} for assignments...`,
          })

          // Update progress based on course completion
          const courseProgress = 35 + ((courseIndex + 1) / sampleCourses.length) * 60
          setProgress(courseProgress)

          setTimeout(
            () => {
              // Show found assignments
              totalFound += assignmentsInCourse
              setTotalAssignments(totalFound)
              setScrapedCourses((prev) => [...prev, course])

              setCurrentUpdate({
                phase: "found",
                courseName: course,
                currentCourse: courseIndex + 1,
                totalCourses: sampleCourses.length,
                assignmentsFound: assignmentsInCourse,
                message: `✅ Found ${assignmentsInCourse} assignments in ${course}`,
              })

              setTimeout(() => {
                courseIndex++
                scrapeCourses()
              }, 1500)
            },
            3000 + Math.random() * 2000,
          ) // 3-5 seconds per course
        } else {
          // Finalization
          setCurrentUpdate({
            phase: "finalizing",
            message: `🎯 Processing ${totalFound} assignments from ${sampleCourses.length} courses...`,
          })
          setProgress(95)

          setTimeout(() => {
            setCurrentUpdate({
              phase: "complete",
              message: `🎉 Successfully loaded ${totalFound} assignments!`,
            })
            setProgress(100)

            setTimeout(() => {
              console.log("Semester loader completing...")
              onComplete?.()
            }, 1500)
          }, 3000)
        }
      }

      runPhase()
    }

    simulateScrapingProcess()
  }, [isVisible, onComplete, selectedSemester])

  if (!isVisible) return null

  const getPhaseIcon = () => {
    switch (currentUpdate.phase) {
      case "connecting":
      case "navigating":
        return <Zap className="h-8 w-8 text-blue-500 animate-pulse" />
      case "semester_selection":
        return <GraduationCap className="h-8 w-8 text-purple-500 animate-pulse" />
      case "loading_courses":
        return <Database className="h-8 w-8 text-indigo-500 animate-pulse" />
      case "scraping":
        return <Search className="h-8 w-8 text-orange-500 animate-spin" />
      case "found":
        return <CheckCircle className="h-8 w-8 text-green-500" />
      case "finalizing":
        return <Clock className="h-8 w-8 text-blue-500 animate-pulse" />
      case "complete":
        return <CheckCircle className="h-8 w-8 text-green-500" />
      default:
        return <BookOpen className="h-8 w-8 text-gray-500 animate-pulse" />
    }
  }

  const getPhaseColor = () => {
    switch (currentUpdate.phase) {
      case "connecting":
      case "navigating":
        return "from-blue-500/10 to-blue-600/10 border-l-blue-500"
      case "semester_selection":
        return "from-purple-500/10 to-purple-600/10 border-l-purple-500"
      case "loading_courses":
        return "from-indigo-500/10 to-indigo-600/10 border-l-indigo-500"
      case "scraping":
        return "from-orange-500/10 to-orange-600/10 border-l-orange-500"
      case "found":
        return "from-green-500/10 to-green-600/10 border-l-green-500"
      case "finalizing":
        return "from-blue-500/10 to-blue-600/10 border-l-blue-500"
      case "complete":
        return "from-green-500/10 to-green-600/10 border-l-green-500"
      default:
        return "from-gray-500/10 to-gray-600/10 border-l-gray-500"
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-indigo-900/20"></div>

      <Card className="w-full max-w-2xl mx-auto border-0 shadow-2xl bg-white/95 backdrop-blur-sm relative z-10">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="relative mb-6">
              <div className="absolute inset-0 animate-ping">
                <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4 rounded-2xl opacity-20">
                  <GraduationCap className="h-12 w-12 text-white mx-auto" />
                </div>
              </div>
              <div className="relative bg-gradient-to-r from-purple-600 to-indigo-600 p-4 rounded-2xl shadow-xl">
                <GraduationCap className="h-12 w-12 text-white mx-auto" />
              </div>
            </div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              SWITCHING SEMESTER
            </h2>
            <p className="text-gray-600 mt-2">Loading assignments for {selectedSemester || "selected semester"}...</p>
          </div>

          <div className="mb-8">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">Progress</span>
              <span className="text-sm text-gray-500">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-3" />
          </div>

          {/* Current Phase */}
          <div className={`bg-gradient-to-r ${getPhaseColor()} backdrop-blur-sm rounded-lg p-6 mb-6 border-l-4`}>
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">{getPhaseIcon()}</div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{currentUpdate.message}</h3>

                {currentUpdate.phase === "scraping" && currentUpdate.courseName && (
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600">
                      Course {currentUpdate.currentCourse} of {currentUpdate.totalCourses}
                    </p>
                    <div className="bg-white/50 rounded-full h-2">
                      <div
                        className="h-2 rounded-full bg-gradient-to-r from-orange-400 to-orange-600 transition-all duration-500"
                        style={{
                          width: `${((currentUpdate.currentCourse || 0) / (currentUpdate.totalCourses || 1)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {currentUpdate.phase === "found" && currentUpdate.assignmentsFound !== undefined && (
                  <div className="flex items-center space-x-2 text-sm text-green-700">
                    <CheckCircle className="h-4 w-4" />
                    <span>+{currentUpdate.assignmentsFound} assignments added</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200/50">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{totalAssignments}</p>
                <p className="text-sm text-blue-700">Assignments Found</p>
              </div>
            </div>
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg border border-purple-200/50">
              <div className="text-center">
                <p className="text-2xl font-bold text-purple-600">{scrapedCourses.length}</p>
                <p className="text-sm text-purple-700">Courses Scanned</p>
              </div>
            </div>
          </div>

          {/* Recently Scanned Courses */}
          {scrapedCourses.length > 0 && (
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Recently Scanned:</h4>
              <div className="flex flex-wrap gap-2">
                {scrapedCourses.slice(-4).map((course, index) => (
                  <div
                    key={index}
                    className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-medium flex items-center space-x-1"
                  >
                    <CheckCircle className="h-3 w-3" />
                    <span>{course}</span>
                  </div>
                ))}
                {scrapedCourses.length > 4 && (
                  <div className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs font-medium">
                    +{scrapedCourses.length - 4} more
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
              <Database className="h-4 w-4" />
              <span>Real-time semester synchronization</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
