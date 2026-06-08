import React from 'react';
import type { FormulaData, FactorData, FormulaType, ConditionBranch } from '../../types/formula';
import {
  getConditionalBranches,
  getBranchLabel,
  getBranchClassSuffix,
  makeFactorBranch,
} from '../../utils/conditional-branches';

interface FormulaEditorProps {
  formula: FormulaData;
  onUpdate: (formula: FormulaData) => void;
}

/* ============================================================== */
/* Reusable sub-components                                         */
/* ============================================================== */

const FactorInput: React.FC<{
  factor?: FactorData;
  factorIndex: number;
  onChange: (f: FactorData | undefined) => void;
}> = ({ factor, factorIndex, onChange }) => {
  const id = factor?.id || `f${factorIndex}`;
  const value = factor?.value || factor?.label || '';
  const condition = factor?.condition || '';
  const hasCondition = factorIndex === 0; // for conditional first factor

  return (
    <span className="formula-editor-factor">
      <span className="formula-editor-factor-tag">factor[{factorIndex}]</span>
      <input
        type="text"
        className="formula-editor-input formula-editor-input-value"
        value={value}
        onChange={e => onChange({ ...factor, id, value: e.target.value, label: undefined })}
        placeholder="value or var name"
        spellCheck={false}
      />
      {hasCondition && (
        <input
          type="text"
          className="formula-editor-input formula-editor-input-condition"
          value={condition}
          onChange={e => onChange({ ...factor, id, value, condition: e.target.value })}
          placeholder="condition"
          title="Condition expression (e.g. r2<10)"
          spellCheck={false}
        />
      )}
    </span>
  );
};

const ResultNameInput: React.FC<{
  value: string;
  onChange: (v: string) => void;
}> = ({ value, onChange }) => (
  <div className="formula-editor-row formula-editor-row-result">
    <span className="formula-editor-label">Result Name:</span>
    <input
      type="text"
      className="formula-editor-input formula-editor-input-resultname"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder="e.g. r1"
      spellCheck={false}
    />
  </div>
);

const ALL_FORMULA_TYPES: { value: FormulaType; label: string }[] = [
  { value: 'add', label: 'Add (+)' },
  { value: 'subtract', label: 'Subtract (−)' },
  { value: 'multiply', label: 'Multiply (×)' },
  { value: 'divide', label: 'Divide (÷)' },
  { value: 'smallDivide', label: 'Small Divide (/)' },
  { value: 'mod', label: 'Modulus (%)' },
  { value: 'power', label: 'Power (^)' },
  { value: 'conditional', label: 'Conditional (IF)' },
  { value: 'sigma', label: 'Sigma (Σ)' },
  { value: 'extract', label: 'Extract' },
  { value: 'recursive', label: 'Recursive' },
  { value: 'equation', label: 'Equation (=)' },
  { value: 'expression', label: 'Expression (raw text)' },
];

const NESTED_FORMULA_TYPES: { value: FormulaType; label: string }[] = [
  { value: 'expression', label: 'Expression' },
  { value: 'add', label: 'Add' },
  { value: 'subtract', label: 'Subtract' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'divide', label: 'Divide' },
  { value: 'mod', label: 'Modulus' },
  { value: 'power', label: 'Power' },
  { value: 'conditional', label: 'Conditional (IF)' },
  { value: 'sigma', label: 'Sigma' },
  { value: 'extract', label: 'Extract' },
  { value: 'recursive', label: 'Recursive' },
  { value: 'equation', label: 'Equation' },
];

const FormulaNameSelect: React.FC<{
  value: string;
  onChange: (v: FormulaType) => void;
  options?: { value: FormulaType; label: string }[];
}> = ({ value, onChange, options = ALL_FORMULA_TYPES }) => (
  <div className="formula-editor-row">
    <span className="formula-editor-label">Formula Type:</span>
    <select
      className="formula-editor-input formula-editor-input-type"
      value={value}
      onChange={e => onChange(e.target.value as FormulaType)}
    >
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  </div>
);

/* ============================================================== */
/* Per-type editor BODIES (no ResultName / TypeSelect header)     */
/* ============================================================== */

const ExpressionBody: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <div className="formula-editor-row">
    <span className="formula-editor-label">Expression:</span>
    <input
      type="text"
      className="formula-editor-input formula-editor-input-expression"
      value={formula.expressionText || ''}
      onChange={e => onUpdate({ ...formula, expressionText: e.target.value })}
      placeholder="e.g. (2+1)*5"
      spellCheck={false}
    />
  </div>
);

const ArithmeticBody: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <>
    <div className="formula-editor-row">
      <span className="formula-editor-label">Left operand:</span>
      <FactorInput
        factor={formula.leftFactor}
        factorIndex={1}
        onChange={f => onUpdate({ ...formula, leftFactor: f })}
      />
    </div>
    <div className="formula-editor-row">
      <span className="formula-editor-label">Right operand:</span>
      <FactorInput
        factor={formula.rightFactor}
        factorIndex={2}
        onChange={f => onUpdate({ ...formula, rightFactor: f })}
      />
    </div>
  </>
);

const BranchValueEditor: React.FC<{
  branch: ConditionBranch;
  onChange: (b: ConditionBranch) => void;
}> = ({ branch, onChange }) => {
  const isFormula = branch.valueKind === 'formula';

  if (isFormula) {
    const f = branch.value as FormulaData;
    return (
      <div className="formula-editor-branch-value-formula">
        <div className="formula-editor-branch-value-header">
          <span className="formula-editor-branch-value-tag">Nested Formula</span>
          <button
            type="button"
            className="formula-editor-branch-switch-btn"
            onClick={() => {
              // Switch to a simple factor, preserving current value as text
              onChange({
                ...branch,
                valueKind: 'factor',
                value: { id: 'b_switched', value: f.resultName || f.expressionText || '' },
              });
            }}
            title="Switch to a simple value"
          >
            ↘ Simple value
          </button>
        </div>
        <RecursiveFormulaEditor
          formula={f}
          onUpdate={nf => onChange({ ...branch, value: nf })}
        />
      </div>
    );
  }

  // factor mode
  const fac = branch.value as FactorData;
  return (
    <div className="formula-editor-branch-value-factor">
      <input
        type="text"
        className="formula-editor-input formula-editor-input-value"
        value={fac.value || ''}
        onChange={e => onChange({ ...branch, value: { ...fac, value: e.target.value, id: fac.id } })}
        placeholder="simple value or var name"
        spellCheck={false}
      />
      <button
        type="button"
        className="formula-editor-branch-switch-btn"
        onClick={() => {
          // Convert to a nested formula expression, preserving current value
          onChange({
            ...branch,
            valueKind: 'formula',
            value: {
              id: `nested_${branch.id}`,
              type: 'expression',
              resultName: fac.value || '',
              expressionText: fac.value || '',
            },
          });
        }}
        title="Switch to a nested formula"
      >
        ↗ Nested formula
      </button>
    </div>
  );
};

/**
 * Editor for a branch's nested formula body. Mirrors the main FormulaEditor
 * but WITHOUT a ResultNameInput (nested formulas don't have their own result
 * name in FMS — the parent equation owns the result name). Supports the
 * full type set, including recursive Conditional / Recursive / Equation.
 */
const RecursiveFormulaBody: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => {
  switch (formula.type) {
    case 'add':
    case 'subtract':
    case 'multiply':
    case 'divide':
    case 'smallDivide':
    case 'mod':
    case 'power':
      return <ArithmeticBody formula={formula} onUpdate={onUpdate} />;
    case 'conditional':
      return <ConditionalBody formula={formula} onUpdate={onUpdate} />;
    case 'sigma':
      return <SigmaBody formula={formula} onUpdate={onUpdate} />;
    case 'extract':
      return <ExtractBody formula={formula} onUpdate={onUpdate} />;
    case 'recursive':
      return <RecursiveBody formula={formula} onUpdate={onUpdate} />;
    case 'equation':
      return <EquationBody formula={formula} onUpdate={onUpdate} />;
    case 'expression':
    default:
      return <ExpressionBody formula={formula} onUpdate={onUpdate} />;
  }
};

const RecursiveFormulaEditor: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <div className="formula-editor-nested">
    <div className="formula-editor-row">
      <span className="formula-editor-label">Type:</span>
      <select
        className="formula-editor-input formula-editor-input-type"
        value={formula.type}
        onChange={e => onUpdate({ ...formula, type: e.target.value as FormulaType })}
      >
        {NESTED_FORMULA_TYPES.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
    <RecursiveFormulaBody formula={formula} onUpdate={onUpdate} />
  </div>
);

const ConditionalBody: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => {
  // Always work with the normalized branches model (handles both the new
  // `branches` array and the legacy condition/trueValue/falseValue fields).
  const branches = getConditionalBranches(formula);

  const updateBranches = (next: ConditionBranch[]) => {
    onUpdate({ ...formula, branches: next });
  };

  const addBranch = (isElse: boolean) => {
    const newBranch: ConditionBranch = isElse
      ? makeFactorBranch('', '', `b_else_${branches.length}`)
      : makeFactorBranch('', '', `b_if_${branches.length}`);
    updateBranches([...branches, newBranch]);
  };

  const updateBranch = (idx: number, next: ConditionBranch) => {
    const out = [...branches];
    out[idx] = next;
    updateBranches(out);
  };

  const removeBranch = (idx: number) => {
    updateBranches(branches.filter((_, i) => i !== idx));
  };

  const moveBranch = (idx: number, dir: -1 | 1) => {
    const out = [...branches];
    const j = idx + dir;
    if (j < 0 || j >= out.length) return;
    [out[idx], out[j]] = [out[j], out[idx]];
    updateBranches(out);
  };

  return (
    <div className="formula-editor-branches">
      <div className="formula-editor-branches-header">
        <span className="formula-editor-label">Conditional Branches:</span>
        <span className="formula-editor-branches-count">
          {branches.length} branch(es)
        </span>
      </div>

      {branches.map((b, idx) => {
        const label = getBranchLabel(b, idx, branches.length);
        const cls = getBranchClassSuffix(b, idx, branches.length);
        return (
          <div key={b.id} className="formula-editor-branch">
            <div className="formula-editor-branch-header">
              <span className={`formula-editor-branch-label formula-editor-branch-${cls}`}>
                {label}
              </span>
              <div className="formula-editor-branch-controls">
                <button
                  type="button"
                  className="formula-editor-branch-move"
                  onClick={() => moveBranch(idx, -1)}
                  disabled={idx === 0}
                  title="Move up"
                >▲</button>
                <button
                  type="button"
                  className="formula-editor-branch-move"
                  onClick={() => moveBranch(idx, 1)}
                  disabled={idx === branches.length - 1}
                  title="Move down"
                >▼</button>
                <button
                  type="button"
                  className="formula-editor-branch-remove"
                  onClick={() => removeBranch(idx)}
                  title="Remove this branch"
                >✕</button>
              </div>
            </div>

            <div className="formula-editor-row">
              <span className="formula-editor-label">Condition:</span>
              <input
                type="text"
                className="formula-editor-input formula-editor-input-condition"
                value={b.condition}
                onChange={e => updateBranch(idx, { ...b, condition: e.target.value })}
                placeholder={idx === 0 ? 'e.g. r1>100' : 'e.g. r2<10 (leave empty for ELSE)'}
                spellCheck={false}
              />
            </div>

            <div className="formula-editor-row">
              <span className="formula-editor-label">Value:</span>
              <BranchValueEditor
                branch={b}
                onChange={nb => updateBranch(idx, nb)}
              />
            </div>
          </div>
        );
      })}

      <div className="formula-editor-branch-actions">
        <button
          type="button"
          className="formula-editor-add-btn"
          onClick={() => addBranch(false)}
        >
          + Add Else If
        </button>
        <button
          type="button"
          className="formula-editor-add-btn formula-editor-add-else"
          onClick={() => addBranch(true)}
        >
          + Add Else
        </button>
      </div>
    </div>
  );
};

const SigmaBody: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <>
    <div className="formula-editor-row">
      <span className="formula-editor-label">Start value:</span>
      <FactorInput
        factor={formula.startValue}
        factorIndex={1}
        onChange={f => onUpdate({ ...formula, startValue: f })}
      />
    </div>
    <div className="formula-editor-row">
      <span className="formula-editor-label">End value:</span>
      <FactorInput
        factor={formula.endValue}
        factorIndex={2}
        onChange={f => onUpdate({ ...formula, endValue: f })}
      />
    </div>
    <div className="formula-editor-row">
      <span className="formula-editor-label">Expression (result name):</span>
      <FactorInput
        factor={formula.sigmaExpression ? { id: 'sigma_expr', value: formula.sigmaExpression.resultName || '' } : undefined}
        factorIndex={3}
        onChange={f => onUpdate({
          ...formula,
          sigmaExpression: f?.value ? {
            id: 'sigma_expr',
            type: 'expression',
            resultName: f.value,
            expressionText: f.value,
          } : undefined,
        })}
      />
    </div>
  </>
);

