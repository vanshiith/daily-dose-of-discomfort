/**
 * Simple script to verify Supabase connection and database setup
 * Run: node verify-setup.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function verifySetup() {
  console.log('🔍 Verifying Discomfort setup...\n');

  // Check environment variables
  console.log('1. Checking environment variables...');
  if (!supabaseUrl || !supabaseKey) {
    console.log('❌ Missing Supabase credentials in .env.local');
    return;
  }
  console.log('✅ Environment variables loaded\n');

  // Check Supabase connection
  console.log('2. Connecting to Supabase...');
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    // Check if tables exist
    console.log('3. Checking database tables...');

    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('count')
      .limit(1);

    if (profilesError) {
      console.log('❌ profiles table not found');
      console.log('   Please run supabase-schema.sql in Supabase SQL Editor');
      return;
    }
    console.log('✅ profiles table exists');

    const { data: proofs, error: proofsError } = await supabase
      .from('proofs')
      .select('count')
      .limit(1);

    if (proofsError) {
      console.log('❌ proofs table not found');
      return;
    }
    console.log('✅ proofs table exists');

    const { data: actions, error: actionsError } = await supabase
      .from('daily_actions')
      .select('count')
      .limit(1);

    if (actionsError) {
      console.log('❌ daily_actions table not found');
      return;
    }
    console.log('✅ daily_actions table exists\n');

    console.log('🎉 All checks passed! Your setup is complete.\n');
    console.log('Next steps:');
    console.log('1. Open http://localhost:3000');
    console.log('2. Sign up with an email and password');
    console.log('3. Type your identity description');
    console.log('4. Start building discipline!\n');

  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

verifySetup();
