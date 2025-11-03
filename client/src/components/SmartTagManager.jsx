import React, { useState, useEffect } from 'react';
import tagService from '../services/tagService';
import useTagSync from '../hooks/useTagSync';
import useErrorHandler from '../hooks/useErrorHandler';
import ErrorNotification from './ErrorNotification';
import { validateTag, validateTagList, sanitizeTag } from '../utils/tagValidation';

const SmartTagManager = ({ tags, onAddTag, onRemoveTag, onClose, chatHistory, userInfo, userId, targetId, channel }) => {
  const [newTag, setNewTag] = useState('');
  const [smartSuggestions, setSmartSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(null);
  
  // 分类推荐标签
  const [channelTags, setChannelTags] = useState([]);
  const [relationTags, setRelationTags] = useState([]);
  const [eventTags, setEventTags] = useState([]);
  
  // 判断聊天类型和场景
  const chatContext = {
    type: channel?.type || 'messaging', // 'team' 或 'messaging'
    memberCount: channel?.state?.members ? Object.keys(channel.state.members).length : 2,
    isChannel: channel?.type === 'team',
    isDirectMessage: channel?.type === 'messaging' && Object.keys(channel?.state?.members || {}).length === 2,
    isGroupMessage: channel?.type === 'messaging' && Object.keys(channel?.state?.members || {}).length > 2
  };

  // 使用统一的错误处理和标签同步
  const { errors, addError, addSuccess, removeError } = useErrorHandler();
  const { 
    addTagWithSync, 
    removeTagWithSync, 
    syncStatus, 
    isSyncing 
  } = useTagSync(userId, {
    syncInterval: 60000, // 改为60秒同步一次
    enableAutoSync: true, // 可以设为false来禁用自动同步
    onSyncSuccess: (serverTags) => {
      // 自动同步时不显示通知，只在手动操作时显示
      // 这里不显示任何通知，避免频繁的自动同步通知
    },
    onSyncError: (error) => addError(`同步失败: ${error.message}`)
  });

  // 根据聊天场景获取不同类型的智能标签建议
  const getSmartSuggestions = async () => {
    setIsLoading(true);
    try {
      if (chatContext.isChannel) {
        // 频道场景：只获取频道标签
        const result = await tagService.getChannelTags(chatHistory, userInfo, channel);
        const channelSuggestions = result.success ? result.channelTags : result.channelTags || [];
        setChannelTags(channelSuggestions);
        setRelationTags([]);
        setEventTags([]);
      } else if (chatContext.isDirectMessage) {
        // 单聊场景：获取关系标签 + 事件标签
        const [relationResult, eventResult] = await Promise.all([
          tagService.getRelationTags(chatHistory, userInfo, targetId),
          tagService.getEventTags(chatHistory, userInfo)
        ]);
        setChannelTags([]);
        setRelationTags(relationResult.success ? relationResult.relationTags : relationResult.relationTags || []);
        setEventTags(eventResult.success ? eventResult.eventTags : eventResult.eventTags || []);
      } else if (chatContext.isGroupMessage) {
        // 群聊场景：获取频道标签 + 事件标签
        const [channelResult, eventResult] = await Promise.all([
          tagService.getChannelTags(chatHistory, userInfo, channel),
          tagService.getEventTags(chatHistory, userInfo)
        ]);
        setChannelTags(channelResult.success ? channelResult.channelTags : channelResult.channelTags || []);
        setRelationTags([]);
        setEventTags(eventResult.success ? eventResult.eventTags : eventResult.eventTags || []);
      }
      

    } catch (error) {
      console.error('获取智能建议失败:', error);
      // 根据场景设置fallback标签
      if (chatContext.isChannel) {
        setChannelTags(['技术讨论', '产品反馈', '公告通知']);
      } else if (chatContext.isDirectMessage) {
        setRelationTags(['重要联系人', '朋友', '同事']);
        setEventTags(['工作讨论', '日常聊天', '重要事项']);
      } else {
        setChannelTags(['项目讨论', '团队协作']);
        setEventTags(['会议纪要', '决策事项', '进度汇报']);
      }
    } finally {
      setIsLoading(false);
    }
  };





  // 检查连接状态 - 只检查一次，避免频繁更新
  const checkConnection = async () => {
    try {
      const status = await tagService.checkDeepSeekConnection();
      setConnectionStatus(status);
      
      // 如果连接成功，保持这个状态，不再频繁检查
      if (status.status === 'ok') {
        // 连接成功后不再重复检查
        return;
      }
    } catch (error) {
      setConnectionStatus({ status: 'error', message: '连接检查失败' });
    }
  };

  useEffect(() => {
    getSmartSuggestions();
    // 只在首次加载时检查连接状态，避免频繁检查
    checkConnection();
  }, []);

  // 当分类标签更新时，重新计算smartSuggestions以保持向后兼容
  useEffect(() => {
    const allSuggestions = [...channelTags, ...relationTags, ...eventTags];
    setSmartSuggestions(allSuggestions);
  }, [channelTags, relationTags, eventTags]);

  const handleAddTag = async (e) => {
    e.preventDefault();
    
    // 验证输入
    const validation = validateTag(newTag);
    if (!validation.isValid) {
      addError(`标签验证失败: ${validation.errors.join(', ')}`);
      return;
    }
    
    const sanitizedTag = validation.sanitizedTag;
    
    // 检查是否重复
    if (tags.some(t => (t.tag || t) === sanitizedTag)) {
      addError('标签已存在');
      return;
    }
    
    // 验证标签列表
    const listValidation = validateTagList([...tags, sanitizedTag]);
    if (!listValidation.isValid) {
      addError(`标签列表验证失败: ${listValidation.errors.join(', ')}`);
      return;
    }
    
    try {
      if (userId && targetId) {
        // 使用统一的同步机制添加标签
        await addTagWithSync(targetId, sanitizedTag);
        addSuccess('标签添加成功');
      }
      onAddTag(sanitizedTag);
      setNewTag('');
    } catch (error) {
      addError(`添加标签失败: ${error.message}`);
    }
  };

  const handleSmartSuggestion = async (tag) => {
    // 验证智能推荐的标签
    const validation = validateTag(tag);
    if (!validation.isValid) {
      addError(`智能标签验证失败: ${validation.errors.join(', ')}`);
      return;
    }
    
    const sanitizedTag = validation.sanitizedTag;
    
    if (!tags.some(t => (t.tag || t) === sanitizedTag)) {
      // 验证标签列表
      const listValidation = validateTagList([...tags, sanitizedTag]);
      if (!listValidation.isValid) {
        addError(`标签列表验证失败: ${listValidation.errors.join(', ')}`);
        return;
      }
      
      try {
        if (userId && targetId) {
          // 使用统一的同步机制添加标签
          await addTagWithSync(targetId, sanitizedTag);
          addSuccess(`智能标签"${sanitizedTag}"添加成功`);
        }
        onAddTag(sanitizedTag);
      } catch (error) {
        addError(`添加智能标签失败: ${error.message}`);
      }
    } else {
      addError('标签已存在');
    }
  };

  const handleRemoveTag = async (tag) => {
    try {
      const tagContent = tag.tag || tag;
      if (userId && targetId) {
        // 使用统一的同步机制删除标签
        if (tag.id) {
          await removeTagWithSync(tag.id, targetId, tagContent);
        } else {
          await removeTagWithSync(null, targetId, tagContent);
        }
        addSuccess(`标签"${tagContent}"删除成功`);
      }
      onRemoveTag(tagContent);
    } catch (error) {
      addError(`删除标签失败: ${error.message}`);
    }
  };

  return (
    <div className="smart-tag-manager-modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="smart-tag-manager-content">
        <div className="smart-tag-manager-header">
          <div className="header-left">
            <h3>智能标签管理</h3>
          </div>
          <div className="header-center">
            <div className="status-indicators">
              {connectionStatus && (
                <div className={`connection-status ${connectionStatus.status}`}>
                  {connectionStatus.status === 'ok' ? 'AI 已连接' : 'AI 连接异常'}
                </div>
              )}
            </div>
          </div>
          <div className="header-right">
            <button className="close-btn" onClick={onClose} title="关闭">✖</button>
          </div>
        </div>
        
        {/* 当前标签 */}
        <div className="current-tags">
          <h4>当前标签</h4>
          <div className="tags-container">
            {tags.length > 0 ? (
              tags.map((tag, index) => {
                const tagContent = tag.tag || tag;
                return (
                  <div key={`${tagContent}-${index}`} className="tag-item">
                    {tagContent}
                    <span 
                      className="tag-remove" 
                      onClick={() => handleRemoveTag(tag)}
                    >
                      ×
                    </span>
                  </div>
                );
              })
            ) : (
              <p>暂无标签</p>
            )}
          </div>
        </div>

        {/* 智能建议 - 根据聊天场景显示不同分类 */}
        <div className="smart-suggestions">
          <h4>智能推荐</h4>
          
          {isLoading ? (
            <div className="loading">正在分析聊天内容...</div>
          ) : (
            <div className="suggestions-categories">
              {(chatContext.isChannel || chatContext.isGroupMessage) && (
                <div className="tag-category">
                  <h5>频道标签</h5>
                  <div className="tags-container">
                    {channelTags.map(tag => (
                      <div 
                        key={tag} 
                        className="tag-item smart-tag channel-tag"
                        onClick={() => handleSmartSuggestion(tag)}
                      >
                        {tag}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {chatContext.isDirectMessage && (
                <div className="tag-category">
                  <h5>关系标签</h5>
                  <div className="tags-container">
                    {relationTags.map(tag => (
                      <div 
                        key={tag} 
                        className="tag-item smart-tag relation-tag"
                        onClick={() => handleSmartSuggestion(tag)}
                      >
                        {tag}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {(chatContext.isDirectMessage || chatContext.isGroupMessage) && (
                <div className="tag-category">
                  <h5>事件标签</h5>
                  <div className="tags-container">
                    {eventTags.map(tag => (
                      <div 
                        key={tag} 
                        className="tag-item smart-tag event-tag"
                        onClick={() => handleSmartSuggestion(tag)}
                      >
                        {tag}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          
          <button 
            className="refresh-btn"
            onClick={getSmartSuggestions}
            disabled={isLoading}
          >
            重新分析
          </button>
        </div>



        {/* 自定义标签 */}
        <div className="custom-tags">
          <h4>自定义标签</h4>
          <form className="add-tag-form" onSubmit={handleAddTag}>
            <input 
              type="text" 
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="创建自定义标签..."
              className="new-tag-input"
              maxLength="50"
            />
            <button type="submit" className="add-tag-button">
              添加
            </button>
          </form>
        </div>


        
        <div className="smart-tag-manager-footer">
          <button className="done-btn" onClick={onClose}>
            完成
          </button>
        </div>
      </div>

      {/* 错误通知 */}
      {errors.map(error => (
        <ErrorNotification
          key={error.id}
          error={error.message}
          type={error.type}
          onClose={() => removeError(error.id)}
        />
      ))}
    </div>
  );
};

export default SmartTagManager; 