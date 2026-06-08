import React from 'react';
import type { FormulaData, FactorData } from '../../types/formula';
import {
  getConditionalBranches,
  getBranchLabel,
  getBranchClassSuffix,
} from '../../utils/conditional-branches';

interface FormulaBlockProps {
  formula: FormulaData;
  selected?: boolean;
  onSelect?: () => void;
  onFactorClick?: (factorId: string) => void;
}

const FactorValue: React.FC<{ factor?: FactorData; onFactorClick?: (id: string) => void }> = ({ factor, onFactorClick }) => {
  if (!factor) return <span className="formula-block-placeholder">?</span>;
  if (factor.childFormula) {
    return (
      <span className="formula-block-factor-nested">
        <FormulaBlockInner formula={factor.childFormula} onFactorClick={onFactorClick} />
      </span>
    );
  }
  return (
    <span
      className="formula-block-factor"
      onClick={() => factor.id && onFactorClick?.(factor.id)}
      title={factor.label || factor.id}
    >
      {factor.label || factor.value || factor.id}
    </span>
  );
};

const ArithmeticBlock: React.FC<{ formula: FormulaData; onFactorClick?: (id: string) => void; op: string }> = ({ formula, onFactorClick, op }) => (
  <span className="formula-block formula-block-arithmetic">
    <span className="formula-block-paren">(</span>
    <FactorValue factor={formula.leftFactor} onFactorClick={onFactorClick} />
    <span className="formula-block-operator">{op}</span>
    <FactorValue factor={formula.rightFactor} onFactorClick={onFactorClick} />
    <span className="formula-block-paren">)</span>
  </span>
);

