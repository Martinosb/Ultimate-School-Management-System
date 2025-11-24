'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import ParentAccessHeader from '@/components/ParentAccessHeader'
import ParentLoginForm from '@/components/ParentLoginForm'
import { supabase } from '@/lib/supabase'

interface SchoolSettings {
  school_name: string
}

export default function ParentAccess() {
  const [schoolName, setSchoolName] = useState('Herva-Naths School')
  const [loading, setLoading] = useState(true)
  const [greeting, setGreeting] = useState('')

  useEffect(() => {
    fetchSchoolSettings()
    setFrenchGreeting()
  }, [])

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

  const fetchSchoolSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('school_settings')
        .select('school_name')
        .limit(1)
        .single()

      if (data && data.school_name) {
        setSchoolName(data.school_name)
      }
    } catch (error) {
      console.log('Using default school name')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <ParentAccessHeader schoolName={schoolName} />

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-20 h-20 bg-orange-500 rounded-full blur-xl"></div>
          <div className="absolute top-40 right-20 w-32 h-32 bg-red-500 rounded-full blur-xl"></div>
          <div className="absolute bottom-20 left-1/3 w-28 h-28 bg-pink-500 rounded-full blur-xl"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          {/* Welcome Section */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="text-4xl md:text-6xl font-bold text-gray-800 dark:text-gray-100 mb-6 font-dancing-script"
              style={{ fontFamily: 'var(--font-dancing-script), Dancing Script, cursive' }}
            >
              {greeting} Parents!
            </motion.h1>
          </motion.div>

          {/* Login Form - Centered */}
          <div className="flex justify-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="w-full max-w-md"
            >
              <ParentLoginForm 
                showSecurityBadge={true}
                className="mx-auto"
              />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-t border-white/30 py-8 mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-gray-600 dark:text-gray-300 mb-4">
            © 2025 {schoolName}. All rights reserved.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            This is a secure parent portal. If you experience any issues, please contact the school office.
          </p>
        </div>
      </motion.footer>
    </div>
  )
}
