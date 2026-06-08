import { FormulaData, FormulaType, FactorData, ConditionBranch } from '../types/formula';

/**
 * Recursively serializes a FormulaData to a plain JSON object,
 * omitting undefined fields.
 */
export function serializeToJSON(data: FormulaData): object {
  const obj: Record<string, unknown> = {
    id: data.id,
    type: data.type,
  };

  if (data.label !== undefined) {
    obj.label = data.label;
  }
  if (data.operator !== undefined) {
    obj.operator = data.operator;
  }

  if (data.leftFactor) {
    obj.leftFactor = serializeFactor(data.leftFactor);
  }
  if (data.rightFactor) {
    obj.rightFactor = serializeFactor(data.rightFactor);
  }

  // Conditional
  if (data.condition) {
    obj.condition = serializeToJSON(data.condition);
  }
  if (data.trueValue) {
    obj.trueValue = serializeFactor(data.trueValue);
  }
  if (data.falseValue) {
    obj.falseValue = serializeFactor(data.falseValue);
  }

  // Equation
  if (data.equations) {
    obj.equations = data.equations.map(eq => ({
      left: serializeFactor(eq.left),
      right: serializeToJSON(eq.right),
    }));
  }

  // Extract
  if (data.source) {
    obj.source = serializeFactor(data.source);
  }
  if (data.index) {
    obj.index = serializeFactor(data.index);
  }

  // Recursive
  if (data.recursionVariable) {
    obj.recursionVariable = serializeFactor(data.recursionVariable);
  }
  if (data.recursionRelation) {
    obj.recursionRelation = serializeFactor(data.recursionRelation);
  }
  if (data.stopResult) {
    obj.stopResult = serializeFactor(data.stopResult);
  }

  // Sigma
  if (data.startValue) {
    obj.startValue = serializeFactor(data.startValue);
  }
  if (data.endValue) {
    obj.endValue = serializeFactor(data.endValue);
  }
  if (data.sigmaExpression) {
    obj.sigmaExpression = serializeToJSON(data.sigmaExpression);
  }
  if (data.variableName !== undefined) {
    obj.variableName = data.variableName;
  }

  return obj;
}

function serializeFactor(factor: { id: string; label?: string; value?: string; condition?: string; childFormula?: FormulaData }): object {
  const obj: Record<string, unknown> = { id: factor.id };
  if (factor.label !== undefined) {
    obj.label = factor.label;
  }
  if (factor.value !== undefined) {
    obj.value = factor.value;
  }
  if (factor.condition !== undefined) {
    obj.condition = factor.condition;
  }
  if (factor.childFormula) {
    obj.childFormula = serializeToJSON(factor.childFormula);
  }
  return obj;
}

/**
 * Deserializes a plain JSON object back into a FormulaData structure.
 */
export function deserializeFromJSON(json: Record<string, unknown>): FormulaData {
  const type = json.type as FormulaType;

  const data: FormulaData = {
    id: json.id as string,
    type,
    label: json.label as string | undefined,
    operator: json.operator as string | undefined,
  };

  if (json.leftFactor) {
    data.leftFactor = deserializeFactor(json.leftFactor as Record<string, unknown>);
  }
  if (json.rightFactor) {
    data.rightFactor = deserializeFactor(json.rightFactor as Record<string, unknown>);
  }

  // Conditional
  if (json.condition) {
    data.condition = deserializeFromJSON(json.condition as Record<string, unknown>);
  }
  if (json.trueValue) {
    data.trueValue = deserializeFactor(json.trueValue as Record<string, unknown>);
  }
  if (json.falseValue) {
    data.falseValue = deserializeFactor(json.falseValue as Record<string, unknown>);
  }

  // Equation
  if (json.equations) {
    data.equations = (json.equations as Array<Record<string, unknown>>).map(eq => ({
      left: deserializeFactor(eq.left as Record<string, unknown>),
      right: deserializeFromJSON(eq.right as Record<string, unknown>),
    }));
  }

  // Extract
  if (json.source) {
    data.source = deserializeFactor(json.source as Record<string, unknown>);
  }
  if (json.index) {
    data.index = deserializeFactor(json.index as Record<string, unknown>);
  }

  // Recursive
  if (json.recursionVariable) {
    data.recursionVariable = deserializeFactor(json.recursionVariable as Record<string, unknown>);
  }
  if (json.recursionRelation) {
    data.recursionRelation = deserializeFactor(json.recursionRelation as Record<string, unknown>);
  }
  if (json.stopResult) {
    data.stopResult = deserializeFactor(json.stopResult as Record<string, unknown>);
  }

  // Sigma
  if (json.startValue) {
    data.startValue = deserializeFactor(json.startValue as Record<string, unknown>);
  }
  if (json.endValue) {
    data.endValue = deserializeFactor(json.endValue as Record<string, unknown>);
  }
  if (json.sigmaExpression) {
    data.sigmaExpression = deserializeFromJSON(json.sigmaExpression as Record<string, unknown>);
  }
  if (json.variableName !== undefined) {
    data.variableName = json.variableName as string;
  }

  return data;
}

function deserializeFactor(json: Record<string, unknown>): { id: string; label?: string; value?: string; condition?: string; childFormula?: FormulaData } {
  const factor: { id: string; label?: string; value?: string; condition?: string; childFormula?: FormulaData } = {
    id: json.id as string,
  };
  if (json.label !== undefined) {
    factor.label = json.label as string;
  }
  if (json.value !== undefined) {
    factor.value = json.value as string;
  }
  if (json.condition !== undefined) {
    factor.condition = json.condition as string;
  }
  if (json.childFormula) {
    factor.childFormula = deserializeFromJSON(json.childFormula as Record<string, unknown>);
  }
  return factor;
}

// ---------------------------------------------------------------------------
// FMS XML Format Serialization
//
// Root:        <fms-formula>
// Each unit:   <equation><text>resultName</text><text>expressionOrFormula</text></equation>
// Where the second <text> is either:
//   - a literal expression string (e.g. "(2+1)*5"), or
//   - a <formula name="..."> element with <factor factorIndex="N" condition="..."> children
// ---------------------------------------------------------------------------

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fmsFormulaName(type: FormulaData['type']): string {
  const map: Record<string, string> = {
    add: 'add', subtract: 'subtract', multiply: 'multiply',
    divide: 'divide', smallDivide: 'smallDivide', mod: 'mod',
    power: 'power', conditional: 'conditional', sigma: 'sigma',
    extract: 'extract', recursive: 'recursive', equation: 'equation',
    expression: 'expression',
  };
  return map[type] || type;
}

function fmsTypeFromName(name: string): FormulaData['type'] {
  const lc = name.toLowerCase();
  const valid: FormulaData['type'][] = [
    'add','subtract','multiply','divide','smallDivide','mod','power',
    'conditional','sigma','extract','recursive','equation','expression',
  ];
  return (valid.find(t => t === lc) || 'expression') as FormulaData['type'];
}

function factorValue(f: FactorData | undefined): string {
  if (!f) return '';
  if (f.value !== undefined) return f.value;
  if (f.label !== undefined) return f.label;
  return f.id;
}

/** Serialize a <factor> element (compact form: <factor factorIndex="N" condition=""><text>value</text></factor>) */
function fmsFactorXml(factor: FactorData | undefined, factorIndex: number, indent: string): string {
  const cond = factor?.condition ? ` condition="${escapeXml(factor.condition)}"` : '';
  const value = factorValue(factor);
  return `${indent}<factor factorIndex="${factorIndex}"${cond}><text>${escapeXml(value)}</text></factor>`;
}

/**
 * Serialize a single branch of a conditional as a FMS <factor> element.
 * The value child is one of:
 *   - <text>value</text>          for simple factor values AND expression-type
 *                                 formulas (e.g. "r2^3"). The simplified form
 *                                 drops the <formula name="expression"> and
 *                                 inner <factor> wrappers for expressions.
 *   - <formula name="...">...     for nested formulas (arithmetic, conditional,
 *                                 sigma, extract, recursive, equation)
 *   - <equation>...</equation>    for nested equation formulas
 */
