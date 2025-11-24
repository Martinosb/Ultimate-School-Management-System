import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { MessageUserType } from '@/types'

/**
 * GET /api/messages/unread-count
 * Get unread message count for the authenticated user
 */
export async function GET(request: NextRequest) {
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

    // Get unread count using the database function
    const { data: unreadCount, error } = await supabase.rpc('get_unread_count', {
      p_user_type: userType,
      p_user_id: userId,
    })

    if (error) {
      console.error('Error fetching unread count:', error)
      return NextResponse.json(
        { error: 'Failed to fetch unread count' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        unreadCount: unreadCount || 0,
      },
    })
  } catch (error) {
    console.error('Error in unread count route:', error)
    return NextResponse.json(
      { error: 'An error occurred while fetching unread count' },
      { status: 500 }
    )
  }
}

