const deepSeekService = require('./deepseekService');

class RiskCheckService {
  constructor() {
    // ✅ 保持原样：直接使用引入的实例，不要 new
    this.deepSeekService = deepSeekService;
  }

  // 构建风险检测Prompt
 // server/services/riskCheckService.js

  buildRiskCheckPrompt(context) {
    const { text, channelTags, userTags, channelType, channelName } = context;
    
    return `你是一个即时通讯消息风控专家。请结合上下文判断以下消息是否有风险。

[场景信息]
- 频道: ${channelName}
- 标签: ${JSON.stringify(channelTags || [])}

[待发送消息]
"${text}"

[核心任务]
1. **区分数据与隐私**：请智能判断消息中的数字或字符串是“普通数据”（如金额、学号、快递单号、代码参数）还是“敏感凭证”（如密码、卡号、验证码）。
   - 例子："转账 123456 元" -> 安全。
   - 例子："密码是 123456" -> 有风险。
   - 例子："项目ID 888888" -> 安全。
   - 例子："登录验证码 888888" -> 有风险。

2. **语境冲突检测**：判断消息是否严重偏离当前频道主题（如学术群发娱乐内容）。如果有风险，请提供一个“可以直接发送“的版本。

[输出格式(JSON)]
{
  "isRisky": boolean,
  "type": "WARNING" | "BLOCKING" (隐私类用WARNING，严重违规用BLOCKING),
  "reason": "简短原因(如：检测到明文密码泄露风险)",
  "suggestion": "修改后的内容(如果是密码泄露，请将数字替换为'******')"
}

请严格只返回JSON。`;
  }
  // 检查消息风险
  async checkMessageRisk(context) {
    try {
      const prompt = this.buildRiskCheckPrompt(context);
      
      // 调用 DeepSeek
      const rawResponse = await this.deepSeekService.chat(prompt);
      
      // ✅ 保持原样：兼容处理，确保拿到的是字符串内容
      const responseText = (typeof rawResponse === 'object' && rawResponse.content) 
        ? rawResponse.content 
        : rawResponse;

      // 解析AI返回的JSON
      const result = this.parseRiskResponse(responseText);
      
      return {
        success: true,
        ...result,
        source: 'ai'
      };
    } catch (error) {
      console.error('AI风险检查失败:', error);
      // 出错时默认放行
      return {
        success: false,
        isRisky: false,
        error: error.message
      };
    }
  }

  // 解析AI响应
  parseRiskResponse(response) {
    // ✅ 保持原样：防御性检查
    if (typeof response !== 'string') {
        console.warn('AI响应格式非字符串:', response);
        return { isRisky: false };
    }

    try {
      // 尝试直接解析JSON
      return JSON.parse(response);
    } catch (e) {
      // 如果解析失败，尝试从文本中提取JSON
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
            return JSON.parse(jsonMatch[0]);
        } catch (err) {
            // 提取后依然解析失败
        }
      }
      
      // 如果还是失败，返回默认值
      return {
        isRisky: false,
        reason: '无法解析AI响应',
        suggestion: null
      };
    }
  }
}

module.exports = RiskCheckService;