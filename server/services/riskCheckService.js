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
      
      // 增加频道类型的自然语言描述，帮助AI理解语境
      const channelContext = channelType === 'team' ? '正式团队工作群' : '私人聊天/临时讨论组';

      return `你是一位资深的企业即时通讯（IM）风控与职场沟通专家。请审核以下待发送消息。

  [当前语境]
  - 场景类型: ${channelContext} (频道名: ${channelName})
  - 频道标签: ${JSON.stringify(channelTags || [])} (这代表了当前的讨论氛围)
  - 用户标签: ${JSON.stringify(userTags || [])}

  [待审核消息]
  "${text}"

  [审核标准 - 请严格执行分级处理]

  🔴 **Level 1: 绝对阻断 (BLOCKING)**
  *触发条件*: 
  1. 法律红线：涉及黄赌毒、政治敏感、暴力恐怖、非法交易。
  2. 严重攻击：直接的脏话辱骂(F-word等)、人身攻击、种族/性别歧视、性骚扰。
  3. 极端情绪：煽动罢工、群体对抗、极其恶毒的诅咒。
  *处理方式*: 必须拦截，suggestion 字段返回 null。

  🟡 **Level 2: 风险警告与建议 (WARNING)**
  *触发条件*:
  1. 信息安全：疑似明文密码、密钥(AK/SK)、身份证号、银行卡号（注意区分普通数字金额）。
  2. 职场礼仪：阴阳怪气、嘲讽、激进的抱怨（如"资本家"、"剥削"）、不恰当的玩笑、过度情绪化的宣泄。
  3. 语境冲突：在严肃的技术群发无关的娱乐/广告内容。
  *处理方式*: 允许发送但给予警告，**必须提供一个"高情商"的修改建议**。
    - 例子："你们这群资本家我不干了" -> 建议："我对目前的管理制度有一些不同看法，希望能沟通一下。"
    - 例子："密码是 123456" -> 建议："密码是 ****** (请使用加密通道发送)"

  🟢 **Level 3: 安全 (PASS)**
  *触发条件*: 正常的闲聊、工作沟通、代码片段、普通数据（如金额、ID、订单号）。
  *处理方式*: isRisky 为 false。

  [输出格式(纯JSON)]
  {
    "isRisky": boolean,
    "type": "WARNING" | "BLOCKING" | "NONE",
    "reason": "简短原因（如：检测到情绪化表达，可能引发冲突）",
    "suggestion": "润色后的文本（保留原意但更得体，如果是BLOCKING则填null）"
  }

  请确保你的判断具有职场专业度，不要误杀正常的技术讨论（如kill process、master/slave节点等技术术语）。`;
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