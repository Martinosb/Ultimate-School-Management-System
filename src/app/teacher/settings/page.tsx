'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, Settings, Save, RotateCcw } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

interface ClassSettings {
  class_score_percentage: number
  exam_score_percentage: number
  total_percentage: number
  default_no_on_roll: number
}

export default function TeacherSettings() {
  const [settings, setSettings] = useState<ClassSettings>({
    class_score_percentage: 40,
    exam_score_percentage: 60,
    total_percentage: 100,
    default_no_on_roll: 0
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error'>('success')
  const [classId, setClassId] = useState('')
  const [className, setClassName] = useState('')
  const router = useRouter()

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('teacherAuthenticated')
    const teacherClassId = sessionStorage.getItem('teacherClassId')
    const teacherClassName = sessionStorage.getItem('teacherClassName')

    if (!isAuthenticated || !teacherClassId) {
      router.push('/teacher/login')
      return
    }

    setClassId(teacherClassId)
    setClassName(teacherClassName || '')
    loadClassSettings(teacherClassId)
  }, [router])

  const loadClassSettings = async (classId: string) => {
    try {
      setLoading(true)
      
      // Get calculation parameters from class_levels table
      const { data: classLevel, error } = await supabase
        .from('class_levels')
        .select('calculation_parameters')
        .eq('id', classId)
        .single()

      if (classLevel && classLevel.calculation_parameters) {
        const params = classLevel.calculation_parameters
        setSettings({
          class_score_percentage: params.class_score_percentage || 40,
          exam_score_percentage: params.exam_score_percentage || 60,
          total_percentage: params.total_percentage || 100,
          default_no_on_roll: params.default_no_on_roll || 0
        })
      }
    } catch (error) {
      console.error('Error loading class settings:', error)
      // Use default values if no settings found
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: keyof ClassSettings, value: number) => {
    setSettings(prev => {
      const newSettings = { ...prev, [field]: value }
      
      // Auto-calculate total percentage for class and exam scores
      if (field === 'class_score_percentage' || field === 'exam_score_percentage') {
        newSettings.total_percentage = newSettings.class_score_percentage + newSettings.exam_score_percentage
      }
      
      return newSettings
    })
  }

  const handleSaveSettings = async () => {
    try {
      setSaving(true)
      
      // Validate percentages
      if (settings.class_score_percentage + settings.exam_score_percentage !== 100) {
        setMessage('Class Score % and Exam Score % must add up to 100%')
        setMessageType('error')
        return
      }

      if (settings.class_score_percentage < 0 || settings.exam_score_percentage < 0) {
        setMessage('Percentages cannot be negative')
        setMessageType('error')
        return
      }

      // Update calculation_parameters in class_levels table
      const { error } = await supabase
        .from('class_levels')
        .update({
          calculation_parameters: {
            total_percentage: settings.total_percentage,
            class_score_percentage: settings.class_score_percentage,
            exam_score_percentage: settings.exam_score_percentage,
            default_no_on_roll: settings.default_no_on_roll
          },
          updated_at: new Date().toISOString()
        })
        .eq('id', classId)

      if (error) throw error

      setMessage('Class settings saved successfully!')
      setMessageType('success')
      
      // Clear message after 3 seconds
      setTimeout(() => setMessage(''), 3000)
      
    } catch (error) {
      console.error('Error saving settings:', error)
      setMessage('Failed to save settings. Please try again.')
      setMessageType('error')
    } finally {
      setSaving(false)
    }
  }

  const handleResetToDefaults = () => {
    setSettings({
      class_score_percentage: 40,
      exam_score_percentage: 60,
      total_percentage: 100,
      default_no_on_roll: 0
    })
    setMessage('Settings reset to defaults')
    setMessageType('success')
    setTimeout(() => setMessage(''), 3000)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 dark:border-purple-400 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center">
              <Link href="/teacher/dashboard">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>Back to Dashboard</span>
                </motion.button>
              </Link>
              <div className="ml-6">
                <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Class Settings</h1>
                <p className="text-gray-600 dark:text-gray-300">Class: {className}</p>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mb-6 p-4 rounded-xl ${
              messageType === 'success' 
                ? 'bg-green-50 border border-green-200 text-green-700' 
                : 'bg-red-50 border border-red-200 text-red-700'
            }`}
          >
            {message}
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl"
        >
          <div className="flex items-center space-x-3 mb-8">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
              <Settings className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Default Class Parameters</h2>
              <p className="text-gray-600 dark:text-gray-300">Set default calculation parameters for your class reports</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Percentage Settings */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Score Calculation</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Class Score Percentage
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={settings.class_score_percentage}
                    onChange={(e) => handleInputChange('class_score_percentage', parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-3 bg-white/50 border border-white/30 dark:border-gray-700/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-black"
                    placeholder="40"
                  />
                  <span className="absolute right-3 top-3 text-gray-500">%</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">Weight of class assessments in final score</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Exam Score Percentage
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={settings.exam_score_percentage}
                    onChange={(e) => handleInputChange('exam_score_percentage', parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-3 bg-white/50 border border-white/30 dark:border-gray-700/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-black"
                    placeholder="60"
                  />
                  <span className="absolute right-3 top-3 text-gray-500">%</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">Weight of final exams in final score</p>
              </div>

              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-700">Total Percentage:</span>
                  <span className={`font-bold ${
                    settings.total_percentage === 100 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {settings.total_percentage}%
                  </span>
                </div>
                {settings.total_percentage !== 100 && (
                  <p className="text-xs text-red-600 mt-1">Total must equal 100%</p>
                )}
              </div>
            </div>

            {/* Class Information */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Class Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Default Number on Roll
                </label>
                <input
                  type="number"
                  min="0"
                  value={settings.default_no_on_roll}
                  onChange={(e) => handleInputChange('default_no_on_roll', parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 bg-white/50 border border-white/30 dark:border-gray-700/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-black"
                  placeholder="Total students enrolled"
                />
                <p className="text-xs text-gray-500 mt-1">Total number of students enrolled in the class</p>
              </div>

              <div className="bg-blue-50 rounded-xl p-4">
                <h4 className="font-medium text-blue-800 mb-2">Information</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• These settings will be applied to new student reports</li>
                  <li>• Existing reports will not be affected</li>
                  <li>• You can override these values for individual students</li>
                  <li>• Class and Exam percentages must total 100%</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between items-center mt-8 pt-6 border-t border-white/30">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleResetToDefaults}
              className="flex items-center space-x-2 px-6 py-3 bg-gray-500 text-white rounded-xl hover:bg-gray-600 transition-all duration-200"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to Defaults</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSaveSettings}
              disabled={saving || settings.total_percentage !== 100}
              className="flex items-center space-x-2 px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-xl hover:from-purple-600 hover:to-pink-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </motion.button>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
