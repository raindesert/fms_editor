// ===== Formula Data Model =====

export type FormulaType =
  | 'add' | 'subtract' | 'multiply' | 'divide' | 'smallDivide'
  | 'mod' | 'power' | 'conditional' | 'equation' | 'extract'
  | 'recursive' | 'sigma' | 'expression';

export interface FactorData {
  id: string;
  label?: string;
  value?: string;
  /** FMS-format condition attribute on the factor, e.g. "r2<10" */
  condition?: string;
  childFormula?: FormulaData;
}

/**
 * A single branch in a conditional formula.
 * - `condition`: the predicate expression (e.g. "r2<10"), null/empty for the final else
 * - `value`: a reference to a value — can be a literal FactorData, or a nested FormulaData
 *   (when the branch value is itself a complex expression/formula)
 */
export interface ConditionBranch {
  id: string;
  condition: string; // condition text, e.g. "r2<10". Empty for final else branch.
  /** The value this branch returns. Either a factor (simple value) or a full formula (nested). */
  value: FormulaData | FactorData;
  /** Discriminator: 'formula' if value is FormulaData, 'factor' if value is FactorData */
  valueKind: 'formula' | 'factor';
}

export interface FormulaData {
  id: string;
  type: FormulaType;
  label?: string;
  // The result variable name shown as the left side of the equation (e.g. "r1", "r2")
  resultName?: string;
  // Raw text expression (used when type is 'expression' and the equation is a literal
  // expression string like "(2+1)*5" without an inner formula structure)
  expressionText?: string;
  // FMS formula name (the value of the `name` attribute on <formula>, e.g. "power", "sigma")
  formulaName?: string;
  // Arithmetic: add, subtract, multiply, divide, smallDivide, mod, power
  leftFactor?: FactorData;
  rightFactor?: FactorData;
  operator?: string;
  // Conditional: an ordered list of branches. First branch with true condition wins.
  // Final branch usually has empty condition = ELSE.
  branches?: ConditionBranch[];
  // Legacy conditional fields (kept for backward compat with old test data)
  condition?: FormulaData;
  trueValue?: FactorData;
  falseValue?: FactorData;
  // Equation
  equations?: { left: FactorData; right: FormulaData }[];
  // Extract
  source?: FactorData;
  index?: FactorData;
  // Recursive
  // - recursionVariable: the variable being recursed (factor[1] in FMS XML), e.g. "r1"
  // - recursionRelation: the recursive relation expression (factor[2]), e.g. "f(r1-1)"
  // - stopResult: the value when recursion stops (factor[3]); its `condition`
  //   attribute holds the stop condition, e.g. condition="r1=1", value="5"
  recursionVariable?: FactorData;
  recursionRelation?: FactorData;
  stopResult?: FactorData;
  // Sigma
  startValue?: FactorData;
  endValue?: FactorData;
  sigmaExpression?: FormulaData;
  variableName?: string;
}

// ===== Factor / Variable Tree =====

export interface FactorNode {
  id: string;
  label: string;
  description?: string;
  children?: FactorNode[];
}

export interface FunctionNode {
  id: string;
  label: string;
  type: FormulaType;
  description?: string;
  operator?: string;
  children?: FunctionNode[];
}

// ===== Editor State =====

export type EditorMode = 'javaFMS' | 'plsqlFms' | 'miniEditor';

export interface EditorState {
  mode: EditorMode;
  serverUrl?: string;
  factorId?: string;
  factorName?: string;
  formulaTypeId?: string;
  valueTypeId?: string;
  formulas: FormulaData[];
  selectedFormulaId?: string;
}

// ===== Code Generation Result =====

export interface CodeGenResult {
  code: string;
  errors: string[];
  warnings: string[];
}