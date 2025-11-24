import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { SendMessageRequest, MessageUserType } from '@/types'

/**
 * POST /api/messages/send
 * Send a new message
 */
export async function POST(request: NextRequest) {
  try {
    const body: SendMessageRequest = await request.json()

    // Validate required fields
    if (!body.subject || !body.body || !body.recipient_type || !body.recipient_id) {
      return NextResponse.json(
        { error: 'Missing required fields: subject, body, recipient_type, recipient_id' },
        { status: 400 }
      )
    }

    // Get sender information from session/headers
    const senderType = request.headers.get('X-User-Type') as MessageUserType
    const senderId = request.headers.get('X-User-Id')
    const senderName = request.headers.get('X-User-Name')

    if (!senderType || !senderId || !senderName) {
      return NextResponse.json(
        { error: 'Unauthorized: Missing authentication headers' },
        { status: 401 }
      )
    }

    // Validate sender-recipient permission
    const hasPermission = await validateMessagePermission(
      senderType,
      senderId,
      body.recipient_type,
      body.recipient_id,
      body.student_id,
      body.class_id
    )

    if (!hasPermission) {
      return NextResponse.json(
        { error: 'You do not have permission to send a message to this recipient' },
        { status: 403 }
      )
    }

    // Get or create thread_id
    const { data: threadData, error: threadError } = await supabase.rpc(
      'get_or_create_thread_id',
      {
        p_sender_type: senderType,
        p_sender_id: senderId,
        p_recipient_type: body.recipient_type,
        p_recipient_id: body.recipient_id,
        p_student_id: body.student_id || null,
      }
    )

    if (threadError) {
      console.error('Error creating thread:', threadError)
      return NextResponse.json(
        { error: 'Failed to create message thread' },
        { status: 500 }
      )
    }

    const threadId = threadData

    // Insert the message
    const { data: message, error: insertError } = await supabase
      .from('messages')
      .insert({
        subject: body.subject,
        body: body.body,
        sender_type: senderType,
        sender_id: senderId,
        sender_name: senderName,
        recipient_type: body.recipient_type,
        recipient_id: body.recipient_id,
        recipient_name: body.recipient_name || null,
        student_id: body.student_id || null,
        student_name: body.student_name || null,
        class_id: body.class_id || null,
        class_name: body.class_name || null,
        parent_message_id: body.parent_message_id || null,
        thread_id: threadId,
        priority: body.priority || 'normal',
        category: body.category || 'general',
        attachments: body.attachments || [],
      })
      .select()
      .single()

    if (insertError) {
      console.error('Error inserting message:', insertError)
      return NextResponse.json(
        { error: 'Failed to send message' },
        { status: 500 }
      )
    }

    // Create notification for recipient
    await supabase.from('message_notifications').insert({
      message_id: message.id,
      user_type: body.recipient_type,
      user_id: body.recipient_id,
      notification_type: body.parent_message_id ? 'reply' : 'new_message',
    })

    return NextResponse.json({
      success: true,
      data: message,
      message: 'Message sent successfully',
    })
  } catch (error) {
    console.error('Error sending message:', error)
    return NextResponse.json(
      { error: 'An error occurred while sending the message' },
      { status: 500 }
    )
  }
}

/**
 * Validate if sender has permission to message recipient
 */
async function validateMessagePermission(
  senderType: MessageUserType,
  senderId: string,
  recipientType: MessageUserType,
  recipientId: string,
  studentId?: string,
  classId?: string
): Promise<boolean> {
  // Admin can message anyone
  if (senderType === 'admin') {
    return true
  }

  // Teachers can message admin
  if (senderType === 'teacher' && recipientType === 'admin') {
    return true
  }

  // Teachers can message parents of students in their class
  if (senderType === 'teacher' && recipientType === 'parent') {
    if (!classId) {
      return false
    }

    // Verify teacher has access to this class
    const { data: classData } = await supabase
      .from('class_levels')
      .select('id')
      .eq('id', classId)
      .single()

    if (!classData) {
      return false
    }

    // Verify parent has a student in this class
    const { data: studentData } = await supabase
      .from('student_report')
      .select('id')
      .eq('class_level_id', classId)
      .or(`parent_email_1.eq.${recipientId},parent_email_2.eq.${recipientId}`)
      .limit(1)

    return studentData && studentData.length > 0
  }

  // Parents can message admin
  if (senderType === 'parent' && recipientType === 'admin') {
    return true
  }

  // Parents can message teachers of their children
  if (senderType === 'parent' && recipientType === 'teacher') {
    // Get parent's children
    const { data: children } = await supabase
      .from('student_report')
      .select('class_level_id')
      .or(`parent_email_1.eq.${senderId},parent_email_2.eq.${senderId}`)

    if (!children || children.length === 0) {
      return false
    }

    // If classId provided, verify it matches one of the children's classes
    if (classId) {
      return children.some((child) => child.class_level_id === classId)
    }

    return true
  }

  return false
}

