// server/scripts/deleteTestUsers.js
require('dotenv').config();
const { StreamChat } = require('stream-chat');

// 必填：环境变量
const API_KEY = process.env.STREAM_API_KEY;
const API_SECRET = process.env.STREAM_API_SECRET;

// 可配：匹配词、是否试运行、保护用户
const MATCH_TERM = (process.env.MATCH_TERM || 'test').toLowerCase(); // 默认匹配 "test"
const DRY_RUN = String(process.env.DRY_RUN || 'true').toLowerCase() === 'true';
const PROTECT_IDS = (process.env.PROTECT_IDS || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean); // 例如 "admin,real_user_1"

if (!API_KEY || !API_SECRET) {
  console.error('❌ 缺少 STREAM_API_KEY / STREAM_API_SECRET');
  process.exit(1);
}

const serverClient = StreamChat.getInstance(API_KEY, API_SECRET);

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function fetchAllUsers() {
  const limit = 100;
  let offset = 0;
  const all = [];

  while (true) {
    const res = await serverClient.queryUsers(
      {},               // 不加过滤，拉全量
      { id: 1 },        // 按 id 升序，方便分页
      { limit, offset } // 分页
    );
    all.push(...res.users);
    if (res.users.length < limit) break;
    offset += limit;
  }
  return all;
}

function userContainsTerm(u, term) {
  const fields = [
    u.id,
    u.name,
    u.username,
    u.email,
    u.fullName,   // 如果你确实写入过自定义字段，也一并检查
    u.full_name,
  ];
  return fields.some(v => typeof v === 'string' && v.toLowerCase().includes(term));
}

async function main() {
  console.log(`🔍 正在扫描包含 "${MATCH_TERM}" 的用户（不区分大小写）...`);
  const users = await fetchAllUsers();
  console.log(`📦 总用户数：${users.length}`);

  // 过滤出目标用户
  let victims = users.filter(u => userContainsTerm(u, MATCH_TERM));

  // 去除保护名单
  if (PROTECT_IDS.length) {
    victims = victims.filter(u => !PROTECT_IDS.includes(u.id));
  }

  if (victims.length === 0) {
    console.log('✅ 没有匹配到需要删除的用户。');
    return;
  }

  console.log('🧾 将处理以下用户：');
  victims.forEach(u => console.log(` - ${u.id} | ${u.name || ''}`));

  if (DRY_RUN) {
    console.log('🤖 DRY_RUN=true（试运行），仅打印不删除。设置 DRY_RUN=false 才会真正删除。');
    return;
  }

  console.log('⚠️ 即将开始删除（硬删除，连同消息一并标记删除）...');
  let ok = 0, fail = 0;

  for (const u of victims) {
    try {
      await serverClient.deleteUser(u.id, {
        mark_messages_deleted: true,
        hard_delete: true,
      });
      ok++;
      // 轻微节流，避免触发速率限制
      await sleep(250);
    } catch (e) {
      console.error(`  ❌ 删除失败：${u.id} | ${u.name || ''}`, e?.response?.data || e.message);
      fail++;
      await sleep(500);
    }
  }

  console.log(`✅ 删除完成：成功 ${ok}，失败 ${fail}`);
}

main().catch(err => {
  console.error('❌ 脚本异常：', err);
  process.exit(1);
});
