'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Send, User, Clock, AlertCircle } from 'lucide-react'
import { Message, MessageUserType } from '@/types'
import { format } from 'date-fns'

interface MessageThreadProps {
  threadId: string
  userType: MessageUserType
  userId: string
  userName: string
  onBack: () => void
  onReply: (message: Message) => void
}

export default function MessageThread({ 
  threadId, 
  userType, 
  userId, 
  userName,
  onBack,
  onReply
}: MessageThreadProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Fetch thread messages
  const fetchThread = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/messages/thread/${threadId}`, {
        headers: {
          'X-User-Type': userType,
          'X-User-Id': userId,
          'X-User-Name': userName,
        },
      })

      if (response.ok) {
        const result = await response.json()
        setMessages(result.data.messages)
        
        // Scroll to bottom
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
        }, 100)
      } else {
        setError('Failed to load conversation')
      }
    } catch (error) {
      console.error('Error fetching thread:', error)
      setError('An error occurred while loading the conversation')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchThread()
  }, [threadId])

  // Send reply
  const handleSendReply = async () => {
    if (!replyText.trim()) return

    const lastMessage = messages[messages.length - 1]
    if (!lastMessage) return

    setSending(true)
    setError('')

    try {
      const response = await fetch('/api/messages/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Type': userType,
          'X-User-Id': userId,
          'X-User-Name': userName,
        },
        body: JSON.stringify({
          subject: lastMessage.subject.startsWith('Re:') ? lastMessage.subject : `Re: ${lastMessage.subject}`,
          body: replyText,
          recipient_type: lastMessage.sender_type === userType && lastMessage.sender_id === userId 
            ? lastMessage.recipient_type 
            : lastMessage.sender_type,
          recipient_id: lastMessage.sender_type === userType && lastMessage.sender_id === userId 
            ? lastMessage.recipient_id 
            : lastMessage.sender_id,
          recipient_name: lastMessage.sender_type === userType && lastMessage.sender_id === userId 
            ? lastMessage.recipient_name 
            : lastMessage.sender_name,
          parent_message_id: lastMessage.id,
          student_id: lastMessage.student_id,
          student_name: lastMessage.student_name,
          class_id: lastMessage.class_id,
          class_name: lastMessage.class_name,
          priority: lastMessage.priority,
          category: lastMessage.category,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        setReplyText('')
        fetchThread() // Refresh thread
      } else {
        setError(result.error || 'Failed to send reply')
      }
    } catch (error) {
      console.error('Error sending reply:', error)
      setError('An error occurred while sending the reply')
    } finally {
      setSending(false)
    }
  }

  // Check if message is from current user
  const isOwnMessage = (message: Message) => {
    return message.sender_type === userType && message.sender_id === userId
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error && messages.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-white dark:bg-gray-900">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
        <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">{error}</p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Go Back
        </button>
      </div>
    )
  }

  const firstMessage = messages[0]

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-3 mb-2">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {firstMessage?.subject}
            </h2>
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <User className="w-4 h-4" />
              <span>
                Conversation with {isOwnMessage(firstMessage) 
                  ? firstMessage.recipient_name 
                  : firstMessage.sender_name}
              </span>
            </div>
          </div>
        </div>
        
        {firstMessage?.student_name && (
          <div className="ml-11 text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium">About:</span> {firstMessage.student_name}
            {firstMessage.class_name && ` (${firstMessage.class_name})`}
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => {
          const isOwn = isOwnMessage(message)
          
          return (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[70%] ${isOwn ? 'items-end' : 'items-start'}`}>
                {/* Message Header */}
                <div className={`flex items-center gap-2 mb-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {isOwn ? 'You' : message.sender_name}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-500">
                    {format(new Date(message.created_at), 'MMM d, h:mm a')}
                  </span>
                </div>

                {/* Message Bubble */}
                <div
                  className={`
                    rounded-lg px-4 py-3 shadow-sm
                    ${isOwn 
                      ? 'bg-blue-600 text-white rounded-br-none' 
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-bl-none'
                    }
                  `}
                >
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {message.body}
                  </p>
                </div>

                {/* Priority Badge (for non-normal priority) */}
                {message.priority !== 'normal' && (
                  <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mt-1`}>
                    <span className={`
                      text-xs px-2 py-1 rounded-full
                      ${message.priority === 'urgent' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : ''}
                      ${message.priority === 'high' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' : ''}
                      ${message.priority === 'low' ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400' : ''}
                    `}>
                      {message.priority.charAt(0).toUpperCase() + message.priority.slice(1)} Priority
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          )
        })}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Error Display */}
      {error && (
        <div className="px-4 py-2 bg-red-50 dark:bg-red-900/20 border-t border-red-200 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Reply Input */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex gap-2">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSendReply()
              }
            }}
            placeholder="Type your reply... (Shift+Enter for new line)"
            rows={3}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <button
            onClick={handleSendReply}
            disabled={sending || !replyText.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 self-end"
          >
            {sending ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <>
                <Send className="w-5 h-5" />
                <span className="hidden sm:inline">Send</span>
              </>
            )}
          </button>
        </div>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}

