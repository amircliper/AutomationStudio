import type { ImageQuery } from '../vision/model.ts';
import type { BrowserRequest, Target } from '../browser/model.ts';
import type { ErrorInfo } from '../errors/app-error.ts';
export type Value = null | boolean | number | string | Value[] | { [key: string]: Value };
export type VariableScope = 'local' | 'workflow';
export type UnaryOperator = 'not' | 'negate' | 'length' | 'trim' | 'upper' | 'lower' | 'parseCsv' | 'formatCsv' | 'parseJson' | 'formatJson' | 'isoDate';
export type BinaryOperator = 'add' | 'subtract' | 'multiply' | 'divide' | 'modulo' | 'eq' | 'ne' | 'lt' | 'lte' | 'gt' | 'gte' | 'and' | 'or' | 'concat' | 'contains' | 'startsWith' | 'endsWith' | 'split' | 'join';
export type Expression =
  | { kind: 'literal'; value: Value }
  | { kind: 'variable'; name: string; scope?: VariableScope }
  | { kind: 'unary'; operator: UnaryOperator; operand: Expression }
  | { kind: 'binary'; operator: BinaryOperator; left: Expression; right: Expression }
  | { kind: 'get'; target: Expression; key: Expression }
  | { kind: 'array'; items: Expression[] };
export type ErrorPolicy =
  | { mode: 'stop' | 'pause' | 'skip' }
  | { mode: 'retry'; maxRetries: number; delayMs: number; exhausted: 'stop' | 'pause' | 'skip' }
  | { mode: 'branch'; steps: Step[] };
export interface StepOptions { timeoutMs: number | null; checkIntervalMs: number; delayAfterMs: number; onError?: ErrorPolicy }
export interface StepBase { id: string; name?: string; comment?: string; enabled: boolean; options: StepOptions }
export type WaitRequest = { kind:'delay'; durationMs:number } | { kind:'signal'; key:string } | {kind:'browser'; request:BrowserRequest};
export type BrowserActionInput = BrowserRequest | { operation:'type'; target:Target; mode:'dom'|'cdp'; textExpression:Expression };
export interface ActionInputs {
  'vision.if': { query:ImageQuery; within:boolean; then:Step[]; else:Step[] };
  'browser.action': BrowserActionInput;
  'timing.delay': { durationMs: Expression };
  'timing.waitForSignal': { key: string };
  'logic.set': { name: string; value: Expression; scope?: VariableScope };
  'logic.if': { condition: Expression; then: Step[]; else: Step[] };
  'logic.switch': { value: Expression; cases: { match: Expression; steps: Step[] }[]; default: Step[] };
  'logic.repeat': { count: Expression; steps: Step[] };
  'logic.for': { variable: string; start: Expression; endExclusive: Expression; increment: Expression; steps: Step[] };
  'logic.while': { condition: Expression; steps: Step[] };
  'logic.forEach': { variable: string; items: Expression; steps: Step[] };
  'logic.break': Record<string, never>;
  'logic.continue': Record<string, never>;
  'logic.callFunction': { functionId: string; args: Record<string, Expression>; result?: string };
  'logic.callWorkflow': { workflowId: string; args: Record<string, Expression>; result?: string };
  'logic.return': { value?: Expression };
  'logic.assert': { condition: Expression };
  'logic.stop': Record<string, never>;
  'logic.comment': { text: string };
}
export type ActionKind = keyof ActionInputs;
export type Step<K extends ActionKind = ActionKind> = { [P in K]: StepBase & { kind: P; input: ActionInputs[P] } }[K];
export interface FunctionDefinition { id: string; name: string; parameters: string[]; steps: Step[] }
export interface WorkflowDefinition extends FunctionDefinition { revision: number; functions: FunctionDefinition[]; onError: ErrorPolicy }
export interface WorkflowBundle { schemaVersion: 1; entryWorkflowId: string; workflows: WorkflowDefinition[] }
export type RunStatus = 'running' | 'completed' | 'stopped' | 'failed';
export interface InterpreterEvent { status: RunStatus; type: 'step' | 'transition' | 'terminal'; stepId?: string; action?: ActionKind; skipped?: boolean; error?: ErrorInfo; policy?: ErrorPolicy; options?: StepOptions; wait?: WaitRequest }
export interface InterpreterSnapshot { status: RunStatus; transitions: number; variables: Record<string, Value>; result: Value; activeWorkflowId: string; callDepth: number; currentStepId: string | null; error?: ErrorInfo }
