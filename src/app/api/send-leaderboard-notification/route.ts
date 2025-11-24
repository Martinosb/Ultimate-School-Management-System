import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'

// Create transporter using environment variables
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
}

export async function POST(request: NextRequest) {
  try {
    const { teacherName, points, allTeacherEmails, awardedParameter, reason } = await request.json()

    console.log('📧 Leaderboard notification request received:', {
      teacherName,
      points,
      emailCount: allTeacherEmails?.length,
      awardedParameter,
      reason
    })

    if (!teacherName || !points || !allTeacherEmails) {
      console.error('❌ Missing required fields for email notification')
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Check if email configuration is available
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('⚠️ Email configuration not found, skipping notification')
      console.log('Missing env vars:', {
        SMTP_HOST: !!process.env.SMTP_HOST,
        SMTP_USER: !!process.env.SMTP_USER,
        SMTP_PASS: !!process.env.SMTP_PASS
      })
      return NextResponse.json({ 
        success: true, 
        message: 'Email configuration not available, notification skipped' 
      })
    }

    console.log('✅ Email configuration found, proceeding with notification')

    const transporter = createTransporter()

    // Fetch current leaderboard data for the email
    const { supabase } = await import('@/lib/supabase')
    const { data: leaderboardData, error: leaderboardError } = await supabase
      .from('teachers_leaderboard')
      .select('name, email, total_points')
      .eq('is_active', true)
      .order('total_points', { ascending: false })

    if (leaderboardError) {
      console.error('Error fetching leaderboard:', leaderboardError)
      return NextResponse.json(
        { error: 'Failed to fetch leaderboard data' },
        { status: 500 }
      )
    }

    // Calculate stats
    const totalTeachers = leaderboardData?.length || 0
    const totalPointsAwarded = leaderboardData?.reduce((sum, teacher) => sum + teacher.total_points, 0) || 0
    const averagePoints = totalTeachers > 0 ? Math.round(totalPointsAwarded / totalTeachers) : 0
    const topPerformer = leaderboardData?.[0]
    const currentDate = new Date().toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })

    // Generate leaderboard HTML for top 10
    const leaderboardHTML = leaderboardData?.slice(0, 10).map((teacher, index) => {
      const position = index + 1
      const isAwardee = teacher.name === teacherName
      const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : `${position}.`
      const bgColor = isAwardee ? 'background: linear-gradient(90deg, #10b981, #059669);' : 
                      position <= 3 ? 'background: linear-gradient(90deg, #f59e0b, #d97706);' : 
                      'background: rgba(255,255,255,0.1);'
      
      return `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; margin: 8px 0; border-radius: 12px; ${bgColor} ${isAwardee ? 'border: 2px solid #fbbf24;' : ''}">
          <div style="display: flex; align-items: center; gap: 12px;">
            <span style="font-size: 18px; font-weight: bold; min-width: 30px;">${medal}</span>
            <span style="font-weight: 600; color: white;">${teacher.name}${isAwardee ? ' 🎉' : ''}</span>
          </div>
          <span style="font-size: 18px; font-weight: bold; color: #fbbf24;">${teacher.total_points} pts</span>
        </div>
      `
    }).join('') || '<p style="text-align: center; color: #d1d5db;">No teachers registered yet.</p>'

    // Email template for leaderboard update notification with full summary
    const htmlTemplate = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Teacher Leaderboard Update</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f8f9fa;
          }
          .container {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 20px;
            padding: 30px;
            color: white;
            text-align: center;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
          }
          .trophy {
            font-size: 60px;
            margin-bottom: 20px;
          }
          .title {
            font-size: 28px;
            font-weight: bold;
            margin-bottom: 15px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
          }
          .points {
            font-size: 48px;
            font-weight: bold;
            color: #ffd700;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
            margin: 20px 0;
          }
          .teacher-name {
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 10px;
          }
          .message {
            font-size: 16px;
            margin-bottom: 25px;
            opacity: 0.9;
          }
          .stats-section {
            background: rgba(255,255,255,0.1);
            border-radius: 15px;
            padding: 20px;
            margin: 25px 0;
            text-align: left;
          }
          .stats-title {
            font-size: 20px;
            font-weight: bold;
            margin-bottom: 15px;
            text-align: center;
            color: #fbbf24;
          }
          .stats-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
            margin-bottom: 20px;
          }
          .stat-item {
            text-align: center;
            background: rgba(255,255,255,0.1);
            padding: 12px;
            border-radius: 10px;
          }
          .stat-number {
            font-size: 24px;
            font-weight: bold;
            color: #fbbf24;
          }
          .stat-label {
            font-size: 12px;
            opacity: 0.8;
            margin-top: 5px;
          }
          .leaderboard-section {
            margin: 25px 0;
            text-align: left;
          }
          .leaderboard-title {
            font-size: 20px;
            font-weight: bold;
            margin-bottom: 15px;
            text-align: center;
            color: #fbbf24;
          }
          .award-details {
            background: rgba(255,255,255,0.1);
            border-radius: 10px;
            padding: 15px;
            margin: 15px 0;
            text-align: left;
          }
          .footer {
            font-size: 14px;
            opacity: 0.8;
            border-top: 1px solid rgba(255,255,255,0.3);
            padding-top: 20px;
            margin-top: 25px;
          }
          .cta {
            background: rgba(255,255,255,0.2);
            border: 2px solid rgba(255,255,255,0.3);
            color: white;
            padding: 12px 25px;
            border-radius: 25px;
            text-decoration: none;
            display: inline-block;
            margin-top: 15px;
            font-weight: 600;
            transition: all 0.3s ease;
          }
          .cta:hover {
            background: rgba(255,255,255,0.3);
            transform: translateY(-2px);
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="trophy">🏆</div>
          <div class="title">Teacher's Golden Leaderboard Update!</div>
          <div class="teacher-name">${teacherName}</div>
          <div class="message">has been awarded</div>
          <div class="points">+${points} points</div>
          
          ${awardedParameter ? `
            <div class="award-details">
              <strong>🎯 Category:</strong> ${awardedParameter}<br>
              ${reason ? `<strong>📝 Reason:</strong> ${reason}<br>` : ''}
              <strong>📅 Date:</strong> ${currentDate}
            </div>
          ` : ''}

          <div class="stats-section">
            <div class="stats-title">📊 Leaderboard Statistics</div>
            <div class="stats-grid">
              <div class="stat-item">
                <div class="stat-number">${totalTeachers}</div>
                <div class="stat-label">Total Teachers</div>
              </div>
              <div class="stat-item">
                <div class="stat-number">${totalPointsAwarded}</div>
                <div class="stat-label">Points Awarded</div>
              </div>
              <div class="stat-item">
                <div class="stat-number">${averagePoints}</div>
                <div class="stat-label">Average Points</div>
              </div>
              <div class="stat-item">
                <div class="stat-number">${topPerformer?.total_points || 0}</div>
                <div class="stat-label">Top Score</div>
              </div>
            </div>
            ${topPerformer ? `
              <div style="text-align: center; margin-top: 10px;">
                <strong>🎖️ Current Leader: ${topPerformer.name}</strong>
              </div>
            ` : ''}
          </div>

          <div class="leaderboard-section">
            <div class="leaderboard-title">🏅 Current Top Rankings</div>
            ${leaderboardHTML}
          </div>

          <div class="message">
            Keep up the excellent work and continue striving for excellence!
          </div>
          
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/teacher/login" class="cta">
            View Full Leaderboard
          </a>
          
          <div class="footer">
            <strong>School Management System</strong><br>
            Excellence in Education • Building Future Leaders<br>
            <em>Sent on ${currentDate}</em>
          </div>
        </div>
      </body>
      </html>
    `

    const textTemplate = `
🏆 Teacher's Golden Leaderboard Update!

${teacherName} has been awarded +${points} points!

${awardedParameter ? `Category: ${awardedParameter}` : ''}
${reason ? `Reason: ${reason}` : ''}
Date: ${currentDate}

📊 LEADERBOARD STATISTICS:
• Total Teachers: ${totalTeachers}
• Total Points Awarded: ${totalPointsAwarded}
• Average Points: ${averagePoints}
• Top Score: ${topPerformer?.total_points || 0}
${topPerformer ? `• Current Leader: ${topPerformer.name}` : ''}

🏅 CURRENT TOP RANKINGS:
${leaderboardData?.slice(0, 10).map((teacher, index) => {
  const position = index + 1
  const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : `${position}.`
  const isAwardee = teacher.name === teacherName
  return `${medal} ${teacher.name}${isAwardee ? ' 🎉' : ''} - ${teacher.total_points} pts`
}).join('\n') || 'No teachers registered yet.'}

Keep up the excellent work and continue striving for excellence!

View the updated leaderboard at: ${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/teacher/login

---
School Management System
Excellence in Education • Building Future Leaders
Sent on ${currentDate}
    `

    // Send email to all registered teachers
    const mailOptions = {
      from: {
        name: 'School Management System - Teacher Leaderboard',
        address: process.env.SMTP_USER!
      },
      to: allTeacherEmails,
      subject: `🏆 Leaderboard Update: ${teacherName} earned +${points} points! | Current Stats Inside`,
      text: textTemplate,
      html: htmlTemplate,
    }

    await transporter.sendMail(mailOptions)

    console.log('✅ Email notification sent successfully to:', allTeacherEmails.length, 'teachers')

    return NextResponse.json({ 
      success: true, 
      message: `Notification sent to ${allTeacherEmails.length} teachers` 
    })

  } catch (error) {
    console.error('❌ Error sending leaderboard notification:', error)
    return NextResponse.json(
      { error: 'Failed to send notification email' },
      { status: 500 }
    )
  }
}
