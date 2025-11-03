import React from 'react';
import { useMessageContext } from 'stream-chat-react';

const CustomMessageTeam = () => {
  const { message } = useMessageContext();
  
  // 获取消息标签（如果存在）
  const tags = message.tags || [];
  
  return (
    <div className="team-message">
      <div className="message-header">
        <img 
          src={message.user.image || 'default-avatar.png'} 
          alt={message.user.name}
          className="message-avatar"
        />
        <div>
          <strong>{message.user.name}</strong>
          <span className="message-time">
            {new Date(message.created_at).toLocaleTimeString()}
          </span>
        </div>
      </div>
      
      {tags.length > 0 && (
        <div className="message-tags">
          {tags.map(tag => (
            <span key={tag} className="tag">{tag}</span>
          ))}
        </div>
      )}
      
      <div className="message-content">
        {message.text}
      </div>
      
      {message.attachments && message.attachments.length > 0 && (
        <div className="message-attachments">
          {message.attachments.map((attachment, idx) => (
            <div key={idx} className="attachment">
              {attachment.type === 'image' ? (
                <img 
                  src={attachment.image_url} 
                  alt={attachment.title || 'Attachment'} 
                />
              ) : (
                <a href={attachment.asset_url} target="_blank" rel="noopener noreferrer">
                  {attachment.title || 'View Attachment'}
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomMessageTeam;