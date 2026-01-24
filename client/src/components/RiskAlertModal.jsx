// client/src/components/RiskAlertModal.jsx
import React from 'react';
import ReactDOM from 'react-dom';
import './RiskAlertModal.css';

const RiskAlertModal = ({ 
  show, 
  riskInfo, 
  onSendAnyway, 
  onCancel, 
  onApplySuggestion 
}) => {
  if (!show || !riskInfo) return null;

  // 🔥 核心修改：判断是否为“阻断型”风险
  const isBlocking = riskInfo.type === 'BLOCKING';

  const modalContent = (
    <div className="risk-modal-overlay">
      <div className="risk-modal-content">
        <div className="risk-modal-header">
          {/* 根据严重程度显示不同标题 */}
          <h3>{isBlocking ? '⛔️ 违规内容拦截' : '⚠️ 消息风险提示'}</h3>
        </div>
        
        <div className="risk-modal-body">
          <div className="risk-reason">
            <strong>{isBlocking ? '拦截原因：' : '风险原因：'}</strong>
            <p>{riskInfo.reason}</p>
          </div>
          
          {/* 只有非阻断类型，且有建议时，才显示AI建议 */}
          {!isBlocking && riskInfo.suggestion && (
            <div className="risk-suggestion">
              <strong>AI建议修改：</strong>
              <p className="suggestion-text">{riskInfo.suggestion}</p>
              <button 
                className="apply-suggestion-btn"
                onClick={() => onApplySuggestion(riskInfo.suggestion)}
              >
                应用建议
              </button>
            </div>
          )}
        </div>
        
        <div className="risk-modal-footer">
          <button 
            className="cancel-btn"
            onClick={onCancel}
          >
            {isBlocking ? '关闭' : '取消发送'}
          </button>

          {/* 🔥 核心逻辑：如果是 Blocking，不渲染这个按钮 */}
          {!isBlocking && (
            <button 
              className="send-anyway-btn"
              onClick={onSendAnyway}
            >
              强制发送
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
};

export default RiskAlertModal;