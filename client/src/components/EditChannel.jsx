import React, { useState } from 'react';
import { useChatContext } from 'stream-chat-react';

import { UserList } from './';
import { CloseCreateChannel } from '../assets';

const ChannelNameInput = ({ channelName = '', setChannelName }) => {
    const handleChange = (event) => {
        event.preventDefault();
        setChannelName(event.target.value);
    }

    return (
        <div className="channel-name-input__wrapper">
            <p>Name</p>
            <input value={channelName} onChange={handleChange} placeholder="channel-name" />
            <p>Add Members</p>
        </div>
    )
}

const TagInput = ({ tags, setTags }) => {
    const [newTag, setNewTag] = useState('');
    
    const handleAddTag = () => {
        if (newTag.trim() && !tags.includes(newTag.trim())) {
            setTags([...tags, newTag.trim()]);
            setNewTag('');
        }
    }
    
    const removeTag = (tagToRemove) => {
        setTags(tags.filter(tag => tag !== tagToRemove));
    }
    
    return (
        <div className="tag-input__wrapper">
            <p>Tags</p>
            <div className="tags-container">
                {tags.map(tag => (
                    <div key={tag} className="tag-item">
                        {tag}
                        <span className="remove-tag" onClick={() => removeTag(tag)}>×</span>
                    </div>
                ))}
            </div>
            <div className="add-tag-container">
                <input 
                    type="text" 
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Add new tag..."
                    className="new-tag-input"
                />
                <button type="button" className="add-tag-btn" onClick={handleAddTag}>
                    Add
                </button>
            </div>
        </div>
    )
}

const EditChannel = ({ setIsEditing }) => {
    const { channel } = useChatContext();
    const [channelName, setChannelName] = useState(channel?.data?.name);
    const [selectedUsers, setSelectedUsers] = useState([]);
    const [tags, setTags] = useState(channel?.data?.tags || []);

    const updateChannel = async (event) => {
        event.preventDefault();

        const nameChanged = channelName !== (channel.data.name || channel.data.id);
        const tagsChanged = JSON.stringify(tags) !== JSON.stringify(channel.data.tags || []);

        if (nameChanged || tagsChanged || selectedUsers.length) {
            const updateData = {};
            
            if (nameChanged) {
                updateData.name = channelName;
            }
            
            if (tagsChanged) {
                updateData.tags = tags;
            }
            
            await channel.update(updateData);
            
            if (selectedUsers.length) {
                await channel.addMembers(selectedUsers);
            }
        }

        setChannelName(null);
        setIsEditing(false);
        setSelectedUsers([]);
    }

    return (
        <div className="edit-channel__container">
            <div className="edit-channel__header">
                <p>Edit Channel</p>
                <CloseCreateChannel setIsEditing={setIsEditing} />
            </div>
            <ChannelNameInput channelName={channelName} setChannelName={setChannelName} />
            <TagInput tags={tags} setTags={setTags} />
            <UserList setSelectedUsers={setSelectedUsers} />
            <div className="edit-channel__button-wrapper" onClick={updateChannel}>
                <p>Save Changes</p>
            </div>
        </div>
    )
}

export default EditChannel