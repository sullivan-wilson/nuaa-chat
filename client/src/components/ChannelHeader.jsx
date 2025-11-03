import React, { useState, useEffect } from 'react';
import { useChannelStateContext } from 'stream-chat-react';
import { Avatar } from 'stream-chat-react';
import { useAuth } from '../context/AuthContext';
import tagService from '../services/tagService';

const ChannelHeader = ({ onEdit, onAddTag }) => {
  const { channel } = useChannelStateContext();
  const { logout } = useAuth();
  const [channelTags, setChannelTags] = useState([]);
  const [isOnline, setIsOnline] = useState(true);
  
  useEffect(() => {
    const fetchChannelTags = async () => {
      try {
        // 从频道数据中获取标签
        const tags = channel.data?.tags || [];
        setChannelTags(tags);
      } catch (error) {
        console.error('获取频道标签失败:', error);
      }
    };

    if (channel) {
      fetchChannelTags();
    }
  }, [channel]);

  if (!channel) return null;

  const handleCall = () => {
    console.log('发起通话');
  };

  const handleVideoCall = () => {
    console.log('发起视频通话');
  };

  const handleMenu = () => {
    console.log('打开菜单');
  };
  
  return (
    <div className="channel-header">
      <div className="channel-info">
        <div className="avatar-container">
          <Avatar 
            name={channel.data?.name || channel.id}
            size={40}
          />
          <div className={`status-indicator ${isOnline ? 'online' : 'offline'}`}></div>
        </div>
        <div className="channel-details">
          <h3 className="channel-name">
            {channel.data?.name || channel.id}
          </h3>
          <p className="channel-status">
            {isOnline ? '在线' : '离线'}
          </p>
          {channelTags.length > 0 && (
            <div className="header-tags">
              {channelTags.map(tag => (
                <span key={tag} className="header-tag">{tag}</span>
              ))}
            </div>
          )}
        </div>
      </div>
      
      <div className="channel-actions">
        <button 
          className="call-button"
          onClick={handleCall}
          title="通话"
        >
          📞
        </button>
        <button 
          className="video-call-button"
          onClick={handleVideoCall}
          title="视频通话"
        >
          📹
        </button>
        <button 
          className="menu-button"
          onClick={handleMenu}
          title="更多选项"
        >
          ⋯
        </button>
      </div>
    </div>
  );
};

export default ChannelHeader;