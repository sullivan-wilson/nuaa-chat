import React, { useState, useEffect } from 'react';
import { MessageList, Thread, Window, useChannelActionContext, Avatar, useChannelStateContext, useChatContext } from 'stream-chat-react';
import { useTags } from '../context/TagContext'; // 新增导入
import { useAuth } from '../context/AuthContext'; // 新增导入
import SmartTagManager from './SmartTagManager'; // 智能标签管理器
import tagService from '../services/tagService'; // 添加tagService导入
import TeamMessage from './TeamMessage'; // 导入自定义消息组件
import MessageInput from './MessageInput'; // 导入自定义消息输入组件

import { ChannelInfo } from '../assets';

export const GiphyContext = React.createContext({});

const ChannelInner = ({ setIsEditing }) => {
  const [giphyState, setGiphyState] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const { sendMessage } = useChannelActionContext();
  const { channel } = useChannelStateContext();
  const { client } = useChatContext();
  const { tags, addTag, removeTag, getTagsForUser, removeTagByContent, updateTagsFromServer } = useTags(); // 使用标签上下文
  const { user } = useAuth(); // 使用认证上下文
  const [newTag, setNewTag] = useState('');
  
  // 获取当前聊天对象ID
  const members = Object.values(channel.state.members).filter(({ user }) => user.id !== client.userID);
  const targetId = members[0]?.user?.id;
  
  // 获取当前用户ID - 优先使用AuthContext，然后fallback到Stream Client
  const currentUserId = user?.id || user?.userID || client.userID || client.user?.id;
  
  // 获取当前用户的标签
  const userTags = getTagsForUser(currentUserId, targetId);
  
  // 从后端加载标签
  useEffect(() => {
    const loadTags = async () => {
      if (currentUserId && targetId) {
        try {
          const response = await fetch(`http://localhost:5000/api/tags/${currentUserId}`);
          if (response.ok) {
            const data = await response.json();
            // 更新TagContext中的标签
            updateTagsFromServer(data.tags || []);
            console.log('Loaded tags from server:', data.tags);
          }
        } catch (error) {
          console.error('Error loading tags:', error);
        }
      }
    };
    
    loadTags();
  }, [currentUserId, targetId]);

  const overrideSubmitHandler = (message) => {
    let updatedMessage = {
      attachments: message.attachments,
      mentioned_users: message.mentioned_users,
      parent_id: message.parent?.id,
      parent: message.parent,
      text: message.text,
    };
    
    if (giphyState) {
      updatedMessage = { ...updatedMessage, text: `/giphy ${message.text}` };
    }
    
    if (sendMessage) {
      sendMessage(updatedMessage);
      setGiphyState(false);
    }
  };

  const handleAddTag = async (e) => {
    e.preventDefault();
    if (newTag.trim() && !userTags.some(tag => tag.tag === newTag.trim())) {
      try {
        // 先添加到本地状态
        addTag(currentUserId, targetId, newTag.trim());
        
        // 调用后端API保存标签
        const response = await fetch(`http://localhost:5000/api/tags/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: currentUserId,
            targetId: targetId,
            tag: newTag.trim()
          })
        });
        
        if (!response.ok) {
          console.error('Failed to save tag to server');
        }
        
        setNewTag('');
      } catch (error) {
        console.error('Error adding tag:', error);
      }
    }
  };
  
  const handleAddRecommendedTag = async (tagContent) => {
    if (!userTags.some(tag => tag.tag === tagContent)) {
      try {
        // 先添加到本地状态
        addTag(currentUserId, targetId, tagContent);
        
        // 调用后端API保存标签
        const response = await fetch(`http://localhost:5000/api/tags/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: currentUserId,
            targetId: targetId,
            tag: tagContent
          })
        });
        
        if (!response.ok) {
          console.error('Failed to save tag to server');
        }
      } catch (error) {
        console.error('Error adding recommended tag:', error);
      }
    }
  };
  
  const handleRemoveTag = async (tagToRemove) => {
    try {
      // 先从本地状态删除
      removeTagByContent(currentUserId, targetId, tagToRemove);
      
      // 调用后端API删除标签
      const response = await fetch(`http://localhost:5000/api/tags/${currentUserId}/${targetId}/${encodeURIComponent(tagToRemove)}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        console.error('Failed to delete tag from server');
      }
    } catch (error) {
      console.error('Error removing tag:', error);
    }
  };

  return (
    <GiphyContext.Provider value={{ giphyState, setGiphyState }}>
      <div className="chat-dialog">
        <div className="dialog-header">
          <TeamChannelHeader 
            setIsEditing={setIsEditing} 
            setShowTagModal={setShowTagModal}
          />
        </div>
        
        <div className="dialog-content">
          <Window>
            <div className="messages-container">
              <MessageList 
                Message={TeamMessage}
                disableDateSeparator={false}
                hideDeletedMessage={false}
                hideNewMessageSeparator={false}
                messageLimit={200}
                returnAllReadData={false}
                threadList={false}
                virtualized={true}
              />
            </div>
          </Window>
          <Thread />
        </div>
        
        <div className="dialog-input">
          <MessageInput 
            onSend={overrideSubmitHandler}
          />
        </div>
      </div>
      
      {/* 智能标签管理模态框 */}
      {showTagModal && (
        <div className="tag-modal">
          <div className="tag-modal-content smart-tag-modal">
            <SmartTagManager
              tags={userTags.map(tag => tag.tag)} // 转换为字符串数组
              userId={currentUserId}
              targetId={targetId}
              channel={channel} // 传递channel对象用于判断聊天类型
              chatHistory={channel.state.messages || []}
              userInfo={{
                id: currentUserId,
                name: client.user?.name || 'Unknown',
                fullName: client.user?.fullName,
                image: client.user?.image
              }}
              onAddTag={(tag) => handleAddRecommendedTag(tag)}
              onRemoveTag={(tag) => handleRemoveTag(tag)}
              onClose={() => setShowTagModal(false)}
            />
          </div>
        </div>
      )}
    </GiphyContext.Provider>
  );
};

const TeamChannelHeader = ({ setIsEditing, setShowTagModal }) => {
  const { channel, watcher_count } = useChannelStateContext();
  const { client } = useChatContext();
  const { logout, user } = useAuth(); // 使用认证上下文，获取user
  const { getTagsForUser } = useTags(); // 使用标签上下文
  const [channelTags, setChannelTags] = useState([]); // 添加频道标签状态
  
  // 获取当前用户ID和目标用户ID（用于获取标签）
  const members = Object.values(channel.state.members).filter(({ user }) => user.id !== client.userID);
  const targetId = members[0]?.user?.id;
  const currentUserId = user?.id || user?.userID || client.userID || client.user?.id;
  
  // 获取当前聊天的标签
  const userTags = getTagsForUser(currentUserId, targetId);
  
  // 动态获取频道标签
  useEffect(() => {
    const fetchChannelTags = async () => {
      console.log('=== 频道标签获取调试 ===');
      console.log('Channel type:', channel.type);
      console.log('Channel data:', channel.data);
      console.log('Channel name:', channel.data?.name);
      console.log('Current user ID:', currentUserId);
      
      if (channel.type === 'team' || !channel.type || channel.data?.name) {
        console.log('✅ 检测到频道，开始获取标签...', 'type:', channel.type);
        try {
          const chatHistory = channel.state.messages || [];
          const userInfo = {
            id: currentUserId,
            name: client.user?.name || 'Unknown',
            fullName: client.user?.fullName,
            image: client.user?.image
          };
          
          console.log('准备调用AI获取频道标签...', { chatHistory: chatHistory.length, userInfo });
          const result = await tagService.getChannelTags(chatHistory, userInfo, channel);
          console.log('AI标签获取结果:', result);
          
          if (result.success && result.channelTags) {
            console.log('✅ 成功获取AI标签:', result.channelTags);
            setChannelTags(result.channelTags);
          } else {
            console.log('⚠️ AI标签获取失败，使用fallback标签');
            // 使用fallback标签
            setChannelTags(['技术讨论', '产品反馈', '公告通知', '知识分享', '团队建设']);
          }
        } catch (error) {
          console.error('❌ 获取频道标签失败:', error);
          setChannelTags(['技术讨论', '团队协作', '工作汇报']);
        }
      } else if (channel.type === 'messaging') {
        console.log('⚪ 私聊/群聊模式，使用用户标签');
        setChannelTags([]);
      } else {
        console.log('⚪ 其他类型频道，使用默认标签');
        // 为其他类型的频道也提供默认标签
        setChannelTags(['一般讨论', '频道聊天', '团队协作']);
      }
    };
    
    fetchChannelTags();
  }, [channel.id, channel.type, currentUserId]);
  
  // 根据聊天类型选择显示的标签
  const displayTags = channel.type === 'messaging' ? 
    userTags.map(tag => tag.tag) : 
    channelTags;
  
  // 调试显示标签
  console.log('=== 顶栏标签显示调试 ===');
  console.log('Channel type:', channel.type);
  console.log('User tags:', userTags);
  console.log('Channel tags:', channelTags);
  console.log('Final display tags:', displayTags);

  const MessagingHeader = () => {
    const additionalMembers = members.length - 3;

    if (channel.type === 'messaging') {
      return (
        <div className='team-channel-header__name-wrapper'>
          {members.map(({ user }, i) => (
            <div key={i} className='team-channel-header__name-multi'>
              <Avatar image={user.image} name={user.fullName || user.id} size={32} />
              <div className='team-channel-header__user-info'>
                <p className='team-channel-header__name user'>{user.fullName || user.id}</p>
                <p className='team-channel-header__status'>在线</p>
                {displayTags.length > 0 && (
                  <div className='header-tags'>
                    {displayTags.slice(0, 3).map((tag, idx) => (
                      <span key={idx} className='header-tag'>{tag}</span>
                    ))}
                    {displayTags.length > 3 && (
                      <span className='header-tag-more'>+{displayTags.length - 3}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {additionalMembers > 0 && <p className='team-channel-header__name user'>and {additionalMembers} more</p>}
        </div>
      );
    }

    return (
      <div className='team-channel-header__channel-wrapper'>
        <div className='team-channel-header__channel-info'>
          <p className='team-channel-header__name'># {channel.data.name}</p>
          {displayTags.length > 0 && (
            <div className='header-tags'>
              {displayTags.slice(0, 4).map((tag, idx) => (
                <span key={idx} className='header-tag'>{tag}</span>
              ))}
              {displayTags.length > 4 && (
                <span className='header-tag-more'>+{displayTags.length - 4}</span>
              )}
            </div>
          )}
        </div>
        <span style={{ display: 'flex' }} onClick={() => setIsEditing(true)}>
          <ChannelInfo />
        </span>
      </div>
    );
  };

  const getWatcherText = (watchers) => {
    if (!watchers) return 'No users online';
    if (watchers === 1) return '1 user online';
    return `${watchers} users online`;
  };

  return (
    <div className='team-channel-header__container'>
      <MessagingHeader />
      <div className='team-channel-header__right'>
        <button 
          className="video-call-btn"
          onClick={() => console.log('视频通话')}
          title="视频通话"
        >
          📹
        </button>
        <button 
          className="voice-call-btn"
          onClick={() => console.log('语音通话')}
          title="语音通话"
        >
          📞
        </button>
        <button 
          className="menu-btn"
          onClick={() => console.log('更多选项')}
          title="更多选项"
        >
          ⋯
        </button>
      </div>
    </div>
  );
};

export default ChannelInner;