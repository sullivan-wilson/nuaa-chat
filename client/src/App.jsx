import React, { useState, useEffect } from 'react';
import { StreamChat } from 'stream-chat';
import { Chat } from 'stream-chat-react';
import axios from 'axios';
import Cookies from 'universal-cookie';


import { ChannelListContainer, ChannelContainer, Auth } from './components';
import './custom-stream-styles.css';
import './App.css';

const cookies = new Cookies();



const apiKey = process.env.REACT_APP_STREAM_API_KEY;
const client = StreamChat.getInstance(apiKey);

const App = () => {
    const [createType, setCreateType] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [activeChannel, setActiveChannel] = useState(null);
    const [showTagManager, setShowTagManager] = useState(false);
    const [tagManagerConfig, setTagManagerConfig] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // 检查现有认证
    useEffect(() => {
        const token = cookies.get('token');
        const streamToken = cookies.get('streamToken');
        const user = cookies.get('user');

        if (token && streamToken && user) {
            // 连接Stream用户
            client.connectUser({
                id: user.streamId,
                name: user.username,
                fullName: user.fullName,
                image: user.avatarURL,
                phoneNumber: user.phoneNumber,
            }, streamToken)
            .then(() => {
                setIsAuthenticated(true);
            })
            .catch(err => {
                console.error('Stream用户连接失败', err);
                handleLogout();
            })
            .finally(() => {
                setIsLoading(false);
            });
        } else {
            setIsLoading(false);
        }
    }, []);

    const handleLogin = async (formData) => {
        try {
            setIsLoading(true);
            // 调用后端登录API
            const response = await axios.post('/api/auth/login', formData);
            const { token, streamToken, user } = response.data;
            
            // 存储认证信息到cookies
            cookies.set('token', token, { path: '/' });
            cookies.set('streamToken', streamToken, { path: '/' });
            cookies.set('user', user, { path: '/' });
            
            // 连接Stream用户
            await client.connectUser({
                id: user.streamId,
                name: user.username,
                fullName: user.fullName,
                image: user.avatarURL,
                phoneNumber: user.phoneNumber,
            }, streamToken);
            
            setIsAuthenticated(true);
        } catch (error) {
            console.error('登录失败', error);
            alert('登录失败，请检查凭证');
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = () => {
        // 清除cookies
        cookies.remove('token', { path: '/' });
        cookies.remove('streamToken', { path: '/' });
        cookies.remove('user', { path: '/' });
        
        // 断开Stream连接
        client.disconnectUser();
        
        setIsAuthenticated(false);
    };



    if (isLoading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>加载中...</p>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Auth onLogin={handleLogin} />;
    }

    return (
        <div className="app__wrapper">
            <ChannelListContainer 
                isCreating={isCreating}
                setIsCreating={setIsCreating}
                setCreateType={setCreateType}
                setIsEditing={setIsEditing}
                onLogout={handleLogout}
                setActiveChannel={setActiveChannel}
                setShowTagManager={setShowTagManager}
                setTagManagerConfig={setTagManagerConfig}
            />
            <ChannelContainer 
                isCreating={isCreating}
                setIsCreating={setIsCreating}
                isEditing={isEditing}
                setIsEditing={setIsEditing}
                createType={createType}
                activeChannel={activeChannel}
                showTagManager={showTagManager}
                setShowTagManager={setShowTagManager}
                tagManagerConfig={tagManagerConfig}
                setTagManagerConfig={setTagManagerConfig}
            />
        </div>
    );
}

export default App;