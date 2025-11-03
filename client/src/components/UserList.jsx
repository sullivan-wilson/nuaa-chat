import React, { useEffect, useState } from 'react';
import { Avatar, useChatContext } from 'stream-chat-react';
import { InviteIcon } from '../assets';

const ListContainer = ({ children, showInvite }) => {
  return (
    <div className="user-list__container">
      <div className="user-list__header">
        <p>User</p>
        {showInvite ? <p>Invite</p> : <div style={{ width: 90 }} />}
      </div>
      {children}
    </div>
  );
};

const UserItem = ({
  user,
  mode = 'team',                 // 'team' | 'dm'
  selectedUsers = [],
  setSelectedUsers,
  onDirectPick,
}) => {
  const isDM = mode === 'dm';
  const isSelected = selectedUsers.includes(user.id);

  const handleTeamToggle = () => {
    if (!setSelectedUsers) return;
    setSelectedUsers((prev = []) => {
      const set = new Set(prev);
      if (set.has(user.id)) set.delete(user.id);
      else set.add(user.id);
      return Array.from(set);
    });
  };

  const handleDirectClick = () => {
    if (typeof onDirectPick === 'function') onDirectPick(user);
  };

  // ✅ 用 button 保证可点击、可聚焦、可键盘操作
  const RowTag = isDM ? 'button' : 'div';

  return (
    <RowTag
      type={isDM ? 'button' : undefined}
      className={`user-item__wrapper ${isDM ? 'user-item__wrapper--clickable' : ''}`}
      onClick={isDM ? handleDirectClick : undefined}
      onKeyDown={
        isDM
          ? (e) => (e.key === 'Enter' || e.key === ' ') && handleDirectClick()
          : undefined
      }
    >
      <div className="user-item__name-wrapper">
        <Avatar image={user.image} name={user.fullName || user.id} size={32} />
        <p className="user-item__name">{user.fullName || user.id}</p>
      </div>

      {isDM ? (
        <div style={{ width: 90 }} />
      ) : (
        <div
          className={`invite-toggle ${isSelected ? 'invite-toggle--on' : 'invite-toggle--off'}`}
          onClick={(e) => {
            e.stopPropagation();
            handleTeamToggle();
          }}
          role="button"
          tabIndex={0}
          aria-pressed={isSelected}
          onKeyDown={(e) =>
            (e.key === 'Enter' || e.key === ' ') && handleTeamToggle()
          }
          title={isSelected ? 'Remove from invite' : 'Invite to channel'}
        >
          {isSelected && <InviteIcon />}
        </div>
      )}
    </RowTag>
  );
};

const UserList = ({ mode = 'team', selectedUsers = [], setSelectedUsers, onDirectPick }) => {
  const { client } = useChatContext();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listEmpty, setListEmpty] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const getUsers = async () => {
      if (loading) return;
      setLoading(true);

      try {
        const response = await client.queryUsers(
          { id: { $ne: client.userID } },
          { id: 1 },
          { limit: 30 }
        );

        if (response.users.length) {
          setUsers(response.users);
          setListEmpty(false);
        } else {
          setListEmpty(true);
        }
      } catch (e) {
        console.error(e);
        setError(true);
        setListEmpty(false);
      } finally {
        setLoading(false);
      }
    };

    if (client) getUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client?.userID]);

  if (error) {
    return (
      <ListContainer showInvite={mode === 'team'}>
        <div className="user-list__message">Error loading, please refresh and try again.</div>
      </ListContainer>
    );
  }

  if (listEmpty) {
    return (
      <ListContainer showInvite={mode === 'team'}>
        <div className="user-list__message">No users found.</div>
      </ListContainer>
    );
  }

  return (
    <ListContainer showInvite={mode === 'team'}>
      {loading ? (
        <div className="user-list__message">Loading users...</div>
      ) : (
        users.map((u) => (
          <UserItem
            key={u.id}
            user={u}
            mode={mode}
            selectedUsers={selectedUsers}
            setSelectedUsers={setSelectedUsers}
            onDirectPick={onDirectPick}
          />
        ))
      )}
    </ListContainer>
  );
};

export default UserList;
