// 标签API服务
class TagService {
  constructor() {
    // 确保没有尾部的斜杠，防止拼接时出现双斜杠
    const url = process.env.REACT_APP_API_URL || 'http://localhost:5000';
    this.baseURL = url.replace(/\/$/, '');
  }

  // 通用API请求方法
  async apiRequest(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    // 获取认证token
    const getAuthToken = () => {
      // 尝试从cookie获取token
      const cookies = document.cookie.split(';');
      for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'token') {
          return value;
        }
      }
      return null;
    };
    
    const token = getAuthToken();
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...(options.headers || {})
      },
      credentials: 'include',
      mode: 'cors',
      ...options
    };

    // 自动序列化body
    if (defaultOptions.body && typeof defaultOptions.body === 'object') {
      defaultOptions.body = JSON.stringify(defaultOptions.body);
    }

    try {
      const response = await fetch(url, defaultOptions);
      
      // 检查响应状态
      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText };
        }
        throw new Error(errorData.message || errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error(`API请求失败 [${endpoint}]:`, error);
      
      // 如果是网络错误，返回空数据而不是抛出错误
      if (error.name === 'TypeError' && error.message.includes('NetworkError')) {
        console.warn('网络连接失败，返回空数据');
        return { tags: [], success: false, error: 'NetworkError' };
      }
      
      throw error;
    }
  }

  // 获取用户的所有标签
  async getUserTags(userId) {
    try {
      console.log('正在获取用户标签:', userId);
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest(`/api/tags/${userId}`);
      console.log('获取到标签响应:', response);
      return response.tags || [];
    } catch (error) {
      console.error('获取用户标签失败:', error);
      if (error.message && (error.message.includes('NetworkError') || error.message.includes('Failed to fetch'))) {
        console.warn('网络连接失败，返回空标签数组');
        return [];
      }
      return [];
    }
  }

  // 获取特定目标的标签
  async getTagsForTarget(userId, targetId) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest(`/api/tags/${userId}/${targetId}`);
      return response.tags || [];
    } catch (error) {
      console.error('获取目标标签失败:', error);
      return [];
    }
  }

  // 添加标签
  async addTag(userId, targetId, tagContent) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest('/api/tags', {
        method: 'POST',
        body: {
          userId: String(userId),
          targetId: String(targetId),
          tag: String(tagContent)
        }
      });
      return response.tag;
    } catch (error) {
      console.error('添加标签失败:', error);
      throw error;
    }
  }

  // 删除标签（通过ID）
  async removeTagById(tagId) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest(`/api/tags/id/${tagId}`, {
        method: 'DELETE'
      });
      return response.success;
    } catch (error) {
      console.error('删除标签失败:', error);
      throw error;
    }
  }

  // 删除标签（通过用户、目标和标签内容）
  async removeTag(userId, targetId, tagContent) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest(`/api/tags/${userId}/${targetId}/${encodeURIComponent(tagContent)}`, {
        method: 'DELETE'
      });
      return response.success;
    } catch (error) {
      console.error('删除标签失败:', error);
      throw error;
    }
  }

  // 获取智能标签推荐（保持向后兼容）
  async getSmartTagSuggestions(chatHistory, userInfo) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest('/api/ai/tags/recommend', {
        method: 'POST',
        body: {
          chatHistory: chatHistory,
          userContext: userInfo
        }
      });
      
      return {
        success: response.success,
        suggestions: response.tags || [],
        source: response.source || 'ai'
      };
    } catch (error) {
      console.error('获取智能标签推荐失败:', error);
      return {
        success: false,
        suggestions: ['工作讨论', '技术问题', '项目进展'],
        source: 'fallback',
        error: error.message
      };
    }
  }

  // 获取频道标签（用于频道场景和群聊场景）
  async getChannelTags(chatHistory, userInfo, channel) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest('/api/ai/tags/channel', {
        method: 'POST',
        body: {
          chatHistory: chatHistory,
          userContext: userInfo,
          channelInfo: {
            type: channel?.type,
            name: channel?.data?.name,
            memberCount: channel?.state?.members ? Object.keys(channel.state.members).length : 0
          }
        }
      });
      
      return {
        success: response.success,
        channelTags: response.channelTags || [],
        source: response.source || 'ai'
      };
    } catch (error) {
      console.error('获取频道标签失败:', error);
      const fallbackTags = channel?.type === 'team' 
        ? ['技术讨论', '产品反馈', '公告通知', '知识分享', '团队建设']
        : ['项目讨论', '团队协作', '工作汇报', '决策会议', '头脑风暴'];
      
      return {
        success: false,
        channelTags: fallbackTags,
        source: 'fallback',
        error: error.message
      };
    }
  }

  // 获取关系标签（用于单聊场景）
  async getRelationTags(chatHistory, userInfo, targetId) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest('/api/ai/tags/relation', {
        method: 'POST',
        body: {
          chatHistory: chatHistory,
          userContext: userInfo,
          targetId: targetId
        }
      });
      
      return {
        success: response.success,
        relationTags: response.relationTags || [],
        source: response.source || 'ai'
      };
    } catch (error) {
      console.error('获取关系标签失败:', error);
      return {
        success: false,
        relationTags: ['重要联系人', '朋友', '同事', '客户', '家人', '伙伴'],
        source: 'fallback',
        error: error.message
      };
    }
  }

  // 获取事件标签（用于单聊和群聊场景）
  async getEventTags(chatHistory, userInfo) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest('/api/ai/tags/event', {
        method: 'POST',
        body: {
          chatHistory: chatHistory,
          userContext: userInfo
        }
      });
      
      return {
        success: response.success,
        eventTags: response.eventTags || [],
        source: response.source || 'ai'
      };
    } catch (error) {
      console.error('获取事件标签失败:', error);
      return {
        success: false,
        eventTags: ['工作讨论', '日常聊天', '重要事项', '会议纪要', '项目进展', '紧急事务'],
        source: 'fallback',
        error: error.message
      };
    }
  }

  // 获取标签分类
  async categorizeExistingTags(tags) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest('/api/ai/tags/categorize', {
        method: 'POST',
        body: { tags: tags.map(tag => tag.tag || tag) }
      });
      
      return {
        success: response.success,
        categories: response.categories || {},
        source: response.source || 'ai'
      };
    } catch (error) {
      console.error('标签分类失败:', error);
      return {
        success: false,
        categories: { '未分类': tags },
        source: 'fallback',
        error: error.message
      };
    }
  }

  // 检查AI服务连接状态
  async checkDeepSeekConnection() {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest('/api/ai/health');
      return {
        status: response.status === 'healthy' ? 'ok' : 'error',
        connected: response.status === 'healthy',
        service: 'DeepSeek API (通过后端)',
        timestamp: response.timestamp || new Date().toISOString(),
        details: response
      };
    } catch (error) {
      return {
        status: 'error',
        connected: false,
        service: 'DeepSeek API (通过后端)',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  // 获取AI服务状态
  async getAIServiceStatus() {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest('/api/ai/status');
      return {
        success: true,
        ...response
      };
    } catch (error) {
      return {
        success: false,
        configured: false,
        status: 'error',
        features: {
          tagRecommendation: false,
          tagCategorization: false,
          medicalSuggestions: false,
          chatCompletion: false
        },
        error: error.message
      };
    }
  }

  // 批量操作：同时添加多个标签
  async addMultipleTags(userId, targetId, tags) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest('/api/tags/batch', {
        method: 'POST',
        body: {
          userId: parseInt(userId),
          targetId: String(targetId),
          tags: tags.map(tag => String(tag))
        }
      });
      return response;
    } catch (error) {
      console.error('批量添加标签失败:', error);
      throw error;
    }
  }

  // 批量删除标签
  async removeMultipleTags(userId, targetId, tags) {
    try {
      // ✅ 修改：添加 /api 前缀
      const response = await this.apiRequest(`/api/tags/batch/${userId}/${targetId}`, {
        method: 'DELETE',
        body: {
          tags: tags.map(tag => String(tag))
        }
      });
      return response;
    } catch (error) {
      console.error('批量删除标签失败:', error);
      throw error;
    }
  }

  // 同步标签：从服务器获取最新标签并与本地状态同步
  async syncTags(userId, localTags = []) {
    try {
      const serverTags = await this.getUserTags(userId);
      
      const localTagIds = new Set(localTags.map(tag => tag.id));
      const serverTagIds = new Set(serverTags.map(tag => tag.id));
      
      const newTags = serverTags.filter(tag => !localTagIds.has(tag.id));
      const deletedTagIds = [...localTagIds].filter(id => !serverTagIds.has(id));
      
      return {
        serverTags,
        newTags,
        deletedTagIds,
        hasChanges: newTags.length > 0 || deletedTagIds.length > 0
      };
    } catch (error) {
      console.error('标签同步失败:', error);
      return {
        serverTags: localTags,
        newTags: [],
        deletedTagIds: [],
        hasChanges: false,
        error: error.message
      };
    }
  }
}

// 创建单例实例
const tagService = new TagService();

export default tagService;
export { TagService };