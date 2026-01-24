const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { StreamChat } = require('stream-chat');
const { User } = require('../models');

const apiKey = process.env.STREAM_API_KEY;
const apiSecret = process.env.STREAM_API_SECRET;
const jwtSecret = process.env.JWT_SECRET;

// 注册
exports.signup = async (req, res) => {
    try {
        const { username, password, fullName, phoneNumber, avatarURL } = req.body;
        
        // 检查用户是否已存在
        const existingUser = await User.findOne({ where: { username } });
        if (existingUser) {
            return res.status(400).json({ message: '用户已存在' });
        }
        
        // 生成Stream用户ID
        const streamId = `user_${Date.now()}`;
        
        // 在Stream上创建用户
        const serverClient = StreamChat.getInstance(apiKey, apiSecret);
        const streamToken = serverClient.createToken(streamId);
        
        // 创建数据库用户
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            username,
            password: hashedPassword,
            stream_id: streamId,
            full_name: fullName,
            phone_number: phoneNumber,
            avatar_url: avatarURL
        });
        
        // 生成JWT
        const token = jwt.sign(
            { userId: user.id, streamId }, 
            jwtSecret, 
            { expiresIn: '1d' }
        );
        
        res.status(201).json({
            token,
            streamToken,
            user: {
                id: user.id,
                streamId,
                username: user.username,
                fullName: user.full_name,
                phoneNumber: user.phone_number,
                avatarURL: user.avatar_url
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 登录
exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;
        
        // 检查用户是否存在
        const user = await User.findOne({ where: { username } });
        if (!user) {
            return res.status(401).json({ message: '用户名或密码无效' });
        }
        
        // 验证密码
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: '用户名或密码无效' });
        }
        
        // 获取Stream token
        const serverClient = StreamChat.getInstance(apiKey, apiSecret);
        const streamToken = serverClient.createToken(user.stream_id);
        
        // 生成JWT
        const token = jwt.sign(
            { userId: user.id, streamId: user.stream_id }, 
            jwtSecret, 
            { expiresIn: '1d' }
        );
        
        res.status(200).json({
            token,
            streamToken,
            user: {
                id: user.id,
                streamId: user.stream_id,
                username: user.username,
                fullName: user.full_name,
                phoneNumber: user.phone_number,
                avatarURL: user.avatar_url
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 用户同步API
exports.syncUser = async (req, res) => {
    try {
        const { id, name, image } = req.body;
        
        // 检查用户是否存在
        let user = await User.findOne({ where: { stream_id: id } });
        
        if (user) {
            // 更新现有用户
            user.full_name = name;      // <--- 修正
            user.avatar_url = image;    // <--- 修正
            await user.save();
        } else {
            // 创建新用户
            user = await User.create({
                stream_id: id,
                full_name: name,      // <--- 修正
                avatar_url: image     // <--- 修正
            });
        }
        
        res.json({
            success: true,
            message: '用户数据同步成功',
            user
        });
    } catch (error) {
        console.error('用户同步错误:', error);
        res.status(500).json({
            success: false,
            message: '用户数据同步失败'
        });
    }
};

// 获取用户详情
exports.getUserDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findOne({ where: { stream_id: id } });
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: '用户未找到'
            });
        }
        
        res.json({
            success: true,
            user: {
                id: user.id,
                streamId: user.stream_id,
                username: user.username,
                fullName: user.full_name,
                phoneNumber: user.phone_number,
                avatarURL: user.avatar_url
            }
        });
    } catch (error) {
        console.error('获取用户详情错误:', error);
        res.status(500).json({
            success: false,
            message: '获取用户详情失败'
        });
    }
};