import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { MessageUserType } from '@/types'

/**
 * GET /api/messages/sent
 * Get sent messages for the authenticated user
 * Query params: page, limit, priority, category, search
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

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const priority = searchParams.get('priority')
    const category = searchParams.get('category')
    const search = searchParams.get('search')

    const offset = (page - 1) * limit

    // Build query
    let query = supabase
      .from('messages')
      .select('*', { count: 'exact' })
      .eq('sender_type', userType)
      .eq('sender_id', userId)
      .eq('is_deleted_by_sender', false)

    // Apply filters
    if (priority) {
      query = query.eq('priority', priority)
    }

    if (category) {
      query = query.eq('category', category)
    }

    if (search) {
      query = query.or(`subject.ilike.%${search}%,body.ilike.%${search}%`)
    }

    // Execute query with pagination
    const { data: messages, error, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) {
      console.error('Error fetching sent messages:', error)
      return NextResponse.json(
        { error: 'Failed to fetch sent messages' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        messages: messages || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit),
        },
      },
    })
  } catch (error) {
    console.error('Error in sent messages route:', error)
    return NextResponse.json(
      { error: 'An error occurred while fetching sent messages' },
      { status: 500 }
    )
  }
}

