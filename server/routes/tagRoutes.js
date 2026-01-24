const express = require('express');
const router = express.Router();
const Tag = require('../models/Tag');
const { 
  getTagsForTarget, 
  addTag, 
  removeTag,
  addMultipleTags,
  removeMultipleTags
} = require('../controllers/tagController');

// 获取用户标签
router.get('/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    
    // 从数据库中获取用户的所有标签
    const tags = await Tag.findAll({ 
      where: { user_id: userId },
      order: [['created_at', 'DESC']]
    });
    
    res.json({
      success: true,
      tags: tags
    });
  } catch (error) {
    console.error("获取标签失败:", error);
    res.status(500).json({ 
      success: false,
      error: "服务器错误",
      message: error.message 
    });
  }
});

// 获取特定目标的标签
router.get('/:userId/:targetId', getTagsForTarget);

// 添加标签
router.post('/', addTag);

// 删除标签
router.delete('/:userId/:targetId/:tag', removeTag);

// 删除标签（通过ID）
router.delete('/id/:tagId', async (req, res) => {
  try {
    const tagId = parseInt(req.params.tagId);
    
    // 查找标签
    const tag = await Tag.findOne({ 
      where: { id: tagId }
    });
    
    if (!tag) {
      return res.status(404).json({ 
        success: false,
        error: "标签未找到" 
      });
    }
    
    // 删除标签
    await tag.destroy();
    
    res.json({ 
      success: true,
      message: "标签删除成功"
    });
  } catch (error) {
    console.error("删除标签失败:", error);
    res.status(500).json({ 
      success: false,
      error: "服务器错误",
      message: error.message 
    });
  }
});

// 批量添加标签
router.post('/batch', addMultipleTags);

// 批量删除标签
router.delete('/batch/:userId/:targetId', removeMultipleTags);

module.exports = router;