function fmsBranchFactorXml(branch: ConditionBranch, factorIndex: number, innerIndent: string): string {
  const condAttr = branch.condition
    ? ` condition="${escapeXml(branch.condition)}"`
    : '';
  if (branch.valueKind === 'formula') {
    const f = branch.value as FormulaData;
    // Simplified form for expression-type formulas: just emit <text>value</text>
    // directly inside the branch's <factor>, no <formula name="expression">
    // wrapper and no inner <factor>.
    if (f.type === 'expression') {
      const val = (f as FormulaData).expressionText ?? '';
      return `${innerIndent}<factor factorIndex="${factorIndex}"${condAttr}><text>${escapeXml(val)}</text></factor>`;
    }
    const fname = f.formulaName || fmsFormulaName(f.type);
    // Nested formula: open <factor>, then the inner <formula name="..."> with
    // its factors indented one level deeper, then close </factor> on its own line.
    const innerXml = fmsFormulaInnerXml(f, innerIndent + '  ').trimEnd();
    return `${innerIndent}<factor factorIndex="${factorIndex}"${condAttr}><formula name="${escapeXml(fname)}">\n${innerXml}\n${innerIndent}</formula></factor>`;
  }
  // factor (simple value)
  const f = branch.value as FactorData;
  const val = f.value || f.label || '';
  return `${innerIndent}<factor factorIndex="${factorIndex}"${condAttr}><text>${escapeXml(val)}</text></factor>`;
}

function fmsFormulaInnerXml(data: FormulaData, indent: string): string {
  const inner = indent + '  ';
  const arithmetic: FormulaData['type'][] = ['add','subtract','multiply','divide','smallDivide','mod','power'];

  if (arithmetic.includes(data.type)) {
    return fmsFactorXml(data.leftFactor, 1, inner) + '\n'
      + fmsFactorXml(data.rightFactor, 2, inner) + '\n';
  }

  switch (data.type) {
    case 'conditional': {
      // Multi-branch conditional: serialize each branch as a <factor> child
      // of the <formula name="conditional"> element. The original FMS format
      // encodes each branch as <factor factorIndex="N" condition="..."> with
      // either a <text> child (simple value) or a nested <formula>/<equation>
      // child (nested formula).
      const branches = data.branches;

      if (!branches || branches.length === 0) {
        // Legacy single-IF format for backward compatibility
        const condText = data.expressionText || '';
        const condVal = data.condition?.expressionText || data.condition?.resultName || '';
        let xml = '';
        const condAttr = condText ? ` condition="${escapeXml(condText)}"` : ' condition=""';
        xml += `${inner}<factor factorIndex="0"${condAttr}><text>${escapeXml(condVal)}</text></factor>\n`;
        xml += fmsFactorXml(data.trueValue, 1, inner) + '\n';
        xml += fmsFactorXml(data.falseValue, 2, inner) + '\n';
        return xml;
      }

      // Multi-branch serialization — FMS factor-based format
      let xml = '';
      branches.forEach((b, i) => {
        xml += fmsBranchFactorXml(b, i, inner) + '\n';
      });
      return xml;
    }
    case 'sigma': {
      let xml = '';
      xml += fmsFactorXml(data.startValue, 1, inner) + '\n';
      xml += fmsFactorXml(data.endValue, 2, inner) + '\n';
      xml += fmsFactorXml(data.sigmaExpression ? { id: 'sigma_expr', value: data.sigmaExpression.resultName || '' } : undefined, 3, inner) + '\n';
      return xml;
    }
    case 'extract': {
      let xml = '';
      xml += fmsFactorXml(data.source, 1, inner) + '\n';
      xml += fmsFactorXml(data.index, 2, inner) + '\n';
      return xml;
    }
    case 'recursive': {
      // FMS recursive encoding: three <factor> children
      //   factor[1] (no condition): recursion variable, e.g. "r1"
      //   factor[2] (no condition): recursion relation, e.g. "f(r1-1)"
      //   factor[3] (condition="..."): stop condition; the inner <text> is
      //                               the result value when the stop fires,
      //                               e.g. condition="r1=1" text="5"
      let xml = '';
      xml += fmsFactorXml(data.recursionVariable, 1, inner) + '\n';
      xml += fmsFactorXml(data.recursionRelation, 2, inner) + '\n';
      xml += fmsFactorXml(data.stopResult, 3, inner) + '\n';
      return xml;
    }
    case 'equation': {
      // For equation, output each equation as factorIndex=i: <factor factorIndex="1" condition=""><text>leftName</text></factor>
      let xml = '';
      if (data.equations) {
        data.equations.forEach((eq, i) => {
          const condAttr = eq.right?.expressionText
            ? ` condition="${escapeXml(eq.right.expressionText)}"`
            : '';
          xml += `${inner}<factor factorIndex="${i + 1}"${condAttr}><text>${escapeXml(factorValue(eq.left))}</text></factor>\n`;
        });
      }
      return xml;
    }
    case 'expression':
    default: {
      // For pure expression, just output a single text
      return `${inner}<factor factorIndex="1" condition=""><text>${escapeXml(data.expressionText || '')}</text></factor>\n`;
    }
  }
}

