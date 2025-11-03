import React, { useState } from 'react';
import { useChatContext } from 'stream-chat-react';
import { UserList } from './';
import { CloseCreateChannel } from '../assets';

const ChannelNameInput = ({ channelName = '', setChannelName }) => (
  <div className="channel-name-input__wrapper">
    <p>Name</p>
    <input
      value={channelName}
      onChange={(e) => setChannelName(e.target.value)}
      placeholder="channel-name"
    />
    <p>Add Members</p>
  </div>
);

// 只做最小辅助：把 name 变成合法的 channelId；如果 name 留空，就不传 id
const slugify = (s) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-') // 非法字符 -> -
    .replace(/^-+|-+$/g, '')       // 去首尾 -
    .slice(0, 64);

const CreateChannel = ({ createType, setIsCreating }) => {
  const { client, setActiveChannel } = useChatContext();

  const [channelName, setChannelName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([client.userID || '']);

  const createTeamChannel = async () => {
    try {
      // 1) 成员：确保把自己加进去
      const me = client?.userID || client?.user?.id;
      const members = Array.from(new Set([me, ...selectedUsers].filter(Boolean)));

      // 只要求“至少有 1 个成员”（包含自己即可）；你要强制至少 2 人就改成 < 2
      if (members.length < 1) {
        alert('请至少选择 1 位成员');
        return;
      }

      // 2) 构造 channel：name 可以中文，id 用 slug；name 为空则不传 id
      const name = channelName.trim();
      const maybeId = name ? slugify(name) : undefined;

      const newChannel =
        maybeId
          ? client.channel('team', maybeId, { name: name || maybeId, members })
          : client.channel('team', { name: name || undefined, members });

      // 3) ★ 先 create 再 watch（之前只 watch 不会真正创建）
      await newChannel.create();
      await newChannel.watch();

      // 4) 切到新频道 & 关闭弹层
      setActiveChannel(newChannel);
      setIsCreating(false);
    } catch (error) {
      console.error('createTeamChannel failed:', error);
      alert(error?.message || '创建频道失败，请查看控制台');
    }
  };

  const startDirectMessage = async (user) => {
    try {
      const me = client?.userID || client?.user?.id;
      const dmMembers = Array.from(new Set([me, user.id]));

      // messaging 不传 id，交给服务端按成员去复用/创建
      const dmChannel = client.channel('messaging', { members: dmMembers, isDistinct: true });

      // 优先尝试创建；若已存在则 create 可能抛错，回退到 watch
      try {
        await dmChannel.create();
      } catch (e) {
        // 已存在就直接 watch
      }
      await dmChannel.watch();

      setIsCreating(false);
      setActiveChannel(dmChannel);
    } catch (error) {
      console.error('startDirectMessage failed:', error);
      alert(error?.message || '发起私聊失败，请查看控制台');
    }
  };

  const isTeam = createType === 'team';

  return (
    <div className="create-channel__container">
      <div className="create-channel__header">
        <p>{isTeam ? 'Create a New Channel' : 'Send a Direct Message'}</p>
        <CloseCreateChannel setIsCreating={setIsCreating} />
      </div>

      {isTeam ? (
        <>
          <ChannelNameInput channelName={channelName} setChannelName={setChannelName} />
          <UserList
            mode="team"
            selectedUsers={selectedUsers}
            setSelectedUsers={setSelectedUsers}
          />
          {/* 沿用你原来的结构，只是把点击逻辑放这里 */}
          <div className="create-channel__button-wrapper" onClick={createTeamChannel}>
            <p>Create Channel</p>
          </div>
        </>
      ) : (
        // 私聊：点击名单项触发 onDirectPick
        <UserList mode="dm" onDirectPick={startDirectMessage} />
      )}
    </div>
  );
};

export default CreateChannel;
