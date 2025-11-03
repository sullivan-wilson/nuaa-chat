import React from 'react';
import useTagSync from '../hooks/useTagSync';

const TagSyncStatus = ({ userId, showDetails = false }) => {
  const { 
    lastSyncTime, 
    isSyncing, 
    syncStatus, 
    syncError,
    syncTags,
    getSyncInfo
  } = useTagSync(userId);

  const formatTime = (time) => {
    if (!time) return '从未同步';
    
    const now = new Date();
    const diff = now.getTime() - time.getTime();
    
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
    return time.toLocaleDateString();
  };

  const getStatusIcon = () => {
    return '';
  };

  const getStatusText = () => {
    switch (syncStatus) {
      case 'syncing':
        return '同步中...';
      case 'success':
        return '同步成功';
      case 'error':
        return '同步失败';
      default:
        return '等待同步';
    }
  };

  const handleManualSync = async () => {
    await syncTags(true);
  };

  if (!showDetails) {
    return (
      <div className="tag-sync-status compact">
        <span className="status-text">{getStatusText()}</span>
      </div>
    );
  }

  return (
    <div className="tag-sync-status detailed">
      <div className="sync-header">
        <h4>同步状态</h4>
        <button 
          className="sync-button"
          onClick={handleManualSync}
          disabled={isSyncing}
        >
          {isSyncing ? '同步中...' : '手动同步'}
        </button>
      </div>
      
      <div className="sync-info">
        <div className="sync-item">
          <span className="label">状态:</span>
          <span className={`status ${syncStatus}`}>
            {getStatusText()}
          </span>
        </div>
        
        <div className="sync-item">
          <span className="label">上次同步:</span>
          <span className="time">{formatTime(lastSyncTime)}</span>
        </div>
        
        {syncError && (
          <div className="sync-item error">
            <span className="label">错误:</span>
            <span className="error-message">{syncError}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default TagSyncStatus;