/** Serialize a single equation: <equation><text>name</text><text>expr</text></equation> */
function fmsEquationXml(data: FormulaData, indent: string): string {
  const inner = indent + '  ';
  const resultName = data.resultName || data.id;

  // Pure text expression (no formula wrapper)
  if (data.type === 'expression' && data.expressionText !== undefined) {
    return `${indent}<equation><text>${escapeXml(resultName)}</text><text>${escapeXml(data.expressionText)}</text></equation>`;
  }

  // Formula expression
  const formulaName = data.formulaName || fmsFormulaName(data.type);
  let xml = `${indent}<equation><text>${escapeXml(resultName)}</text><formula name="${escapeXml(formulaName)}">\n`;
  xml += fmsFormulaInnerXml(data, inner);
  xml += `${indent}</formula></equation>`;
  return xml;
}

/**
 * Serializes a FormulaData to FMS XML format.
 * Root: <fms-formula>
 * Each formula becomes one <equation>.
 */
export function serializeToXML(data: FormulaData): string {
  let xml = '<fms-formula>';
  xml += fmsEquationXml(data, '');
  xml += '</fms-formula>';
  return xml;
}

/**
 * Serializes multiple FormulaData items to FMS XML format.
 */
export function serializeAllToXML(formulas: FormulaData[]): string {
  let xml = '<fms-formula>';
  for (const f of formulas) {
    xml += fmsEquationXml(f, '');
  }
  xml += '</fms-formula>';
  return xml;
}

// ---------------------------------------------------------------------------
// FMS XML Format Deserialization
// ---------------------------------------------------------------------------

function getAttr(node: Element, name: string): string | undefined {
  const v = node.getAttribute(name);
  return v !== null ? v : undefined;
}

function getText(node: Element | null): string {
  return (node?.textContent || '').trim();
}

/** Parse a <factor> into a FactorData, with FMS attributes (factorIndex, condition) */
function parseFmsFactor(node: Element): FactorData {
  const factor: FactorData = {
    id: getAttr(node, 'factorIndex') || 'unknown',
  };
  const cond = getAttr(node, 'condition');
  if (cond !== undefined) factor.condition = cond;
  const txt = getText(node.querySelector(':scope > text'));
  if (txt) {
    // Use value if it looks like a literal expression, else label
    if (/^[\d.+\-*/()%^a-zA-Z_=<>!&| ]+$/.test(txt) || txt.length > 0) {
      factor.value = txt;
    }
  }
  return factor;
}

