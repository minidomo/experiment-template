// Custom Biome rules for the scripts of Svelte files. A Biome plugin cannot read the markup,
// so the rules for the markup are in lint-svelte.ts.
import {
  type AnyJsExpression,
  createMutation,
  defineRule,
  factory,
  grit,
  type JsAssignmentExpression,
  type JsCallExpression,
  type JsExpressionStatement,
  type JsIdentifierAssignment,
  type JsIdentifierExpression,
  type JsReferenceIdentifier,
  type JsVariableDeclarator,
  nodeKinds,
  registerDiagnostic,
  type SemanticModel,
} from '@biomejs/runtime/plugin';

const assignments = nodeKinds('JS_ASSIGNMENT_EXPRESSION');

const assignOnly =
  'parameters = JsParameters(items = []), body = JsFunctionBody(statements = [JsExpressionStatement(expression = JsAssignmentExpression(left = JsIdentifierAssignment()))])';
/** Matches `$effect(() => { x = y; });`, also with `$effect.pre`, a function expression, or an operator such as `+=`. */
const assigningEffect = String.raw`JsExpressionStatement(expression = JsCallExpression(
  callee = r"\$effect(?:\.pre)?",
  arguments = JsCallArguments(args = [or { JsArrowFunctionExpression(${assignOnly}), JsFunctionExpression(${assignOnly}) }])
))`;

function assignedDeclarator({ left }: JsAssignmentExpression, model: SemanticModel): JsVariableDeclarator | undefined {
  // The query only matches an assignment to an identifier
  const declarator = model.binding(left as JsIdentifierAssignment)?.syntax().parent;
  return declarator?.kind === 'JS_VARIABLE_DECLARATOR' ? declarator : undefined;
}

function initialCall(declarator: JsVariableDeclarator): JsCallExpression | undefined {
  const value = declarator.initializer?.expression;
  return value?.kind === 'JS_CALL_EXPRESSION' ? value : undefined;
}

function rewriteToDerived(state: JsCallExpression, effect: JsExpressionStatement, value: AnyJsExpression) {
  // The callee is the identifier `$state`
  const callee = state.callee as JsIdentifierExpression;
  const name = callee.name as JsReferenceIdentifier;
  // Biome lets a plugin create tokens but not nodes, so one token holds the text of the new call
  const derived = factory.token('IDENT', `$derived(${value.text})`);
  const mutation = createMutation(effect);
  mutation.replaceNode(state, callee.withName(name.withValueToken(derived)));
  mutation.removeNode(effect);
  // Unsafe, because it also removes the comments of the effect
  return { mutation, message: 'Rewrite $state and $effect to $derived', kind: 'unsafe' } as const;
}

function checkDeclarator(declarator: JsVariableDeclarator, effect: JsExpressionStatement, value: AnyJsExpression) {
  const state = initialCall(declarator);
  if (state?.callee?.text !== '$state') return;
  registerDiagnostic(
    declarator,
    'error',
    'Prefer using writable $derived instead of $state and $effect',
    rewriteToDerived(state, effect, value),
  );
}

/** Port of `svelte/prefer-writable-derived` from eslint-plugin-svelte. */
export const preferWritableDerived = defineRule({
  query: grit(assigningEffect, { semantic: true }),
  run(node, { model }) {
    // The query guarantees these types
    const effect = node as JsExpressionStatement;
    const [assignment] = effect.descendants(assignments) as [JsAssignmentExpression];
    if (assignment.operatorToken !== '=') return;

    const declarator = assignedDeclarator(assignment, model);
    if (declarator) checkDeclarator(declarator, effect, assignment.right as AnyJsExpression);
  },
});