const ExtractBody: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <>
    <div className="formula-editor-row">
      <span className="formula-editor-label">Source:</span>
      <FactorInput
        factor={formula.source}
        factorIndex={1}
        onChange={f => onUpdate({ ...formula, source: f })}
      />
    </div>
    <div className="formula-editor-row">
      <span className="formula-editor-label">Index:</span>
      <FactorInput
        factor={formula.index}
        factorIndex={2}
        onChange={f => onUpdate({ ...formula, index: f })}
      />
    </div>
  </>
);

const RecursiveBody: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => {
  const stop = formula.stopResult;
  const stopCondition = stop?.condition || '';
  const stopValue = stop?.value || stop?.label || '';

  const updateStop = (patch: { condition?: string; value?: string }) => {
    const next: FactorData = {
      id: stop?.id || 'stopResult',
    };
    if (patch.condition !== undefined) next.condition = patch.condition;
    else if (stop?.condition !== undefined) next.condition = stop.condition;
    if (patch.value !== undefined) next.value = patch.value;
    else if (stop?.value !== undefined) next.value = stop.value;
    if (stop?.label && patch.value === undefined) next.label = stop.label;
    onUpdate({ ...formula, stopResult: next });
  };

  return (
    <>
      <div className="formula-editor-row">
        <span className="formula-editor-label">Recursion variable:</span>
        <FactorInput
          factor={formula.recursionVariable}
          factorIndex={1}
          onChange={f => onUpdate({ ...formula, recursionVariable: f })}
        />
      </div>
      <div className="formula-editor-row">
        <span className="formula-editor-label">Recursion relation:</span>
        <FactorInput
          factor={formula.recursionRelation}
          factorIndex={2}
          onChange={f => onUpdate({ ...formula, recursionRelation: f })}
        />
      </div>
      <div className="formula-editor-row">
        <span className="formula-editor-label">Stop condition:</span>
        <input
          type="text"
          className="formula-editor-input formula-editor-input-condition"
          value={stopCondition}
          onChange={e => updateStop({ condition: e.target.value })}
          placeholder="e.g. r1=1"
          title="Condition that terminates the recursion"
          spellCheck={false}
        />
      </div>
      <div className="formula-editor-row">
        <span className="formula-editor-label">Stop value:</span>
        <input
          type="text"
          className="formula-editor-input formula-editor-input-value"
          value={stopValue}
          onChange={e => updateStop({ value: e.target.value })}
          placeholder="value to return when stop condition is met"
          spellCheck={false}
        />
      </div>
    </>
  );
};

const EquationBody: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => {
  const eqs = formula.equations || [];
  const updateEq = (idx: number, left: string, rightExpr: string) => {
    const next = [...eqs];
    next[idx] = {
      left: { ...next[idx].left, value: left, id: left },
      right: {
        id: 'eq_right_' + idx,
        type: 'expression',
        resultName: rightExpr,
        expressionText: rightExpr,
      },
    };
    onUpdate({ ...formula, equations: next });
  };
  const addEq = () => {
    const next = [...eqs, {
      left: { id: `eq_left_${eqs.length}`, value: '' },
      right: { id: `eq_right_${eqs.length}`, type: 'expression' as FormulaType, resultName: '', expressionText: '' },
    }];
    onUpdate({ ...formula, equations: next });
  };
  const removeEq = (idx: number) => {
    onUpdate({ ...formula, equations: eqs.filter((_, i) => i !== idx) });
  };

  return (
    <>
      {eqs.map((eq, i) => (
        <div key={i} className="formula-editor-equation-item">
          <span className="formula-editor-label">eq[{i + 1}].left =</span>
          <input
            type="text"
            className="formula-editor-input"
            value={eq.left?.value || ''}
            onChange={e => updateEq(i, e.target.value, eq.right?.expressionText || '')}
            placeholder="left name"
            spellCheck={false}
          />
          <span className="formula-editor-label">, right expr =</span>
          <input
            type="text"
            className="formula-editor-input"
            value={eq.right?.expressionText || ''}
            onChange={e => updateEq(i, eq.left?.value || '', e.target.value)}
            placeholder="right expr"
            spellCheck={false}
          />
          <button
            className="formula-editor-remove-btn"
            onClick={() => removeEq(i)}
            title="Remove this equation"
          >✕</button>
        </div>
      ))}
      <button className="formula-editor-add-btn" onClick={addEq}>
        + Add equation row
      </button>
    </>
  );
};

