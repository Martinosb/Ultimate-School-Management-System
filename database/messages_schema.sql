-- =====================================================
-- MESSAGING SYSTEM SCHEMA
-- =====================================================
-- This schema enables communication between:
-- - Parents ↔ Teachers
-- - Parents ↔ Admins
-- - Teachers ↔ Admins
-- =====================================================

-- =====================================================
-- 1. MESSAGES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Message Content
  subject VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  
  -- Sender Information (polymorphic approach)
  sender_type VARCHAR(20) NOT NULL CHECK (sender_type IN ('admin', 'teacher', 'parent')),
  sender_id VARCHAR(255) NOT NULL,  -- email for parent/teacher, 'admin' for admin
  sender_name VARCHAR(255) NOT NULL,
  
  -- Recipient Information
  recipient_type VARCHAR(20) NOT NULL CHECK (recipient_type IN ('admin', 'teacher', 'parent')),
  recipient_id VARCHAR(255) NOT NULL,  -- email for parent/teacher, 'admin' for admin
  recipient_name VARCHAR(255),
  
  -- Message Context (for linking to students/classes)
  student_id UUID,  -- Reference to student_report if message is about a specific student
  student_name VARCHAR(255),  -- Cached for performance
  class_id UUID REFERENCES class_levels(id),  -- Reference to class if relevant
  class_name VARCHAR(255),  -- Cached for performance
  
  -- Thread Management
  parent_message_id UUID REFERENCES messages(id) ON DELETE SET NULL,  -- For reply threads
  thread_id UUID,  -- Group related messages in a conversation
  
  -- Status Tracking
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMP WITH TIME ZONE,
  
  -- Priority and Category
  priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  category VARCHAR(50) DEFAULT 'general' CHECK (category IN ('academic', 'behavioral', 'administrative', 'general', 'attendance', 'fees')),
  
  -- Attachments (optional - stores URLs to Supabase storage)
  attachments JSONB DEFAULT '[]'::jsonb,
  -- Example: [{"name": "report.pdf", "url": "https://...", "type": "application/pdf", "size": 12345}]
  
  -- Soft Delete (messages can be deleted by sender or recipient)
  is_deleted_by_sender BOOLEAN DEFAULT false,
  is_deleted_by_recipient BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 2. INDEXES FOR PERFORMANCE
-- =====================================================
-- Index for finding messages sent by a user
CREATE INDEX IF NOT EXISTS idx_messages_sender 
ON messages(sender_type, sender_id, created_at DESC) 
WHERE is_deleted_by_sender = false;

-- Index for finding messages received by a user
CREATE INDEX IF NOT EXISTS idx_messages_recipient 
ON messages(recipient_type, recipient_id, created_at DESC) 
WHERE is_deleted_by_recipient = false;

-- Index for unread messages
CREATE INDEX IF NOT EXISTS idx_messages_unread 
ON messages(recipient_type, recipient_id, is_read) 
WHERE is_read = false AND is_deleted_by_recipient = false;

-- Index for thread conversations
CREATE INDEX IF NOT EXISTS idx_messages_thread 
ON messages(thread_id, created_at ASC);

-- Index for student-related messages
CREATE INDEX IF NOT EXISTS idx_messages_student 
ON messages(student_id, created_at DESC) 
WHERE student_id IS NOT NULL;

-- Index for class-related messages
CREATE INDEX IF NOT EXISTS idx_messages_class 
ON messages(class_id, created_at DESC) 
WHERE class_id IS NOT NULL;

-- Composite index for inbox queries
CREATE INDEX IF NOT EXISTS idx_messages_inbox 
ON messages(recipient_type, recipient_id, is_read, priority, created_at DESC);

-- =====================================================
-- 3. MESSAGE NOTIFICATIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS message_notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  user_type VARCHAR(20) NOT NULL CHECK (user_type IN ('admin', 'teacher', 'parent')),
  user_id VARCHAR(255) NOT NULL,
  notification_type VARCHAR(50) DEFAULT 'new_message' CHECK (notification_type IN ('new_message', 'reply', 'mention')),
  is_sent BOOLEAN DEFAULT false,
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Prevent duplicate notifications
  UNIQUE(message_id, user_type, user_id)
);

CREATE INDEX IF NOT EXISTS idx_message_notifications_user 
ON message_notifications(user_type, user_id, is_sent);

-- =====================================================
-- 4. HELPER FUNCTIONS
-- =====================================================

