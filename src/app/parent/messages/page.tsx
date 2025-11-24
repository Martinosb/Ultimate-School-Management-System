'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, Send, MessageSquare, LogOut, Users } from 'lucide-react'
import MessageInbox from '@/components/messaging/MessageInbox'
import MessageSent from '@/components/messaging/MessageSent'
import MessageComposer from '@/components/messaging/MessageComposer'
import MessageThread from '@/components/messaging/MessageThread'
import ThemeToggle from '@/components/ThemeToggle'
import { Message } from '@/types'

export default function ParentMessagesPage() {
  const router = useRouter()
  const [view, setView] = useState<'inbox' | 'sent' | 'thread' | 'compose'>('inbox')
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [parentEmail, setParentEmail] = useState('')
  const [children, setChildren] = useState<any[]>([])

  // Check authentication
  useEffect(() => {
    const parentAuth = sessionStorage.getItem('parentAuthenticated')
    const email = sessionStorage.getItem('parentEmail') || ''
    const childrenData = sessionStorage.getItem('parentChildren')

    if (!parentAuth) {
      router.push('/parent/access')
    } else {
      setIsAuthenticated(true)
      setParentEmail(email)
      
      if (childrenData) {
        try {
          setChildren(JSON.parse(childrenData))
        } catch (error) {
          console.error('Error parsing children data:', error)
        }
      }
      
      fetchUnreadCount(email)
    }
  }, [router])

  // Fetch unread count
  const fetchUnreadCount = async (email: string) => {
    try {
      const response = await fetch('/api/messages/unread-count', {
        headers: {
          'X-User-Type': 'parent',
          'X-User-Id': email,
          'X-User-Name': 'Parent',
        },
      })

      if (response.ok) {
        const result = await response.json()
        setUnreadCount(result.data.unreadCount)
      }
    } catch (error) {
      console.error('Error fetching unread count:', error)
    }
  }

  // Handle logout
  const handleLogout = () => {
    sessionStorage.clear()
    router.push('/parent/access')
  }

  // Handle message selection
  const handleSelectMessage = (message: Message) => {
    setSelectedMessage(message)
    if (message.thread_id) {
      setView('thread')
    }
  }

  // Handle back to inbox
  const handleBackToInbox = () => {
    setView('inbox')
    setSelectedMessage(null)
    fetchUnreadCount(parentEmail)
  }

  // Handle compose
  const handleCompose = () => {
    setView('compose')
  }

  // Handle message sent
  const handleMessageSent = () => {
    setView('inbox')
    fetchUnreadCount(parentEmail)
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-purple-600 rounded-lg">
                <MessageSquare className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Messages
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  {children.length} {children.length === 1 ? 'Child' : 'Children'} - {parentEmail}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Unread Badge */}
              {unreadCount > 0 && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="px-3 py-1 bg-red-500 text-white text-sm font-bold rounded-full"
                >
                  {unreadCount} new
                </motion.div>
              )}

              <ThemeToggle />

              <button
                onClick={() => router.push('/parent/dashboard')}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
              >
                Dashboard
              </button>

              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex gap-4 mt-4">
            <button
              onClick={() => setView('inbox')}
              className={`
                px-4 py-2 rounded-lg transition flex items-center gap-2
                ${view === 'inbox' || view === 'thread'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }
              `}
            >
              <Mail className="w-4 h-4" />
              Inbox
              {unreadCount > 0 && view !== 'inbox' && view !== 'thread' && (
                <span className="ml-1 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setView('sent')}
              className={`
                px-4 py-2 rounded-lg transition flex items-center gap-2
                ${view === 'sent'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }
              `}
            >
              <Send className="w-4 h-4" />
              Sent
            </button>

            <button
              onClick={handleCompose}
              className={`
                px-4 py-2 rounded-lg transition flex items-center gap-2
                ${view === 'compose'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }
              `}
            >
              <Send className="w-4 h-4" />
              Compose
            </button>
          </div>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden"
          style={{ height: 'calc(100vh - 250px)' }}
        >
          <AnimatePresence mode="wait">
            {view === 'inbox' && (
              <MessageInbox
                key="inbox"
                userType="parent"
                userId={parentEmail}
                userName="Parent"
                onSelectMessage={handleSelectMessage}
                onCompose={handleCompose}
              />
            )}

            {view === 'sent' && (
              <MessageSent
                key="sent"
                userType="parent"
                userId={parentEmail}
                userName="Parent"
                onSelectMessage={handleSelectMessage}
                onCompose={handleCompose}
              />
            )}

            {view === 'thread' && selectedMessage?.thread_id && (
              <MessageThread
                key="thread"
                threadId={selectedMessage.thread_id}
                userType="parent"
                userId={parentEmail}
                userName="Parent"
                onBack={handleBackToInbox}
                onReply={() => {}}
              />
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Compose Modal */}
      <AnimatePresence>
        {view === 'compose' && (
          <MessageComposer
            userType="parent"
            userId={parentEmail}
            userName="Parent"
            onClose={() => setView('inbox')}
            onSent={handleMessageSent}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

