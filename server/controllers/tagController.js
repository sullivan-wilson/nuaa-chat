// server/controllers/tagController.js
const { User, Tag } = require('../models');

// 获取目标用户的标签
exports.getTagsForTarget = async (req, res) => {
  try {
    const { userId, targetId } = req.params;
    const tags = await Tag.findAll({
      where: { user_id: userId, target_id: targetId },
      order: [['created_at', 'DESC']]
    });
    
    res.json({
      success: true,
      tags: tags
    });
  } catch (error) {
    console.error('获取标签错误:', error);
    res.status(500).json({
      success: false,
      message: '获取标签失败'
    });
  }
};

// 添加标签
exports.addTag = async (req, res) => {
  try {
    const { userId, targetId, tag } = req.body;
    
    // 验证必需参数
    if (!userId || !targetId || !tag) {
      return res.status(400).json({
        success: false,
        message: `缺少必需参数: ${!userId ? 'userId ' : ''}${!targetId ? 'targetId ' : ''}${!tag ? 'tag' : ''}`
      });
    }
    
    // 检查标签是否已存在
    const existingTag = await Tag.findOne({
      where: { user_id: userId, target_id: targetId, tag }
    });
    
    if (existingTag) {
      return res.status(400).json({
        success: false,
        message: '标签已存在'
      });
    }
    
    // 创建新标签
    const newTag = await Tag.create({
      user_id: userId,
      target_id: targetId,
      tag
    });
    
    res.status(201).json({
      success: true,
      message: '标签添加成功',
      tag: newTag
    });
  } catch (error) {
    console.error('添加标签错误:', error);
    res.status(500).json({
      success: false,
      message: '添加标签失败'
    });
  }
};

// 删除标签
exports.removeTag = async (req, res) => {
  try {
    const { userId, targetId, tag } = req.params;
    
    const result = await Tag.destroy({
      where: { user_id: userId, target_id: targetId, tag }
    });
    
    if (result === 0) {
      return res.status(404).json({
        success: false,
        message: '标签未找到'
      });
    }
    
    res.json({
      success: true,
      message: '标签删除成功'
    });
  } catch (error) {
    console.error('删除标签错误:', error);
    res.status(500).json({
      success: false,
      message: '删除标签失败'
    });
  }
};

// 批量添加标签
exports.addMultipleTags = async (req, res) => {
  try {
    const { userId, targetId, tags } = req.body;
    
    if (!Array.isArray(tags) || tags.length === 0) {
      return res.status(400).json({
        success: false,
        message: '标签列表不能为空'
      });
    }
    
    const results = [];
    const errors = [];
    
    for (const tag of tags) {
      try {
        // 检查标签是否已存在
        const existingTag = await Tag.findOne({
          where: { user_id: userId, target_id: targetId, tag }
        });
        
        if (existingTag) {
          errors.push({ tag, error: '标签已存在' });
          continue;
        }
        
        // 创建新标签
        const newTag = await Tag.create({
          user_id: userId,
          target_id: targetId,
          tag
        });
        
        results.push(newTag);
      } catch (error) {
        errors.push({ tag, error: error.message });
      }
    }
    
    res.status(201).json({
      success: true,
      message: `成功添加 ${results.length} 个标签`,
      results: results,
      errors: errors,
      total: tags.length,
      successful: results.length,
      failed: errors.length
    });
  } catch (error) {
    console.error('批量添加标签错误:', error);
    res.status(500).json({
      success: false,
      message: '批量添加标签失败'
    });
  }
};

// 批量删除标签
exports.removeMultipleTags = async (req, res) => {
  try {
    const { userId, targetId } = req.params;
    const { tags } = req.body;
    
    if (!Array.isArray(tags) || tags.length === 0) {
      return res.status(400).json({
        success: false,
        message: '标签列表不能为空'
      });
    }
    
    const result = await Tag.destroy({
      where: { 
        user_id: userId, 
        target_id: targetId, 
        tag: { [require('sequelize').Op.in]: tags }
      }
    });
    
    res.json({
      success: true,
      message: `成功删除 ${result} 个标签`,
      deletedCount: result
    });
  } catch (error) {
    console.error('批量删除标签错误:', error);
    res.status(500).json({
      success: false,
      message: '批量删除标签失败'
    });
  }
};