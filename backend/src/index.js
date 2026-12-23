const app = require('./app');
const env = require('./config/env');
const prisma = require('./config/prisma');

const server = app.listen(env.port, () => {
  console.log(`✅ MyKasir Backend berjalan di http://localhost:${env.port}`);
  if (!env.databaseUrl || env.databaseUrl.includes('[PROJECT-REF]')) {
    console.warn('⚠️  DATABASE_URL belum diatur di backend/.env — salin dari .env.example lalu isi kredensial Supabase.');
  }
});

async function shutdown() {
  console.log('Menutup server...');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
