'use client'

import { motion } from 'framer-motion'
import { Users, BookOpen } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

interface ParentAccessHeaderProps {
  schoolName?: string
  showBackButton?: boolean
  onBackClick?: () => void
}

export default function ParentAccessHeader({ 
  schoolName = "Herva-Naths School",
  showBackButton = false,
  onBackClick 
}: ParentAccessHeaderProps) {
  return (
    <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-6">
          <div className="flex items-center space-x-4">
            {showBackButton && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onBackClick}
                className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 transition-colors"
              >
                <BookOpen className="w-5 h-5" />
                <span>Back</span>
              </motion.button>
            )}
            
            <div className="flex items-center space-x-3">
              <motion.div
                initial={{ rotate: 0 }}
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-full flex items-center justify-center"
              >
                <Users className="w-6 h-6 text-white" />
              </motion.div>
              
              <div>
                <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">{schoolName}</h1>
                <p className="text-sm text-gray-600 dark:text-gray-300">Parent Portal Access</p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <ThemeToggle />
            <div className="hidden md:flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
              <span>Secure Access</span>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
