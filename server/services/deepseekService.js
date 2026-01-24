// 后端 DeepSeek API 服务
const axios = require('axios');

class DeepSeekService {
  constructor() {
    this.apiKey = process.env.DEEPSEEK_API_KEY;
    this.baseURL = 'https://api.deepseek.com/v1/chat/completions';
    this.defaultTimeout = 30000;
    this.defaultRetries = 3;
  }

  // 验证API Key
  validateApiKey() {
    if (!this.apiKey) {
      throw new Error('DeepSeek API Key 未配置');
    }
  }

  // 延迟函数
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 核心对话方法
  async chat(prompt, model = 'deepseek-chat', options = {}) {
    this.validateApiKey();

    const requestConfig = {
      method: 'POST',
      url: this.baseURL,
      timeout: options.timeout || this.defaultTimeout,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      data: {
        model: model,
        messages: [
          {
            role: 'system',
            content: options.systemPrompt || '你是一个智能标签助手，专门帮助用户创建和管理聊天标签。请返回简洁、准确的标签建议。'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: options.maxTokens || 500,
        temperature: options.temperature || 0.7
      }
    };

    const retries = options.retries || this.defaultRetries;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const response = await axios(requestConfig);
        
        if (!response.data.choices || !response.data.choices[0] || !response.data.choices[0].message) {
          throw new Error('API返回数据格式错误');
        }

        return {
          success: true,
          content: response.data.choices[0].message.content,
          usage: response.data.usage,
          model: response.data.model
        };

      } catch (error) {
        console.warn(`DeepSeek API 调用失败 (尝试 ${attempt}/${retries}):`, error.message);

        if (attempt === retries) {
          // 最后一次尝试失败，返回错误
          return {
            success: false,
            error: error.message,
            fallback: true
          };
        }

        // 指数退避延迟
        if (attempt < retries) {
          const delay = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s...
          await this.delay(delay);
        }
      }
    }
  }

  // 推荐标签
  async recommendTags(chatHistory, userContext = {}) {
    const prompt = `
基于以下聊天记录，推荐3-5个相关的中文标签：

聊天记录：
${Array.isArray(chatHistory) ? chatHistory.map(msg => `${msg.user?.name || '用户'}: ${msg.text || msg.message}`).slice(-10).join('\n') : '暂无聊天记录'}

用户信息：
${userContext.name ? `用户名: ${userContext.name}` : ''}
${userContext.role ? `角色: ${userContext.role}` : ''}

请返回JSON格式的标签数组，例如：["工作讨论", "技术问题", "项目进展"]
`;

    try {
      const result = await this.chat(prompt, 'deepseek-chat', {
        systemPrompt: '你是一个标签推荐专家。根据聊天内容分析主题，推荐准确的中文标签。只返回JSON数组格式，不要额外说明。',
        maxTokens: 200,
        temperature: 0.5
      });

      if (result.success) {
        try {
          // 尝试解析JSON
          const tags = JSON.parse(result.content.replace(/```json|```/g, '').trim());
          return {
            success: true,
            tags: Array.isArray(tags) ? tags : [],
            source: 'ai'
          };
        } catch (parseError) {
          // JSON解析失败，尝试提取标签
          const fallbackTags = this.extractTagsFromText(result.content);
          return {
            success: true,
            tags: fallbackTags,
            source: 'ai_fallback'
          };
        }
      } else {
        // API调用失败，返回默认标签
        return {
          success: false,
          tags: ['一般讨论', '聊天记录'],
          source: 'fallback',
          error: result.error
        };
      }
    } catch (error) {
      console.error('标签推荐失败:', error);
      return {
        success: false,
        tags: ['一般讨论', '聊天记录'],
        source: 'fallback',
        error: error.message
      };
    }
  }

