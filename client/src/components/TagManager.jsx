import React, { useState } from 'react';
import useErrorHandler from '../hooks/useErrorHandler';
import ErrorNotification from './ErrorNotification';
import { validateTag, validateTagList, sanitizeTag } from '../utils/tagValidation';

const TagManager = ({ tags, onAddTag, onRemoveTag, onClose }) => {
  const [newTag, setNewTag] = useState('');
  const { errors, addError, addSuccess, removeError } = useErrorHandler();
  
  const handleAddTag = (e) => {
    e.preventDefault();
    
    // 验证输入
    const validation = validateTag(newTag);
    if (!validation.isValid) {
      addError(`标签验证失败: ${validation.errors.join(', ')}`);
      return;
    }
    
    const sanitizedTag = validation.sanitizedTag;
    
    // 检查是否重复
    const tagStrings = tags.map(tag => typeof tag === 'string' ? tag : tag.tag);
    if (tagStrings.includes(sanitizedTag)) {
      addError('标签已存在');
      return;
    }
    
    // 验证标签列表
    const listValidation = validateTagList([...tagStrings, sanitizedTag]);
    if (!listValidation.isValid) {
      addError(`标签列表验证失败: ${listValidation.errors.join(', ')}`);
      return;
    }
    
    onAddTag(sanitizedTag);
    addSuccess('标签添加成功');
    setNewTag('');
  };
  
  const handleSuggestedTag = (tag) => {
    // 验证推荐标签
    const validation = validateTag(tag);
    if (!validation.isValid) {
      addError(`推荐标签验证失败: ${validation.errors.join(', ')}`);
      return;
    }
    
    const sanitizedTag = validation.sanitizedTag;
    const tagStrings = tags.map(t => typeof t === 'string' ? t : t.tag);
    
    if (!tagStrings.includes(sanitizedTag)) {
      // 验证标签列表
      const listValidation = validateTagList([...tagStrings, sanitizedTag]);
      if (!listValidation.isValid) {
        addError(`标签列表验证失败: ${listValidation.errors.join(', ')}`);
        return;
      }
      
      onAddTag(sanitizedTag);
      addSuccess(`推荐标签"${sanitizedTag}"添加成功`);
    } else {
      addError('标签已存在');
    }
  };

  return (
    <div className="tag-manager-modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tag-manager-content">
        <div className="tag-manager-header">
          <h3>管理标签</h3>
          <button className="close-btn" onClick={onClose} title="关闭">✖</button>
        </div>
        
        <div className="current-tags">
          <h4>当前标签</h4>
          <div className="tags-container">
            {tags.length > 0 ? (
              tags.map(tag => {
                const tagContent = typeof tag === 'string' ? tag : tag.tag;
                const tagKey = typeof tag === 'string' ? tag : `${tag.id}-${tag.tag}`;
                return (
                  <div key={tagKey} className="tag-item">
                    {tagContent}
                    <span 
                      className="tag-remove" 
                      onClick={() => onRemoveTag(tagContent)}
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
        
        <div className="custom-tags">
          <h4>自定义标签</h4>
          <form className="add-tag-form" onSubmit={handleAddTag}>
            <input 
              type="text" 
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="添加新标签..."
              className="new-tag-input"
              maxLength="50"
            />
            <button type="submit" className="add-tag-button">
              添加
            </button>
          </form>
        </div>
        
        <div className="suggested-tags">
          <h4>推荐标签</h4>
          <div className="tags-container">
            <div className="tag-item" onClick={() => handleSuggestedTag('好友')}>
              好友
            </div>
            <div className="tag-item" onClick={() => handleSuggestedTag('同事')}>
              同事
            </div>
            <div className="tag-item" onClick={() => handleSuggestedTag('家人')}>
              家人
            </div>
            <div className="tag-item" onClick={() => handleSuggestedTag('游戏伙伴')}>
              游戏伙伴
            </div>
            <div className="tag-item" onClick={() => handleSuggestedTag('重要')}>
              重要
            </div>
          </div>
        </div>
        
        <div className="tag-manager-footer">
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

export default TagManager;