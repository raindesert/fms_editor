import React, { useState, useCallback } from 'react';
import type { FormulaData, FormulaType } from '../../types/formula';
import { serializeAllToXML, deserializeFromXML } from '../../utils/formula-serializer';
import FunctionBar from './FunctionBar';
import FormulaPanel from './FormulaPanel';
import HintBar from './HintBar';

let formulaIdCounter = 0;
const generateFormulaId = (): string => `formula_${Date.now()}_${++formulaIdCounter}`;

function createEmptyFormula(type: FormulaType): FormulaData {
  const id = generateFormulaId();
  const resultName = `r${id.slice(-4)}`;
  const base: FormulaData = { id, type, resultName };
  switch (type) {
    case 'add':
    case 'subtract':
    case 'multiply':
    case 'divide':
    case 'smallDivide':
    case 'mod':
    case 'power':
      return { ...base, leftFactor: { id: `${type}_left_${id}` }, rightFactor: { id: `${type}_right_${id}` } };
    case 'conditional':
      return {
        ...base,
        branches: [
          { id: `b_if_${id}`, condition: '', valueKind: 'factor', value: { id: `b_true_${id}`, value: '' } },
          { id: `b_else_${id}`, condition: '', valueKind: 'factor', value: { id: `b_false_${id}`, value: '' } },
        ],
      };
    case 'equation':
      return { ...base, equations: [{ left: { id: 'eq_left' }, right: { id: 'eq_right', type: 'expression', resultName: '', expressionText: '' } }] };
    case 'sigma':
      return {
        ...base,
        startValue: { id: 'sigma_start' },
        endValue: { id: 'sigma_end' },
        sigmaExpression: { id: 'sigma_expr', type: 'expression', resultName: '', expressionText: '' },
        variableName: 'i',
      };
    case 'extract':
      return { ...base, source: { id: 'ext_src' }, index: { id: 'ext_idx' } };
    case 'recursive':
      return {
        ...base,
        baseFormula: { id: 'base', type: 'expression', resultName: '', expressionText: '' },
        recursiveFactor: { id: 'rec_factor' },
      };
    case 'expression':
      return { ...base, expressionText: '' };
    default:
      return base;
  }
}

// Built-in demo data (loaded by "Load Test Data" button)
const BUILTIN_TEST_DATA: FormulaData[] = [
  { id: 'r1', type: 'expression', resultName: 'r1', expressionText: '(2+1)*5' },
  {
    id: 'r2',
    type: 'power',
    resultName: 'r2',
    formulaName: 'power',
    leftFactor: { id: '1', value: 'r1' },
    rightFactor: { id: '2', value: '2' },
  },
  {
    id: 'r3',
    type: 'conditional',
    resultName: 'r3',
    formulaName: 'conditional',
    expressionText: 'r2<10',
    trueValue: { id: '1', value: '100' },
    falseValue: { id: '2', value: 'r2' },
  },
  {
    id: 'r4',
    type: 'sigma',
    resultName: 'r4',
    formulaName: 'sigma',
    startValue: { id: '1', value: 'i=1' },
    endValue: { id: '2', value: '3' },
    sigmaExpression: {
      id: 'sigma_expr',
      type: 'expression',
      resultName: 'r3',
      expressionText: 'r3',
    },
  },
];

