// AI 相关路由
const express = require('express');
const router = express.Router();
const deepseekService = require('../services/deepseekService');
const authMiddleware = require('../middlewares/auth');
const RiskCheckService = require('../services/riskCheckService');

const riskCheckService = new RiskCheckService();

// 暂时禁用认证中间件以简化AI功能测试
// router.use(authMiddleware);

// 获取智能标签推荐
router.post('/tags/recommend', async (req, res) => {
  try {
    const { chatHistory, userContext } = req.body;
    
    // 验证输入
    if (!chatHistory) {
      return res.status(400).json({
        success: false,
        message: '缺少聊天记录数据',
        error: 'MISSING_CHAT_HISTORY'
      });
    }

    // 调用DeepSeek服务
    const result = await deepseekService.recommendTags(chatHistory, userContext);
    
    res.json({
      success: result.success,
      tags: result.tags,
      source: result.source,
      ...(result.error && { error: result.error })
    });

  } catch (error) {
    console.error('标签推荐API错误:', error);
    res.status(500).json({
      success: false,
      message: '标签推荐服务暂时不可用',
      error: 'SERVICE_ERROR',
      tags: ['一般讨论', '聊天记录'] // 提供备用标签
    });
  }
});

// 分类现有标签
router.post('/tags/categorize', async (req, res) => {
  try {
    const { tags } = req.body;
    
    // 验证输入
    if (!Array.isArray(tags) || tags.length === 0) {
      return res.status(400).json({
        success: false,
        message: '标签数组不能为空',
        error: 'INVALID_TAGS'
      });
    }

    // 调用DeepSeek服务
    const result = await deepseekService.categorizeTags(tags);
    
    res.json({
      success: result.success,
      categories: result.categories,
      source: result.source,
      ...(result.error && { error: result.error })
    });

  } catch (error) {
    console.error('标签分类API错误:', error);
    res.status(500).json({
      success: false,
      message: '标签分类服务暂时不可用',
      error: 'SERVICE_ERROR',
      categories: { other: req.body.tags || [] } // 提供备用分类
    });
  }
});

// 医疗场景标签建议
router.post('/tags/medical', async (req, res) => {
  try {
    const { symptoms, patientInfo } = req.body;
    
    // 验证输入
    if (!symptoms || typeof symptoms !== 'string') {
      return res.status(400).json({
        success: false,
        message: '症状描述不能为空',
        error: 'MISSING_SYMPTOMS'
      });
    }

    // 调用DeepSeek服务
    const result = await deepseekService.suggestMedicalTags(symptoms, patientInfo);
    
    res.json({
      success: result.success,
      medicalTags: result.medicalTags,
      source: result.source,
      ...(result.error && { error: result.error })
    });

  } catch (error) {
    console.error('医疗标签建议API错误:', error);
    res.status(500).json({
      success: false,
      message: '医疗标签建议服务暂时不可用',
      error: 'SERVICE_ERROR',
      medicalTags: {
        symptoms: ['一般症状'],
        departments: ['全科'],
        urgency: ['待评估'],
        followup: ['建议咨询医生']
      }
    });
  }
});

// DeepSeek 健康检查
router.get('/health', async (req, res) => {
  try {
    const healthStatus = await deepseekService.healthCheck();
    
    const statusCode = healthStatus.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(healthStatus);

  } catch (error) {
    console.error('AI健康检查错误:', error);
    res.status(503).json({
      status: 'unhealthy',
      message: `健康检查失败: ${error.message}`,
      timestamp: new Date().toISOString()
    });
  }
});

// 通用AI对话接口（可选，用于调试）
router.post('/chat', async (req, res) => {
  try {
    const { prompt, model, options } = req.body;
    
    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: '提示词不能为空',
        error: 'MISSING_PROMPT'
      });
    }

    const result = await deepseekService.chat(prompt, model, options);
    
    res.json(result);

  } catch (error) {
    console.error('AI对话API错误:', error);
    res.status(500).json({
      success: false,
      message: 'AI对话服务暂时不可用',
      error: 'SERVICE_ERROR'
    });
  }
});

