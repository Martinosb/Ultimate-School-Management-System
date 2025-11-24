'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import TeacherLeaderboardView from '@/components/TeacherLeaderboardView'
import { ArrowLeft } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

export default function TeacherLeaderboard() {
  const [teacherEmail, setTeacherEmail] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    // Check authentication and get teacher email
    const isAuthenticated = sessionStorage.getItem('teacherAuthenticated')
    const teacherClassId = sessionStorage.getItem('teacherClassId')
    
    if (!isAuthenticated || !teacherClassId) {
      router.push('/teacher/login')
      return
    }

    // For now, we'll use a mock email. In a real implementation, 
    // you'd store the teacher's email in sessionStorage during login
    // or fetch it from the class_levels table
    const mockTeacherEmail = 'teacher@school.com' // This should come from session
    setTeacherEmail(mockTeacherEmail)
  }, [router])

  if (!teacherEmail) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Back Button */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            <button
              onClick={() => router.back()}
              className="flex items-center space-x-2 px-4 py-2 bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 rounded-xl hover:bg-white/70 dark:hover:bg-gray-600/50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Leaderboard Component */}
      <TeacherLeaderboardView currentTeacherEmail={teacherEmail} />
    </div>
  )
}
