// server/scripts/cleanup.js
const { StreamChat } = require('stream-chat');
require('dotenv').config();

const API_KEY = process.env.STREAM_KEY;
const API_SECRET = process.env.STREAM_SECRET;

if (!API_KEY || !API_SECRET) {
  console.error('请在 server/.env 中设置 STREAM_KEY 和 STREAM_SECRET');
  process.exit(1);
}

const server = StreamChat.getInstance(API_KEY, API_SECRET);

async function main() {
  // TODO: 按你的规则筛选测试对象（示例只是模板）
  const usersRes = await server.queryUsers(
    { $or: [{ id: { $q: 'test_' } }, { name: { $autocomplete: 'dev' } }] },
    { id: 1 },
    { limit: 1000 }
  );
  const testUserIds = usersRes.users.map(u => u.id);
  console.log('测试用户数量：', testUserIds.length);

  const byName = await server.queryChannels({ name: { $autocomplete: 'test' } }, { last_message_at: -1 }, { limit: 100 });
  const byMembers = testUserIds.length
    ? await server.queryChannels({ members: { $in: testUserIds } }, { last_message_at: -1 }, { limit: 100 })
    : { channels: [] };

  const channelMap = new Map();
  [...byName, ...byMembers.channels].forEach(c => channelMap.set(c.cid, c));
  const testCIDs = [...channelMap.keys()];
  console.log('测试频道数量：', testCIDs.length);

  if (testCIDs.length) {
    await server.deleteChannels(testCIDs, { hard_delete: true });
    console.log('已硬删除测试频道');
  }

  if (testUserIds.length) {
    await server.deleteUsers(testUserIds, {
      hard_delete: true,
      delete_conversation_channels: true,
    });
    console.log('已硬删除测试用户');
  }

  console.log('清理完成 ✅');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