// 获取AI服务状态和配置信息
router.get('/status', async (req, res) => {
  try {
    const hasApiKey = !!process.env.DEEPSEEK_API_KEY;
    const healthStatus = await deepseekService.healthCheck();
    
    res.json({
      configured: hasApiKey,
      status: healthStatus.status,
      features: {
        tagRecommendation: hasApiKey,
        tagCategorization: hasApiKey,
        medicalSuggestions: hasApiKey,
        chatCompletion: hasApiKey
      },
      lastCheck: healthStatus.timestamp
    });

  } catch (error) {
    console.error('AI状态检查错误:', error);
    res.status(500).json({
      configured: false,
      status: 'error',
      features: {
        tagRecommendation: false,
        tagCategorization: false,
        medicalSuggestions: false,
        chatCompletion: false
      },
      error: error.message
    });
  }
});

// 频道标签生成（前端期望的路由）
router.post('/tags/channel', async (req, res) => {
  try {
    const { chatHistory, userContext, channelInfo } = req.body;
    
    // 构建频道特定的prompt
    const channelPrompt = `
基于以下频道聊天记录，推荐3-5个相关的频道标签：

频道类型：${channelInfo?.type === 'team' ? '团队频道' : '群聊'}
频道名称：${channelInfo?.name || '未知频道'}
成员数量：${channelInfo?.memberCount || 0}人

聊天记录：
${Array.isArray(chatHistory) ? chatHistory.map(msg => `${msg.user?.name || '用户'}: ${msg.text || msg.message || ''}`).slice(-10).join('\n') : '暂无聊天记录'}

用户信息：
${userContext?.name ? `用户名: ${userContext.name}` : ''}

请返回JSON格式的频道标签数组，例如：["技术讨论", "产品反馈", "团队建设"]
`;

    const result = await deepseekService.chat(channelPrompt, 'deepseek-chat', {
      systemPrompt: '你是一个专业的频道标签推荐专家。根据频道类型和聊天内容，推荐准确的中文标签。只返回JSON数组格式。',
      maxTokens: 200,
      temperature: 0.6
    });

    if (result.success) {
      try {
        const tags = JSON.parse(result.content.replace(/```json|```/g, '').trim());
        res.json({
          success: true,
          channelTags: Array.isArray(tags) ? tags : [],
          source: 'ai'
        });
      } catch (parseError) {
        // 解析失败，返回fallback标签
        const fallbackTags = channelInfo?.type === 'team' 
          ? ['技术讨论', '产品反馈', '公告通知', '知识分享', '团队建设']
          : ['项目讨论', '团队协作', '工作汇报', '决策会议', '头脑风暴'];
        
        res.json({
          success: false,
          channelTags: fallbackTags,
          source: 'fallback'
        });
      }
    } else {
      // API调用失败，返回fallback标签
      const fallbackTags = channelInfo?.type === 'team' 
        ? ['技术讨论', '产品反馈', '公告通知', '知识分享', '团队建设']
        : ['项目讨论', '团队协作', '工作汇报', '决策会议', '头脑风暴'];
      
      res.json({
        success: false,
        channelTags: fallbackTags,
        source: 'fallback',
        error: result.error
      });
    }

  } catch (error) {
    console.error('频道标签生成错误:', error);
    res.status(500).json({
      success: false,
      channelTags: ['一般讨论', '频道聊天'],
      source: 'fallback',
      error: error.message
    });
  }
});

