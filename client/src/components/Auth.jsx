import React, { useState } from 'react';
import Cookies from 'universal-cookie';
import axios from 'axios';
import { useAuth } from '../context/AuthContext'; // 新增导入
import signinImage from '../assets/signup.jpg';

const cookies = new Cookies();
const initialState = {
    fullName: '',
    username: '',
    password: '',
    confirmPassword: '',
    phoneNumber: '',
    avatarURL: '',
};

const Auth = () => {
    const [form, setForm] = useState(initialState);
    const [isSignup, setIsSignup] = useState(true);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        if (isSignup && form.password !== form.confirmPassword) {
            setError("两次输入的密码不匹配。");
            setLoading(false);
            return;
        }

        const URL = 'https://nuaa-chat-30d9592e1d55.herokuapp.com/api/auth';

        try {
            const { data: { token, streamToken, user } } = await axios.post(`${URL}/${isSignup ? 'signup' : 'login'}`, {
                username: form.username,
                password: form.password,
                fullName: form.fullName,
                phoneNumber: form.phoneNumber,
                avatarURL: form.avatarURL,
            });

            cookies.set('token', token);
            cookies.set('streamToken', streamToken);
            cookies.set('user', JSON.stringify(user));

            window.location.reload();
        } catch (err) {
            setError(err.response?.data?.message || '发生了错误，请重试。');
        } finally {
            setLoading(false);
        }
    }

    const switchMode = () => {
        setIsSignup((prevIsSignup) => !prevIsSignup);
        setError('');
    }

    return (
        <div className="auth__form-container">
            <div className="auth__form-container_fields">
                <div className="auth__form-container_fields-content">
                    <p>{isSignup ? '注册' : '登录'}</p>
                    {error && <div className="error">{error}</div>}
                    <form onSubmit={handleSubmit}>
                        {isSignup && (
                            <div className="auth__form-container_fields-content_input">
                                <label htmlFor="fullName">姓名</label>
                                <input 
                                    name="fullName" 
                                    type="text"
                                    placeholder="姓名"
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        )}
                        <div className="auth__form-container_fields-content_input">
                            <label htmlFor="username">昵称</label>
                            <input 
                                name="username" 
                                type="text"
                                placeholder="昵称"
                                onChange={handleChange}
                                required
                            />
                        </div>
                        {isSignup && (
                            <div className="auth__form-container_fields-content_input">
                                <label htmlFor="phoneNumber">手机号码</label>
                                <input 
                                    name="phoneNumber" 
                                    type="text"
                                    placeholder="手机号码"
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        )}
                        {isSignup && (
                            <div className="auth__form-container_fields-content_input">
                                <label htmlFor="avatarURL">头像 URL</label>
                                <input 
                                    name="avatarURL" 
                                    type="text"
                                    placeholder="头像 URL"
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        )}
                        <div className="auth__form-container_fields-content_input">
                            <label htmlFor="password">密码</label>
                            <input 
                                name="password" 
                                type="password"
                                placeholder="密码"
                                onChange={handleChange}
                                required
                            />
                        </div>
                        {isSignup && (
                            <div className="auth__form-container_fields-content_input">
                                <label htmlFor="confirmPassword">确认密码</label>
                                <input 
                                    name="confirmPassword" 
                                    type="password"
                                    placeholder="确认密码"
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        )}
                        <div className="auth__form-container_fields-content_button">
                            <button disabled={loading}>{loading ? "处理中..." : (isSignup ? "注册" : "登录")}</button>
                        </div>
                    </form>
                    <div className="auth__form-container_fields-account">
                        <p>
                            {isSignup ? "已有账户?" : "还没有账户?"}
                            <span onClick={switchMode}>
                                {isSignup ? ' 登录' : ' 注册'}
                            </span>
                        </p>
                    </div>
                </div> 
            </div>
            <div className="auth__form-container_image">
                <img src={signinImage} alt="登录" />
            </div>
        </div>
    );
}

export default Auth;
