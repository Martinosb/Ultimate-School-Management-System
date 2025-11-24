// Test email configuration
const nodemailer = require('nodemailer');
require('dotenv').config({ path: '.env.local' });

const testEmailConfig = async () => {
  console.log('🔍 Testing Email Configuration...\n');
  
  // Check environment variables
  console.log('📋 Environment Variables:');
  console.log(`✓ GMAIL_USER: ${process.env.GMAIL_USER || 'NOT SET'}`);
  console.log(`✓ GMAIL_APP_PASSWORD: ${process.env.GMAIL_APP_PASSWORD ? '***' + process.env.GMAIL_APP_PASSWORD.slice(-4) : 'NOT SET'}`);
  console.log(`✓ NEXT_PUBLIC_APP_URL: ${process.env.NEXT_PUBLIC_APP_URL || 'NOT SET'}`);
  console.log(`✓ Supabase URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL ? 'SET' : 'NOT SET'}`);
  console.log();
  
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
    // Verify connection
    await transporter.verify();
    console.log('✅ Gmail SMTP connection successful!');
    
    // Send test email
    console.log('📤 Sending test email...');
    
    const testEmail = {
      from: `"Herva-Naths School" <${process.env.GMAIL_USER || 'hervanathsonline@gmail.com'}>`,
      to: process.env.GMAIL_USER || 'hervanathsonline@gmail.com', // Send to self for testing
      subject: '🎉 Email Configuration Test - Success!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center;">
            <h1 style="color: white; margin: 0;">🎉 Email Test Successful!</h1>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa; border-radius: 10px; margin-top: 20px;">
            <h2 style="color: #333; margin-top: 0;">Configuration Details:</h2>
            <ul style="color: #666; line-height: 1.6;">
              <li>Gmail Account: ${process.env.GMAIL_USER || 'hervanathsonline@gmail.com'}</li>
              <li>App Password: Configured</li>
              <li>SMTP Service: Gmail</li>
              <li>Status: ✅ Working</li>
            </ul>
            
            <p style="color: #666; margin-bottom: 0;">
              Your school report system is ready to send emails to parents!
            </p>
          </div>
          
          <div style="text-align: center; padding: 20px; color: #999; font-size: 14px;">
            <p>Herva-Naths School - Automated Report System</p>
          </div>
        </div>
      `
    };
    
    const info = await transporter.sendMail(testEmail);
    console.log('✅ Test email sent successfully!');
    console.log(`📧 Message ID: ${info.messageId}`);
    console.log(`📬 Preview URL: ${nodemailer.getTestMessageUrl(info) || 'N/A'}`);
    
  } catch (error) {
    console.log('❌ Email configuration failed!');
    console.log('Error details:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('1. Check that 2FA is enabled on your Google account');
    console.log('2. Generate a new App Password at: https://myaccount.google.com/apppasswords');
    console.log('3. Make sure the App Password has no spaces');
    console.log('4. Update the GMAIL_APP_PASSWORD in .env.local');
  }
}

// Run the test
testEmailConfig()
  .then(() => {
    console.log('\n🏁 Email configuration test completed.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
  });
