import { FormulaData, FactorData, ConditionBranch } from '../types/formula';

/**
 * Shared helpers for working with conditional-formula branches.
 *
 * A conditional formula may be stored in one of two shapes:
 *
 *   1. The new "branches" array (`formula.branches`), where each branch has its
 *      own condition and value. This is the canonical form produced by the
 *      FMS XML loader and is what the editor's "Add Else If" / "Add Else"
 *      controls work with.
 *
 *   2. The legacy 3-field shape (`expressionText` + `trueValue` + `falseValue`),
 *      which older data and the built-in demo use.
 *
 * `getConditionalBranches` normalizes both shapes into a single
 * `ConditionBranch[]`, and `getBranchLabel` derives the human-readable
 * IF / ELSE IF / ELSE label that should be shown for a given branch.
 */

let _branchIdCounter = 0;
const nextBranchId = (): string =>
  `branch_${Date.now()}_${++_branchIdCounter}`;

export function makeFactorBranch(
  condition: string,
  value: string,
  id?: string,
): ConditionBranch {
  return {
    id: id || nextBranchId(),
    condition,
    valueKind: 'factor',
    value: { id: `b_${id || 'new'}`, value } as FactorData,
  };
}

/**
 * Returns a unified list of conditional branches for a formula, regardless of
 * whether the formula uses the new `branches` array or the legacy fields.
 * Always returns a non-null array (possibly empty).
 */
export function getConditionalBranches(formula: FormulaData): ConditionBranch[] {
  if (formula.type !== 'conditional') return [];

  // Preferred: explicit branches array
  if (formula.branches && formula.branches.length > 0) {
    return formula.branches;
  }

  // Legacy fallback: expressionText + trueValue + falseValue
  const out: ConditionBranch[] = [];

  if (formula.expressionText !== undefined && formula.expressionText !== null) {
    // The legacy "condition" is the IF condition text
    out.push(
      makeFactorBranch(formula.expressionText, '', 'b_legacy_cond'),
    );
  }
  if (formula.trueValue) {
    // trueValue replaces the trailing empty-value branch with a real IF branch
    if (out.length > 0) {
      out[out.length - 1] = makeFactorBranch(
        formula.expressionText || '',
        formula.trueValue.value || formula.trueValue.label || '',
        'b_legacy_true',
      );
    } else {
      out.push(
        makeFactorBranch(
          formula.expressionText || '',
          formula.trueValue.value || formula.trueValue.label || '',
          'b_legacy_true',
        ),
      );
    }
  }
  if (formula.falseValue) {
    out.push(
      makeFactorBranch(
        '',
        formula.falseValue.value || formula.falseValue.label || '',
        'b_legacy_false',
      ),
    );
  }

  return out;
}

/**
 * Returns the human-readable label for a branch: IF / ELSE IF / ELSE.
 *
 *   - The first branch is always IF.
 *   - A branch with an empty condition that sits at the end of the list is ELSE.
 *   - Any other branch is ELSE IF (a 1-based index is appended so the user
 *     can tell multiple ELSE IFs apart).
 */
export function getBranchLabel(
  branch: ConditionBranch,
  index: number,
  total: number,
): string {
  if (index === 0) return 'IF';
  if (branch.condition === '' && index === total - 1) return 'ELSE';
  return `ELSE IF (${index})`;
}

/**
 * Returns a CSS class suffix for a branch ("if" | "elseif" | "else") suitable
 * for use in the existing `.formula-editor-branch-*` / `.formula-block-*` class
 * naming conventions.
 */
export function getBranchClassSuffix(
  branch: ConditionBranch,
  index: number,
  total: number,
): 'if' | 'elseif' | 'else' {
  if (index === 0) return 'if';
  if (branch.condition === '' && index === total - 1) return 'else';
  return 'elseif';
}
