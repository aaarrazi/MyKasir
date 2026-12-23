const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

let supabase = null;

if (
  env.supabaseUrl &&
  env.supabaseServiceRoleKey &&
  !env.supabaseUrl.includes('[PROJECT-REF]') &&
  !env.supabaseServiceRoleKey.includes('your-supabase')
) {
  supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

module.exports = supabase;