// 关系标签生成（前端期望的路由）
router.post('/tags/relation', async (req, res) => {
  try {
    const { chatHistory, userContext, targetId } = req.body;
    
    const relationPrompt = `
基于以下单聊记录，推荐3-5个关系标签：

聊天对象ID：${targetId}
聊天记录：
${Array.isArray(chatHistory) ? chatHistory.map(msg => `${msg.user?.name || '用户'}: ${msg.text || msg.message || ''}`).slice(-10).join('\n') : '暂无聊天记录'}

用户信息：
${userContext?.name ? `用户名: ${userContext.name}` : ''}

请根据聊天内容和语调分析两人关系，返回JSON格式的关系标签数组，例如：["重要联系人", "工作伙伴", "朋友"]
`;

    const result = await deepseekService.chat(relationPrompt, 'deepseek-chat', {
      systemPrompt: '你是一个关系分析专家。根据聊天内容分析人际关系，推荐准确的关系标签。只返回JSON数组格式。',
      maxTokens: 200,
      temperature: 0.5
    });

    if (result.success) {
      try {
        const tags = JSON.parse(result.content.replace(/```json|```/g, '').trim());
        res.json({
          success: true,
          relationTags: Array.isArray(tags) ? tags : [],
          source: 'ai'
        });
      } catch (parseError) {
        res.json({
          success: false,
          relationTags: ['重要联系人', '朋友', '同事', '客户', '家人', '伙伴'],
          source: 'fallback'
        });
      }
    } else {
      res.json({
        success: false,
        relationTags: ['重要联系人', '朋友', '同事', '客户', '家人', '伙伴'],
        source: 'fallback',
        error: result.error
      });
    }

  } catch (error) {
    console.error('关系标签生成错误:', error);
    res.status(500).json({
      success: false,
      relationTags: ['一般联系人'],
      source: 'fallback',
      error: error.message
    });
  }
});

// 事件标签生成（前端期望的路由）
router.post('/tags/event', async (req, res) => {
  try {
    const { chatHistory, userContext } = req.body;
    
    const eventPrompt = `
基于以下聊天记录，推荐3-5个事件标签：

聊天记录：
${Array.isArray(chatHistory) ? chatHistory.map(msg => `${msg.user?.name || '用户'}: ${msg.text || msg.message || ''}`).slice(-10).join('\n') : '暂无聊天记录'}

用户信息：
${userContext?.name ? `用户名: ${userContext.name}` : ''}

请分析聊天内容中涉及的事件、活动或主题，返回JSON格式的事件标签数组，例如：["工作讨论", "项目会议", "重要事项"]
`;

    const result = await deepseekService.chat(eventPrompt, 'deepseek-chat', {
      systemPrompt: '你是一个事件分析专家。根据聊天内容识别事件类型，推荐准确的事件标签。只返回JSON数组格式。',
      maxTokens: 200,
      temperature: 0.6
    });

    if (result.success) {
      try {
        const tags = JSON.parse(result.content.replace(/```json|```/g, '').trim());
        res.json({
          success: true,
          eventTags: Array.isArray(tags) ? tags : [],
          source: 'ai'
        });
      } catch (parseError) {
        res.json({
          success: false,
          eventTags: ['工作讨论', '日常聊天', '重要事项', '会议纪要', '项目进展', '紧急事务'],
          source: 'fallback'
        });
      }
    } else {
      res.json({
        success: false,
        eventTags: ['工作讨论', '日常聊天', '重要事项', '会议纪要', '项目进展', '紧急事务'],
        source: 'fallback',
        error: result.error
      });
    }

  } catch (error) {
    console.error('事件标签生成错误:', error);
    res.status(500).json({
      success: false,
      eventTags: ['一般事件'],
      source: 'fallback',
      error: error.message
    });
  }
});


// 检查消息风险
router.post('/check-risk', async (req, res) => {
  try {
    const { text, channelTags, userTags, channelType, channelName } = req.body;
    
    // 验证必需参数
    if (!text) {
      return res.status(400).json({
        success: false,
        message: '缺少必需参数: text'
      });
    }
    
    // 调用风险检查服务
    const result = await riskCheckService.checkMessageRisk({
      text,
      channelTags: channelTags || [],
      userTags: userTags || [],
      channelType,
      channelName
    });
    
    res.json(result);
  } catch (error) {
    console.error('风险检查API错误:', error);
    res.status(500).json({
      success: false,
      message: '风险检查失败',
      error: error.message
    });
  }
});

module.exports = router;