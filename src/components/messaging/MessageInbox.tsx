'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Mail, 
  MailOpen, 
  Trash2, 
  Search, 
  Filter,
  AlertCircle,
  Clock,
  User,
  RefreshCw
} from 'lucide-react'
import { Message, MessageUserType, MessagePriority } from '@/types'
import { format } from 'date-fns'

interface MessageInboxProps {
  userType: MessageUserType
  userId: string
  userName: string
  onSelectMessage: (message: Message) => void
  onCompose: () => void
}

export default function MessageInbox({ 
  userType, 
  userId, 
  userName,
  onSelectMessage,
  onCompose
}: MessageInboxProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterRead, setFilterRead] = useState<'all' | 'read' | 'unread'>('all')
  const [filterPriority, setFilterPriority] = useState<MessagePriority | 'all'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // Fetch messages
  const fetchMessages = async () => {
    try {
      setLoading(true)
      
      // Build query params
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '20',
      })

      if (filterRead !== 'all') {
        params.append('isRead', (filterRead === 'read').toString())
      }

      if (filterPriority !== 'all') {
        params.append('priority', filterPriority)
      }

      if (searchQuery) {
        params.append('search', searchQuery)
      }

      const response = await fetch(`/api/messages/inbox?${params.toString()}`, {
        headers: {
          'X-User-Type': userType,
          'X-User-Id': userId,
          'X-User-Name': userName,
        },
      })

      if (response.ok) {
        const result = await response.json()
        setMessages(result.data.messages)
        setUnreadCount(result.data.unreadCount)
        setTotalPages(result.data.pagination.totalPages)
      }
    } catch (error) {
      console.error('Error fetching messages:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMessages()
    // Poll for new messages every 30 seconds
    const interval = setInterval(fetchMessages, 30000)
    return () => clearInterval(interval)
  }, [currentPage, filterRead, filterPriority, searchQuery])

  // Mark message as read
  const markAsRead = async (messageId: string) => {
    try {
      await fetch(`/api/messages/${messageId}/read`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Type': userType,
          'X-User-Id': userId,
          'X-User-Name': userName,
        },
        body: JSON.stringify({ isRead: true }),
      })

      // Update local state
      setMessages(messages.map(msg => 
        msg.id === messageId ? { ...msg, is_read: true } : msg
      ))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (error) {
      console.error('Error marking message as read:', error)
    }
  }

  // Delete message
  const deleteMessage = async (messageId: string) => {
    if (!confirm('Are you sure you want to delete this message?')) {
      return
    }

    try {
      await fetch(`/api/messages/${messageId}/delete`, {
        method: 'DELETE',
        headers: {
          'X-User-Type': userType,
          'X-User-Id': userId,
          'X-User-Name': userName,
        },
      })

      // Remove from local state
      setMessages(messages.filter(msg => msg.id !== messageId))
    } catch (error) {
      console.error('Error deleting message:', error)
    }
  }

  // Handle message click
  const handleMessageClick = (message: Message) => {
    if (!message.is_read) {
      markAsRead(message.id)
    }
    onSelectMessage(message)
  }

  // Get priority badge color
  const getPriorityColor = (priority: MessagePriority) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500 text-white'
      case 'high': return 'bg-orange-500 text-white'
      case 'normal': return 'bg-blue-500 text-white'
      case 'low': return 'bg-gray-500 text-white'
      default: return 'bg-gray-500 text-white'
    }
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Inbox</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {unreadCount} unread message{unreadCount !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={fetchMessages}
              className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
              title="Refresh"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button
              onClick={onCompose}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              Compose
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search messages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={filterRead}
              onChange={(e) => setFilterRead(e.target.value as 'all' | 'read' | 'unread')}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            >
              <option value="all">All Messages</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>

            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value as MessagePriority | 'all')}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
            <Mail className="w-16 h-16 mb-4 opacity-50" />
            <p className="text-lg">No messages found</p>
          </div>
        ) : (
          <AnimatePresence>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -100 }}
                className={`
                  border-b border-gray-200 dark:border-gray-700 p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition
                  ${!message.is_read ? 'bg-blue-50 dark:bg-blue-900/20' : ''}
                `}
                onClick={() => handleMessageClick(message)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {message.is_read ? (
                        <MailOpen className="w-5 h-5 text-gray-400 flex-shrink-0" />
                      ) : (
                        <Mail className="w-5 h-5 text-blue-600 flex-shrink-0" />
                      )}
                      <span className={`font-semibold truncate ${!message.is_read ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                        {message.sender_name}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${getPriorityColor(message.priority)}`}>
                        {message.priority}
                      </span>
                    </div>
                    
                    <h3 className={`text-sm mb-1 truncate ${!message.is_read ? 'font-semibold' : ''} text-gray-900 dark:text-white`}>
                      {message.subject}
                    </h3>
                    
                    <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                      {message.body.substring(0, 100)}...
                    </p>

                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {format(new Date(message.created_at), 'MMM d, h:mm a')}
                      </span>
                      {message.student_name && (
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {message.student_name}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteMessage(message.id)
                    }}
                    className="ml-2 p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-gray-700 transition"
          >
            Previous
          </button>
          
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Page {currentPage} of {totalPages}
          </span>
          
          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-gray-700 transition"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

