import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import { supabase } from '@/lib/supabase'

// Create transporter for Gmail SMTP
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER || 'hervanathsonline@gmail.com',
    pass: process.env.GMAIL_APP_PASSWORD, // Gmail App Password from environment variables
  },
})

// Beautiful HTML email template
const createEmailTemplate = (parentEmail: string, studentNames: string[], schoolName: string = 'Herva-Naths School') => {
  const studentList = studentNames.map(name => `<li style="margin: 5px 0; color: #555;">${name}</li>`).join('')
  
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Academic Reports Available</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">
                    🎓 Academic Reports Available
                </h1>
                <p style="color: #e2e8f0; margin: 10px 0 0 0; font-size: 16px;">
                    ${schoolName}
                </p>
            </div>
            
            <!-- Main Content -->
            <div style="padding: 40px 30px;">
                <h2 style="color: #2d3748; margin: 0 0 20px 0; font-size: 24px;">
                    Dear Parent/Guardian,
                </h2>
                
                <p style="color: #4a5568; line-height: 1.6; margin: 0 0 20px 0; font-size: 16px;">
                    We are pleased to inform you that the academic reports for your child(ren) are now available for viewing online.
                </p>
                
                <div style="background-color: #edf2f7; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <h3 style="color: #2d3748; margin: 0 0 15px 0; font-size: 18px;">
                        📋 Reports Available For:
                    </h3>
                    <ul style="margin: 0; padding-left: 20px;">
                        ${studentList}
                    </ul>
                </div>
                
                <h3 style="color: #2d3748; margin: 30px 0 15px 0; font-size: 20px;">
                    📱 How to Access Your Child's Reports:
                </h3>
                
                <ol style="color: #4a5568; line-height: 1.8; padding-left: 20px; font-size: 16px;">
                    <li style="margin: 10px 0;">Click the "Access Reports" button below</li>
                    <li style="margin: 10px 0;">Enter your email address: <strong style="color: #667eea;">${parentEmail}</strong></li>
                    <li style="margin: 10px 0;">Click "Access Reports" to view your dashboard</li>
                    <li style="margin: 10px 0;">View and download your child's reports</li>
                </ol>
                
                <!-- Call to Action Button -->
                <div style="text-align: center; margin: 40px 0;">
                    <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/parent/access" 
                       style="display: inline-block; background: linear-gradient(135deg, #f97316 0%, #dc2626 100%); 
                              color: #ffffff; text-decoration: none; padding: 15px 30px; 
                              border-radius: 8px; font-weight: bold; font-size: 16px; 
                              box-shadow: 0 4px 15px rgba(249, 115, 22, 0.4);">
                        🔗 Access Reports Now
                    </a>
                </div>
                
                <div style="background-color: #e6fffa; border-left: 4px solid #38b2ac; padding: 20px; margin: 30px 0;">
                    <h4 style="color: #234e52; margin: 0 0 10px 0; font-size: 16px;">
                        💡 Need Help?
                    </h4>
                    <p style="color: #234e52; margin: 0; font-size: 14px;">
                        If you experience any difficulties accessing the reports or have questions, 
                        please contact the school office or reply to this email.
                    </p>
                </div>
                
                <p style="color: #4a5568; line-height: 1.6; margin: 30px 0 0 0; font-size: 16px;">
                    Thank you for your continued support of your child's education.
                </p>
                
                <p style="color: #4a5568; margin: 20px 0 0 0; font-size: 16px;">
                    Best regards,<br>
                    <strong style="color: #2d3748;">${schoolName} Administration</strong>
                </p>
            </div>
            
            <!-- Footer -->
            <div style="background-color: #f7fafc; padding: 20px 30px; border-top: 1px solid #e2e8f0;">
                <p style="color: #718096; margin: 0; font-size: 12px; text-align: center;">
                    This is an automated message from ${schoolName}. Please do not reply to this email.
                </p>
                <p style="color: #718096; margin: 5px 0 0 0; font-size: 12px; text-align: center;">
                    If you need assistance, please contact the school directly.
                </p>
            </div>
        </div>
    </body>
    </html>
  `
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { emailAddresses } = body

    if (!emailAddresses || !Array.isArray(emailAddresses) || emailAddresses.length === 0) {
      return NextResponse.json(
        { error: 'Email addresses are required' },
        { status: 400 }
      )
    }

    // Get school settings for school name
    const { data: schoolSettings } = await supabase
      .from('school_settings')
      .select('school_name')
      .limit(1)
      .single()

    const schoolName = schoolSettings?.school_name || 'Herva-Naths School'
    
    const emailPromises = emailAddresses.map(async (emailData: { email: string; studentNames: string[] }) => {
      const { email, studentNames } = emailData
      
      if (!email || !studentNames || studentNames.length === 0) {
        throw new Error('Invalid email data')
      }

      const htmlContent = createEmailTemplate(email, studentNames, schoolName)

      const mailOptions = {
        from: {
          name: schoolName,
          address: process.env.GMAIL_USER || 'hervanathsonline@gmail.com'
        },
        to: email,
        subject: `📚 Academic Reports Available - ${schoolName}`,
        html: htmlContent,
      }

      return transporter.sendMail(mailOptions)
    })

    await Promise.all(emailPromises)

    return NextResponse.json({
      success: true,
      message: `Successfully sent emails to ${emailAddresses.length} recipients`,
    })

  } catch (error) {
    console.error('Email sending error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to send emails',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
