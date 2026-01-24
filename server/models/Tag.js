const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

const Tag = sequelize.define('Tag', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    target_id: {
        type: DataTypes.STRING,
        allowNull: false
    },
    tag: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
    tableName: 'tags',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
        {
            unique: true,
            fields: ['user_id', 'target_id', 'tag']
        }
    ]
});

// 定义关联（暂时注释掉避免约束冲突）
// User.hasMany(Tag, { foreignKey: 'user_id' });
// Tag.belongsTo(User, { foreignKey: 'user_id' });

module.exports = Tag;