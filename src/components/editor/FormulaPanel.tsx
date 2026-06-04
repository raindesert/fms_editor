import React from 'react';
import type { FormulaData, FormulaType } from '../../types/formula';
import FormulaEditor from '../formulas/FormulaEditor';
import FormulaBlock from '../formulas/FormulaBlock';

interface FormulaPanelProps {
  formulas: FormulaData[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onUpdate: (formula: FormulaData) => void;
  onAdd: (type: FormulaType) => void;
  onRemove: (id: string) => void;
}

const FormulaPanel: React.FC<FormulaPanelProps> = ({
  formulas,
  selectedId,
  onSelect,
  onUpdate,
  onAdd,
  onRemove,
}) => {
  const selected = formulas.find(f => f.id === selectedId);

  return (
    <div className="formula-panel">
      <div className="formula-panel-header">
        <span className="formula-panel-title">Formula Steps</span>
        <span className="formula-panel-count">{formulas.length} step(s)</span>
        <AddStepButton onAdd={onAdd} />
      </div>

      <div className="formula-panel-body">
        {/* Top: horizontal scrolling list of step cards */}
        <div className="formula-panel-list">
          {formulas.length === 0 ? (
            <div className="formula-panel-empty">
              No steps yet. Use the right-side Functions panel to add a step.
            </div>
          ) : (
            formulas.map((f, idx) => (
              <StepListItem
                key={f.id}
                formula={f}
                index={idx}
                isSelected={f.id === selectedId}
                onSelect={onSelect}
                onUpdate={onUpdate}
                onRemove={onRemove}
              />
            ))
          )}
        </div>

        {/* Bottom: editor for the selected step */}
        <div className="formula-panel-editor-area">
          {selected ? (
            <FormulaEditor formula={selected} onUpdate={onUpdate} />
          ) : (
            <div className="formula-panel-editor-empty">
              {formulas.length === 0
                ? 'Use the Functions panel on the right to add your first step.'
                : 'Select a step above to edit it.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * One row in the steps list. The result name is editable inline — click the
 * name (or press Enter when focused) to start editing, Enter to commit, Esc
 * to cancel, blur to commit. Renaming the result name also renames the
 * formula's id so cross-references (e.g. r1 in other steps) continue to work.
 */
const StepListItem: React.FC<{
  formula: FormulaData;
  index: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onUpdate: (f: FormulaData) => void;
  onRemove: (id: string) => void;
}> = ({ formula, index, isSelected, onSelect, onUpdate, onRemove }) => {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(formula.resultName || formula.id);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setDraft(formula.resultName || formula.id);
  }, [formula.resultName, formula.id]);

  React.useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = () => {
    const next = draft.trim();
    // Only resultName is renamed — the stable `id` is kept so that the parent
    // list (which matches by id in handleUpdateFormula) can still locate the
    // updated formula. Renaming in the right-side editor and the visual
    // preview then reactively reflects the new name.
    if (next && next !== (formula.resultName || formula.id)) {
      onUpdate({ ...formula, resultName: next });
    } else {
      // Restore draft to current value if invalid/empty
      setDraft(formula.resultName || formula.id);
    }
    setEditing(false);
  };

  const cancel = () => {
    setDraft(formula.resultName || formula.id);
    setEditing(false);
  };

  return (
    <div
      className={`formula-panel-item${isSelected ? ' formula-panel-item-selected' : ''}`}
      onClick={() => onSelect(formula.id)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
      title="Click to select; double-click to rename result"
    >
      <span className="formula-panel-item-index">{index + 1}</span>
      <div className="formula-panel-item-content">
        {editing ? (
          <span className="formula-panel-item-rename" onClick={e => e.stopPropagation()}>
            <span className="formula-panel-item-rename-prefix">name:</span>
            <input
              ref={inputRef}
              type="text"
              className="formula-panel-item-rename-input"
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commit();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  cancel();
                }
              }}
              spellCheck={false}
            />
          </span>
        ) : (
          <FormulaBlock
            formula={formula}
            onSelect={() => onSelect(formula.id)}
          />
        )}
      </div>
      <button
        className="formula-panel-btn formula-panel-btn-rename"
        title="Rename this step's result name"
        onClick={e => {
          e.stopPropagation();
          setEditing(true);
        }}
      >
        ✎
      </button>
      <button
        className="formula-panel-btn formula-panel-btn-remove"
        title="Remove this step"
        onClick={e => {
          e.stopPropagation();
          onRemove(formula.id);
        }}
      >
        ✕
      </button>
    </div>
  );
};

const AddStepButton: React.FC<{ onAdd: (type: FormulaType) => void }> = ({ onAdd }) => {
  const [open, setOpen] = React.useState(false);
  const opts: { value: FormulaType; label: string }[] = [
    { value: 'expression', label: 'Expression (raw text)' },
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
  ];
  return (
    <div className="formula-panel-add-step">
      {open ? (
        <select
          className="formula-panel-add-step-select"
          autoFocus
          defaultValue=""
          onChange={e => {
            if (e.target.value) onAdd(e.target.value as FormulaType);
            setOpen(false);
          }}
          onBlur={() => setOpen(false)}
        >
          <option value="" disabled>-- Choose step type --</option>
          {opts.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      ) : (
        <button
          className="formula-panel-add-step-btn"
          onClick={() => setOpen(true)}
          title="Add a new step"
        >
          + Add Step
        </button>
      )}
    </div>
  );
};

export default FormulaPanel;
