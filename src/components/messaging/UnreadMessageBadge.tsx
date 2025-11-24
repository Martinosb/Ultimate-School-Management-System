'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageUserType } from '@/types'

interface UnreadMessageBadgeProps {
  userType: MessageUserType
  userId: string
  userName: string
  className?: string
}

export default function UnreadMessageBadge({ 
  userType, 
  userId, 
  userName,
  className = ''
}: UnreadMessageBadgeProps) {
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch('/api/messages/unread-count', {
        headers: {
          'X-User-Type': userType,
          'X-User-Id': userId,
          'X-User-Name': userName,
        },
      })

      if (response.ok) {
        const result = await response.json()
        setUnreadCount(result.data.unreadCount)
      }
    } catch (error) {
      console.error('Error fetching unread count:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUnreadCount()
    
    // Poll for updates every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000)
    
    return () => clearInterval(interval)
  }, [userType, userId, userName])

  if (loading || unreadCount === 0) {
    return null
  }

  return (
    <AnimatePresence>
      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0 }}
        className={`absolute -top-1 -right-1 flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-xs font-bold rounded-full ${className}`}
      >
        {unreadCount > 99 ? '99+' : unreadCount}
      </motion.span>
    </AnimatePresence>
  )
}

