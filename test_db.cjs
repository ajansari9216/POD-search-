const postgres = require('postgres');

const sql = postgres('postgresql://postgres.tsujtrxfubduxlbsvhsv:sb_publishable_zLpSF72G20U-VQT3g7T8Jg_cn4bhlon@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres', { ssl: 'require' });

async function run() {
  try {
    const result = await sql`SELECT 1 as test`;
    console.log('Connected!', result);
  } catch (err) {
    console.error('Failed to connect:', err.message);
  } finally {
    await sql.end();
  }
}

run();
