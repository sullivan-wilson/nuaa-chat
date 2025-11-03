// client/src/components/ChannelListContainer.jsx
import React, { useState } from 'react';
import { ChannelList, useChatContext } from 'stream-chat-react';
import Cookies from 'universal-cookie';
import { useAuth } from '../context/AuthContext';

import { ChannelSearch, TeamChannelList, TeamChannelPreview } from './';
import HospitalIcon from '../assets/hospital.png';
import LogoutIcon from '../assets/logout.png';

const cookies = new Cookies();

const SideBar = ({ logout }) => (
  <div className="channel-list__sidebar">
    <div className="channel-list__sidebar__icon1" title="医院管理">
      <div className="icon1__inner">
        <img src={HospitalIcon} alt="Hospital" width="30" />
      </div>
    </div>
    <div className="channel-list__sidebar__icon2" title="退出登录">
      <div className="icon1__inner" onClick={logout}>
        <img src={LogoutIcon} alt="Logout" width="30" />
      </div>
    </div>
  </div>
);

const CompanyHeader = () => (
  <div className="channel-list__header">
    <p className="channel-list__header__text">聊天</p>
  </div>
);

const customChannelTeamFilter = (channels) =>
  channels.filter((c) => c.type === 'team');

const customChannelMessagingFilter = (channels) =>
  channels.filter((c) => c.type === 'messaging');

const ChannelListContent = ({
  isCreating,
  setIsCreating,
  setCreateType,
  setIsEditing,
  setToggleContainer,
  setActiveChannel,
  setShowTagManager,
  setTagManagerConfig,
}) => {
  const { client } = useChatContext();
  const { logout } = useAuth();

  // 分别给 team / messaging 过滤器
  const filtersTeam = { type: 'team', members: { $in: [client.userID] } };
  const filtersMessaging = { type: 'messaging', members: { $in: [client.userID] } };

return (
  <>
    <SideBar logout={logout} />

    {/* 左列骨架：保持列布局，占满高度 */}
    <div className="channel-list__list__wrapper">
      <CompanyHeader />
      <ChannelSearch setToggleContainer={setToggleContainer} />

      {/* ====== 群组（Team）列表 —— 独立滚动在 TeamChannelList 内部实现 ====== */}
      <ChannelList
        key="team-list"
        filters={filtersTeam}
        channelRenderFilterFn={customChannelTeamFilter}
        List={(listProps) => (
          <TeamChannelList
            {...listProps}
            type="team"
            isCreating={isCreating}
            setIsCreating={setIsCreating}
            setCreateType={setCreateType}
            setIsEditing={setIsEditing}
            setToggleContainer={setToggleContainer}
          />
        )}
        Preview={(previewProps) => (
          <TeamChannelPreview
            {...previewProps}
            type="team"
            setIsCreating={setIsCreating}
            setIsEditing={setIsEditing}
            setToggleContainer={setToggleContainer}
            setShowTagManager={setShowTagManager}
            setTagManagerConfig={setTagManagerConfig}
          />
        )}
      />

      {/* ====== 私聊（Messaging）列表 —— 也独立滚动 ====== */}
      <ChannelList
        key="messaging-list"
        filters={filtersMessaging}
        channelRenderFilterFn={customChannelMessagingFilter}
        List={(listProps) => (
          <TeamChannelList
            {...listProps}
            type="messaging"
            isCreating={isCreating}
            setIsCreating={setIsCreating}
            setCreateType={setCreateType}
            setIsEditing={setIsEditing}
            setToggleContainer={setToggleContainer}
          />
        )}
        Preview={(previewProps) => (
          <TeamChannelPreview
            {...previewProps}
            type="messaging"
            setIsCreating={setIsCreating}
            setIsEditing={setIsEditing}
            setToggleContainer={setToggleContainer}
            setShowTagManager={setShowTagManager}
            setTagManagerConfig={setTagManagerConfig}
          />
        )}
      />
    </div>
  </>
);
};

const ChannelListContainer = ({
  setCreateType,
  setIsCreating,
  setIsEditing,
  setActiveChannel,
  setShowTagManager,
  setTagManagerConfig,
}) => {
  const [toggleContainer, setToggleContainer] = useState(false);

  return (
    <>
      <div className="channel-list__container">
        <ChannelListContent
          setIsCreating={setIsCreating}
          setCreateType={setCreateType}
          setIsEditing={setIsEditing}
          setToggleContainer={setToggleContainer}
          setActiveChannel={setActiveChannel}
          setShowTagManager={setShowTagManager}
          setTagManagerConfig={setTagManagerConfig}
        />
      </div>

      <div
        className="channel-list__container-responsive"
        style={{ left: toggleContainer ? '0%' : '-89%', backgroundColor: '#ffffff' }}
      >
        <div
          className="channel-list__container-toggle"
          onClick={() => setToggleContainer((t) => !t)}
        />
        <ChannelListContent
          setIsCreating={setIsCreating}
          setCreateType={setCreateType}
          setIsEditing={setIsEditing}
          setToggleContainer={setToggleContainer}
          setActiveChannel={setActiveChannel}
          setShowTagManager={setShowTagManager}
          setTagManagerConfig={setTagManagerConfig}
        />
      </div>
    </>
  );
};

export default ChannelListContainer;
