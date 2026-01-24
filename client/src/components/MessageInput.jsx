import React, { useState, useRef } from 'react';

const MessageInput = ({ onSend }) => {
  const [text, setText] = useState('');
  const formRef = useRef(null);

  const handleChange = (e) => {
    setText(e.target.value);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const trimmed = (text ?? '').trim();
    if (!trimmed) return; // 阻止空消息

    // 统一把“消息对象”交给上层发送（由 ChannelInner 控制）
    await onSend?.({
      text: trimmed,
      attachments: [],
      mentioned_users: [],
      parent: undefined,
    });

    // 仅清空输入框，不再触发任何发送
    setText('');
  };

  // 可选：Enter 发送，Shift+Enter 换行（如果你未来换 textarea）
  // const handleKeyDown = (e) => {
  //   if (e.key === 'Enter' && !e.shiftKey) {
  //     e.preventDefault();
  //     formRef.current?.requestSubmit();
  //   }
  // };

  return (
    <div className="message-input-container">
      <form ref={formRef} onSubmit={handleFormSubmit}>
        <div className="input-area">
          <button type="button" className="emoji-button" title="表情符号">
            🙂
          </button>
          <input
            type="text"
            value={text}
            onChange={handleChange}
            placeholder="输入消息..."
            className="message-input"
            // onKeyDown={handleKeyDown}
          />
          <button type="submit" className="send-button" title="发送消息">
            ➤
          </button>
        </div>
      </form>
    </div>
  );
};

export default MessageInput;
