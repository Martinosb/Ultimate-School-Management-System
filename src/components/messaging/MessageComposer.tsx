'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { X, Send, AlertTriangle, User, GraduationCap } from 'lucide-react'
import { 
  MessageUserType, 
  MessagePriority, 
  MessageCategory,
  MessageRecipient 
} from '@/types'

interface MessageComposerProps {
  userType: MessageUserType
  userId: string
  userName: string
  onClose: () => void
  onSent: () => void
  replyTo?: {
    messageId: string
    recipientType: MessageUserType
    recipientId: string
    recipientName: string
    subject: string
  }
}

export default function MessageComposer({ 
  userType, 
  userId, 
  userName,
  onClose,
  onSent,
  replyTo
}: MessageComposerProps) {
  const [recipientType, setRecipientType] = useState<MessageUserType>(
    replyTo?.recipientType || 'admin'
  )
  const [recipientId, setRecipientId] = useState(replyTo?.recipientId || '')
  const [recipientName, setRecipientName] = useState(replyTo?.recipientName || '')
  const [subject, setSubject] = useState(replyTo ? `Re: ${replyTo.subject}` : '')
  const [body, setBody] = useState('')
  const [priority, setPriority] = useState<MessagePriority>('normal')
  const [category, setCategory] = useState<MessageCategory>('general')
  const [studentId, setStudentId] = useState('')
  const [studentName, setStudentName] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  
  const [availableRecipients, setAvailableRecipients] = useState<MessageRecipient[]>([])
  const [loadingRecipients, setLoadingRecipients] = useState(false)

  // Fetch available recipients based on user type
  const fetchRecipients = async (type: MessageUserType) => {
    setLoadingRecipients(true)
    try {
      // For now, we'll handle this based on user type
      // In a full implementation, you'd have an API endpoint for this
      
      if (type === 'admin') {
        // Admin can be messaged by anyone
        setAvailableRecipients([{
          type: 'admin',
          id: 'admin',
          name: 'School Administrator'
        }])
      } else if (type === 'parent' && userType === 'teacher') {
        // TODO: Fetch parents from student_report table for teacher's class
        // This would be implemented with a proper API endpoint
      } else if (type === 'teacher' && userType === 'parent') {
        // TODO: Fetch teachers of parent's children
        // This would be implemented with a proper API endpoint
      }
    } catch (error) {
      console.error('Error fetching recipients:', error)
    } finally {
      setLoadingRecipients(false)
    }
  }

  useEffect(() => {
    if (!replyTo && recipientType) {
      fetchRecipients(recipientType)
    }
  }, [recipientType, replyTo])

  // Send message
  const handleSend = async () => {
    // Validation
    if (!recipientId || !subject || !body) {
      setError('Please fill in all required fields')
      return
    }

    if (recipientId === userId && userType === recipientType) {
      setError('You cannot send a message to yourself')
      return
    }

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
          subject,
          body,
          recipient_type: recipientType,
          recipient_id: recipientId,
          recipient_name: recipientName,
          student_id: studentId || undefined,
          student_name: studentName || undefined,
          parent_message_id: replyTo?.messageId,
          priority,
          category,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        onSent()
        onClose()
      } else {
        setError(result.error || 'Failed to send message')
      }
    } catch (error) {
      console.error('Error sending message:', error)
      setError('An error occurred while sending the message')
    } finally {
      setSending(false)
    }
  }

  // Get available recipient types based on sender type
  const getAvailableRecipientTypes = (): MessageUserType[] => {
    if (userType === 'admin') {
      return ['teacher', 'parent']
    } else if (userType === 'teacher') {
      return ['admin', 'parent']
    } else {
      return ['admin', 'teacher']
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white dark:bg-gray-900 rounded-lg shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {replyTo ? 'Reply to Message' : 'Compose Message'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-700 dark:text-red-400">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            {/* Recipient Type */}
            {!replyTo && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Recipient Type *
                </label>
                <select
                  value={recipientType}
                  onChange={(e) => {
                    setRecipientType(e.target.value as MessageUserType)
                    setRecipientId('')
                    setRecipientName('')
                  }}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  {getAvailableRecipientTypes().map((type) => (
                    <option key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Recipient ID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Recipient {recipientType === 'admin' ? '' : 'Email'} *
              </label>
              {recipientType === 'admin' ? (
                <input
                  type="text"
                  value="School Administrator"
                  disabled
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              ) : (
                <input
                  type="email"
                  value={recipientId}
                  onChange={(e) => setRecipientId(e.target.value)}
                  placeholder={`Enter ${recipientType} email address`}
                  disabled={!!replyTo}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 dark:disabled:bg-gray-700"
                />
              )}
            </div>

            {/* Subject */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Subject *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter message subject"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Category */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MessageCategory)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="general">General</option>
                  <option value="academic">Academic</option>
                  <option value="behavioral">Behavioral</option>
                  <option value="attendance">Attendance</option>
                  <option value="administrative">Administrative</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as MessagePriority)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            {/* Student Context (Optional) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Related to Student (Optional)
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Student name (if message is about a specific student)"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Message Body */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Message *
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Type your message here..."
                rows={8}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 resize-none"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {body.length} characters
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
          <button
            onClick={onClose}
            disabled={sending}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={sending || !recipientId || !subject || !body}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {sending ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Sending...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Send Message
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

