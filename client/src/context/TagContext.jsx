import React, { createContext, useState, useContext } from 'react';
import SmartTagManager from '../components/SmartTagManager'; // 导入 SmartTagManager

// 创建标签上下文
const TagContext = createContext();

export const TagProvider = ({ children }) => {
  // 状态管理：控制弹窗是否打开，以及当前频道ID
  const [isOpen, setOpen] = useState(false); 
  const [channelId, setChannelId] = useState(null);

  // 打开智能标签管理器
  const openSmartTag = (id) => {
    setChannelId(id);  // 设置当前频道ID
    setOpen(true);      // 打开弹窗
  };

  // 关闭智能标签管理器
  const closeSmartTag = () => setOpen(false);

  // 管理标签数据
  const [tags, setTags] = useState([]);
  const [userTags, setUserTags] = useState({});

  const addTag = (userId, targetId, tagContent) => {
    const newTag = {
      id: Date.now(), // 临时ID，后端会替换
      user_id: parseInt(userId),
      target_id: String(targetId),
      tag: String(tagContent),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    setTags(prev => [...prev, newTag]);
    setUserTags(prev => ({
      ...prev,
      [`${userId}-${targetId}`]: [...(prev[`${userId}-${targetId}`] || []), newTag]
    }));
    
    return newTag;
  };

  const removeTagByContent = (userId, targetId, tagContent) => {
    setTags(prev => prev.filter(tag => 
      !(tag.user_id === parseInt(userId) && tag.target_id === String(targetId) && tag.tag === String(tagContent))
    ));
    
    setUserTags(prev => {
      const updated = { ...prev };
      const key = `${userId}-${targetId}`;
      if (updated[key]) {
        updated[key] = updated[key].filter(tag => tag.tag !== String(tagContent));
        if (updated[key].length === 0) {
          delete updated[key];
        }
      }
      return updated;
    });
  };

  const getTagsForUser = (userId, targetId) => {
    return userTags[`${userId}-${targetId}`] || [];
  };

  const updateTagsFromServer = (serverTags) => {
    setTags(serverTags);
    const newUserTags = {};
    serverTags.forEach(tag => {
      const key = `${tag.user_id}-${tag.target_id}`;
      if (!newUserTags[key]) newUserTags[key] = [];
      newUserTags[key].push(tag);
    });
    setUserTags(newUserTags);
  };

  const updateSingleTag = (updatedTag) => {
    setTags(prev => {
      const index = prev.findIndex(tag => tag.id === updatedTag.id);
      if (index >= 0) {
        const newTags = [...prev];
        newTags[index] = updatedTag;
        return newTags;
      } else {
        return [...prev, updatedTag];
      }
    });

    const key = `${updatedTag.user_id}-${updatedTag.target_id}`;
    setUserTags(prev => {
      const updated = { ...prev };
      if (!updated[key]) updated[key] = [];
      
      const tagIndex = updated[key].findIndex(tag => tag.id === updatedTag.id);
      if (tagIndex >= 0) {
        updated[key][tagIndex] = updatedTag;
      } else {
        updated[key].push(updatedTag);
      }
      
      return updated;
    });
  };

  const removeSingleTag = (tagId) => {
    setTags(prev => prev.filter(tag => tag.id !== tagId));
    setUserTags(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        updated[key] = updated[key].filter(tag => tag.id !== tagId);
        if (updated[key].length === 0) {
          delete updated[key];
        }
      });
      return updated;
    });
  };

  const getTagStats = () => {
    const totalTags = tags.length;
    const userCount = Object.keys(userTags).length;
    const avgTagsPerUser = userCount > 0 ? (totalTags / userCount).toFixed(1) : 0;
    
    return {
      totalTags,
      userCount,
      avgTagsPerUser,
      lastUpdated: new Date().toISOString()
    };
  };

  return (
    <TagContext.Provider value={{ 
      isOpen, 
      channelId, 
      openSmartTag, 
      closeSmartTag, 
      tags, 
      userTags,
      addTag, 
      removeTagByContent,
      getTagsForUser,
      updateTagsFromServer,
      updateSingleTag,
      removeSingleTag,
      getTagStats
    }}>
      {children}
      {isOpen && (
        <SmartTagManager 
          isOpen={isOpen} 
          channelId={channelId} 
          onClose={closeSmartTag} 
        />
      )}
    </TagContext.Provider>
  );
};

export const useTags = () => useContext(TagContext);