-- Function to get unread message count for a user
CREATE OR REPLACE FUNCTION get_unread_count(
  p_user_type VARCHAR(20),
  p_user_id VARCHAR(255)
)
RETURNS INTEGER AS $$
DECLARE
  unread_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO unread_count
  FROM messages
  WHERE recipient_type = p_user_type
    AND recipient_id = p_user_id
    AND is_read = false
    AND is_deleted_by_recipient = false;
    
  RETURN unread_count;
END;
$$ LANGUAGE plpgsql;

-- Function to mark message as read
CREATE OR REPLACE FUNCTION mark_message_read(p_message_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE messages
  SET is_read = true,
      read_at = NOW(),
      updated_at = NOW()
  WHERE id = p_message_id
    AND is_read = false;
END;
$$ LANGUAGE plpgsql;

-- Function to get or create thread_id
CREATE OR REPLACE FUNCTION get_or_create_thread_id(
  p_sender_type VARCHAR(20),
  p_sender_id VARCHAR(255),
  p_recipient_type VARCHAR(20),
  p_recipient_id VARCHAR(255),
  p_student_id UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  existing_thread_id UUID;
  new_thread_id UUID;
BEGIN
  -- Try to find existing thread between these two users
  SELECT thread_id INTO existing_thread_id
  FROM messages
  WHERE (
      (sender_type = p_sender_type AND sender_id = p_sender_id 
       AND recipient_type = p_recipient_type AND recipient_id = p_recipient_id)
      OR
      (sender_type = p_recipient_type AND sender_id = p_recipient_id 
       AND recipient_type = p_sender_type AND recipient_id = p_sender_id)
    )
    AND (p_student_id IS NULL OR student_id = p_student_id)
    AND thread_id IS NOT NULL
  ORDER BY created_at DESC
  LIMIT 1;
  
  -- If found, return it
  IF existing_thread_id IS NOT NULL THEN
    RETURN existing_thread_id;
  END IF;
  
  -- Otherwise, create new thread_id
  new_thread_id := gen_random_uuid();
  RETURN new_thread_id;
END;
$$ LANGUAGE plpgsql;

-- Function to soft delete message
CREATE OR REPLACE FUNCTION delete_message(
  p_message_id UUID,
  p_user_type VARCHAR(20),
  p_user_id VARCHAR(255)
)
RETURNS BOOLEAN AS $$
DECLARE
  message_record RECORD;
BEGIN
  -- Get the message
  SELECT * INTO message_record FROM messages WHERE id = p_message_id;
  
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  
  -- Determine if user is sender or recipient
  IF message_record.sender_type = p_user_type AND message_record.sender_id = p_user_id THEN
    UPDATE messages SET is_deleted_by_sender = true WHERE id = p_message_id;
  ELSIF message_record.recipient_type = p_user_type AND message_record.recipient_id = p_user_id THEN
    UPDATE messages SET is_deleted_by_recipient = true WHERE id = p_message_id;
  ELSE
    RETURN false;  -- User not authorized
  END IF;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 5. TRIGGER: Update timestamp on message update
-- =====================================================
CREATE OR REPLACE FUNCTION update_message_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_message_timestamp
BEFORE UPDATE ON messages
FOR EACH ROW
EXECUTE FUNCTION update_message_timestamp();

-- =====================================================
-- 6. SAMPLE QUERIES FOR REFERENCE
-- =====================================================

-- Get inbox for a user (with pagination)
-- SELECT * FROM messages 
-- WHERE recipient_type = 'parent' 
--   AND recipient_id = 'parent@example.com' 
--   AND is_deleted_by_recipient = false
-- ORDER BY created_at DESC
-- LIMIT 20 OFFSET 0;

-- Get sent messages for a user
-- SELECT * FROM messages 
-- WHERE sender_type = 'teacher' 
--   AND sender_id = 'teacher@example.com' 
--   AND is_deleted_by_sender = false
-- ORDER BY created_at DESC;

-- Get conversation thread
-- SELECT * FROM messages 
-- WHERE thread_id = 'some-uuid' 
-- ORDER BY created_at ASC;

-- Get unread count
-- SELECT get_unread_count('parent', 'parent@example.com');

-- Search messages
-- SELECT * FROM messages 
-- WHERE recipient_type = 'admin' 
--   AND recipient_id = 'admin' 
--   AND is_deleted_by_recipient = false
--   AND (subject ILIKE '%search%' OR body ILIKE '%search%')
-- ORDER BY created_at DESC;

