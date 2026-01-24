// client/src/components/TeamChannelList.jsx
import React from 'react';
import { AddChannel } from '../assets';

const TeamChannelList = ({
  children,
  error = false,
  loading,
  type,                // 'team' | 'messaging'
  isCreating,
  setIsCreating,
  setCreateType,
  setIsEditing,
  setToggleContainer,
}) => {
  // 统一给根节点加变体类，便于分别控制滚动
  const rootClass =
    `team-channel-list team-channel-list--${type === 'team' ? 'team' : 'messaging'}`;

  if (error) {
    return (
      <div className={rootClass}>
        <p className="team-channel-list__message">
          连接错误，请稍候再试。
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={rootClass}>
        <p className="team-channel-list__message loading">
          {type === 'team' ? '群聊' : '私信'} 加载中...
        </p>
      </div>
    );
  }

  const title = type === 'team' ? '群聊' : '私信';

  return (
    <div className={rootClass}>
      <div className="team-channel-list__header">
        <p className="team-channel-list__header__title">{title}</p>
        <AddChannel
          isCreating={isCreating}
          setIsCreating={setIsCreating}
          setCreateType={setCreateType}
          setIsEditing={setIsEditing}
          type={type}
          setToggleContainer={setToggleContainer}
        />
      </div>

      {/* 只让这里滚动 */}
      <div className="team-channel-list__scroll">
        {children}
      </div>
    </div>
  );
};

export default TeamChannelList;