/** Heuristic: does this <text> value look like an expression (vs a simple
 *  literal/identifier)? Expressions contain operators or parentheses; simple
 *  values are bare identifiers or numbers. */
function looksLikeExpression(text: string): boolean {
  if (!text) return false;
  return /[+\-*/^%<>=()!&|]/.test(text);
}

/** Read a branch's condition + value out of a <factor> or <branch> element. */
function parseBranchValue(node: Element, index: number): { cond: string; branch: ConditionBranch } {
  const cond = node.getAttribute('condition') || '';
  const innerFormula = node.querySelector(':scope > formula');
  const innerEquation = node.querySelector(':scope > equation');
  const textEl = node.querySelector(':scope > text');
  if (innerFormula) {
    // Old format: <formula name="expression"><factor><text>expr</text></factor></formula>
    // — unwrap to read the expression text and treat as an expression formula.
    if ((innerFormula.getAttribute('name') || '').toLowerCase() === 'expression') {
      const innerText = innerFormula.querySelector(':scope > factor > text')
        || innerFormula.querySelector(':scope > text');
      const val = (innerText?.textContent || '').trim();
      return {
        cond,
        branch: {
          id: `b_parsed_${index}`,
          condition: cond,
          valueKind: 'formula',
          value: {
            id: `b_parsed_expr_${index}`,
            type: 'expression',
            resultName: val,
            expressionText: val,
          } as FormulaData,
        },
      };
    }
    const nested = parseFmsFormula(innerFormula);
    return {
      cond,
      branch: {
        id: `b_parsed_${index}`,
        condition: cond,
        valueKind: 'formula',
        value: nested,
      },
    };
  }
  if (innerEquation) {
    // <equation> inside a branch — treat as a nested equation formula
    const nested = parseFmsEquation(innerEquation);
    return {
      cond,
      branch: {
        id: `b_parsed_${index}`,
        condition: cond,
        valueKind: 'formula',
        value: nested,
      },
    };
  }
  const val = (textEl?.textContent || '').trim();
  // Simplified form: <factor><text>value</text></factor>. If the text looks
  // like an expression (has operators or parens), represent it as an
  // expression-type formula so it round-trips back out the same way.
  if (looksLikeExpression(val)) {
    return {
      cond,
      branch: {
        id: `b_parsed_${index}`,
        condition: cond,
        valueKind: 'formula',
        value: {
          id: `b_parsed_expr_${index}`,
          type: 'expression',
          resultName: val,
          expressionText: val,
        } as FormulaData,
      },
    };
  }
  return {
    cond,
    branch: {
      id: `b_parsed_${index}`,
      condition: cond,
      valueKind: 'factor',
      value: { id: `bv_${index}`, value: val } as FactorData,
    },
  };
}

