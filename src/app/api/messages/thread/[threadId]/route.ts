import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { MessageUserType } from '@/types'

/**
 * GET /api/messages/thread/[threadId]
 * Get all messages in a thread/conversation
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { threadId: string } }
) {
  try {
    // Get user information from headers
    const userType = request.headers.get('X-User-Type') as MessageUserType
    const userId = request.headers.get('X-User-Id')

    if (!userType || !userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Missing authentication headers' },
        { status: 401 }
      )
    }

    const { threadId } = params

    // Get all messages in the thread
    const { data: messages, error } = await supabase
      .from('messages')
      .select('*')
      .eq('thread_id', threadId)
      .or(
        `and(sender_type.eq.${userType},sender_id.eq.${userId},is_deleted_by_sender.eq.false),` +
        `and(recipient_type.eq.${userType},recipient_id.eq.${userId},is_deleted_by_recipient.eq.false)`
      )
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Error fetching thread:', error)
      return NextResponse.json(
        { error: 'Failed to fetch message thread' },
        { status: 500 }
      )
    }

    if (!messages || messages.length === 0) {
      return NextResponse.json(
        { error: 'Thread not found or you do not have access' },
        { status: 404 }
      )
    }

    // Mark all unread messages in this thread as read for current user
    const unreadMessageIds = messages
      .filter(
        (msg) =>
          msg.recipient_type === userType &&
          msg.recipient_id === userId &&
          !msg.is_read
      )
      .map((msg) => msg.id)

    if (unreadMessageIds.length > 0) {
      await supabase
        .from('messages')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .in('id', unreadMessageIds)
    }

    // Determine participants
    const firstMessage = messages[0]
    const participants = {
      sender: {
        type: firstMessage.sender_type,
        id: firstMessage.sender_id,
        name: firstMessage.sender_name,
      },
      recipient: {
        type: firstMessage.recipient_type,
        id: firstMessage.recipient_id,
        name: firstMessage.recipient_name || 'Unknown',
      },
    }

    return NextResponse.json({
      success: true,
      data: {
        thread_id: threadId,
        messages,
        participants,
        total_messages: messages.length,
      },
    })
  } catch (error) {
    console.error('Error in thread route:', error)
    return NextResponse.json(
      { error: 'An error occurred while fetching the thread' },
      { status: 500 }
    )
  }
}

