"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, BookOpen, Shield, Zap, Clock, AlertTriangle, Users, Star, TrendingUp } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FetchLoader } from "./fetch-loader"

export function LoginForm() {
  const [enrollmentId, setEnrollmentId] = useState("")
  const [password, setPassword] = useState("")
  const [institute, setInstitute] = useState("")
  const [instituteId, setInstituteId] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const router = useRouter()

  const institutes = [
    { id: "10", name: "Finishing School" },
    { id: "12", name: "Health Sciences Campus (Islamabad)" },
    { id: "6", name: "Health Sciences Campus (Karachi)" },
    { id: "5", name: "IPP (Karachi)" },
    { id: "1", name: "Islamabad E-8 Campus" },
    { id: "9", name: "Islamabad H-11 Campus" },
    { id: "2", name: "Karachi Campus" },
    { id: "3", name: "Lahore Campus" },
    { id: "11", name: "NATIONAL SCHOOL OF HYDROGRAPHY" },
    { id: "4", name: "NCMPR" },
    { id: "8", name: "PN Nursing College" },
    { id: "7", name: "PN School Of Logistics" },
  ]

  const handleInstituteChange = (value: string) => {
    setInstituteId(value)
    const selectedInstitute = institutes.find((inst) => inst.id === value)
    setInstitute(selectedInstitute?.name || "")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")
    setSuccess("")

    if (!instituteId) {
      setError("Please select your institute")
      setIsLoading(false)
      return
    }

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enrollmentId,
          password,
          institute,
          instituteId,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(`Login successful! Found ${data.assignmentsCount} assignments.`)
        setTimeout(() => {
          router.push("/dashboard")
        }, 1500)
      } else {
        if (data.captchaRequired) {
          setError("🔒 Captcha verification required. Please wait a few minutes and try again.")
        } else if (data.error?.includes("credentials")) {
          setError("❌ Invalid enrollment ID or password. Please check your credentials.")
        } else if (data.error?.includes("institute")) {
          setError("🏫 Invalid institute selection. Please verify your institute.")
        } else if (data.error?.includes("timeout")) {
          setError("⏰ Connection timeout. Please check your internet connection and try again.")
        } else if (data.error?.includes("LMS")) {
          setError("🌐 Unable to access LMS system. Please try again later.")
        } else {
          setError(data.error || "Login failed. Please try again.")
        }
      }
    } catch (err) {
      setError("🌐 Network error. Please check your internet connection and try again.")
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return <FetchLoader isVisible={true} onComplete={() => {}} />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur-lg opacity-30 animate-pulse"></div>
              <div className="relative bg-gradient-to-r from-blue-600 to-purple-600 p-4 rounded-2xl shadow-xl">
                <BookOpen className="h-12 w-12 text-white" />
              </div>
            </div>
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
            LMS TRACKER
          </h1>
          <p className="text-xl text-gray-600 mb-4">Smart Assignment Management for Bahria University</p>
          <div className="flex items-center justify-center space-x-6 text-sm text-gray-500">
            <div className="flex items-center space-x-1">
              <Users className="h-4 w-4" />
              <span>Trusted by Students</span>
            </div>
            <div className="flex items-center space-x-1">
              <Shield className="h-4 w-4" />
              <span>100% Secure</span>
            </div>
            <div className="flex items-center space-x-1">
              <Star className="h-4 w-4" />
              <span>Always Updated</span>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 mb-12 max-w-4xl mx-auto">
          <div className="text-center p-6 bg-white/80 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-white/20">
            <div className="bg-gradient-to-r from-yellow-400 to-orange-500 p-3 rounded-full w-fit mx-auto mb-4">
              <Zap className="h-8 w-8 text-white" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Auto-Sync</h3>
            <p className="text-gray-600 text-sm">Automatically syncs your assignments every 30 minutes</p>
          </div>
          <div className="text-center p-6 bg-white/80 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-white/20">
            <div className="bg-gradient-to-r from-green-400 to-emerald-500 p-3 rounded-full w-fit mx-auto mb-4">
              <Clock className="h-8 w-8 text-white" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Smart Alerts</h3>
            <p className="text-gray-600 text-sm">Never miss a deadline with intelligent notifications</p>
          </div>
          <div className="text-center p-6 bg-white/80 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-white/20">
            <div className="bg-gradient-to-r from-blue-400 to-indigo-500 p-3 rounded-full w-fit mx-auto mb-4">
              <TrendingUp className="h-8 w-8 text-white" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Progress Tracking</h3>
            <p className="text-gray-600 text-sm">Track your academic progress and submission status</p>
          </div>
        </div>

        {/* Login Form */}
        <div className="flex justify-center">
          <Card className="w-full max-w-md shadow-2xl border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader className="text-center bg-gradient-to-r from-blue-50/80 to-purple-50/80 rounded-t-lg backdrop-blur-sm">
              <CardTitle className="text-2xl font-bold text-gray-900">Welcome Back</CardTitle>
              <CardDescription className="text-gray-600">
                Sign in with your Bahria University credentials
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Institute Selection */}
                <div className="space-y-2">
                  <Label htmlFor="institute" className="text-sm font-medium text-gray-700">
                    Select Your Campus
                  </Label>
                  <Select value={instituteId} onValueChange={handleInstituteChange}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Choose your campus" />
                    </SelectTrigger>
                    <SelectContent>
                      {institutes.map((inst) => (
                        <SelectItem key={inst.id} value={inst.id}>
                          {inst.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="enrollmentId" className="text-sm font-medium text-gray-700">
                    Enrollment ID
                  </Label>
                  <Input
                    id="enrollmentId"
                    type="text"
                    placeholder="e.g., 01-134567-890"
                    value={enrollmentId}
                    onChange={(e) => setEnrollmentId(e.target.value)}
                    required
                    disabled={isLoading}
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                    Password
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your CMS password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="h-11"
                  />
                </div>

                {/* Campus suggestion */}
                {instituteId === "" && (
                  <div className="text-sm text-blue-700 bg-blue-50/80 backdrop-blur-sm p-3 rounded-lg border border-blue-200/50">
                    💡 <strong>Most students:</strong> Select "Islamabad H-11 Campus"
                  </div>
                )}

                {/* Show selected campus confirmation */}
                {instituteId && (
                  <div className="text-sm text-green-700 bg-green-50/80 backdrop-blur-sm p-3 rounded-lg border border-green-200/50">
                    ✅ <strong>Campus:</strong> {institutes.find((i) => i.id === instituteId)?.name}
                  </div>
                )}

                {error && (
                  <Alert variant="destructive" className="border-red-200 bg-red-50/80 backdrop-blur-sm">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {success && (
                  <Alert className="border-green-200 bg-green-50/80 backdrop-blur-sm text-green-800">
                    <AlertDescription>{success}</AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  className="w-full h-11 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-300"
                  disabled={isLoading || !instituteId}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    "Access My Dashboard"
                  )}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <div className="flex items-center justify-center space-x-2 text-sm text-gray-500 mb-2">
                  <Shield className="h-4 w-4" />
                  <span>Your credentials are encrypted and secure</span>
                </div>
                <p className="text-xs text-gray-400">
                  This application connects directly to Bahria University's official systems
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 text-sm text-gray-500">
          <p>© 2024 LMS Tracker • Made for Bahria University Students</p>
          <p className="mt-1">Not affiliated with Bahria University • Use responsibly</p>
        </div>
      </div>
    </div>
  )
}