/** Parse a <formula> element (inside an equation) into a FormulaData */
function parseFmsFormula(node: Element): FormulaData {
  const name = getAttr(node, 'name') || 'expression';
  const type = fmsTypeFromName(name);

  const data: FormulaData = {
    id: `formula_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    formulaName: name,
  };

  const factors = Array.from(node.querySelectorAll(':scope > factor'));

  if (factors.length === 0) {
    // No factors — might be expression inside
    return data;
  }

  const arithmetic: FormulaData['type'][] = ['add','subtract','multiply','divide','smallDivide','mod','power'];
  if (arithmetic.includes(type)) {
    if (factors[0]) data.leftFactor = parseFmsFactor(factors[0]);
    if (factors[1]) data.rightFactor = parseFmsFactor(factors[1]);
    return data;
  }

  switch (type) {
    case 'conditional': {
      // FMS conditional encoding: a list of <factor> children (one per branch).
      // Each <factor> has:
      //   - factorIndex attribute: 0..N
      //   - condition attribute: the branch's condition expression (empty for ELSE)
      //   - one child: <text>VALUE</text> for simple values, OR a nested
      //     <formula name="..."> or <equation> for nested formulas.
      //
      // We also support a <branch>-based multi-branch form for round-trip
      // compatibility with the previous export format.
      const branchElements = node.querySelectorAll(':scope > branch');
      if (branchElements.length > 0) {
        const branches: ConditionBranch[] = Array.from(branchElements).map((be, i) => parseBranchValue(be, i).branch);
        data.branches = branches;
        return data;
      }

      // Detect legacy single-IF encoding: 3 factors with empty `condition` attrs
      // where factor[0]'s <text> is the condition expression and factor[1]/[2]
      // are the then/else values. In FMS Flash this format is only used when
      // an old data set is imported; the canonical FMS format is multi-branch.
      const isLegacySingleIf = factors.length === 3
        && factors.every(f => (f.getAttribute('condition') || '') === '');

      if (isLegacySingleIf) {
        const condText = getText(factors[0].querySelector(':scope > text'));
        const thenVal = getText(factors[1].querySelector(':scope > text'));
        const elseVal = getText(factors[2].querySelector(':scope > text'));
        const branches: ConditionBranch[] = [
          {
            id: 'b_legacy_if',
            condition: condText,
            valueKind: 'factor',
            value: { id: 'b_legacy_then', value: thenVal } as FactorData,
          },
          {
            id: 'b_legacy_else',
            condition: '',
            valueKind: 'factor',
            value: { id: 'b_legacy_else_val', value: elseVal } as FactorData,
          },
        ];
        data.branches = branches;
        return data;
      }

      // Factor-based FMS format: each <factor> is one branch.
      const branches: ConditionBranch[] = factors.map((f, i) => parseBranchValue(f, i).branch);
      data.branches = branches;
      return data;
    }
    case 'sigma': {
      if (factors[0]) data.startValue = parseFmsFactor(factors[0]);
      if (factors[1]) data.endValue = parseFmsFactor(factors[1]);
      if (factors[2]) {
        const exprFactor = parseFmsFactor(factors[2]);
        data.sigmaExpression = {
          id: 'sigma_expr',
          type: 'expression',
          resultName: exprFactor.value,
          expressionText: exprFactor.value,
        };
      }
      return data;
    }
    case 'extract': {
      if (factors[0]) data.source = parseFmsFactor(factors[0]);
      if (factors[1]) data.index = parseFmsFactor(factors[1]);
      return data;
    }
    case 'recursive': {
      // FMS recursive encoding: three <factor> children
      //   factor[1]: recursion variable (text)
      //   factor[2]: recursion relation (text)
      //   factor[3]: stop condition on attribute, stop value as <text>
      if (factors[0]) data.recursionVariable = parseFmsFactor(factors[0]);
      if (factors[1]) data.recursionRelation = parseFmsFactor(factors[1]);
      if (factors[2]) data.stopResult = parseFmsFactor(factors[2]);
      return data;
    }
    case 'expression':
    default: {
      // Single factor: treat its value as expressionText
      if (factors[0]) {
        const f = parseFmsFactor(factors[0]);
        data.expressionText = f.value || '';
        data.resultName = f.value || '';
      }
      return data;
    }
  }
}

/** Parse one <equation> into a FormulaData */
function parseFmsEquation(eqNode: Element): FormulaData {
  const textNodes = eqNode.querySelectorAll(':scope > text');
  const resultName = getText(textNodes[0]) || 'unknown';

  // Check if second <text> contains literal text or a <formula> child
  const secondText = textNodes[1];
  const formulaNode = eqNode.querySelector(':scope > formula');

  const data: FormulaData = {
    id: resultName,
    type: 'expression',
    resultName,
  };

  if (formulaNode) {
    const parsed = parseFmsFormula(formulaNode);
    parsed.id = resultName;
    parsed.resultName = resultName;
    return parsed;
  }

  if (secondText) {
    data.expressionText = getText(secondText);
  }
  return data;
}

/**
 * Parses an FMS XML string into an array of FormulaData.
 * Supports <fms-formula> root, as well as legacy <formulas>/<formula> roots.
 */
export function deserializeFromXML(xmlString: string): FormulaData[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'text/xml');

  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('XML parse error: ' + parseError.textContent);
  }

  const results: FormulaData[] = [];
  const root = doc.documentElement;

  if (root.tagName === 'fms-formula') {
    const eqNodes = root.querySelectorAll(':scope > equation');
    eqNodes.forEach(node => results.push(parseFmsEquation(node)));
  } else if (root.tagName === 'formulas') {
    // Legacy: <formulas><formula>...</formula></formulas>
    const formulaNodes = root.querySelectorAll(':scope > formula');
    formulaNodes.forEach(node => {
      // Best-effort: treat the first factor's text as resultName
      const f = node.querySelector(':scope > factor > text') || node.querySelector(':scope > factor');
      const rname = f?.textContent || `formula_${results.length}`;
      results.push({
        id: rname,
        type: 'expression',
        resultName: rname,
        expressionText: rname,
      });
    });
  } else if (root.tagName === 'equation') {
    results.push(parseFmsEquation(root));
  }

  return results;
}

// ---------------------------------------------------------------------------
// Preview Generation
// ---------------------------------------------------------------------------

function getFactorLabel(factor: { label?: string; value?: string } | undefined): string {
  if (!factor) return '?';
  if (factor.value && factor.value.length > 0) return factor.value;
  if (factor.label && factor.label.length > 0) return factor.label;
  return '?';
}

/**
 * Generates a human-readable formula preview string.
 *
 * Examples:
 *   Arithmetic: "(A + B)"
 *   Conditional: "IF(condition, trueVal, falseVal)"
 *   Equation: "left = right"
 *   Extract: "EXTRACT(source, index)"
 *   Recursive: "RECURSIVE(base, factor)"
 *   Sigma: "Σ(i, start, end, expression)"
 */
export function generateFormulaPreview(data: FormulaData): string {
  const arithmeticTypes: FormulaType[] = [
    'add', 'subtract', 'multiply', 'divide', 'smallDivide', 'mod', 'power',
  ];

  if (arithmeticTypes.includes(data.type)) {
    const left = getFactorLabel(data.leftFactor);
    const right = getFactorLabel(data.rightFactor);
    const op = data.operator ?? '?';
    return `(${left} ${op} ${right})`;
  }

  switch (data.type) {
    case 'conditional': {
      const cond = data.condition ? generateFormulaPreview(data.condition) : '?';
      const tVal = getFactorLabel(data.trueValue);
      const fVal = getFactorLabel(data.falseValue);
      return `IF(${cond}, ${tVal}, ${fVal})`;
    }

    case 'equation': {
      if (!data.equations || data.equations.length === 0) return 'Equation()';
      const parts = data.equations.map(eq => {
        const left = getFactorLabel(eq.left);
        const right = generateFormulaPreview(eq.right);
        return `${left} = ${right}`;
      });
      return parts.join(', ');
    }

    case 'extract': {
      const src = getFactorLabel(data.source);
      const idx = getFactorLabel(data.index);
      return `EXTRACT(${src}, ${idx})`;
    }

    case 'recursive': {
      // r2 = f(r1): REC(r1, f(r1-1), [r1=1] → 5)
      const v = getFactorLabel(data.recursionVariable);
      const rel = getFactorLabel(data.recursionRelation);
      const stop = data.stopResult;
      const stopVal = getFactorLabel(stop);
      const stopCond = stop?.condition || '';
      return stopCond
        ? `REC(${v}, ${rel}, [${stopCond}] → ${stopVal})`
        : `REC(${v}, ${rel}, → ${stopVal})`;
    }

    case 'sigma': {
      const varName = data.variableName ?? 'i';
      const start = getFactorLabel(data.startValue);
      const end = getFactorLabel(data.endValue);
      const expr = data.sigmaExpression ? generateFormulaPreview(data.sigmaExpression) : '?';
      return `Σ(${varName}, ${start}, ${end}, ${expr})`;
    }

    default:
      return `Unknown(${data.type})`;
  }
}