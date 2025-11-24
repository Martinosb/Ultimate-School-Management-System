'use client'

import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'

export default function Home() {
  const [, setHoveredCard] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [greeting, setGreeting] = useState('')

  // Set French greeting based on time of day
  const setFrenchGreeting = () => {
    const hour = new Date().getHours()
    if (hour >= 6 && hour < 18) {
      setGreeting('Bonjour') // Good day (6 AM - 6 PM)
    } else if (hour >= 18 && hour < 22) {
      setGreeting('Bonsoir') // Good evening (6 PM - 10 PM)
    } else {
      setGreeting('Bonne nuit') // Good night (10 PM - 6 AM)
    }
  }

  // Prevent hydration issues by mounting after client-side hydration
  useEffect(() => {
    setMounted(true)
    setFrenchGreeting()
  }, [])

  if (!mounted) {
    // Return a simple loading state or static version during SSR
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex flex-col items-center justify-center px-4">
        <div className="text-center mb-12">
          <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-6 font-dancing-script"
              style={{ fontFamily: 'var(--font-dancing-script), Dancing Script, cursive' }}>
            Bonjour
          </h1>
          <p className="text-xl md:text-2xl text-gray-700 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed">
            It's good to see you again.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl w-full">
          {/* Static Administrator Card */}
          <div className="relative group">
            <Link href="/admin/login">
              <div className="relative bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl cursor-pointer transition-all duration-300 hover:bg-white/30 dark:hover:bg-gray-700/30">
                <div className="relative z-10">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 text-center">Administrator</h3>
                  <p className="text-gray-600 dark:text-gray-300 text-center leading-relaxed">
                    Manage classes, school settings, and view all student reports. Create and configure the system for your institution.
                  </p>
                </div>
              </div>
            </Link>
          </div>

          {/* Static Teacher Card */}
          <div className="relative group">
            <Link href="/teacher/login">
              <div className="relative bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl cursor-pointer transition-all duration-300 hover:bg-white/30 dark:hover:bg-gray-700/30">
                <div className="relative z-10">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-teal-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 text-center">Teacher</h3>
                  <p className="text-gray-600 dark:text-gray-300 text-center leading-relaxed">
                    Enter student academic records, generate reports, and manage individual student data for your class.
                  </p>
                </div>
              </div>
            </Link>
          </div>

          {/* Static Parent Card */}
          <div className="relative group">
            <Link href="/parent/login">
              <div className="relative bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl cursor-pointer transition-all duration-300 hover:bg-white/30 dark:hover:bg-gray-700/30">
                <div className="relative z-10">
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 text-center">Parent/Guardian</h3>
                  <p className="text-gray-600 dark:text-gray-300 text-center leading-relaxed">
                    View and download your child's academic reports. Access performance analytics and progress tracking.
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </div>

        <div className="mt-16 text-center text-gray-500 dark:text-gray-400">
          <p className="text-sm">
            Automated Report Generation System
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 relative overflow-hidden">
      {/* Theme Toggle */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      {/* Animated gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 via-purple-400/20 to-pink-400/20 dark:from-blue-900/20 dark:via-purple-900/20 dark:to-pink-900/20 animate-pulse"></div>
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-blue-500/10 to-purple-500/10 dark:via-blue-800/10 dark:to-purple-800/10 animate-pulse delay-1000"></div>
      
      {/* Floating particles */}
      <div className="absolute inset-0">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-white/30 dark:bg-white/10 rounded-full"
            animate={{
              x: [0, 100, 0],
              y: [0, -100, 0],
              opacity: [0.3, 0.8, 0.3],
            }}
            transition={{
              duration: 8 + i * 0.5,
              repeat: Infinity,
              delay: i * 0.2,
            }}
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4">
        {/* Welcome Message */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-6 font-dancing-script"
              style={{ fontFamily: 'var(--font-dancing-script), Dancing Script, cursive' }}>
            {greeting || 'Bonjour'}
          </h1>
          <p className="text-xl md:text-2xl text-gray-700 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed">
            It's good to see you again.
          </p>
        </motion.div>

        {/* Role Selection Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl w-full">
          {/* Administrator Card */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            whileHover={{ scale: 1.03, y: -8 }}
            onHoverStart={() => setHoveredCard('admin')}
            onHoverEnd={() => setHoveredCard(null)}
            className="relative group"
          >
            <Link href="/admin/login">
              <div className="relative bg-white/30 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/40 dark:border-gray-700/30 shadow-2xl cursor-pointer transition-all duration-200 hover:bg-white/40 dark:hover:bg-gray-700/30">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20 dark:from-blue-700/20 dark:to-purple-700/20 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative z-10">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 text-center">Administrator</h3>
                  <p className="text-gray-600 dark:text-gray-300 text-center leading-relaxed">
                    Manage classes, school settings, and view all student reports. Create and configure the system for your institution.
                  </p>
                </div>
              </div>
            </Link>
          </motion.div>

          {/* Teacher Card */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            whileHover={{ scale: 1.05, y: -10 }}
            onHoverStart={() => setHoveredCard('teacher')}
            onHoverEnd={() => setHoveredCard(null)}
            className="relative group"
          >
            <Link href="/teacher/login">
              <div className="relative bg-white/30 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/40 dark:border-gray-700/30 shadow-2xl cursor-pointer transition-all duration-300 hover:bg-white/40 dark:hover:bg-gray-700/30">
                <div className="absolute inset-0 bg-gradient-to-br from-green-500/20 to-teal-500/20 dark:from-green-700/20 dark:to-teal-700/20 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative z-10">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-teal-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 text-center">Teacher</h3>
                  <p className="text-gray-600 dark:text-gray-300 text-center leading-relaxed">
                    Enter student academic records, generate reports, and manage individual student data for your class.
                  </p>
                </div>
              </div>
            </Link>
          </motion.div>

          {/* Parent Card */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            whileHover={{ scale: 1.05, y: -10 }}
            onHoverStart={() => setHoveredCard('parent')}
            onHoverEnd={() => setHoveredCard(null)}
            className="relative group"
          >
            <Link href="/parent/login">
              <div className="relative bg-white/30 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/40 dark:border-gray-700/30 shadow-2xl cursor-pointer transition-all duration-300 hover:bg-white/40 dark:hover:bg-gray-700/30">
                <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 to-red-500/20 dark:from-orange-700/20 dark:to-red-700/20 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative z-10">
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 text-center">Parent/Guardian</h3>
                  <p className="text-gray-600 dark:text-gray-300 text-center leading-relaxed">
                    View and download your child's academic reports. Access performance analytics and progress tracking.
                  </p>
                </div>
              </div>
            </Link>
          </motion.div>
        </div>

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mt-16 text-center text-gray-500 dark:text-gray-400"
        >
          <p className="text-sm">
            Automated Report Generation System
          </p>
        </motion.div>
      </div>
    </div>
  )
}
