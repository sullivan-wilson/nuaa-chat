import React from 'react';
import { Avatar, useChatContext } from 'stream-chat-react';
import { useTags } from '../context/TagContext';
import { useAuth } from '../context/AuthContext';

const TeamChannelPreview = ({
  setActiveChannel,
  setIsCreating,
  setIsEditing,
  setToggleContainer,
  setShowTagManager,
  setTagManagerConfig,
  channel,
  type,
}) => {
  const { channel: activeChannel, client } = useChatContext();

  // 频道已有标签（如果有）
  const tags = channel.data?.tags || [];

  /** 群组：打开智能标签（新增） */
  const handleOpenTagForChannel = (e) => {
    e.stopPropagation();
    e.preventDefault();

    // 先切到当前频道，避免弹层里读取不到上下文
    setActiveChannel && setActiveChannel(channel);

    // 配置传入智能标签管理器（沿用你的 DM 里的结构）
    if (setTagManagerConfig) {
      const config = {
        mode: 'team',
        channelId: channel?.id,
        channel,
        tags,
        chatHistory: channel?.state?.messages || [],
        // 也可把频道名称一并传入
        channelInfo: {
          name: channel?.data?.name || channel?.id,
          type: channel?.type,
        },
      };
      setTagManagerConfig(config);
    }

    // 打开弹层（稍微延迟，确保 setActiveChannel 已完成）
    setTimeout(() => {
      setShowTagManager && setShowTagManager(true);
    }, 50);
  };

  const ChannelPreview = () => (
    <div className="channel-preview">
      <p className="channel-preview__name">
        # {channel?.data?.name || channel?.data?.id}
      </p>

      {tags.length > 0 && (
        <div className="channel-tags">
          {tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* ★ 群组行右侧的 + 号（新增） */}
      <button
        type="button"
        className="add-tag-btn"
        title="智能标签"
        onClick={handleOpenTagForChannel}
        onMouseDown={(e) => e.stopPropagation()}
      >
        +
      </button>
    </div>
  );

  const DirectPreview = () => {
    const members = Object.values(channel.state.members).filter(
      ({ user }) => user.id !== client.userID
    );
    const member = members[0];

    const { getTagsForUser, removeTagByContent } = useTags();
    const { user } = useAuth();

    const currentUserId = user?.id || user?.userID || client.userID;
    const targetId = member?.user?.id;

    const userTags = getTagsForUser(currentUserId, targetId);
    const directTags = userTags.map((tag) => tag.tag || tag);

    // 临时在线状态
    const isOnline = Math.random() > 0.3;

    const handleAddTag = (e) => {
      e.stopPropagation();
      e.preventDefault();

      if (setTagManagerConfig) {
        const config = {
          mode: 'dm',
          userId: currentUserId,
          targetId,
          tags: userTags,
          chatHistory: channel.state.messages || [],
          userInfo: {
            id: currentUserId,
            name: user?.name || 'Unknown',
            fullName: user?.fullName,
            image: user?.image,
          },
          channel,
        };
        setTagManagerConfig(config);
      }

      setActiveChannel && setActiveChannel(channel);
      setTimeout(() => setShowTagManager && setShowTagManager(true), 50);
    };

    const handleRemoveTag = async (e, tagToRemove) => {
      e.stopPropagation();
      e.preventDefault();
      try {
        removeTagByContent(currentUserId, targetId, tagToRemove);
        // 你原来的后端删除逻辑可以保持不动（建议改为 /api 代理）
        await fetch(
          `http://localhost:5000/api/tags/${currentUserId}/${targetId}/${encodeURIComponent(
            tagToRemove
          )}`,
          { method: 'DELETE', headers: { 'Content-Type': 'application/json' } }
        );
      } catch (error) {
        console.error('删除标签错误:', error);
      }
    };

    return (
      <div className="direct-preview">
        <div className="avatar-container">
          <Avatar
            image={member?.user?.image}
            name={member?.user?.fullName || member?.user?.id}
            size={32}
          />
          <div className={`status-indicator ${isOnline ? 'online' : 'offline'}`} />
        </div>

        <div className="user-details">
          <div className="user-name">
            {member?.user?.fullName || member?.user?.id}
          </div>
          <div className="user-status">{isOnline ? '在线' : '离线'}</div>

          {directTags.length > 0 && (
            <div className="contact-tags">
              {directTags.map((tag) => (
                <span key={tag} className="contact-tag">
                  {tag}
                  <button
                    className="tag-remove"
                    onClick={(e) => handleRemoveTag(e, tag)}
                    title={`删除标签 "${tag}"`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          className="add-tag-btn"
          onClick={handleAddTag}
          onMouseDown={(e) => e.stopPropagation()}
          title="添加标签"
        >
          +
        </button>
      </div>
    );
  };

  const handleClick = () => {
    setIsCreating(false);
    setIsEditing(false);
    setActiveChannel(channel);
    if (setToggleContainer) {
      setToggleContainer((prevState) => !prevState);
    }
  };

  return (
    <div
      className={
        channel?.id === activeChannel?.id
          ? 'channel-preview__wrapper__selected'
          : 'channel-preview__wrapper'
      }
      onClick={handleClick}
      style={{ cursor: 'pointer', position: 'relative' }} // 让右侧 + 绝对定位有参照
    >
      {type === 'team' ? <ChannelPreview /> : <DirectPreview />}
    </div>
  );
};

export default TeamChannelPreview;
