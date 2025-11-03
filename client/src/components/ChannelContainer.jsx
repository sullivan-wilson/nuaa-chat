import React from 'react';
import { Channel } from 'stream-chat-react';
import { useTags } from '../context/TagContext'; // 新增导入
import { useAuth } from '../context/AuthContext'; // 新增导入
import SmartTagManager from './SmartTagManager'; // 使用智能标签管理组件

import { ChannelInner, CreateChannel, EditChannel } from './';

const ChannelContainer = ({ 
  isCreating, 
  setIsCreating, 
  isEditing, 
  setIsEditing, 
  createType,
  activeChannel,
  showTagManager,
  setShowTagManager,
  tagManagerConfig,
  setTagManagerConfig
}) => {
  const { getTagsForUser, addTag, removeTagByContent } = useTags(); // 使用标签上下文
  const { user } = useAuth(); // 使用认证上下文
  
  // 获取当前用户信息 - 优先使用AuthContext，然后fallback到Channel
  const currentUser = activeChannel?.state?.membership?.user;
  const currentUserId = user?.id || user?.userID || currentUser?.id;
  const targetId = activeChannel?.id || 'general';
  
  // 获取聊天历史（用于AI分析）
  const chatHistory = activeChannel?.state?.messages || [];
  
  if (isCreating) {
    return (
      <div className="channel__container">
        <CreateChannel createType={createType} setIsCreating={setIsCreating} />
      </div>
    );
  }

  if (isEditing) {
    return (
      <div className="channel__container">
        <EditChannel setIsEditing={setIsEditing} />
      </div> 
    );
  }

  const EmptyState = () => (
    <div className="channel-empty__container">
      <p className="channel-empty__first">This is the beginning of your chat history.</p>
      <p className="channel-empty__second">Send messages, attachments, links, emojis, and more!</p>
    </div>
  );

  return (
    <div className="channel__container">
      {showTagManager && currentUserId && (
        <SmartTagManager 
          tags={tagManagerConfig?.tags || getTagsForUser(parseInt(currentUserId), targetId)}
          userId={tagManagerConfig?.userId || currentUserId}
          targetId={tagManagerConfig?.targetId || targetId}
          chatHistory={tagManagerConfig?.chatHistory || chatHistory}
          userInfo={tagManagerConfig?.userInfo || currentUser}
          channel={tagManagerConfig?.channel || activeChannel}
          onAddTag={(tag) => {
            const configUserId = tagManagerConfig?.userId || currentUserId;
            const configTargetId = tagManagerConfig?.targetId || targetId;
            addTag(parseInt(configUserId), configTargetId, tag);
          }}
          onRemoveTag={(tag) => {
            const configUserId = tagManagerConfig?.userId || currentUserId;
            const configTargetId = tagManagerConfig?.targetId || targetId;
            removeTagByContent(parseInt(configUserId), configTargetId, tag);
          }}
          onClose={() => {
            setShowTagManager(false);
            setTagManagerConfig(null);
          }}
        />
      )}
      
      <Channel
        EmptyStateIndicator={EmptyState}
      >
        <ChannelInner 
          setIsEditing={setIsEditing} 
          onAddTag={() => setShowTagManager(true)}
        />
      </Channel>
    </div>
  );
};

export default ChannelContainer;