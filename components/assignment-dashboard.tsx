"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  LogOut,
  Search,
  Calendar,
  BookOpen,
  Clock,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Zap,
  TrendingUp,
  Filter,
  GraduationCap,
} from "lucide-react"
import type { Assignment } from "@/lib/models"
import { SemesterLoader } from "./semester-loader"

interface UserStatus {
  fetchStatus: string
  lastFetch?: string
  errorMessage?: string
  currentSemester?: string
  recentLogs: Array<{
    status: string
    message: string
    assignmentsFound: number
    timestamp: string
  }>
}

interface Semester {
  id: string
  name: string
  value: string
}

export function AssignmentDashboard() {
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [filteredAssignments, setFilteredAssignments] = useState<Assignment[]>([])
  const [courses, setCourses] = useState<string[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [selectedSemester, setSelectedSemester] = useState<string>("current")
  const [statusFilter, setStatusFilter] = useState("all")
  const [courseFilter, setCourseFilter] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSemesterChanging, setIsSemesterChanging] = useState(false)
  const [error, setError] = useState("")
  const [userStatus, setUserStatus] = useState<UserStatus | null>(null)
  const [refreshPassword, setRefreshPassword] = useState("")
  const [semesterPassword, setSemesterPassword] = useState("")
  const router = useRouter()

  useEffect(() => {
    fetchSemesters()
    fetchAssignments()
    fetchUserStatus()

    // Set up auto-refresh every 30 seconds for status
    const statusInterval = setInterval(fetchUserStatus, 30000)

    // Set up auto-refresh every 5 minutes for assignments
    const assignmentsInterval = setInterval(fetchAssignments, 5 * 60 * 1000)

    return () => {
      clearInterval(statusInterval)
      clearInterval(assignmentsInterval)
    }
  }, [])

  useEffect(() => {
    filterAssignments()
  }, [assignments, statusFilter, courseFilter, searchQuery])

  // Auto-refresh assignments when semester changing completes
  useEffect(() => {
    if (!isSemesterChanging && assignments.length === 0) {
      console.log("Semester change completed, triggering assignment refresh...")
      const timer = setTimeout(() => {
        fetchAssignments()
        fetchUserStatus()
      }, 1000)

      return () => clearTimeout(timer)
    }
  }, [isSemesterChanging])

  const fetchSemesters = async () => {
    try {
      const response = await fetch("/api/semesters")
      if (response.ok) {
        const data = await response.json()
        setSemesters(data.semesters || [])
      }
    } catch (err) {
      console.error("Failed to fetch semesters:", err)
    }
  }

  const fetchAssignments = async () => {
    try {
      const params = new URLSearchParams()
      if (statusFilter !== "all") params.append("status", statusFilter)
      if (courseFilter !== "all") params.append("course", courseFilter)
      if (searchQuery) params.append("search", searchQuery)

      const response = await fetch(`/api/assignments?${params}`)
      if (response.status === 401) {
        router.push("/")
        return
      }

      const data = await response.json()
      if (response.ok) {
        setAssignments(data.assignments)
        setCourses(data.courses || [])
      } else {
        setError(data.error || "Failed to fetch assignments")
      }
    } catch (err) {
      setError("Network error. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchUserStatus = async () => {
    try {
      const response = await fetch("/api/user/status")
      if (response.ok) {
        const data = await response.json()
        setUserStatus(data)
      }
    } catch (err) {
      console.error("Failed to fetch user status:", err)
    }
  }

  const handleRefresh = async () => {
    if (!refreshPassword) {
      setError("Password required for manual refresh")
      return
    }

    setIsRefreshing(true)
    setError("")

    try {
      const response = await fetch("/api/assignments/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: refreshPassword }),
      })

      const data = await response.json()

      if (response.ok) {
        await fetchAssignments()
        await fetchUserStatus()
        setRefreshPassword("")
      } else {
        setError(data.error || "Refresh failed")
      }
    } catch (err) {
      setError("Network error during refresh")
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleSemesterChange = async () => {
    if (!semesterPassword) {
      setError("Password required for semester change")
      return
    }

    if (!selectedSemester || selectedSemester === "current") {
      setError("Please select a specific semester")
      return
    }

    setIsSemesterChanging(true)
    setError("")

    try {
      const response = await fetch("/api/assignments/semester", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: semesterPassword,
          semester: selectedSemester,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        // Clear current assignments immediately
        setAssignments([])
        setFilteredAssignments([])
        setCourses([])

        // Wait a moment for the loading screen to complete
        setTimeout(async () => {
          // Force refresh assignments and status
          try {
            console.log("Auto-refreshing assignments after semester change...")

            // Fetch assignments with fresh data
            const assignmentsResponse = await fetch(
              "/api/assignments?" +
                new URLSearchParams({
                  ...(statusFilter !== "all" && { status: statusFilter }),
                  ...(courseFilter !== "all" && { course: courseFilter }),
                  ...(searchQuery && { search: searchQuery }),
                }),
            )

            if (assignmentsResponse.ok) {
              const assignmentsData = await assignmentsResponse.json()
              console.log(`Loaded ${assignmentsData.assignments?.length || 0} assignments`)
              setAssignments(assignmentsData.assignments || [])
              setCourses(assignmentsData.courses || [])
            }

            // Fetch updated user status
            const statusResponse = await fetch("/api/user/status")
            if (statusResponse.ok) {
              const statusData = await statusResponse.json()
              setUserStatus(statusData)
            }

            setSemesterPassword("")
            setError("")
          } catch (refreshError) {
            console.error("Error during auto-refresh:", refreshError)
            setError("Semester changed successfully, but failed to refresh assignments. Please refresh manually.")
          }
        }, 2000) // 2 second delay to let loading screen complete
      } else {
        setError(data.error || "Semester change failed")
      }
    } catch (err) {
      console.error("Semester change error:", err)
      setError("Network error during semester change")
    } finally {
      setIsSemesterChanging(false)
    }
  }

  const filterAssignments = () => {
    let filtered = assignments

    // Apply status filter
    if (statusFilter !== "all") {
      const now = new Date()
      const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)

      filtered = assignments.filter((assignment) => {
        const deadline = new Date(assignment.deadline)

        switch (statusFilter) {
          case "upcoming":
            return deadline >= now && deadline <= threeDaysFromNow && assignment.status !== "Submitted"
          case "overdue":
            return deadline < now && assignment.status !== "Submitted"
          case "submitted":
            return assignment.status === "Submitted"
          default:
            return true
        }
      })
    }

    // Apply course filter
    if (courseFilter !== "all") {
      filtered = filtered.filter((assignment) => assignment.courseName === courseFilter)
    }

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (assignment) =>
          assignment.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          assignment.courseName.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    }

    setFilteredAssignments(filtered)
  }

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" })
      router.push("/")
    } catch (err) {
      console.error("Logout error:", err)
    }
  }

  const getStatusBadge = (assignment: Assignment) => {
    const now = new Date()
    const deadline = new Date(assignment.deadline)
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)

    if (assignment.status === "Submitted") {
      return (
        <Badge variant="default" className="bg-green-500 hover:bg-green-600">
          <CheckCircle className="w-3 h-3 mr-1" />
          Submitted
        </Badge>
      )
    } else if (deadline < now) {
      return (
        <Badge variant="destructive">
          <AlertTriangle className="w-3 h-3 mr-1" />
          Overdue
        </Badge>
      )
    } else if (deadline <= threeDaysFromNow) {
      return (
        <Badge variant="secondary" className="bg-yellow-500 hover:bg-yellow-600 text-white">
          <Clock className="w-3 h-3 mr-1" />
          Due Soon
        </Badge>
      )
    } else {
      return <Badge variant="outline">Pending</Badge>
    }
  }

  const getFetchStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return (
          <Badge className="bg-green-500">
            <CheckCircle className="w-3 h-3 mr-1" />
            Active
          </Badge>
        )
      case "fetching":
        return (
          <Badge className="bg-blue-500">
            <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
            Syncing
          </Badge>
        )
      case "error":
        return (
          <Badge variant="destructive">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Error
          </Badge>
        )
      case "captcha_required":
        return (
          <Badge className="bg-orange-500">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Verification Needed
          </Badge>
        )
      default:
        return <Badge variant="outline">Idle</Badge>
    }
  }

  const getCurrentSemesterDisplay = () => {
    if (userStatus?.currentSemester) {
      const semester = semesters.find((s) => s.value === userStatus.currentSemester)
      return semester?.name || userStatus.currentSemester
    }
    return "Summer-2025" // Default current semester
  }

  const formatDeadline = (deadline: string) => {
    return new Date(deadline).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getStats = () => {
    const now = new Date()
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)

    const upcoming = assignments.filter((a) => {
      const deadline = new Date(a.deadline)
      return deadline >= now && deadline <= threeDaysFromNow && a.status !== "Submitted"
    }).length

    const overdue = assignments.filter((a) => {
      const deadline = new Date(a.deadline)
      return deadline < now && a.status !== "Submitted"
    }).length

    const submitted = assignments.filter((a) => a.status === "Submitted").length

    return { upcoming, overdue, submitted, total: assignments.length }
  }

  const stats = getStats()

  if (isLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
          <div className="absolute top-20 left-10 w-72 h-72 bg-gradient-to-r from-blue-400/10 to-purple-400/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute top-40 right-20 w-96 h-96 bg-gradient-to-r from-purple-400/10 to-pink-400/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute bottom-20 left-1/3 w-80 h-80 bg-gradient-to-r from-indigo-400/10 to-blue-400/10 rounded-full blur-3xl animate-pulse delay-2000"></div>
        </div>

        <div className="relative z-10 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-400/10 to-purple-400/10 rounded-2xl blur-lg opacity-30 animate-pulse"></div>
              <div className="relative bg-gradient-to-r from-blue-600 to-purple-600 p-4 rounded-2xl shadow-xl mb-4">
                <BookOpen className="h-12 w-12 text-white animate-pulse" />
              </div>
            </div>
            <p className="text-gray-600 text-lg">Loading your assignments...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-100">
      {/* Loading overlay for semester changes */}
      <SemesterLoader
        isVisible={isSemesterChanging}
        onComplete={() => setIsSemesterChanging(false)}
        selectedSemester={semesters.find((s) => s.value === selectedSemester)?.name}
      />

      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg mr-3">
                <BookOpen className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  LMS TRACKER
                </h1>
                <div className="flex items-center space-x-2">
                  {userStatus && getFetchStatusBadge(userStatus.fetchStatus)}
                  {userStatus?.lastFetch && (
                    <span className="text-xs text-gray-500">
                      Last sync: {new Date(userStatus.lastFetch).toLocaleTimeString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" disabled={isRefreshing}>
                    <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
                    Sync Now
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Manual Sync</DialogTitle>
                    <DialogDescription>
                      Enter your password to manually sync the latest assignments from LMS.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      type="password"
                      placeholder="Enter your CMS password"
                      value={refreshPassword}
                      onChange={(e) => setRefreshPassword(e.target.value)}
                    />
                    <Button onClick={handleRefresh} disabled={isRefreshing} className="w-full">
                      {isRefreshing ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Syncing...
                        </>
                      ) : (
                        "Sync Assignments"
                      )}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Button variant="outline" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Semester Indicator */}
        <Card className="mb-6 border-l-4 border-l-purple-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <GraduationCap className="h-5 w-5 text-purple-500" />
                <div>
                  <p className="font-medium text-gray-900">Current Semester</p>
                  <p className="text-sm text-gray-600">
                    📚 Showing assignments for <strong>{getCurrentSemesterDisplay()}</strong>
                  </p>
                </div>
              </div>
              <Badge className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white">
                {getCurrentSemesterDisplay()}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {userStatus && (
          <Card className="mb-6 border-l-4 border-l-blue-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Zap className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="font-medium text-gray-900">Auto-Sync Status</p>
                    <p className="text-sm text-gray-600">
                      {userStatus.fetchStatus === "success" && "✅ Automatically syncing assignments every 30 minutes"}
                      {userStatus.fetchStatus === "fetching" && "🔄 Currently syncing assignments..."}
                      {userStatus.fetchStatus === "error" && `❌ Error: ${userStatus.errorMessage}`}
                      {userStatus.fetchStatus === "captcha_required" && "🔒 Verification required - manual sync needed"}
                    </p>
                  </div>
                </div>
                <TrendingUp className="h-5 w-5 text-green-500" />
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-gradient-to-r from-blue-400 to-blue-600 p-3 rounded-full">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-gradient-to-r from-yellow-400 to-orange-500 p-3 rounded-full">
                  <Clock className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Due Soon</p>
                  <p className="text-2xl font-bold text-yellow-600">{stats.upcoming}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-gradient-to-r from-red-400 to-red-600 p-3 rounded-full">
                  <AlertTriangle className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Overdue</p>
                  <p className="text-2xl font-bold text-red-600">{stats.overdue}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-gradient-to-r from-green-400 to-emerald-500 p-3 rounded-full">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Submitted</p>
                  <p className="text-2xl font-bold text-green-600">{stats.submitted}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6 border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Filter className="w-5 h-5 mr-2" />
              Filter & Search
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search assignments or courses..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Assignments</SelectItem>
                  <SelectItem value="upcoming">Due Soon</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                </SelectContent>
              </Select>

              <Select value={courseFilter} onValueChange={setCourseFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by course" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Courses</SelectItem>
                  {courses.map((course) => (
                    <SelectItem key={course} value={course}>
                      {course}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle>Your Assignments ({filteredAssignments.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredAssignments.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-xl text-gray-500 mb-2">
                  {assignments.length === 0 ? "No assignments found" : "No assignments match your current filters"}
                </p>
                <p className="text-gray-400 mb-6">
                  {assignments.length === 0
                    ? `Your instructors haven't uploaded any assignments for ${getCurrentSemesterDisplay()} yet. Check back later or try syncing.`
                    : "Try adjusting your filters or search terms to see more assignments"}
                </p>
                {assignments.length === 0 && (
                  <div className="space-y-4">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="outline">
                          <RefreshCw className="w-4 h-4 mr-2" />
                          Sync Current Semester
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Manual Sync</DialogTitle>
                          <DialogDescription>
                            Enter your password to check for new assignments in {getCurrentSemesterDisplay()}.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <Input
                            type="password"
                            placeholder="Enter your CMS password"
                            value={refreshPassword}
                            onChange={(e) => setRefreshPassword(e.target.value)}
                          />
                          <Button onClick={handleRefresh} disabled={isRefreshing} className="w-full">
                            {isRefreshing ? (
                              <>
                                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                Checking for assignments...
                              </>
                            ) : (
                              "Check for New Assignments"
                            )}
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>

                    <Dialog>
                      <DialogTrigger asChild>
                        <Button className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600">
                          <GraduationCap className="w-4 h-4 mr-2" />
                          Try Different Semester
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Switch Semester</DialogTitle>
                          <DialogDescription>
                            Maybe your assignments are in a different semester? Select one to check.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <Select value={selectedSemester} onValueChange={setSelectedSemester}>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose semester" />
                            </SelectTrigger>
                            <SelectContent>
                              {semesters.map((semester) => (
                                <SelectItem key={semester.id} value={semester.value}>
                                  {semester.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Input
                            type="password"
                            placeholder="Enter your CMS password"
                            value={semesterPassword}
                            onChange={(e) => setSemesterPassword(e.target.value)}
                          />
                          <Button onClick={handleSemesterChange} disabled={isSemesterChanging} className="w-full">
                            {isSemesterChanging ? (
                              <>
                                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                Switching Semester...
                              </>
                            ) : (
                              "Check This Semester"
                            )}
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Course</TableHead>
                      <TableHead>Assignment</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Marks</TableHead>
                      <TableHead>Deadline</TableHead>
                      <TableHead>Days Left</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAssignments.map((assignment, index) => {
                      const deadline = new Date(assignment.deadline)
                      const now = new Date()
                      const daysLeft = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

                      return (
                        <TableRow
                          key={index}
                          className={deadline < now && assignment.status !== "Submitted" ? "bg-red-50/50" : ""}
                        >
                          <TableCell className="font-medium">
                            <div>
                              <p className="font-semibold">{assignment.courseName}</p>
                              <p className="text-xs text-gray-500">#{assignment.assignmentNo}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{assignment.title}</p>
                              {assignment.description && (
                                <p className="text-sm text-gray-500 truncate max-w-xs">{assignment.description}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{getStatusBadge(assignment)}</TableCell>
                          <TableCell>
                            {assignment.marks !== null ? (
                              <span className="font-medium">
                                {assignment.marks}
                                {assignment.totalMarks && `/${assignment.totalMarks}`}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">
                            <div>
                              <p>{formatDeadline(assignment.deadline)}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span
                              className={`text-sm font-medium ${
                                daysLeft < 0 ? "text-red-600" : daysLeft <= 3 ? "text-yellow-600" : "text-green-600"
                              }`}
                            >
                              {daysLeft < 0
                                ? `${Math.abs(daysLeft)} days ago`
                                : daysLeft === 0
                                  ? "Today"
                                  : `${daysLeft} days`}
                            </span>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
