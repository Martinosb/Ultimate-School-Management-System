'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { Trophy, Crown, Medal, Star } from 'lucide-react'
import Image from 'next/image'

interface Teacher {
  id: string
  name: string
  email: string
  profile_picture_url?: string
  total_points: number
  is_active: boolean
}

interface TeacherWithRank extends Teacher {
  rank: number
  isCurrentUser?: boolean
}

export default function TeacherLeaderboardView({ currentTeacherEmail }: { currentTeacherEmail?: string }) {
  const [teachers, setTeachers] = useState<TeacherWithRank[]>([])
  const [loading, setLoading] = useState(true)
  const [currentTeacher, setCurrentTeacher] = useState<TeacherWithRank | null>(null)

  useEffect(() => {
    fetchLeaderboard()
  }, [currentTeacherEmail])

  const fetchLeaderboard = async () => {
    try {
      const { data, error } = await supabase
        .from('teachers_leaderboard')
        .select('*')
        .eq('is_active', true)
        .order('total_points', { ascending: false })

      if (error) throw error

      // Add rank to each teacher and mark current user
      const teachersWithRank: TeacherWithRank[] = (data || []).map((teacher, index) => ({
        ...teacher,
        rank: index + 1,
        isCurrentUser: currentTeacherEmail ? teacher.email === currentTeacherEmail : false
      }))

      setTeachers(teachersWithRank)

      // Find current teacher
      if (currentTeacherEmail) {
        const current = teachersWithRank.find(t => t.email === currentTeacherEmail)
        setCurrentTeacher(current || null)
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-6 h-6 text-yellow-500" />
    if (rank === 2) return <Medal className="w-6 h-6 text-gray-400" />
    if (rank === 3) return <Medal className="w-6 h-6 text-amber-600" />
    return (
      <div className="w-6 h-6 flex items-center justify-center text-gray-600 font-bold text-sm">
        {rank}
      </div>
    )
  }

  const getRankBackground = (rank: number, isCurrentUser: boolean = false) => {
    if (isCurrentUser) return 'bg-gradient-to-r from-green-100 to-green-200 border-2 border-green-400'
    if (rank === 1) return 'bg-gradient-to-r from-yellow-100 to-yellow-200 border-2 border-yellow-400'
    if (rank === 2) return 'bg-gradient-to-r from-gray-100 to-gray-200 border-2 border-gray-400'
    if (rank === 3) return 'bg-gradient-to-r from-orange-100 to-orange-200 border-2 border-orange-400'
    return 'bg-white/50 border border-gray-200'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading leaderboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Mobile Header */}
      <div className="bg-white/20 backdrop-blur-lg border-b border-white/30 sticky top-0 z-10">
        <div className="px-4 py-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center">
              <Trophy className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-800">Leaderboard</h1>
              <p className="text-sm text-gray-600">{teachers.length} teachers</p>
            </div>
          </div>
        </div>
      </div>

      {/* Top 3 Special Display */}
      <div className="px-4 py-6">
        {teachers.length >= 3 && (
          <div className="flex items-end justify-center space-x-4 mb-8">
            {/* 2nd Place */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center"
            >
              <div className="relative">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 border-4 border-gray-300">
                  {teachers[1].profile_picture_url ? (
                    <Image
                      src={teachers[1].profile_picture_url}
                      alt={teachers[1].name}
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-xl">
                      {teachers[1].name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-sm">2</span>
                </div>
              </div>
              <div className="text-center mt-2">
                <p className="font-semibold text-gray-800 text-sm truncate max-w-[80px]">
                  {teachers[1].name.split(' ')[0]}...
                </p>
                <p className="text-xs text-gray-600">{teachers[1].total_points} pts</p>
              </div>
            </motion.div>

            {/* 1st Place */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0 }}
              className="flex flex-col items-center"
            >
              <div className="relative">
                <div className="w-20 h-20 rounded-full overflow-hidden bg-gray-200 border-4 border-yellow-400">
                  {teachers[0].profile_picture_url ? (
                    <Image
                      src={teachers[0].profile_picture_url}
                      alt={teachers[0].name}
                      width={80}
                      height={80}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-2xl">
                      {teachers[0].name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="absolute -top-3 -right-1">
                  <Crown className="w-8 h-8 text-yellow-500" />
                </div>
              </div>
              <div className="text-center mt-2">
                <p className="font-bold text-gray-800 text-base">
                  {teachers[0].name.split(' ')[0]}
                </p>
                <p className="text-sm text-yellow-600 font-semibold">{teachers[0].total_points} pts</p>
              </div>
            </motion.div>

            {/* 3rd Place */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center"
            >
              <div className="relative">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 border-4 border-amber-600">
                  {teachers[2].profile_picture_url ? (
                    <Image
                      src={teachers[2].profile_picture_url}
                      alt={teachers[2].name}
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-xl">
                      {teachers[2].name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-sm">3</span>
                </div>
              </div>
              <div className="text-center mt-2">
                <p className="font-semibold text-gray-800 text-sm truncate max-w-[80px]">
                  {teachers[2].name.split(' ')[0]}...
                </p>
                <p className="text-xs text-gray-600">{teachers[2].total_points} pts</p>
              </div>
            </motion.div>
          </div>
        )}

        {/* Current User Highlight (if not in top 3) */}
        {currentTeacher && currentTeacher.rank > 3 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mb-6"
          >
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Your Ranking</h3>
            <div className={`flex items-center space-x-3 p-4 rounded-xl ${getRankBackground(currentTeacher.rank, true)}`}>
              <div className="flex-shrink-0">
                {getRankIcon(currentTeacher.rank)}
              </div>
              
              <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                {currentTeacher.profile_picture_url ? (
                  <Image
                    src={currentTeacher.profile_picture_url}
                    alt={currentTeacher.name}
                    width={40}
                    height={40}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
                    {currentTeacher.name.charAt(0)}
                  </div>
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800">You</p>
                <p className="text-sm text-gray-600 truncate">{currentTeacher.name}</p>
              </div>
              
              <div className="text-right">
                <div className="text-lg font-bold text-green-600">{currentTeacher.total_points}</div>
                <div className="text-xs text-gray-600">pts</div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Full Rankings List */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">All Rankings</h3>
          <div className="space-y-3">
            {teachers.map((teacher, index) => (
              <motion.div
                key={teacher.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`flex items-center space-x-3 p-4 rounded-xl ${getRankBackground(teacher.rank, teacher.isCurrentUser)}`}
              >
                <div className="flex-shrink-0">
                  {getRankIcon(teacher.rank)}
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
                  <p className="font-semibold text-gray-800 truncate">
                    {teacher.isCurrentUser ? 'You' : teacher.name}
                  </p>
                  <p className="text-sm text-gray-600">{teacher.total_points} pts</p>
                </div>
                
                {teacher.isCurrentUser && (
                  <div className="flex-shrink-0">
                    <Star className="w-5 h-5 text-green-500" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        {teachers.length === 0 && (
          <div className="text-center py-12">
            <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No teachers in the leaderboard yet.</p>
            <p className="text-gray-400 text-sm">Be the first to earn points!</p>
          </div>
        )}
      </div>
    </div>
  )
}
