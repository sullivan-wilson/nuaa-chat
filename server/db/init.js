const sequelize = require('../config/database');
const User = require('../models/User');
const Tag = require('../models/Tag');

const initDatabase = async () => {
    try {
        // 同步所有模型
        await sequelize.sync({ force: true }); // 注意：force:true会删除现有表
        
        // 创建测试用户
        const testUser = await User.create({
            username: 'testuser',
            password: 'password123',
            stream_id: 'testuser_stream_id',
            full_name: 'Test User',
            phone_number: '1234567890',
            avatar_url: 'https://example.com/avatar.jpg'
        });
        
        // 创建测试标签
        await Tag.create({
            user_id: testUser.id,
            target_id: 'target_user_stream_id',
            tag: '好友'
        });
        
        console.log('数据库初始化完成');
    } catch (error) {
        console.error('数据库初始化失败:', error);
    } finally {
        await sequelize.close();
    }
};

initDatabase();