const Editor: React.FC = () => {
  const [formulas, setFormulas] = useState<FormulaData[]>([]);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [hintMessage, setHintMessage] = useState('Ready. Click "Load Test Data" or "Load XML" to begin.');
  const [hintType, setHintType] = useState<'info' | 'error' | 'warning'>('info');
  const [factorName, setFactorName] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [xmlDialogOpen, setXmlDialogOpen] = useState(false);
  const [xmlInputText, setXmlInputText] = useState('');
  const [copied, setCopied] = useState(false);

  const handleUpdateFormula = useCallback((updated: FormulaData) => {
    setFormulas(prev => prev.map(f => f.id === updated.id ? updated : f));
  }, []);

  const handleAddFormula = useCallback((type: FormulaType) => {
    const newFormula = createEmptyFormula(type);
    setFormulas(prev => [...prev, newFormula]);
    setSelectedId(newFormula.id);
    setHintMessage(`Added step: ${type} (${newFormula.resultName})`);
    setHintType('info');
  }, []);

  const handleRemoveFormula = useCallback((id: string) => {
    setFormulas(prev => {
      const filtered = prev.filter(f => f.id !== id);
      if (selectedId === id) {
        setSelectedId(filtered.length > 0 ? filtered[filtered.length - 1].id : undefined);
      }
      return filtered;
    });
    setHintMessage('Step removed');
    setHintType('info');
  }, [selectedId]);

  const handleSelectFormula = useCallback((id: string) => {
    setSelectedId(id);
    const formula = formulas.find(f => f.id === id);
    if (formula) {
      setHintMessage(`Selected step: ${formula.resultName || formula.id} (${formula.type})`);
    }
  }, [formulas]);

  const handleCheck = useCallback(() => {
    // Client-side basic validation
    const errors: string[] = [];
    formulas.forEach(f => {
      if (!f.resultName || f.resultName.trim() === '') {
        errors.push(`Step ${f.id.slice(-4)}: missing result name`);
      }
      if (f.type === 'expression' && (!f.expressionText || f.expressionText.trim() === '')) {
        errors.push(`Step ${f.resultName}: empty expression`);
      }
    });
    if (errors.length === 0) {
      setHintMessage('Check passed — all steps valid');
      setHintType('info');
    } else {
      setHintMessage(`Check found ${errors.length} issue(s): ${errors.join('; ')}`);
      setHintType('error');
    }
  }, [formulas]);

  const handleExport = useCallback(() => {
    if (formulas.length === 0) {
      setHintMessage('No formula steps to export');
      setHintType('warning');
      return;
    }
    const xml = serializeAllToXML(formulas);
    setGeneratedCode(xml);
    setCopied(false);
    setHintMessage(`Exported formula (${formulas.length} step(s)) as XML`);
    setHintType('info');
  }, [formulas]);

  const handleCloseGeneratedCode = useCallback(() => {
    setGeneratedCode('');
    setCopied(false);
    setHintMessage('Closed generated XML panel');
    setHintType('info');
  }, []);

  const handleCopy = useCallback(async () => {
    if (!generatedCode) {
      setHintMessage('Nothing to copy — export XML first');
      setHintType('warning');
      return;
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(generatedCode);
      } else {
        // Fallback for older browsers / non-secure contexts
        const ta = document.createElement('textarea');
        ta.value = generatedCode;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      setHintMessage('Copied XML to clipboard');
      setHintType('info');
      // Reset the "Copied!" label after a short delay
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setHintMessage(`Copy failed: ${err instanceof Error ? err.message : 'unknown error'}`);
      setHintType('error');
    }
  }, [generatedCode]);

  const handleOpenXmlDialog = useCallback(() => {
    setXmlInputText('');
    setXmlDialogOpen(true);
  }, []);

  const handleCloseXmlDialog = useCallback(() => {
    setXmlDialogOpen(false);
    setXmlInputText('');
  }, []);

  const handleImportFromXml = useCallback(() => {
    try {
      const parsed = deserializeFromXML(xmlInputText);
      if (parsed.length === 0) {
        setHintMessage('No formulas found in the XML');
        setHintType('warning');
        return;
      }
      setFormulas(parsed);
      setSelectedId(parsed[0].id);
      setXmlDialogOpen(false);
      setXmlInputText('');
      setHintMessage(`Loaded ${parsed.length} formulas from XML`);
      setHintType('info');
    } catch (err) {
      setHintMessage(`XML parse error: ${err instanceof Error ? err.message : 'Invalid XML'}`);
      setHintType('error');
    }
  }, [xmlInputText]);

  const handleLoadTestData = useCallback(() => {
    setFormulas(BUILTIN_TEST_DATA);
    setSelectedId(BUILTIN_TEST_DATA[0].id);
    setHintMessage(`Loaded ${BUILTIN_TEST_DATA.length} test steps`);
    setHintType('info');
  }, []);

  return (
    <div className="editor">
      <div className="editor-toolbar">
        <div className="editor-toolbar-left">
          <label className="editor-field">
            <span>Formula Name:</span>
            <input
              type="text"
              value={factorName}
              onChange={e => setFactorName(e.target.value)}
              placeholder="Enter formula name"
              className="editor-input"
            />
          </label>
        </div>
        <div className="editor-toolbar-right">
          <button className="editor-btn editor-btn-test" onClick={handleLoadTestData}>
            Load Test Data
          </button>
          <button className="editor-btn editor-btn-check" onClick={handleCheck}>
            Check
          </button>
          <button className="editor-btn editor-btn-export" onClick={handleExport}>
            Export XML
          </button>
          <button className="editor-btn editor-btn-xml" onClick={handleOpenXmlDialog}>
            Load XML
          </button>
        </div>
      </div>
      <div className="editor-body">
        <div className="editor-center">
          <FormulaPanel
            formulas={formulas}
            selectedId={selectedId}
            onSelect={handleSelectFormula}
            onUpdate={handleUpdateFormula}
            onAdd={handleAddFormula}
            onRemove={handleRemoveFormula}
          />
          {generatedCode && (
            <div className="editor-generated-code">
              <div className="editor-generated-code-header">
                <span>Generated Code</span>
                <div className="editor-generated-code-actions">
                  <button
                    className={`editor-btn editor-btn-copy${copied ? ' editor-btn-copy-done' : ''}`}
                    onClick={handleCopy}
                    title="Copy XML to clipboard"
                  >
                    {copied ? '✓ Copied' : 'Copy'}
                  </button>
                  <button
                    className="editor-btn editor-btn-close"
                    onClick={handleCloseGeneratedCode}
                    title="Close the generated XML panel"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <pre className="editor-generated-code-content">{generatedCode}</pre>
            </div>
          )}
        </div>
        <div className="editor-sidebar-right">
          <FunctionBar onAddFormula={handleAddFormula} />
        </div>
      </div>
      <HintBar message={hintMessage} type={hintType} />

      {/* XML Import Dialog */}
      {xmlDialogOpen && (
        <div className="xml-dialog-overlay" onClick={handleCloseXmlDialog}>
          <div className="xml-dialog" onClick={e => e.stopPropagation()}>
            <div className="xml-dialog-header">
              <span>Import Formulas from XML</span>
              <button className="xml-dialog-close" onClick={handleCloseXmlDialog}>✕</button>
            </div>
            <div className="xml-dialog-body">
              <p className="xml-dialog-hint">
                Paste the FMS formula XML below and click Import. Supports: <code>&lt;fms-formula&gt;&lt;equation&gt;...&lt;/equation&gt;&lt;/fms-formula&gt;</code>
              </p>
              <textarea
                className="xml-dialog-textarea"
                value={xmlInputText}
                onChange={e => setXmlInputText(e.target.value)}
                placeholder={'<fms-formula>\n  <equation>\n    <text>r1</text>\n    <text>(2+1)*5</text>\n  </equation>\n</fms-formula>'}
                spellCheck={false}
              />
            </div>
            <div className="xml-dialog-footer">
              <button className="editor-btn" onClick={handleCloseXmlDialog}>Cancel</button>
              <button className="editor-btn editor-btn-save" onClick={handleImportFromXml}>
                Import
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Editor;
