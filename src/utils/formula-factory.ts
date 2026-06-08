import { FormulaType, FormulaData, FactorData } from '../types/formula';

let _counter = 0;

function generateId(prefix: string): string {
  _counter++;
  return `${prefix}_${Date.now()}_${_counter}`;
}

function createDefaultFactor(label?: string): FactorData {
  return {
    id: generateId('factor'),
    label: label ?? '',
    value: '',
  };
}

const OPERATOR_MAP: Record<string, string> = {
  add: '+',
  subtract: '-',
  multiply: '*',
  divide: '/',
  smallDivide: '/',
  mod: '%',
  power: '^',
};

/**
 * Creates a default FormulaData structure for the given type.
 */
export function createFormula(type: FormulaType, id?: string): FormulaData {
  const baseId = id ?? generateId('formula');

  const arithmeticTypes: FormulaType[] = [
    'add', 'subtract', 'multiply', 'divide', 'smallDivide', 'mod', 'power',
  ];

  if (arithmeticTypes.includes(type)) {
    return {
      id: baseId,
      type,
      operator: OPERATOR_MAP[type],
      leftFactor: createDefaultFactor('A'),
      rightFactor: createDefaultFactor('B'),
    };
  }

  switch (type) {
    case 'conditional':
      return {
        id: baseId,
        type,
        condition: createFormula('add', generateId('formula')),
        trueValue: createDefaultFactor('true'),
        falseValue: createDefaultFactor('false'),
      };

    case 'equation':
      return {
        id: baseId,
        type,
        equations: [],
      };

    case 'extract':
      return {
        id: baseId,
        type,
        source: createDefaultFactor('source'),
        index: createDefaultFactor('index'),
      };

    case 'recursive':
      return {
        id: baseId,
        type,
        recursionVariable: createDefaultFactor('variable'),
        recursionRelation: createDefaultFactor('relation'),
        stopResult: createDefaultFactor('stopValue'),
      };

    case 'sigma':
      return {
        id: baseId,
        type,
        variableName: 'i',
        startValue: createDefaultFactor('start'),
        endValue: createDefaultFactor('end'),
        sigmaExpression: createFormula('add', generateId('formula')),
      };

    default:
      throw new Error(`Unknown formula type: ${type}`);
  }
}

function deepCloneFactor(factor?: FactorData): FactorData | undefined {
  if (!factor) return undefined;
  return {
    ...factor,
    childFormula: factor.childFormula ? deepClone(factor.childFormula) : undefined,
  };
}

function deepClone(data: FormulaData): FormulaData {
  const cloned: FormulaData = {
    id: data.id,
    type: data.type,
    label: data.label,
    operator: data.operator,
    leftFactor: deepCloneFactor(data.leftFactor),
    rightFactor: deepCloneFactor(data.rightFactor),
    condition: data.condition ? deepClone(data.condition) : undefined,
    trueValue: deepCloneFactor(data.trueValue),
    falseValue: deepCloneFactor(data.falseValue),
    equations: data.equations?.map(eq => ({
      left: deepCloneFactor(eq.left)!,
      right: deepClone(eq.right),
    })),
    source: deepCloneFactor(data.source),
    index: deepCloneFactor(data.index),
    recursionVariable: deepCloneFactor(data.recursionVariable),
    recursionRelation: deepCloneFactor(data.recursionRelation),
    stopResult: deepCloneFactor(data.stopResult),
    startValue: deepCloneFactor(data.startValue),
    endValue: deepCloneFactor(data.endValue),
    sigmaExpression: data.sigmaExpression ? deepClone(data.sigmaExpression) : undefined,
    variableName: data.variableName,
  };
  return cloned;
}

/**
 * Deep clones a FormulaData structure.
 */
export function cloneFormula(data: FormulaData): FormulaData {
  return deepClone(data);
}

/**
 * Validates a FormulaData structure and returns a list of error messages.
 * Returns an empty array if the formula is valid.
 */
export function validateFormula(data: FormulaData): string[] {
  const errors: string[] = [];

  if (!data.id) {
    errors.push('Formula id is required');
  }

  if (!data.type) {
    errors.push('Formula type is required');
    return errors;
  }

  const arithmeticTypes: FormulaType[] = [
    'add', 'subtract', 'multiply', 'divide', 'smallDivide', 'mod', 'power',
  ];

  if (arithmeticTypes.includes(data.type)) {
    if (!data.leftFactor) {
      errors.push(`Arithmetic formula (${data.type}) requires leftFactor`);
    }
    if (!data.rightFactor) {
      errors.push(`Arithmetic formula (${data.type}) requires rightFactor`);
    }
  }

  switch (data.type) {
    case 'conditional':
      if (!data.condition) {
        errors.push('Conditional formula requires condition');
      } else {
        errors.push(...validateFormula(data.condition).map(e => `condition.${e}`));
      }
      if (!data.trueValue) {
        errors.push('Conditional formula requires trueValue');
      }
      if (!data.falseValue) {
        errors.push('Conditional formula requires falseValue');
      }
      break;

    case 'equation':
      if (!data.equations || data.equations.length === 0) {
        errors.push('Equation formula requires at least one equation');
      } else {
        data.equations.forEach((eq, i) => {
          if (!eq.left) {
            errors.push(`Equation[${i}] requires left factor`);
          }
          if (!eq.right) {
            errors.push(`Equation[${i}] requires right formula`);
          } else {
            errors.push(
              ...validateFormula(eq.right).map(e => `equation[${i}].${e}`),
            );
          }
        });
      }
      break;

    case 'extract':
      if (!data.source) {
        errors.push('Extract formula requires source');
      }
      if (!data.index) {
        errors.push('Extract formula requires index');
      }
      break;

    case 'recursive':
      if (!data.recursionVariable) {
        errors.push('Recursive formula requires recursionVariable');
      }
      if (!data.recursionRelation) {
        errors.push('Recursive formula requires recursionRelation');
      }
      if (!data.stopResult) {
        errors.push('Recursive formula requires stopResult');
      } else if (!data.stopResult.condition) {
        errors.push('Recursive formula stopResult requires a stop condition');
      }
      break;

    case 'sigma':
      if (!data.startValue) {
        errors.push('Sigma formula requires startValue');
      }
      if (!data.endValue) {
        errors.push('Sigma formula requires endValue');
      }
      if (!data.sigmaExpression) {
        errors.push('Sigma formula requires sigmaExpression');
      } else {
        errors.push(
          ...validateFormula(data.sigmaExpression).map(e => `sigmaExpression.${e}`),
        );
      }
      break;
  }

  return errors;
}