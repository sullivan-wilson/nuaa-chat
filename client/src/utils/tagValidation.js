// 标签验证工具函数

export const TAG_VALIDATION_RULES = {
  MIN_LENGTH: 1,
  MAX_LENGTH: 50,
  FORBIDDEN_CHARS: ['<', '>', '"', "'", '&', '/', '\\'],
  MAX_TAGS_PER_USER: 100
};

export const validateTag = (tag) => {
  const errors = [];
  
  // 检查是否为空
  if (!tag || !tag.trim()) {
    errors.push('标签不能为空');
    return { isValid: false, errors };
  }
  
  const trimmedTag = tag.trim();
  
  // 检查长度
  if (trimmedTag.length < TAG_VALIDATION_RULES.MIN_LENGTH) {
    errors.push(`标签长度不能少于${TAG_VALIDATION_RULES.MIN_LENGTH}个字符`);
  }
  
  if (trimmedTag.length > TAG_VALIDATION_RULES.MAX_LENGTH) {
    errors.push(`标签长度不能超过${TAG_VALIDATION_RULES.MAX_LENGTH}个字符`);
  }
  
  // 检查禁用字符
  const forbiddenChars = TAG_VALIDATION_RULES.FORBIDDEN_CHARS.filter(char => 
    trimmedTag.includes(char)
  );
  if (forbiddenChars.length > 0) {
    errors.push(`标签不能包含以下字符: ${forbiddenChars.join(', ')}`);
  }
  
  // 检查是否只包含空格
  if (trimmedTag.length === 0) {
    errors.push('标签不能只包含空格');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    sanitizedTag: trimmedTag
  };
};

export const validateTagList = (tags) => {
  const errors = [];
  
  // 检查标签总数
  if (tags.length > TAG_VALIDATION_RULES.MAX_TAGS_PER_USER) {
    errors.push(`用户标签总数不能超过${TAG_VALIDATION_RULES.MAX_TAGS_PER_USER}个`);
  }
  
  // 检查重复标签
  const tagContents = tags.map(tag => typeof tag === 'string' ? tag : tag.tag);
  const uniqueTags = new Set(tagContents);
  if (uniqueTags.size !== tagContents.length) {
    errors.push('存在重复的标签');
  }
  
  // 验证每个标签
  const invalidTags = [];
  tags.forEach((tag, index) => {
    const tagContent = typeof tag === 'string' ? tag : tag.tag;
    const validation = validateTag(tagContent);
    if (!validation.isValid) {
      invalidTags.push({
        index,
        tag: tagContent,
        errors: validation.errors
      });
    }
  });
  
  return {
    isValid: errors.length === 0 && invalidTags.length === 0,
    errors,
    invalidTags
  };
};

export const sanitizeTag = (tag) => {
  if (!tag) return '';
  
  // 移除前后空格
  let sanitized = tag.trim();
  
  // 移除禁用字符
  TAG_VALIDATION_RULES.FORBIDDEN_CHARS.forEach(char => {
    sanitized = sanitized.replace(new RegExp(char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '');
  });
  
  // 限制长度
  if (sanitized.length > TAG_VALIDATION_RULES.MAX_LENGTH) {
    sanitized = sanitized.substring(0, TAG_VALIDATION_RULES.MAX_LENGTH);
  }
  
  return sanitized;
};

export const formatTagError = (errors) => {
  if (!errors || errors.length === 0) return '';
  return errors.join('; ');
};