import React, { useEffect, useMemo, useState } from 'react';
import { useMessageContext, useChatContext } from 'stream-chat-react';

const TeamMessage = () => {
  const { message } = useMessageContext();
  const { client } = useChatContext();

  // 是否自己发送
  const isOwnMessage = message?.user?.id === client?.userID;

  // 仅展示：消息自带的 tags（不在这里做任何异步取数）
  const finalTags = useMemo(() => {
    const msgTags = Array.isArray(message?.tags) ? message.tags : [];
    return msgTags;
  }, [message?.tags]);

  // ======= 头像回退逻辑（安全、无副作用）=======
  // 计算候选头像（不去请求，只用消息里已有字段）
  const candidateAvatar =
    message?.user?.image ||
    message?.user?.avatarURL ||
    message?.user?.profileImage ||
    null;

  // 头像状态：优先用候选；没有就先用默认
  const [avatarSrc, setAvatarSrc] = useState(
    candidateAvatar || '/default-avatar.png'
  );

  // 当消息对象变化时，刷新头像初始值
  useEffect(() => {
    setAvatarSrc(candidateAvatar || '/default-avatar.png');
  }, [candidateAvatar, message?.user?.id]);

  // 安全的 onError：只把 src 换成默认，不做 DOM 操作，不会死循环
  const handleAvatarError = (e) => {
    const fallback = '/default-avatar.png';
    if (e?.currentTarget?.src && !e.currentTarget.src.endsWith(fallback)) {
      e.currentTarget.onerror = null; // 断开后续 onError，避免极端情况循环
      e.currentTarget.src = fallback;
    }
  };
  // ==========================================

  // 安全的姓名首字母
  const nameFirstChar = useMemo(() => {
    const s = message?.user?.name || message?.user?.id || 'U';
    return typeof s === 'string' ? s.charAt(0) : 'U';
  }, [message?.user?.name, message?.user?.id]);

  return (
    <div
      className={`message ${isOwnMessage ? 'sent' : 'received'}`}
      style={{
        display: 'flex',
        gap: '4px',
        marginBottom: '12px',
        padding: '0 20px',
        alignItems: 'flex-start',
        flexDirection: isOwnMessage ? 'row-reverse' : 'row',
        justifyContent: isOwnMessage ? 'flex-end' : 'flex-start',
      }}
    >
      {message?.user && (
        <div
          className="message-avatar"
          style={{
            flexShrink: 0,
            width: '32px',
            height: '32px',
            marginTop: '4px',
            display: 'block',
            position: 'relative',
          }}
        >
          <div
            className="avatar-circle"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: avatarSrc && avatarSrc !== '/default-avatar.png' ? 'transparent' : '#4a90e2',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 600,
              fontSize: '14px',
              overflow: 'hidden',
            }}
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={message?.user?.name || message?.user?.id || 'user'}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  borderRadius: '50%',
                  display: 'block',
                }}
                onError={handleAvatarError}
              />
            ) : (
              <div
                style={{
                  fontSize: '14px',
                  lineHeight: '1',
                  fontWeight: 600,
                  color: 'white',
                  textAlign: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  height: '100%',
                }}
              >
                {nameFirstChar}
              </div>
            )}
          </div>
        </div>
      )}

      <div
        className="message-content"
        style={{
          flex: 1,
          maxWidth: '70%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: isOwnMessage ? 'flex-end' : 'flex-start',
        }}
      >
        {message?.user && (
          <div
            className="message-header"
            style={{
              marginBottom: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <div
              className="message-sender"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <span
                className="sender-name"
                style={{
                  fontWeight: 600,
                  color: '#333',
                  fontSize: '13px',
                  marginRight: '4px',
                }}
              >
                {message?.user?.name || message?.user?.id || 'Unknown'}
              </span>
              <span
                className="message-time"
                style={{ fontSize: '11px', color: '#999' }}
              >
                {new Date(message?.created_at).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>

              {finalTags.length > 0 && (
                <div
                  className="sender-tags"
                  style={{
                    display: 'flex',
                    gap: '4px',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                  }}
                >
                  {finalTags.map((tag) => (
                    <span
                      key={tag}
                      className="sender-tag"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(147, 112, 219, 0.15), rgba(147, 112, 219, 0.1))',
                        color: '#9370db',
                        padding: '1px 6px',
                        borderRadius: '10px',
                        fontSize: '10px',
                        fontWeight: 500,
                        border: '1px solid rgba(147, 112, 219, 0.2)',
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div
          className="message-bubble"
          style={{
            background: isOwnMessage ? '#007bff' : '#ffffff',
            color: isOwnMessage ? 'white' : '#333',
            padding: '12px 16px',
            borderRadius: '18px',
            marginBottom: '4px',
            border: isOwnMessage ? '1px solid #007bff' : '1px solid #e0e0e0',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
            maxWidth: '70%',
            marginLeft: isOwnMessage ? 'auto' : '0',
          }}
        >
          <div
            className="message-text"
            style={{
              fontSize: '14px',
              lineHeight: 1.5,
              wordWrap: 'break-word',
              margin: 0,
            }}
          >
            {message?.text}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeamMessage;