  // 分类现有标签
  async categorizeTags(tags) {
    if (!Array.isArray(tags) || tags.length === 0) {
      return {
        success: false,
        categories: {},
        source: 'fallback'
      };
    }

    const prompt = `
请将以下标签进行分类，返回JSON格式：

标签列表：${tags.join(', ')}

请按以下类别分类：
- work（工作相关）
- personal（个人相关）
- technical（技术相关）
- social（社交相关）
- other（其他）

返回格式例如：
{
  "work": ["项目讨论", "会议记录"],
  "technical": ["bug修复", "代码review"],
  "personal": ["日常聊天"],
  "social": ["团队建设"],
  "other": ["其他标签"]
}
`;

    try {
      const result = await this.chat(prompt, 'deepseek-chat', {
        systemPrompt: '你是一个标签分类专家。将标签按类别整理，只返回JSON格式，不要额外说明。',
        maxTokens: 300,
        temperature: 0.3
      });

      if (result.success) {
        try {
          const categories = JSON.parse(result.content.replace(/```json|```/g, '').trim());
          return {
            success: true,
            categories: categories,
            source: 'ai'
          };
        } catch (parseError) {
          return {
            success: false,
            categories: { other: tags },
            source: 'fallback',
            error: 'JSON解析失败'
          };
        }
      } else {
        return {
          success: false,
          categories: { other: tags },
          source: 'fallback',
          error: result.error
        };
      }
    } catch (error) {
      console.error('标签分类失败:', error);
      return {
        success: false,
        categories: { other: tags },
        source: 'fallback',
        error: error.message
      };
    }
  }

  // 医疗场景标签建议
  async suggestMedicalTags(symptoms, patientInfo = {}) {
    const prompt = `
基于以下症状和患者信息，建议相关的医疗标签：

症状：${symptoms}
患者信息：
${patientInfo.age ? `年龄: ${patientInfo.age}` : ''}
${patientInfo.gender ? `性别: ${patientInfo.gender}` : ''}
${patientInfo.conditions ? `既往病史: ${patientInfo.conditions}` : ''}

请返回JSON格式的医疗标签，包含以下类别：
- symptoms（症状标签）
- departments（科室标签）
- urgency（紧急程度）
- followup（随访建议）

例如：
{
  "symptoms": ["头痛", "发热"],
  "departments": ["内科", "神经科"],
  "urgency": ["非紧急"],
  "followup": ["建议复查"]
}
`;

    try {
      const result = await this.chat(prompt, 'deepseek-chat', {
        systemPrompt: '你是一个医疗AI助手，专门为医疗聊天记录提供标签建议。只返回JSON格式，不提供诊断。',
        maxTokens: 400,
        temperature: 0.4
      });

      if (result.success) {
        try {
          const medicalTags = JSON.parse(result.content.replace(/```json|```/g, '').trim());
          return {
            success: true,
            medicalTags: medicalTags,
            source: 'ai'
          };
        } catch (parseError) {
          return {
            success: false,
            medicalTags: {
              symptoms: ['一般症状'],
              departments: ['全科'],
              urgency: ['待评估'],
              followup: ['建议咨询医生']
            },
            source: 'fallback',
            error: 'JSON解析失败'
          };
        }
      } else {
        return {
          success: false,
          medicalTags: {
            symptoms: ['一般症状'],
            departments: ['全科'],
            urgency: ['待评估'],
            followup: ['建议咨询医生']
          },
          source: 'fallback',
          error: result.error
        };
      }
    } catch (error) {
      console.error('医疗标签建议失败:', error);
      return {
        success: false,
        medicalTags: {
          symptoms: ['一般症状'],
          departments: ['全科'],
          urgency: ['待评估'],
          followup: ['建议咨询医生']
        },
        source: 'fallback',
        error: error.message
      };
    }
  }

  // 健康检查
  async healthCheck() {
    try {
      const result = await this.chat('测试连接', 'deepseek-chat', {
        maxTokens: 50,
        timeout: 10000,
        retries: 1
      });
      
      return {
        status: result.success ? 'healthy' : 'unhealthy',
        message: result.success ? 'DeepSeek API 连接正常' : `连接失败: ${result.error}`,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        message: `健康检查失败: ${error.message}`,
        timestamp: new Date().toISOString()
      };
    }
  }

  // 从文本中提取标签（备用方法）
  extractTagsFromText(text) {
    const patterns = [
      /[\u4e00-\u9fa5]{2,8}/g,  // 中文标签
      /[a-zA-Z]{3,15}/g,        // 英文标签
    ];
    
    const tags = [];
    patterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        tags.push(...matches.slice(0, 5)); // 最多5个
      }
    });
    
    return tags.slice(0, 5); // 总共最多5个标签
  }
}

// 导出单例
const deepseekService = new DeepSeekService();
module.exports = deepseekService;