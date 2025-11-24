// Test the actual parent notification email API
const { default: fetch } = require('node-fetch');
require('dotenv').config({ path: '.env.local' });

const testParentNotification = async () => {
  console.log('🎯 Testing Parent Notification Email Flow...\n');
  
  // Test data - using your actual students
  const testEmailData = {
    emailAddresses: [
      {
        email: 'martinosb2023@gmail.com',
        studentNames: ['KWAKWO DUA', 'Tutu']
      }
    ],
    studentInfo: {
      className: 'BASIC 5',
      classId: '5f280030-2932-44da-8038-b15a81fdf98a'
    }
  };
  
  console.log('📤 Sending parent notification email...');
  console.log(`👨‍👩‍👧‍👦 Parent Email: ${testEmailData.emailAddresses[0].email}`);
  console.log(`🎓 Students: ${testEmailData.emailAddresses[0].studentNames.join(', ')}`);
  console.log(`🏫 Class: ${testEmailData.studentInfo.className}\n`);
  
  try {
    console.log('🔗 Making request to: http://localhost:3000/api/send-parent-email');
    
    const response = await fetch('http://localhost:3000/api/send-parent-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testEmailData),
    });
    
    console.log(`📊 Response status: ${response.status}`);
    console.log(`📊 Response headers:`, response.headers.raw());
    
    const responseText = await response.text();
    console.log(`📊 Response body preview:`, responseText.substring(0, 200));
    
    let result;
    try {
      result = JSON.parse(responseText);
    } catch (parseError) {
      console.log('❌ Failed to parse JSON response');
      console.log('Raw response:', responseText.substring(0, 500));
      return;
    }
    
    if (response.ok) {
      console.log('✅ Parent notification email sent successfully!');
      console.log(`📧 ${result.message}`);
      console.log('\n📬 Check your email inbox for the parent notification!');
      console.log('\n🎯 Test the parent experience:');
      console.log('1. Check your email (martinosb2023@gmail.com)');
      console.log('2. Click the "Access Reports Now" button in the email');
      console.log('3. Go to Parent Login and enter: martinosb2023@gmail.com');
      console.log('4. You should see the reports for KWAKWO DUA and Tutu');
    } else {
      console.log('❌ Failed to send parent notification email');
      console.log('Error:', result.error);
      if (result.details) {
        console.log('Details:', result.details);
      }
    }
    
  } catch (error) {
    console.log('❌ Network error:', error.message);
    console.log('\n🔧 Make sure the development server is running on localhost:3000');
  }
};

testParentNotification();
