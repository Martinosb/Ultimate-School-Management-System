'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter, useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { dbService } from '@/services/database'
import Link from 'next/link'
import { ArrowLeft, Save } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'

interface ClassLevel {
  id: string
  class_name: string
  class_password: string
  fees: number
}

export default function EditClass() {
  const [formData, setFormData] = useState({
    class_name: '',
    class_password: '',
    fees: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const params = useParams()
  const classId = params.id as string

  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('adminAuthenticated')
    if (!isAuthenticated) {
      router.push('/admin/login')
      return
    }

    fetchClassData()
  }, [router, classId])

  const fetchClassData = async () => {
    try {
      const { data, error } = await supabase
        .from('class_levels')
        .select('*')
        .eq('id', classId)
        .single()

      if (error) throw error

      setFormData({
        class_name: data.class_name,
        class_password: '', // Don't prefill password - admin must enter new one if changing
        fees: data.fees.toString()
      })
    } catch (error) {
      console.error('Error fetching class data:', error)
      setError('Failed to load class data')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    try {
      // Build update data - only include password if it's provided
      const updateData: {
        class_name: string
        class_password?: string
        fees: number
      } = {
        class_name: formData.class_name,
        fees: parseFloat(formData.fees)
      }

      // Only include password if it's been entered (not empty)
      if (formData.class_password && formData.class_password.trim() !== '') {
        updateData.class_password = formData.class_password
      }

      // Use database service which handles password hashing
      const result = await dbService.updateClass(classId, updateData)

      if (!result.success) {
        throw new Error(result.error || 'Failed to update class')
      }

      router.push('/admin/classes')
    } catch (err: any) {
      setError(err.message || 'Failed to update class')
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading class data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <div className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg border-b border-white/30 dark:border-gray-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center py-6">
            <Link href="/admin/classes">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 dark:text-gray-100 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Classes</span>
              </motion.button>
            </Link>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 ml-6">Edit Class</h1>
          </div>
          <ThemeToggle />
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white/20 dark:bg-gray-800/30 backdrop-blur-lg rounded-3xl p-8 border border-white/30 dark:border-gray-700/30 shadow-2xl"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="class_name" className="block text-sm font-medium text-gray-700 mb-2">
                Class Name
              </label>
              <input
                type="text"
                id="class_name"
                name="class_name"
                value={formData.class_name}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                placeholder="e.g., Class 1A, Grade 10, etc."
                required
              />
            </div>

            <div>
              <label htmlFor="class_password" className="block text-sm font-medium text-gray-700 mb-2">
                Class Password (Leave empty to keep current password)
              </label>
              <input
                type="password"
                id="class_password"
                name="class_password"
                value={formData.class_password}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                placeholder="Enter new password (min 4 characters) or leave empty"
                minLength={4}
              />
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Leave empty to keep the current password, or enter a new password (minimum 4 characters)
              </p>
            </div>

            <div>
              <label htmlFor="fees" className="block text-sm font-medium text-gray-700 mb-2">
                Class Fees
              </label>
              <input
                type="number"
                id="fees"
                name="fees"
                value={formData.fees}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white/50 backdrop-blur-sm text-black"
                placeholder="0.00"
                step="0.01"
                min="0"
                required
              />
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 text-sm"
              >
                {error}
              </motion.div>
            )}

            <div className="flex space-x-4 pt-4">
              <Link href="/admin/classes">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 bg-gray-500 text-white py-3 px-6 rounded-xl font-medium hover:bg-gray-600 transition-all duration-200"
                >
                  Cancel
                </motion.button>
              </Link>
              <motion.button
                type="submit"
                disabled={saving}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-6 rounded-xl font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Update Class'}</span>
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  )
}