/* ============================================================== */
/* Top-level editors (Body + ResultNameInput + FormulaNameSelect) */
/* ============================================================== */

const ExpressionEditor: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <>
    <ResultNameInput
      value={formula.resultName || ''}
      onChange={v => onUpdate({ ...formula, resultName: v })}
    />
    <FormulaNameSelect
      value={formula.type}
      onChange={t => onUpdate({ ...formula, type: t })}
    />
    <ExpressionBody formula={formula} onUpdate={onUpdate} />
  </>
);

const ArithmeticEditor: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <>
    <ResultNameInput
      value={formula.resultName || ''}
      onChange={v => onUpdate({ ...formula, resultName: v })}
    />
    <FormulaNameSelect
      value={formula.type}
      onChange={t => onUpdate({ ...formula, type: t })}
    />
    <ArithmeticBody formula={formula} onUpdate={onUpdate} />
  </>
);

const ConditionalEditor: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <>
    <ResultNameInput
      value={formula.resultName || ''}
      onChange={v => onUpdate({ ...formula, resultName: v })}
    />
    <FormulaNameSelect
      value={formula.type}
      onChange={t => onUpdate({ ...formula, type: t })}
    />
    <ConditionalBody formula={formula} onUpdate={onUpdate} />
  </>
);

const SigmaEditor: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <>
    <ResultNameInput
      value={formula.resultName || ''}
      onChange={v => onUpdate({ ...formula, resultName: v })}
    />
    <FormulaNameSelect
      value={formula.type}
      onChange={t => onUpdate({ ...formula, type: t })}
    />
    <SigmaBody formula={formula} onUpdate={onUpdate} />
  </>
);

const ExtractEditor: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <>
    <ResultNameInput
      value={formula.resultName || ''}
      onChange={v => onUpdate({ ...formula, resultName: v })}
    />
    <FormulaNameSelect
      value={formula.type}
      onChange={t => onUpdate({ ...formula, type: t })}
    />
    <ExtractBody formula={formula} onUpdate={onUpdate} />
  </>
);

const RecursiveEditor: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <>
    <ResultNameInput
      value={formula.resultName || ''}
      onChange={v => onUpdate({ ...formula, resultName: v })}
    />
    <FormulaNameSelect
      value={formula.type}
      onChange={t => onUpdate({ ...formula, type: t })}
    />
    <RecursiveBody formula={formula} onUpdate={onUpdate} />
  </>
);

const EquationEditor: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => (
  <>
    <ResultNameInput
      value={formula.resultName || ''}
      onChange={v => onUpdate({ ...formula, resultName: v })}
    />
    <FormulaNameSelect
      value={formula.type}
      onChange={t => onUpdate({ ...formula, type: t })}
    />
    <EquationBody formula={formula} onUpdate={onUpdate} />
  </>
);

/* ============================================================== */
/* Main FormulaEditor                                              */
/* ============================================================== */

const FormulaEditor: React.FC<FormulaEditorProps> = ({ formula, onUpdate }) => {
  const renderEditor = () => {
    switch (formula.type) {
      case 'add':
      case 'subtract':
      case 'multiply':
      case 'divide':
      case 'smallDivide':
      case 'mod':
      case 'power':
        return <ArithmeticEditor formula={formula} onUpdate={onUpdate} />;
      case 'conditional':
        return <ConditionalEditor formula={formula} onUpdate={onUpdate} />;
      case 'sigma':
        return <SigmaEditor formula={formula} onUpdate={onUpdate} />;
      case 'extract':
        return <ExtractEditor formula={formula} onUpdate={onUpdate} />;
      case 'recursive':
        return <RecursiveEditor formula={formula} onUpdate={onUpdate} />;
      case 'equation':
        return <EquationEditor formula={formula} onUpdate={onUpdate} />;
      case 'expression':
      default:
        return <ExpressionEditor formula={formula} onUpdate={onUpdate} />;
    }
  };

  return (
    <div className="formula-editor">
      <div className="formula-editor-form">
        {renderEditor()}
      </div>
    </div>
  );
};

export default FormulaEditor;
