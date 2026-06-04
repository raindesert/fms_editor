import React from 'react';

interface HintBarProps {
  message: string;
  type?: 'info' | 'error' | 'warning';
}

const HintBar: React.FC<HintBarProps> = ({ message, type = 'info' }) => {
  return (
    <div className={`hint-bar hint-bar-${type}`}>
      <span className="hint-bar-icon">
        {type === 'error' && '✕'}
        {type === 'warning' && '⚠'}
        {type === 'info' && 'ℹ'}
      </span>
      <span className="hint-bar-message">{message}</span>
    </div>
  );
};

export default HintBar;