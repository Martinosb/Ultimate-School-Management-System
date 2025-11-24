/**
 * Migration Script: Hash Existing Plain Text Passwords
 * 
 * This script will:
 * 1. Get all existing class passwords from the database
 * 2. Hash them using bcrypt
 * 3. Update the database with hashed passwords
 * 
 * ⚠️ IMPORTANT: Run this ONLY ONCE after implementing password hashing
 * ⚠️ This will make existing plain text passwords unusable
 */

import { createClient } from '@supabase/supabase-js'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function hashExistingPasswords() {
  try {
    console.log('🔄 Starting password migration...')
    
    // Get all classes with their current passwords
    const { data: classes, error } = await supabase
      .from('class_levels')
      .select('id, class_name, class_password')
    
    if (error) {
      throw error
    }
    
    if (!classes || classes.length === 0) {
      console.log('ℹ️ No classes found in database')
      return
    }
    
    console.log(`📊 Found ${classes.length} classes to migrate`)
    
    for (const classItem of classes) {
      const { id, class_name, class_password } = classItem
      
      // Skip if password is already hashed (bcrypt hashes start with $2a$ or $2b$)
      if (class_password.startsWith('$2a$') || class_password.startsWith('$2b$')) {
        console.log(`⏭️ Skipping ${class_name} - password already hashed`)
        continue
      }
      
      console.log(`🔐 Hashing password for class: ${class_name}`)
      
      // Hash the password
      const hashedPassword = await bcrypt.hash(class_password, 12)
      
      // Update the database
      const { error: updateError } = await supabase
        .from('class_levels')
        .update({ class_password: hashedPassword })
        .eq('id', id)
      
      if (updateError) {
        console.error(`❌ Failed to update ${class_name}:`, updateError.message)
        continue
      }
      
      console.log(`✅ Successfully hashed password for: ${class_name}`)
    }
    
    // Also hash admin password if it exists and is plain text
    console.log('🔄 Checking admin password...')
    
    const { data: adminData, error: adminError } = await supabase
      .from('admin_auth')
      .select('id, password_hash')
      .single()
    
    if (adminError) {
      console.log('ℹ️ No admin password found or error:', adminError.message)
    } else if (adminData) {
      const { id, password_hash } = adminData
      
      // Skip if password is already hashed
      if (password_hash.startsWith('$2a$') || password_hash.startsWith('$2b$')) {
        console.log('⏭️ Admin password already hashed')
      } else {
        console.log('🔐 Hashing admin password...')
        
        // Hash the admin password
        const hashedAdminPassword = await bcrypt.hash(password_hash, 12)
        
        // Update the database
        const { error: adminUpdateError } = await supabase
          .from('admin_auth')
          .update({ password_hash: hashedAdminPassword })
          .eq('id', id)
        
        if (adminUpdateError) {
          console.error('❌ Failed to update admin password:', adminUpdateError.message)
        } else {
          console.log('✅ Successfully hashed admin password')
        }
      }
    }
    
    console.log('🎉 Password migration completed successfully!')
    console.log('⚠️ All plain text passwords have been hashed')
    console.log('⚠️ Users will need to use their original passwords to login')
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  }
}

// Run the migration
hashExistingPasswords()
