import React, { useState, useEffect, useRef } from 'react';
import {
  MessageList,
  Thread,
  Window,
  useChannelActionContext,
  Avatar,
  useChannelStateContext,
  useChatContext,
  MessageInput as StreamMessageInput, // 别名导入，避免冲突
} from 'stream-chat-react';
// 如果有环境变量就用环境变量，否则用本地 5000
import { useTags } from '../context/TagContext';
import { useAuth } from '../context/AuthContext';
import SmartTagManager from './SmartTagManager';
import tagService from '../services/tagService';
import TeamMessage from './TeamMessage';
import { ChannelInfo } from '../assets';

// ✅ 1. 引入你的弹窗组件 (确保路径正确)
import RiskAlertModal from './RiskAlertModal';
import './RiskAlertModal.css'; // 建议引入对应的CSS

export const GiphyContext = React.createContext({});
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const ChannelInner = ({ setIsEditing }) => {
  const [giphyState, setGiphyState] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  
  // ✅ 2. 新增：风险控制相关的状态
  const [showRiskModal, setShowRiskModal] = useState(false);
  const [riskInfo, setRiskInfo] = useState(null);
  const [pendingMessage, setPendingMessage] = useState(null); // 暂存待发送消息
  
  const [isRiskChecking, setIsRiskChecking] = useState(false);
  const { sendMessage } = useChannelActionContext();
  const { channel } = useChannelStateContext();
  const { client } = useChatContext();

  const { tags, addTag, removeTag, getTagsForUser, removeTagByContent, updateTagsFromServer } = useTags();
  const { user } = useAuth();

  const [newTag, setNewTag] = useState('');
  const sendingRef = useRef(false);

  // 获取对端成员
  const members = Object.values(channel.state.members).filter(({ user }) => user.id !== client.userID);
  const targetId = members[0]?.user?.id;
  const currentUserId = user?.id || user?.userID || client.userID || client.user?.id;
  const userTags = getTagsForUser(currentUserId, targetId);

// 从后端加载标签
  useEffect(() => {
    const loadTags = async () => {
      if (currentUserId && targetId) {
        try {
          const response = await fetch(`${API_URL}/api/tags/${currentUserId}`);
          if (response.ok) {
            const data = await response.json();
            updateTagsFromServer(data.tags || []);
          }
        } catch (error) {
          console.error('Error loading tags:', error);
        }
      }
    };
    loadTags();
    // ✅ 只保留 ID 作为依赖，ID 不变就不需要重新请求
  }, [currentUserId, targetId]);
  // 1. 定义两类敏感词正则
  // 🔴 红线词：绝对禁止，无法强制发送
  const BLOCKING_REGEX = /(傻逼|滚蛋|废物|弱智|fuck|shit|nigger)/i; 
  // 🟡 警告词：提示风险，但允许强制发送
  const WARNING_REGEX = /(银行卡|密码|身份证|支付宝|微信支付|password|credit card)/i;
  const COMPLEX_PWD_REGEX = /\b(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}\b/;
  // ✅ 3. 新增：本地关键词快速过滤 (Level 1 Check)
  // 2. 修改本地检测逻辑
  const localRiskCheck = (text) => {
    // 先判死刑：如果是脏话，直接 BLOCKING
    if (BLOCKING_REGEX.test(text)) {
      return {
        isRisky: true,
        type: 'BLOCKING', // 关键标记：阻断型
        reason: '检测到违规辱骂/不文明用语，禁止发送。',
        suggestion: null // 脏话不需要建议，直接禁
      };
    }

    // 再判缓刑：如果是隐私，给 WARNING
    if (WARNING_REGEX.test(text)) {
      return {
        isRisky: true,
        type: 'WARNING', // 关键标记：警告型
        reason: '检测到涉及个人隐私/财产安全信息，请谨慎发送。',
        suggestion: null
      };
    }
    // 3. 复杂密码字符串 (WARNING) - 这个保留本地，因为特征太明显
    if (COMPLEX_PWD_REGEX.test(text)) {
      return { 
        isRisky: true, 
        type: 'WARNING', 
        reason: '检测到高强度密码字符串，请确认是否存在泄露风险！',
        suggestion: null 
      };
    }

    return { isRisky: false };
  };
  // ✅ 2. 新增逻辑函数：判断是否需要深度检查
  const shouldPerformDeepCheck = (contextData) => {
    // // 规则1：私聊不需要深度检查 (假设 channelType 为 messaging)
    // if (contextData.channelType === 'messaging') return false;
    
    // 规则2：消息太短不检查
    if (contextData.text.length < 1) return false;
    
    // 规则3：闲聊标签不检查
    const casualTags = ['随意', '闲聊', '日常', '灌水'];
    const hasCasualTag = contextData.channelTags.some(tag => 
        casualTags.some(ct => tag.includes(ct))
    );
    if (hasCasualTag) return false;
    
    return true;
  };

  // ✅ 3. 新增逻辑函数：主验证流程 (整合了你给的代码)
  // ✅ 3. 修复后的主验证流程
  const verifyMessageRisk = async (contextData) => {
    setIsRiskChecking(true);
    try {
      // 第一级：本地关键词快速过滤
      const localResult = localRiskCheck(contextData.text);
      
      // 🔥 核心修复点：本地拦截后，必须返回对象
      if (localResult.isRisky) {
          setRiskInfo({
              ...localResult,
              type: localResult.type || 'WARNING' 
          });
          setShowRiskModal(true);
          setIsRiskChecking(false);
          
          // 👇👇👇 加上这一行，按钮就能用了！ 👇👇👇
          return { isRisky: true, ...localResult }; 
      }
      
      // 第二级：检查是否需要深度检查
      const needsDeepCheck = shouldPerformDeepCheck(contextData);
      if (!needsDeepCheck) {
        return { isRisky: false, source: 'skipped' };
      }
      
      // 第三级：调用后端API进行深度检查
      const response = await fetch(`${API_URL}/api/ai/check-risk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contextData)
      });
  
      if (!response.ok) throw new Error('风险检查失败');
      return await response.json();

    } catch (error) {
      console.error('风险检查错误:', error);
      return { isRisky: false, error: error.message }; 
    } finally {
      setIsRiskChecking(false);
    }
  };

  // ✅ 4. 修改：核心发送逻辑 (增加拦截机制)
  const overrideSubmitHandler = async (msg) => {
    const m = typeof msg === 'string' ? { text: msg } : (msg || {});
    const text = (m.text || '').trim();
    
    if (!text && (!m.attachments || m.attachments.length === 0)) return;
    if (sendingRef.current) return;

    // --- 拦截逻辑开始 ---
    if (text && !giphyState) {
        sendingRef.current = true; // 先锁住，防止用户狂点

        // 准备上下文数据
        const contextData = {
            text: text,
            channelTags: channel.data.tags || [],
            userTags: userTags.map(t => t.tag) || [],
            channelType: channel.type,
            channelName: channel.data.name
        };

        // 调用刚才定义的验证函数
        const checkResult = await verifyMessageRisk(contextData);

        if (checkResult.isRisky) {
            setPendingMessage(m);
            setRiskInfo(checkResult);
            setShowRiskModal(true);
            sendingRef.current = false; // 解锁
            return; // ⛔️ 拦截
        }
    }
    // --- 拦截逻辑结束 ---

    // 发送消息 (如果没被拦截)
    try {
        const payload = { ...m, text: giphyState ? `/giphy ${text}` : text };
        await sendMessage(payload);
    } catch (e) {
        console.error(e);
    } finally {
        sendingRef.current = false;
        setGiphyState(false);
    }
  };
  // ✅ 5. 新增：处理弹窗操作
  const handleSendAnyway = async () => {
    setShowRiskModal(false);
    if (pendingMessage) {
        try {
            await sendMessage({
                ...pendingMessage,
                text: pendingMessage.text // 强制发送原文本
            });
        } catch (e) { console.error(e); }
        setPendingMessage(null);
    }
  };

  const handleApplySuggestion = async (suggestionText) => {
    setShowRiskModal(false);
    if (pendingMessage) {
        try {
            // 直接发送修改后的文本
            await sendMessage({
                ...pendingMessage,
                text: suggestionText 
            });
        } catch (e) { console.error(e); }
        setPendingMessage(null);
    }
  };

  const handleCloseModal = () => {
      setShowRiskModal(false);
      setPendingMessage(null);
      setIsRiskChecking(false);
  };

  // ---------------- 原有的 Tag 处理函数保持不变 ----------------
  const handleAddTag = async (e) => {
    e.preventDefault();
    if (newTag.trim() && !userTags.some((tag) => tag.tag === newTag.trim())) {
      try {
        addTag(currentUserId, targetId, newTag.trim());
        const resp = await fetch(`${API_URL}/api/tags/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUserId, targetId, tag: newTag.trim() }),
        });
        if (!resp.ok) console.error('Failed to save tag to server');
        setNewTag('');
      } catch (error) { console.error('Error adding tag:', error); }
    }
  };

  const handleAddRecommendedTag = async (tagContent) => {
    if (!userTags.some((tag) => tag.tag === tagContent)) {
      try {
        addTag(currentUserId, targetId, tagContent);
        const resp = await fetch(`${API_URL}/api/tags/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUserId, targetId, tag: tagContent }),
        });
        if (!resp.ok) console.error('Failed to save tag to server');
      } catch (error) { console.error('Error adding recommended tag:', error); }
    }
  };

  const handleRemoveTag = async (tagToRemove) => {
    try {
      removeTagByContent(currentUserId, targetId, tagToRemove);
      const resp = await fetch(
        `${API_URL}/api/tags/${currentUserId}/${targetId}/${encodeURIComponent(tagToRemove)}`,
        { method: 'DELETE', headers: { 'Content-Type': 'application/json' } }
      );
      if (!resp.ok) console.error('Failed to delete tag from server');
    } catch (error) { console.error('Error removing tag:', error); }
  };

  return (
    <GiphyContext.Provider value={{ giphyState, setGiphyState }}>
      <div className="chat-dialog">
        <div className="dialog-header">
          <TeamChannelHeader setIsEditing={setIsEditing} setShowTagModal={setShowTagModal} />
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

        <div className="dialog-input" style={{ position: 'relative' }}>
          {/* ✅ 6. 添加 Loading 状态提示 */}
          {isRiskChecking && (
            <div style={{
                position: 'absolute', bottom: '100%', left: '20px', marginBottom: '10px',
                background: '#e3f2fd', color: '#0288d1', padding: '5px 10px', 
                borderRadius: '15px', fontSize: '12px', display: 'flex', alignItems: 'center',
                boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
            }}>
                <span className="spinner" style={{
                    width: '10px', height: '10px', border: '2px solid #0288d1', 
                    borderTopColor: 'transparent', borderRadius: '50%', 
                    marginRight: '5px', animation: 'spin 1s infinite'
                }}></span>
                AI 正在检测消息安全性...
            </div>
          )}
          
          <StreamMessageInput
            focus
            grow
            additionalTextareaProps={{ placeholder: '输入消息…' }}
            overrideSubmitHandler={overrideSubmitHandler} // ✅ 绑定拦截逻辑
          />
        </div>
      </div>

      {showTagModal && (
        <div className="tag-modal">
          <div className="tag-modal-content smart-tag-modal">
            <SmartTagManager
              tags={userTags.map((tag) => tag.tag)}
              userId={currentUserId}
              targetId={targetId}
              channel={channel}
              chatHistory={channel.state.messages || []}
              userInfo={{
                id: currentUserId,
                name: client.user?.name || 'Unknown',
                fullName: client.user?.fullName,
                image: client.user?.image,
              }}
              onAddTag={(tag) => handleAddRecommendedTag(tag)}
              onRemoveTag={(tag) => handleRemoveTag(tag)}
              onClose={() => setShowTagModal(false)}
            />
          </div>
        </div>
      )}

      {/* ✅ 7. 将风险弹窗正确地放在 JSX 返回中 */}
      {showRiskModal && (
        <RiskAlertModal
            show={showRiskModal}
            riskInfo={riskInfo}
            onSendAnyway={handleSendAnyway}
            onCancel={handleCloseModal}
            onApplySuggestion={handleApplySuggestion}
        />
      )}
      
      {/* 简单的 Spinner 动画样式 */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </GiphyContext.Provider>
  );
};

// ... TeamChannelHeader 组件保持不变 (代码太长省略，请保留你原来的代码) ...
const TeamChannelHeader = ({ setIsEditing, setShowTagModal }) => {
    // ... 保留你原有的 Header 代码 ...
    // 为了不占用篇幅，这里请把原来的 TeamChannelHeader 粘贴回来
    const { channel } = useChannelStateContext();
    const { client } = useChatContext();
    const { user } = useAuth();
    const { getTagsForUser } = useTags();
    const [channelTags, setChannelTags] = useState([]);
  
    const members = Object.values(channel.state.members).filter(({ user }) => user.id !== client.userID);
    const targetId = members[0]?.user?.id;
    const currentUserId = user?.id || user?.userID || client.userID || client.user?.id;
  
    const userTags = getTagsForUser(currentUserId, targetId);
  
    useEffect(() => {
      const fetchChannelTags = async () => {
        try {
          if (channel.type === 'team' || !channel.type || channel.data?.name) {
            const chatHistory = channel.state.messages || [];
            const userInfo = {
              id: currentUserId,
              name: client.user?.name || 'Unknown',
              fullName: client.user?.fullName,
              image: client.user?.image,
            };
            const result = await tagService.getChannelTags(chatHistory, userInfo, channel);
            if (result.success && result.channelTags) {
              setChannelTags(result.channelTags);
            } else {
              setChannelTags(['技术讨论', '产品反馈', '公告通知', '知识分享', '团队建设']);
            }
          } else if (channel.type === 'messaging') {
            setChannelTags([]);
          } else {
            setChannelTags(['一般讨论', '频道聊天', '团队协作']);
          }
        } catch (err) {
          console.error('获取频道标签失败:', err);
          setChannelTags(['技术讨论', '团队协作', '工作汇报']);
        }
      };
      fetchChannelTags();
    }, [channel.id, channel.type, currentUserId, client.user]);
  
    const displayTags = channel.type === 'messaging' ? userTags.map((tag) => tag.tag) : channelTags;
  
    const membersList = Object.values(channel.state.members).filter(({ user }) => user.id !== client.userID);
    const additionalMembers = membersList.length - 3;
  
    const MessagingHeader = () => {
      if (channel.type === 'messaging') {
        return (
          <div className="team-channel-header__name-wrapper">
            {membersList.map(({ user }, i) => (
              <div key={i} className="team-channel-header__name-multi">
                <Avatar image={user.image} name={user.fullName || user.id} size={32} />
                <div className="team-channel-header__user-info">
                  <p className="team-channel-header__name user">{user.fullName || user.id}</p>
                  <p className="team-channel-header__status">在线</p>
                  {displayTags.length > 0 && (
                    <div className="header-tags">
                      {displayTags.slice(0, 3).map((tag, idx) => (
                        <span key={idx} className="header-tag">
                          {tag}
                        </span>
                      ))}
                      {displayTags.length > 3 && <span className="header-tag-more">+{displayTags.length - 3}</span>}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {additionalMembers > 0 && <p className="team-channel-header__name user">and {additionalMembers} more</p>}
          </div>
        );
      }
  
      return (
        <div className="team-channel-header__channel-wrapper">
          <div className="team-channel-header__channel-info">
            <p className="team-channel-header__name"># {channel.data.name}</p>
            {displayTags.length > 0 && (
              <div className="header-tags">
                {displayTags.slice(0, 4).map((tag, idx) => (
                  <span key={idx} className="header-tag">
                    {tag}
                  </span>
                ))}
                {displayTags.length > 4 && <span className="header-tag-more">+{displayTags.length - 4}</span>}
              </div>
            )}
          </div>
          <span style={{ display: 'flex' }} onClick={() => setIsEditing(true)}>
            <ChannelInfo />
          </span>
        </div>
      );
    };
  
    
  
    return (
      <div className="team-channel-header__container">
        <MessagingHeader />
        <div className="team-channel-header__right">
          <button className="video-call-btn" onClick={() => console.log('视频通话')} title="视频通话">
            📹
          </button>
          <button className="voice-call-btn" onClick={() => console.log('语音通话')} title="语音通话">
            📞
          </button>
          <button className="menu-btn" onClick={() => console.log('更多选项')} title="更多选项">
            ⋯
          </button>
        </div>
      </div>
    );
};

export default ChannelInner;