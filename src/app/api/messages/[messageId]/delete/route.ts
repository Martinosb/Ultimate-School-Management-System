import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { MessageUserType } from '@/types'

/**
 * DELETE /api/messages/[messageId]/delete
 * Soft delete a message for the current user
 */
export async function DELETE(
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

    // Call the delete_message function
    const { data, error } = await supabase.rpc('delete_message', {
      p_message_id: messageId,
      p_user_type: userType,
      p_user_id: userId,
    })

    if (error) {
      console.error('Error deleting message:', error)
      return NextResponse.json(
        { error: 'Failed to delete message' },
        { status: 500 }
      )
    }

    if (!data) {
      return NextResponse.json(
        { error: 'Message not found or you do not have permission to delete it' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Message deleted successfully',
    })
  } catch (error) {
    console.error('Error in delete route:', error)
    return NextResponse.json(
      { error: 'An error occurred while deleting the message' },
      { status: 500 }
    )
  }
}

