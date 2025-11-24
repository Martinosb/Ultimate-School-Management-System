import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { MessageUserType } from '@/types'

/**
 * PUT /api/messages/[messageId]/read
 * Mark a message as read or unread
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { messageId: string } }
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

    const { messageId } = params
    const { isRead } = await request.json()

    // Verify the user is the recipient of this message
    const { data: message, error: fetchError } = await supabase
      .from('messages')
      .select('*')
      .eq('id', messageId)
      .eq('recipient_type', userType)
      .eq('recipient_id', userId)
      .single()

    if (fetchError || !message) {
      return NextResponse.json(
        { error: 'Message not found or you do not have access' },
        { status: 404 }
      )
    }

    // Update read status
    const { error: updateError } = await supabase
      .from('messages')
      .update({
        is_read: isRead,
        read_at: isRead ? new Date().toISOString() : null,
      })
      .eq('id', messageId)

    if (updateError) {
      console.error('Error updating read status:', updateError)
      return NextResponse.json(
        { error: 'Failed to update message status' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: `Message marked as ${isRead ? 'read' : 'unread'}`,
    })
  } catch (error) {
    console.error('Error in read status route:', error)
    return NextResponse.json(
      { error: 'An error occurred while updating message status' },
      { status: 500 }
    )
  }
}

