#!/usr/bin/env node

// Quick script to list Supabase tables
// Using your project configuration from mcp.json

const https = require('https');

const projectRef = 'eeagyztcmxvwaysdehww';
const accessToken = 'sbp_52c234525553290b1de4a03727fdf18835562c4d';

// Using Supabase Management API to list tables
const options = {
  hostname: 'api.supabase.com',
  path: `/v1/projects/${projectRef}/api/tables`,
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json'
  }
};

console.log(`🔍 Listing tables for Supabase project: ${projectRef}`);
console.log('=' .repeat(50));

const req = https.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      if (res.statusCode === 200) {
        const response = JSON.parse(data);
        
        if (Array.isArray(response) && response.length > 0) {
          console.log(`📋 Found ${response.length} tables:\n`);
          response.forEach((table, index) => {
            console.log(`${index + 1}. ${table.name || table.table_name || table}`);
            if (table.schema) {
              console.log(`   Schema: ${table.schema}`);
            }
            console.log('');
          });
        } else {
          console.log('📋 No tables found or unexpected response format.');
          console.log('Raw response:', response);
        }
      } else {
        console.error(`❌ Error: HTTP ${res.statusCode}`);
        console.error('Response:', data);
        
        if (res.statusCode === 401) {
          console.log('\n💡 Tip: Check if your access token has the correct permissions.');
        }
      }
    } catch (error) {
      console.error('❌ Error parsing response:', error.message);
      console.log('Raw response:', data);
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Request error:', error.message);
  console.log('\n💡 Tip: Check your internet connection and project configuration.');
});

req.end();
