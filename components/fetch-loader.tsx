"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { BookOpen, Shield, Globe, Search, CheckCircle, Lock, Database, Zap } from "lucide-react"

interface FetchLoaderProps {
  isVisible: boolean
  onComplete?: () => void
}

const phases = [
  {
    id: 1,
    title: "Establishing Secure Connection",
    description: "Connecting to university systems with encryption",
    icon: Shield,
    duration: 3000,
    color: "text-blue-500",
    bgColor: "bg-blue-50",
  },
  {
    id: 2,
    title: "Verifying Student Identity",
    description: "Authenticating your credentials securely",
    icon: Lock,
    duration: 4000,
    color: "text-green-500",
    bgColor: "bg-green-50",
  },
  {
    id: 3,
    title: "Accessing Student Portal",
    description: "Navigating to your academic dashboard",
    icon: Globe,
    duration: 3500,
    color: "text-purple-500",
    bgColor: "bg-purple-50",
  },
  {
    id: 4,
    title: "Entering Learning System",
    description: "Connecting to course materials and resources",
    icon: BookOpen,
    duration: 4500,
    color: "text-indigo-500",
    bgColor: "bg-indigo-50",
  },
  {
    id: 5,
    title: "Selecting Current Semester",
    description: "Loading your active semester courses",
    icon: Database,
    duration: 6000,
    color: "text-orange-500",
    bgColor: "bg-orange-50",
  },
  {
    id: 6,
    title: "Scanning Course Content",
    description: "Analyzing all enrolled courses for assignments",
    icon: Search,
    duration: 8000,
    color: "text-teal-500",
    bgColor: "bg-teal-50",
  },
  {
    id: 7,
    title: "Finalizing Dashboard",
    description: "Preparing your personalized assignment overview",
    icon: CheckCircle,
    duration: 2000,
    color: "text-green-600",
    bgColor: "bg-green-50",
  },
]

export function FetchLoader({ isVisible, onComplete }: FetchLoaderProps) {
  const [currentPhase, setCurrentPhase] = useState(0)
  const [progress, setProgress] = useState(0)
  const [phaseProgress, setPhaseProgress] = useState(0)

  useEffect(() => {
    if (!isVisible) {
      setCurrentPhase(0)
      setProgress(0)
      setPhaseProgress(0)
      return
    }

    let phaseIndex = 0
    let totalElapsed = 0

    const runPhase = () => {
      if (phaseIndex >= phases.length) {
        setProgress(100)
        setTimeout(() => onComplete?.(), 500)
        return
      }

      const phase = phases[phaseIndex]
      setCurrentPhase(phaseIndex)
      setPhaseProgress(0)

      const phaseStartTime = Date.now()
      const phaseInterval = setInterval(() => {
        const elapsed = Date.now() - phaseStartTime
        const phaseProgressPercent = Math.min((elapsed / phase.duration) * 100, 100)
        setPhaseProgress(phaseProgressPercent)

        // Update overall progress
        const overallProgress = ((phaseIndex + phaseProgressPercent / 100) / phases.length) * 100
        setProgress(overallProgress)

        if (elapsed >= phase.duration) {
          clearInterval(phaseInterval)
          phaseIndex++
          totalElapsed += phase.duration
          setTimeout(runPhase, 200) // Small delay between phases
        }
      }, 50)
    }

    runPhase()
  }, [isVisible, onComplete])

  if (!isVisible) return null

  const currentPhaseData = phases[currentPhase]
  const Icon = currentPhaseData?.icon || BookOpen

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-purple-900/20 to-indigo-900/20"></div>

      <Card className="w-full max-w-md mx-auto border-0 shadow-2xl bg-white/95 backdrop-blur-sm relative z-10">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="relative mb-6">
              <div className="absolute inset-0 animate-ping">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 rounded-2xl opacity-20">
                  <BookOpen className="h-12 w-12 text-white mx-auto" />
                </div>
              </div>
              <div className="relative bg-gradient-to-r from-blue-600 to-purple-600 p-4 rounded-2xl shadow-xl">
                <BookOpen className="h-12 w-12 text-white mx-auto" />
              </div>
            </div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              LMS TRACKER
            </h2>
            <p className="text-gray-600 mt-2">Syncing your academic data...</p>
          </div>

          <div className="mb-8">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">Overall Progress</span>
              <span className="text-sm text-gray-500">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {currentPhaseData && (
            <div
              className={`${currentPhaseData.bgColor}/80 backdrop-blur-sm rounded-lg p-6 mb-6 border-l-4 border-l-current ${currentPhaseData.color}`}
            >
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <Icon className={`h-8 w-8 ${currentPhaseData.color} animate-pulse`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">{currentPhaseData.title}</h3>
                  <p className="text-gray-600 text-sm mb-3">{currentPhaseData.description}</p>
                  <div className="w-full bg-white/50 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all duration-100 ${currentPhaseData.color.replace("text-", "bg-")}`}
                      style={{ width: `${phaseProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-center space-x-2 mb-6">
            {phases.map((phase, index) => (
              <div
                key={phase.id}
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  index < currentPhase
                    ? "bg-green-500"
                    : index === currentPhase
                      ? `${phase.color.replace("text-", "bg-")} animate-pulse`
                      : "bg-gray-300"
                }`}
              />
            ))}
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
              <Zap className="h-4 w-4" />
              <span>Powered by intelligent automation</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
