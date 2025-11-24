// Test email configu  const transporter = nodemailer.createTransporter({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER || 'hervanathsonline@gmail.com',
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });const nodemailer = require('nodemailer');
require('dotenv').config({ path: '.env.local' });

const testEmailConfig = async () => {
  console.log('🔍 Testing Email Configuration...\n');
  
  // Check environment variables
  console.log('📋 Environment Variables:');
  console.log(`✓ GMAIL_APP_PASSWORD: ${process.env.GMAIL_APP_PASSWORD ? '***' + process.env.GMAIL_APP_PASSWORD.slice(-4) : 'NOT SET'}`);
  console.log(`✓ NEXT_PUBLIC_APP_URL: ${process.env.NEXT_PUBLIC_APP_URL || 'NOT SET'}`);
  console.log(`✓ Supabase URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL ? 'SET' : 'NOT SET'}\n`);
  
  if (!process.env.GMAIL_APP_PASSWORD) {
    console.log('❌ Gmail App Password is missing!');
    return;
  }
  
  // Test Gmail connection
  console.log('📧 Testing Gmail SMTP Connection...');
  
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER || 'hervanathsonline@gmail.com',
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
  
  try {
    await transporter.verify();
    console.log('✅ Gmail SMTP connection successful!');
    
    // Test sending a simple email to yourself
    console.log('\n📤 Sending test email...');
    
    const testEmailHtml = `
      <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px;">
          <h2 style="color: #333; text-align: center;">🎉 Email Configuration Test</h2>
          <p style="color: #666;">This is a test email to verify that your email configuration is working correctly.</p>
          <div style="background-color: #e8f5e8; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #2d5016; margin: 0;">✅ Configuration Status:</h3>
            <ul style="color: #2d5016; margin: 10px 0;">
              <li>Gmail SMTP: Connected</li>
              <li>Sender Email: martinosb2023@gmail.com</li>
              <li>App Password: Configured</li>
              <li>Timestamp: ${new Date().toLocaleString()}</li>
            </ul>
          </div>
          <p style="color: #666; font-size: 14px; text-align: center; margin-top: 30px;">
            You can now send parent notification emails from your school reports application!
          </p>
        </div>
      </div>
    `;
    
    const mailOptions = {
      from: {
        name: 'Herva-Naths School Reports',
        address: 'martinosb2023@gmail.com'
      },
      to: 'martinosb2023@gmail.com', // Send test email to yourself
      subject: '🧪 Email Configuration Test - School Reports System',
      html: testEmailHtml,
    };
    
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Test email sent successfully!');
    console.log(`📧 Message ID: ${result.messageId}`);
    console.log('📬 Check your inbox (martinosb2023@gmail.com) for the test email.');
    
  } catch (error) {
    console.log('❌ Email configuration failed!');
    console.log('Error details:', error.message);
    
    if (error.message.includes('Invalid login')) {
      console.log('\n🔧 Troubleshooting:');
      console.log('1. Check that 2FA is enabled on your Google account');
      console.log('2. Generate a new App Password at: https://myaccount.google.com/apppasswords');
      console.log('3. Make sure the App Password has no spaces');
      console.log('4. Update the GMAIL_APP_PASSWORD in .env.local');
    }
  }
};

testEmailConfig();
