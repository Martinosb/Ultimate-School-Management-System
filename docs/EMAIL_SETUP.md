# Email Setup Instructions

## 🎯 Overview
This feature allows teachers to send professional emails to parents with instructions on how to access their children's reports through the web application.

## 📧 Gmail App Password Setup

To use Gmail for sending emails, you need to set up an "App Password":

### Step 1: Enable 2-Factor Authentication
1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable 2-Factor Authentication if not already enabled

### Step 2: Generate App Password
1. Go to [App Passwords](https://myaccount.google.com/apppasswords)
2. Select "Mail" as the app
3. Select your device
4. Click "Generate"
5. Copy the 16-character password (without spaces)

### Step 3: Update Environment Variables
1. Open `.env.local` file
2. Replace `your_gmail_app_password_here` with your actual app password:
   ```
   GMAIL_APP_PASSWORD=abcdabcdabcdabcd
   ```

## 🚀 How to Use

### For Teachers:
1. Login to teacher dashboard
2. Click on "Email Reports" card
3. Select students whose parents you want to notify
4. The system automatically loads parent emails from the database
5. You can edit email addresses if needed
6. Click "Send Reports" to send emails

### For Parents:
1. Parents receive a beautiful email with:
   - School branding
   - Instructions on how to access reports
   - Direct link to the web application
   - Their login email address
2. They click the link in the email
3. Go to the parent login page
4. Enter their email address
5. Access their children's reports

## 📋 Features

### Email Template Includes:
- Professional school branding
- Clear step-by-step instructions
- Direct link to the web application
- Parent's email address highlighted
- Contact information for help
- Responsive design for mobile devices

### Smart Email Handling:
- Automatically uses parent emails from student records
- Supports both primary and secondary parent emails
- Groups multiple children per parent into single email
- Prevents duplicate emails to the same parent
- Shows secondary parent email information

### Security:
- Uses secure Gmail SMTP with app passwords
- No sensitive data in email content
- Parents use their email as login credential

## 🔧 Technical Details

### API Endpoint
- **URL**: `/api/send-parent-email`
- **Method**: POST
- **Payload**: 
  ```json
  {
    "emailAddresses": [
      {
        "email": "parent@example.com",
        "studentNames": ["John Doe", "Jane Doe"]
      }
    ]
  }
  ```

### Environment Variables Required:
```env
GMAIL_APP_PASSWORD=your_16_character_app_password
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## 🎨 Email Design
The email template features:
- Modern gradient header with school branding
- Clear step-by-step instructions
- Prominent call-to-action button
- Help section for troubleshooting
- Professional footer
- Mobile-responsive design

## 🔍 Testing
1. Make sure your Gmail app password is correctly set
2. Test with a small group first
3. Check spam folders if emails don't arrive
4. Verify the app URL is correct for your deployment

## ⚠️ Important Notes
- Gmail has daily sending limits (500 emails/day for free accounts)
- Always test with your own email first
- Keep the sender email (martinosb2023@gmail.com) professional
- For production, consider using a dedicated email service like SendGrid or AWS SES for higher volumes

## 🎯 Next Steps
1. Set up your Gmail app password
2. Test the email functionality
3. Train teachers on how to use the feature
4. Consider setting up automated email notifications when reports are generated
