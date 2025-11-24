'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { 
  Trophy, 
  Plus, 
  Award, 
  Users, 
  Settings, 
  X,
  Upload,
  Star,
  Mail,
  Crown,
  Medal,
  Target,
  Edit3,
  Trash2,
  Save,
  AlertTriangle
} from 'lucide-react'
import Image from 'next/image'

interface Teacher {
  id: string
  name: string
  email: string
  profile_picture_url?: string
  total_points: number
  is_active: boolean
  created_at: string
}

interface Parameter {
  id: string
  name: string
  description?: string
  max_points_per_award: number
  is_active: boolean
}

interface PointsAward {
  id: string
  teacher_id: string
  parameter_id: string
  points_awarded: number
  awarded_by: string
  reason?: string
  created_at: string
  teacher_name?: string
  parameter_name?: string
}

type ActiveView = 'overview' | 'register' | 'parameters' | 'award' | 'leaderboard'

interface ConfirmDialog {
  isOpen: boolean
  type: 'delete' | 'edit'
  title: string
  message: string
  onConfirm: () => void
  onCancel: () => void
}

export default function TeacherLeaderboard() {
  const [activeView, setActiveView] = useState<ActiveView>('overview')
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [parameters, setParameters] = useState<Parameter[]>([])
  const [recentAwards, setRecentAwards] = useState<PointsAward[]>([])
  const [loading, setLoading] = useState(true)

  // Form states
  const [teacherForm, setTeacherForm] = useState({ name: '', email: '', profilePicture: null as File | null })
  const [parameterForm, setParameterForm] = useState({ name: '', description: '', maxPoints: 10 })
  const [awardForm, setAwardForm] = useState({ teacherId: '', parameterId: '', points: 1, reason: '' })
  const [submitting, setSubmitting] = useState(false)
  
  // Parameter CRUD states
  const [editingParameter, setEditingParameter] = useState<string | null>(null)
  const [editParameterForm, setEditParameterForm] = useState({ name: '', description: '', maxPoints: 10 })
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialog>({
    isOpen: false,
    type: 'delete',
    title: '',
    message: '',
    onConfirm: () => {},
    onCancel: () => {}
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [teachersRes, parametersRes, awardsRes] = await Promise.all([
        supabase.from('teachers_leaderboard').select('*').eq('is_active', true).order('total_points', { ascending: false }),
        supabase.from('leaderboard_parameters').select('*').eq('is_active', true),
        supabase.from('teacher_points').select(`
          *,
          teachers_leaderboard(name),
          leaderboard_parameters(name)
        `).order('created_at', { ascending: false }).limit(10)
      ])

      if (teachersRes.data) setTeachers(teachersRes.data)
      if (parametersRes.data) setParameters(parametersRes.data)
      if (awardsRes.data) setRecentAwards(awardsRes.data)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTeacherRegistration = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    
    try {
      let profilePictureUrl = null
      
      // Upload profile picture if provided
      if (teacherForm.profilePicture) {
        const fileExt = teacherForm.profilePicture.name.split('.').pop()
        const fileName = `${Math.random()}.${fileExt}`
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('teacher-profiles')
          .upload(fileName, teacherForm.profilePicture)
        
        if (uploadError) throw uploadError
        
        const { data: { publicUrl } } = supabase.storage
          .from('teacher-profiles')
          .getPublicUrl(fileName)
        
        profilePictureUrl = publicUrl
      }

      const { error } = await supabase.from('teachers_leaderboard').insert({
        name: teacherForm.name,
        email: teacherForm.email,
        profile_picture_url: profilePictureUrl
      })

      if (error) throw error

      setTeacherForm({ name: '', email: '', profilePicture: null })
      setActiveView('overview')
      fetchData()
    } catch (error) {
      console.error('Error registering teacher:', error)
      alert('Error registering teacher. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleParameterCreation = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    
    try {
      const { error } = await supabase.from('leaderboard_parameters').insert({
        name: parameterForm.name,
        description: parameterForm.description,
        max_points_per_award: parameterForm.maxPoints
      })

      if (error) throw error

      setParameterForm({ name: '', description: '', maxPoints: 10 })
      setActiveView('overview')
      fetchData()
    } catch (error) {
      console.error('Error creating parameter:', error)
      alert('Error creating parameter. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // Parameter CRUD operations
  const handleEditParameter = (parameter: Parameter) => {
    setEditingParameter(parameter.id)
    setEditParameterForm({
      name: parameter.name,
      description: parameter.description || '',
      maxPoints: parameter.max_points_per_award
    })
  }

  const handleUpdateParameter = async (parameterId: string) => {
    setSubmitting(true)
    
    try {
      const { error } = await supabase
        .from('leaderboard_parameters')
        .update({
          name: editParameterForm.name,
          description: editParameterForm.description,
          max_points_per_award: editParameterForm.maxPoints
        })
        .eq('id', parameterId)

      if (error) throw error

      setEditingParameter(null)
      setEditParameterForm({ name: '', description: '', maxPoints: 10 })
      fetchData()
    } catch (error) {
      console.error('Error updating parameter:', error)
      alert('Error updating parameter. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteParameter = (parameter: Parameter) => {
    setConfirmDialog({
      isOpen: true,
      type: 'delete',
      title: 'Delete Parameter',
      message: `Are you sure you want to delete "${parameter.name}"? This action cannot be undone and will affect all related awards.`,
      onConfirm: () => confirmDeleteParameter(parameter.id),
      onCancel: () => setConfirmDialog({ ...confirmDialog, isOpen: false })
    })
  }

  const confirmDeleteParameter = async (parameterId: string) => {
    setSubmitting(true)
    
    try {
      // First, check if there are any awards using this parameter
      const { data: existingAwards, error: checkError } = await supabase
        .from('teacher_points')
        .select('id')
        .eq('parameter_id', parameterId)
        .limit(1)

      if (checkError) throw checkError

      if (existingAwards && existingAwards.length > 0) {
        // Soft delete - just mark as inactive
        const { error } = await supabase
          .from('leaderboard_parameters')
          .update({ is_active: false })
          .eq('id', parameterId)

        if (error) throw error
        alert('Parameter has been deactivated (awards exist). It will no longer appear in new awards.')
      } else {
        // Hard delete - completely remove
        const { error } = await supabase
          .from('leaderboard_parameters')
          .delete()
          .eq('id', parameterId)

        if (error) throw error
        alert('Parameter deleted successfully.')
      }

      setConfirmDialog({ ...confirmDialog, isOpen: false })
      fetchData()
    } catch (error) {
      console.error('Error deleting parameter:', error)
      alert('Error deleting parameter. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const cancelEdit = () => {
    setEditingParameter(null)
    setEditParameterForm({ name: '', description: '', maxPoints: 10 })
  }

  const handlePointsAward = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    
    try {
      const { error } = await supabase.from('teacher_points').insert({
        teacher_id: awardForm.teacherId,
        parameter_id: awardForm.parameterId,
        points_awarded: parseInt(awardForm.points.toString()),
        awarded_by: 'Admin', // You can get this from session
        reason: awardForm.reason || null
      })

      if (error) throw error

      // Send email notification to all teachers
      await sendNotificationEmail(awardForm.teacherId, parseInt(awardForm.points.toString()), awardForm.parameterId, awardForm.reason)

      setAwardForm({ teacherId: '', parameterId: '', points: 1, reason: '' })
      setActiveView('overview')
      fetchData()
    } catch (error) {
      console.error('Error awarding points:', error)
      alert('Error awarding points. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const sendNotificationEmail = async (teacherId: string, points: number, parameterId: string, reason?: string) => {
    try {
      const teacher = teachers.find(t => t.id === teacherId)
      const parameter = parameters.find(p => p.id === parameterId)
      if (!teacher) {
        console.error('Teacher not found for notification')
        return
      }

      console.log('🚀 Sending leaderboard notification email...', {
        teacherName: teacher.name,
        points,
        emailCount: teachers.length,
        parameter: parameter?.name
      })

      // This would trigger your email service
      const response = await fetch('/api/send-leaderboard-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherName: teacher.name,
          points: points,
          allTeacherEmails: teachers.map(t => t.email),
          awardedParameter: parameter?.name,
          reason: reason
        })
      })

      const result = await response.json()

      if (!response.ok) {
        console.error('❌ Failed to send notification email:', result)
        alert(`Warning: Points awarded successfully, but email notification failed: ${result.error || 'Unknown error'}`)
      } else {
        console.log('✅ Email notification sent successfully:', result.message)
      }
    } catch (error) {
      console.error('❌ Error sending notification:', error)
      alert('Warning: Points awarded successfully, but email notification failed. Please check your email configuration.')
    }
  }

  const getRankIcon = (position: number) => {
    if (position === 1) return <Crown className="w-6 h-6 text-yellow-500" />
    if (position === 2) return <Medal className="w-6 h-6 text-gray-400" />
    if (position === 3) return <Medal className="w-6 h-6 text-amber-600" />
    return <div className="w-6 h-6 flex items-center justify-center text-gray-600 font-bold">{position}</div>
  }

  if (loading) {
    return (
      <div className="bg-white/20 backdrop-blur-lg rounded-3xl p-6 border border-white/30 shadow-2xl">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-300 rounded mb-4"></div>
          <div className="h-4 bg-gray-300 rounded mb-2"></div>
          <div className="h-4 bg-gray-300 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white/20 backdrop-blur-lg rounded-3xl p-6 border border-white/30 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center">
            <Trophy className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">Teacher's Golden Leaderboard</h2>
            <p className="text-gray-600">{teachers.length} registered teachers</p>
          </div>
        </div>
        
        {activeView !== 'overview' && (
          <button
            onClick={() => setActiveView('overview')}
            className="p-2 bg-white/50 rounded-xl hover:bg-white/70 transition-colors"
          >
            <X className="w-5 h-5 text-gray-700" />
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {activeView === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {/* Quick Actions */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveView('register')}
                className="flex flex-col items-center p-4 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
              >
                <Users className="w-6 h-6 mb-2" />
                <span className="text-sm font-medium">Register Teacher</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveView('parameters')}
                className="flex flex-col items-center p-4 bg-gradient-to-br from-green-500 to-teal-600 text-white rounded-xl hover:from-green-600 hover:to-teal-700 transition-all duration-200"
              >
                <Settings className="w-6 h-6 mb-2" />
                <span className="text-sm font-medium">Add Parameter</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveView('award')}
                className="flex flex-col items-center p-4 bg-gradient-to-br from-orange-500 to-red-600 text-white rounded-xl hover:from-orange-600 hover:to-red-700 transition-all duration-200"
              >
                <Award className="w-6 h-6 mb-2" />
                <span className="text-sm font-medium">Award Points</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveView('leaderboard')}
                className="flex flex-col items-center p-4 bg-gradient-to-br from-purple-500 to-pink-600 text-white rounded-xl hover:from-purple-600 hover:to-pink-700 transition-all duration-200"
              >
                <Trophy className="w-6 h-6 mb-2" />
                <span className="text-sm font-medium">View Leaderboard</span>
              </motion.button>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-white/30 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-blue-600">{teachers.length}</div>
                <div className="text-gray-600 text-sm">Total Teachers</div>
              </div>
              <div className="bg-white/30 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-green-600">{parameters.length}</div>
                <div className="text-gray-600 text-sm">Active Parameters</div>
              </div>
              <div className="bg-white/30 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-orange-600">{teachers.reduce((sum, t) => sum + t.total_points, 0)}</div>
                <div className="text-gray-600 text-sm">Total Points Awarded</div>
              </div>
            </div>

            {/* Recent Awards */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Recent Awards</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {recentAwards.length === 0 ? (
                  <div className="text-center py-4 text-gray-500">
                    <Award className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No awards yet. Start awarding points to teachers!</p>
                  </div>
                ) : (
                  recentAwards.map((award) => (
                    <div key={award.id} className="flex items-center justify-between p-3 bg-white/30 rounded-xl">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center">
                          <Star className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800">
                            {(award as any).teachers_leaderboard?.name} earned {award.points_awarded} points
                          </p>
                          <p className="text-xs text-gray-600">
                            {(award as any).leaderboard_parameters?.name} • {new Date(award.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-lg font-bold text-yellow-600">+{award.points_awarded}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Teacher Registration Form */}
        {activeView === 'register' && (
          <motion.div
            key="register"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <form onSubmit={handleTeacherRegistration} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Teacher Name</label>
                <input
                  type="text"
                  required
                  value={teacherForm.name}
                  onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  placeholder="Enter teacher's full name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                <input
                  type="email"
                  required
                  value={teacherForm.email}
                  onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  placeholder="teacher@school.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Profile Picture (Optional)</label>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2 px-4 py-3 bg-white/50 border border-gray-300 rounded-xl cursor-pointer hover:bg-white/70 transition-colors">
                    <Upload className="w-4 h-4 text-gray-600" />
                    <span className="text-sm text-gray-700">Choose File</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setTeacherForm({ ...teacherForm, profilePicture: e.target.files?.[0] || null })}
                      className="hidden"
                    />
                  </label>
                  {teacherForm.profilePicture && (
                    <span className="text-sm text-gray-600">{teacherForm.profilePicture.name}</span>
                  )}
                </div>
              </div>

              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={() => setActiveView('overview')}
                  className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 rounded-xl hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200 disabled:opacity-50"
                >
                  {submitting ? 'Registering...' : 'Register Teacher'}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* Parameter Management */}
        {activeView === 'parameters' && (
          <motion.div
            key="parameters"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <div className="space-y-6">
              {/* Existing Parameters */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Current Parameters</h3>
                <div className="grid gap-3 mb-6">
                  {parameters.map((param) => (
                    <div key={param.id} className="bg-white/30 rounded-xl p-4">
                      {editingParameter === param.id ? (
                        /* Edit Form */
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Parameter Name</label>
                            <input
                              type="text"
                              value={editParameterForm.name}
                              onChange={(e) => setEditParameterForm({ ...editParameterForm, name: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/70"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <textarea
                              value={editParameterForm.description}
                              onChange={(e) => setEditParameterForm({ ...editParameterForm, description: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/70"
                              rows={2}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Max Points</label>
                            <input
                              type="number"
                              min="1"
                              max="50"
                              value={editParameterForm.maxPoints}
                              onChange={(e) => setEditParameterForm({ ...editParameterForm, maxPoints: parseInt(e.target.value) })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/70"
                            />
                          </div>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleUpdateParameter(param.id)}
                              disabled={submitting}
                              className="flex items-center space-x-1 px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50"
                            >
                              <Save className="w-4 h-4" />
                              <span>{submitting ? 'Saving...' : 'Save'}</span>
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="flex items-center space-x-1 px-3 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                            >
                              <X className="w-4 h-4" />
                              <span>Cancel</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Display Mode */
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-800">{param.name}</h4>
                            <p className="text-sm text-gray-600">{param.description}</p>
                          </div>
                          <div className="flex items-center space-x-3">
                            <div className="text-right">
                              <span className="text-sm font-medium text-gray-700">Max: {param.max_points_per_award} pts</span>
                            </div>
                            <div className="flex space-x-1">
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleEditParameter(param)}
                                className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                                title="Edit parameter"
                              >
                                <Edit3 className="w-4 h-4" />
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleDeleteParameter(param)}
                                className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                                title="Delete parameter"
                              >
                                <Trash2 className="w-4 h-4" />
                              </motion.button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {parameters.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Settings className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No parameters configured yet.</p>
                      <p className="text-sm">Add your first parameter to start tracking performance!</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Add New Parameter Form */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Add New Parameter</h3>
                <form onSubmit={handleParameterCreation} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Parameter Name</label>
                    <input
                      type="text"
                      required
                      value={parameterForm.name}
                      onChange={(e) => setParameterForm({ ...parameterForm, name: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                      placeholder="e.g., Communication Skills"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <textarea
                      value={parameterForm.description}
                      onChange={(e) => setParameterForm({ ...parameterForm, description: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                      placeholder="Describe what this parameter measures..."
                      rows={3}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Maximum Points Per Award</label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      required
                      value={parameterForm.maxPoints}
                      onChange={(e) => setParameterForm({ ...parameterForm, maxPoints: parseInt(e.target.value) })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                    />
                  </div>

                  <div className="flex space-x-4">
                    <button
                      type="button"
                      onClick={() => setActiveView('overview')}
                      className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 rounded-xl hover:bg-gray-400 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-xl hover:from-green-600 hover:to-teal-700 transition-all duration-200 disabled:opacity-50"
                    >
                      {submitting ? 'Adding...' : 'Add Parameter'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </motion.div>
        )}

        {/* Points Award System */}
        {activeView === 'award' && (
          <motion.div
            key="award"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <form onSubmit={handlePointsAward} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Teacher</label>
                <select
                  required
                  value={awardForm.teacherId}
                  onChange={(e) => setAwardForm({ ...awardForm, teacherId: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                >
                  <option value="">Choose a teacher...</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.name} ({teacher.total_points} pts)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Parameter</label>
                <select
                  required
                  value={awardForm.parameterId}
                  onChange={(e) => setAwardForm({ ...awardForm, parameterId: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                >
                  <option value="">Choose a parameter...</option>
                  {parameters.map((param) => (
                    <option key={param.id} value={param.id}>
                      {param.name} (Max: {param.max_points_per_award} pts)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Points to Award</label>
                <input
                  type="number"
                  min="1"
                  max={parameters.find(p => p.id === awardForm.parameterId)?.max_points_per_award || 10}
                  required
                  value={awardForm.points}
                  onChange={(e) => setAwardForm({ ...awardForm, points: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Reason (Optional)</label>
                <textarea
                  value={awardForm.reason}
                  onChange={(e) => setAwardForm({ ...awardForm, reason: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white/50 backdrop-blur-sm"
                  placeholder="Why are you awarding these points?"
                  rows={3}
                />
              </div>

              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={() => setActiveView('overview')}
                  className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 rounded-xl hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl hover:from-orange-600 hover:to-red-700 transition-all duration-200 disabled:opacity-50"
                >
                  {submitting ? 'Awarding...' : 'Award Points'}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* Leaderboard Display */}
        {activeView === 'leaderboard' && (
          <motion.div
            key="leaderboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">Teacher Rankings</h3>
                <div className="text-sm text-gray-600">
                  Last updated: {new Date().toLocaleDateString()}
                </div>
              </div>

              {teachers.length === 0 ? (
                <div className="text-center py-8">
                  <Trophy className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No teachers registered yet.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {/* Top 3 Special Display */}
                  {teachers.slice(0, 3).map((teacher, index) => (
                    <motion.div
                      key={teacher.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`flex items-center space-x-4 p-4 rounded-xl ${
                        index === 0 ? 'bg-gradient-to-r from-yellow-100 to-yellow-200 border-2 border-yellow-300' :
                        index === 1 ? 'bg-gradient-to-r from-gray-100 to-gray-200 border-2 border-gray-300' :
                        'bg-gradient-to-r from-orange-100 to-orange-200 border-2 border-orange-300'
                      }`}
                    >
                      <div className="flex-shrink-0">
                        {getRankIcon(index + 1)}
                      </div>
                      
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                        {teacher.profile_picture_url ? (
                          <Image
                            src={teacher.profile_picture_url}
                            alt={teacher.name}
                            width={48}
                            height={48}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold">
                            {teacher.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-gray-800 truncate">{teacher.name}</h4>
                        <p className="text-sm text-gray-600 truncate">{teacher.email}</p>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-xl font-bold text-gray-800">{teacher.total_points}</div>
                        <div className="text-sm text-gray-600">points</div>
                      </div>
                    </motion.div>
                  ))}

                  {/* Rest of the teachers */}
                  {teachers.slice(3).map((teacher, index) => (
                    <motion.div
                      key={teacher.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: (index + 3) * 0.1 }}
                      className="flex items-center space-x-4 p-4 bg-white/30 rounded-xl"
                    >
                      <div className="flex-shrink-0">
                        {getRankIcon(index + 4)}
                      </div>
                      
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                        {teacher.profile_picture_url ? (
                          <Image
                            src={teacher.profile_picture_url}
                            alt={teacher.name}
                            width={40}
                            height={40}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
                            {teacher.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-800 truncate">{teacher.name}</h4>
                        <p className="text-sm text-gray-600 truncate">{teacher.email}</p>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-lg font-bold text-gray-800">{teacher.total_points}</div>
                        <div className="text-xs text-gray-600">points</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog */}
      <AnimatePresence>
        {confirmDialog.isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{confirmDialog.title}</h3>
                </div>
              </div>
              
              <p className="text-gray-600 mb-6">{confirmDialog.message}</p>
              
              <div className="flex space-x-3">
                <button
                  onClick={confirmDialog.onCancel}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDialog.onConfirm}
                  disabled={submitting}
                  className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Deleting...' : confirmDialog.type === 'delete' ? 'Delete' : 'Confirm'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
