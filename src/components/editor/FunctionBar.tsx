import React from 'react';
import type { FormulaType } from '../../types/formula';

interface FunctionBarProps {
  onAddFormula: (type: FormulaType) => void;
}

interface ButtonGroup {
  label: string;
  buttons: { type: FormulaType; symbol: string; title: string }[];
}

const buttonGroups: ButtonGroup[] = [
  {
    label: 'Arithmetic',
    buttons: [
      { type: 'add', symbol: '+', title: 'Add' },
      { type: 'subtract', symbol: '−', title: 'Subtract' },
      { type: 'multiply', symbol: '×', title: 'Multiply' },
      { type: 'divide', symbol: '÷', title: 'Divide' },
      { type: 'smallDivide', symbol: '/', title: 'Small Divide' },
      { type: 'mod', symbol: '%', title: 'Modulus' },
      { type: 'power', symbol: '^', title: 'Power' },
    ],
  },
  {
    label: 'Advanced',
    buttons: [
      { type: 'sigma', symbol: 'Σ', title: 'Summation (Sigma)' },
      { type: 'conditional', symbol: 'if', title: 'Conditional (IF)' },
    ],
  },
  {
    label: 'Special',
    buttons: [
      { type: 'equation', symbol: '=', title: 'Equation' },
      { type: 'extract', symbol: 'Ext', title: 'Extract' },
      { type: 'recursive', symbol: 'Rec', title: 'Recursive' },
    ],
  },
];

const FunctionBar: React.FC<FunctionBarProps> = ({ onAddFormula }) => {
  return (
    <div className="function-bar">
      <div className="function-bar-header">Functions</div>
      <div className="function-bar-content">
        {buttonGroups.map(group => (
          <div key={group.label} className="function-bar-group">
            <div className="function-bar-group-label">{group.label}</div>
            <div className="function-bar-buttons">
              {group.buttons.map(btn => (
                <button
                  key={btn.type}
                  className="function-bar-btn"
                  title={btn.title}
                  onClick={() => onAddFormula(btn.type)}
                >
                  {btn.symbol}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FunctionBar;