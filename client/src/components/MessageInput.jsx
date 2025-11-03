import React, { useState } from 'react';
import { useChannelActionContext } from 'stream-chat-react';

const MessageInput = ({ onSend }) => {
  const [text, setText] = useState('');
  const { sendMessage } = useChannelActionContext();
  
  const handleChange = (e) => {
    setText(e.target.value);
  };
  
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (text.trim()) {
      try {
        await sendMessage({
          text: text.trim(),
        });
        setText(''); // 清空输入框
        if (onSend) onSend(text);
      } catch (error) {
        console.error('发送消息失败:', error);
      }
    }
  };

  return (
    <div className="message-input-container">
      <form onSubmit={handleFormSubmit}>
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