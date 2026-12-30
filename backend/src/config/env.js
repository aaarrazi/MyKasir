const dotenv = require('dotenv');
dotenv.config();

const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:4173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigins,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me-in-production-32chars',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30d',
  databaseUrl: process.env.DATABASE_URL || '',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseStorageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'mykasir-assets',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  adminSecret: process.env.ADMIN_SECRET || '',
};

module.exports = env;
