import React from 'react';
import ReactDOM from 'react-dom';
import { StreamChat } from 'stream-chat';
import { Chat } from 'stream-chat-react';
import { AuthProvider } from './context/AuthContext';
import { TagProvider } from './context/TagContext';
import 'stream-chat-react/dist/css/index.css';
import App from './App';
import './index.css';
import './custom-stream-styles.css';
import './App.css';
import process from 'process';


// quick shim：防止浏览器没有 process 导致崩溃（仅救急）
if (!window.process) {
  window.process = { env: { NODE_ENV: 'development' } };
}


// 添加process polyfill
if (typeof process === 'undefined') {
  window.process = require('process');
}

// 标准方式 - 这在正常React项目中应该工作
const apiKey = process.env.REACT_APP_STREAM_API_KEY;
const client = StreamChat.getInstance(apiKey);

// 其他所有关于 cookies 和 connectUser 的代码都应删除

ReactDOM.render(
  <React.StrictMode>
    <AuthProvider>
      <TagProvider>
        {/* 标准方式 */}
        <Chat client={client} theme="team light">
          <App />
        </Chat>
      </TagProvider>
    </AuthProvider>
  </React.StrictMode>,
  document.getElementById('root')
);