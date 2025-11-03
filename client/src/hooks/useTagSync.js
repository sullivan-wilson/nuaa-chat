// 标签同步钩子
import { useState, useEffect, useCallback, useRef } from 'react';
import tagService from '../services/tagService';
import { useTags } from '../context/TagContext';

export const useTagSync = (userId, options = {}) => {
  const {
    syncInterval = 30000, // 30秒同步一次
    enableAutoSync = true,
    onSyncSuccess,
    onSyncError
  } = options;

  const { updateTagsFromServer } = useTags();
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle, syncing, success, error
  const [syncError, setSyncError] = useState(null);
  const syncTimeoutRef = useRef(null);

  // 手动同步标签
  const syncTags = useCallback(async (forceSync = false) => {
    if (!userId || (isSyncing && !forceSync)) {
      return { success: false, message: '同步条件不满足' };
    }

    setIsSyncing(true);
    setSyncStatus('syncing');
    setSyncError(null);

    try {
      // 获取服务器端标签
      const serverTags = await tagService.getUserTags(userId);
      
      // 更新本地状态
      updateTagsFromServer(serverTags);
      
      setLastSyncTime(new Date());
      setSyncStatus('success');
      
      if (onSyncSuccess) {
        onSyncSuccess(serverTags);
      }

      return { 
        success: true, 
        tags: serverTags,
        syncTime: new Date()
      };

    } catch (error) {
      console.error('标签同步失败:', error);
      setSyncError(error.message);
      setSyncStatus('error');
      
      if (onSyncError) {
        onSyncError(error);
      }

      return { 
        success: false, 
        error: error.message 
      };
    } finally {
      setIsSyncing(false);
    }
  }, [userId, isSyncing, updateTagsFromServer, onSyncSuccess, onSyncError]);

  // 添加标签并同步
  const addTagWithSync = useCallback(async (targetId, tagContent) => {
    try {
      const newTag = await tagService.addTag(userId, targetId, tagContent);
      
      // 立即同步以获取最新状态
      await syncTags();
      
      return newTag;
    } catch (error) {
      console.error('添加标签失败:', error);
      throw error;
    }
  }, [userId, syncTags]);

  // 删除标签并同步
  const removeTagWithSync = useCallback(async (tagId, targetId, tagContent) => {
    try {
      let success;
      if (tagId) {
        success = await tagService.removeTagById(tagId);
      } else {
        success = await tagService.removeTag(userId, targetId, tagContent);
      }
      
      if (success) {
        // 立即同步以获取最新状态
        await syncTags();
      }
      
      return success;
    } catch (error) {
      console.error('删除标签失败:', error);
      throw error;
    }
  }, [userId, syncTags]);

  // 批量添加标签并同步
  const addMultipleTagsWithSync = useCallback(async (targetId, tagContents) => {
    try {
      // 这里可以实现批量添加的逻辑
      const results = [];
      for (const tagContent of tagContents) {
        const newTag = await tagService.addTag(userId, targetId, tagContent);
        results.push(newTag);
      }
      
      // 批量操作后同步
      await syncTags();
      
      return results;
    } catch (error) {
      console.error('批量添加标签失败:', error);
      throw error;
    }
  }, [userId, syncTags]);

  // 延迟函数
  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  // 设置自动同步
  const setupAutoSync = useCallback(() => {
    if (enableAutoSync && syncInterval > 0) {
      syncTimeoutRef.current = setTimeout(() => {
        syncTags().then(() => {
          // 递归设置下一次同步
          setupAutoSync();
        });
      }, syncInterval);
    }
  }, [enableAutoSync, syncInterval, syncTags]);

  // 停止自动同步
  const stopAutoSync = useCallback(() => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = null;
    }
  }, []);

  // 重置同步状态
  const resetSyncStatus = useCallback(() => {
    setSyncStatus('idle');
    setSyncError(null);
  }, []);

  // 获取同步状态信息
  const getSyncInfo = useCallback(() => {
    return {
      lastSyncTime,
      isSyncing,
      syncStatus,
      syncError,
      timeSinceLastSync: lastSyncTime ? Date.now() - lastSyncTime.getTime() : null
    };
  }, [lastSyncTime, isSyncing, syncStatus, syncError]);

  // 初始化和清理
  useEffect(() => {
    if (userId) {
      // 初始同步
      syncTags();
      
      // 开始自动同步
      setupAutoSync();
    }

    return () => {
      stopAutoSync();
    };
  }, [userId, setupAutoSync, stopAutoSync, syncTags]);

  // 页面可见性变化时同步
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && userId) {
        // 页面变为可见时同步
        syncTags();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [userId, syncTags]);

  // 网络状态变化时同步
  useEffect(() => {
    const handleOnline = () => {
      if (userId) {
        // 网络恢复时同步
        syncTags();
      }
    };

    window.addEventListener('online', handleOnline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [userId, syncTags]);

  return {
    // 同步操作
    syncTags,
    addTagWithSync,
    removeTagWithSync,
    addMultipleTagsWithSync,
    
    // 同步控制
    stopAutoSync,
    setupAutoSync,
    resetSyncStatus,
    
    // 状态信息
    getSyncInfo,
    lastSyncTime,
    isSyncing,
    syncStatus,
    syncError
  };
};

export default useTagSync;