const ConditionalBlock: React.FC<{ formula: FormulaData; onFactorClick?: (id: string) => void }> = ({ formula, onFactorClick }) => {
  // Normalize to a unified branches list (works with both the new `branches`
  // array and the legacy condition/trueValue/falseValue fields).
  const branches = getConditionalBranches(formula);

  if (branches.length === 0) {
    return (
      <span className="formula-block formula-block-conditional">
        <span className="formula-block-keyword">IF</span>
        <span className="formula-block-placeholder">?</span>
      </span>
    );
  }

  return (
    <div className="formula-block formula-block-conditional">
      {branches.map((b, i) => {
        const label = getBranchLabel(b, i, branches.length);
        const cls = getBranchClassSuffix(b, i, branches.length);
        return (
          <div
            key={i}
            className={`formula-block-conditional-branch formula-block-conditional-${cls}`}
          >
            <span className="formula-block-keyword">{label}</span>
            {b.condition !== '' && (
              <span className="formula-block-expression-text">
                {b.condition}
              </span>
            )}
            <span className="formula-block-arrow">→</span>
            {b.valueKind === 'formula' ? (
              <FormulaBlockInner
                formula={b.value as FormulaData}
                onFactorClick={onFactorClick}
              />
            ) : (
              <FactorValue
                factor={b.value as FactorData}
                onFactorClick={onFactorClick}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

const EquationBlock: React.FC<{ formula: FormulaData; onFactorClick?: (id: string) => void }> = ({ formula, onFactorClick }) => (
  <span className="formula-block formula-block-equation">
    {formula.equations?.map((eq, idx) => (
      <span key={idx} className="formula-block-equation-item">
        {idx > 0 && <span className="formula-block-separator">, </span>}
        <FactorValue factor={eq.left} onFactorClick={onFactorClick} />
        <span className="formula-block-operator"> = </span>
        {eq.right && <FormulaBlockInner formula={eq.right} onFactorClick={onFactorClick} />}
      </span>
    ))}
  </span>
);

const SigmaBlock: React.FC<{ formula: FormulaData; onFactorClick?: (id: string) => void }> = ({ formula, onFactorClick }) => (
  <span className="formula-block formula-block-sigma">
    <span className="formula-block-keyword">Σ</span>
    <span className="formula-block-subscript">
      <FactorValue factor={formula.startValue} onFactorClick={onFactorClick} />
    </span>
    <span className="formula-block-superscript">
      <FactorValue factor={formula.endValue} onFactorClick={onFactorClick} />
    </span>
    {formula.sigmaExpression && (
      <FormulaBlockInner formula={formula.sigmaExpression} onFactorClick={onFactorClick} />
    )}
  </span>
);

const ExtractBlock: React.FC<{ formula: FormulaData; onFactorClick?: (id: string) => void }> = ({ formula, onFactorClick }) => (
  <span className="formula-block formula-block-extract">
    <span className="formula-block-keyword">EXTRACT</span>
    <span className="formula-block-paren">(</span>
    <FactorValue factor={formula.source} onFactorClick={onFactorClick} />
    <span className="formula-block-separator">, </span>
    <FactorValue factor={formula.index} onFactorClick={onFactorClick} />
    <span className="formula-block-paren">)</span>
  </span>
);

const RecursiveBlock: React.FC<{ formula: FormulaData; onFactorClick?: (id: string) => void }> = ({ formula, onFactorClick }) => {
  // r2 = f(r1): render as REC( variable , relation , [stopCond] → stopValue )
  const v = formula.recursionVariable;
  const rel = formula.recursionRelation;
  const stop = formula.stopResult;
  const stopCond = stop?.condition || '';
  return (
    <span className="formula-block formula-block-recursive">
      <span className="formula-block-keyword">REC</span>
      <span className="formula-block-paren">(</span>
      <FactorValue factor={v} onFactorClick={onFactorClick} />
      <span className="formula-block-separator">, </span>
      <FactorValue factor={rel} onFactorClick={onFactorClick} />
      <span className="formula-block-separator">, </span>
      {stopCond && (
        <span className="formula-block-expression-text">[{stopCond}]</span>
      )}
      <span className="formula-block-arrow">→</span>
      <FactorValue factor={stop} onFactorClick={onFactorClick} />
      <span className="formula-block-paren">)</span>
    </span>
  );
};

const FormulaBlockInner: React.FC<{ formula: FormulaData; onFactorClick?: (id: string) => void }> = ({ formula, onFactorClick }) => {
  switch (formula.type) {
    case 'add':
      return <ArithmeticBlock formula={formula} onFactorClick={onFactorClick} op="+" />;
    case 'subtract':
      return <ArithmeticBlock formula={formula} onFactorClick={onFactorClick} op="−" />;
    case 'multiply':
      return <ArithmeticBlock formula={formula} onFactorClick={onFactorClick} op="×" />;
    case 'divide':
      return <ArithmeticBlock formula={formula} onFactorClick={onFactorClick} op="÷" />;
    case 'smallDivide':
      return <ArithmeticBlock formula={formula} onFactorClick={onFactorClick} op="/" />;
    case 'mod':
      return <ArithmeticBlock formula={formula} onFactorClick={onFactorClick} op="%" />;
    case 'power':
      return <ArithmeticBlock formula={formula} onFactorClick={onFactorClick} op="^" />;
    case 'conditional':
      return <ConditionalBlock formula={formula} onFactorClick={onFactorClick} />;
    case 'equation':
      return <EquationBlock formula={formula} onFactorClick={onFactorClick} />;
    case 'sigma':
      return <SigmaBlock formula={formula} onFactorClick={onFactorClick} />;
    case 'extract':
      return <ExtractBlock formula={formula} onFactorClick={onFactorClick} />;
    case 'recursive':
      return <RecursiveBlock formula={formula} onFactorClick={onFactorClick} />;
    case 'expression':
    default:
      return (
        <span className="formula-block formula-block-expression">
          <span className="formula-block-paren">(</span>
          <span className="formula-block-expression-text">
            {formula.expressionText || '?'}
          </span>
          <span className="formula-block-paren">)</span>
        </span>
      );
  }
};

const FormulaBlock: React.FC<FormulaBlockProps> = ({ formula, selected, onSelect, onFactorClick }) => {
  const typeCategory = getTypeCategory(formula.type);
  const resultName = formula.resultName;

  return (
    <div
      className={`formula-block-container formula-block-category-${typeCategory}${selected ? ' formula-block-selected' : ''}`}
      onClick={onSelect}
    >
      {resultName && <span className="formula-block-resultname">{resultName}</span>}
      {resultName && <span className="formula-block-equals"> = </span>}
      <FormulaBlockInner formula={formula} onFactorClick={onFactorClick} />
    </div>
  );
};

function getTypeCategory(type: string): string {
  const arithmetic = ['add', 'subtract', 'multiply', 'divide', 'smallDivide', 'mod', 'power'];
  if (arithmetic.includes(type)) return 'arithmetic';
  if (type === 'conditional') return 'conditional';
  if (type === 'equation') return 'equation';
  if (type === 'sigma') return 'sigma';
  if (type === 'extract') return 'extract';
  if (type === 'recursive') return 'recursive';
  return 'unknown';
}

export default FormulaBlock;