/**
 * FormulaBar - Mathematical Expression Parser
 *
 * Allows users to input mathematical expressions directly:
 * - Vector operations: a + b, a - b, 3 * a, a · b (dot product)
 * - Matrix operations: A * B, A * v (matrix-vector mult)
 * - Cross product (3D): a × b
 * - Functions: det(A), eig(A), svd(A), norm(v)
 */

import type { Vec2, Vec3, Mat2x2 } from '../../lib/math/types';
import type { Matrix3x3 } from '../../types/index';
import { multiply as multiplyMatrices, transformPoint } from '../../lib/math/matrix3x3';

// Token types for the lexer
enum TokenType {
  NUMBER = 'NUMBER',
  IDENTIFIER = 'IDENTIFIER',
  OPERATOR = 'OPERATOR',
  LPAREN = 'LPAREN',
  RPAREN = 'RPAREN',
  COMMA = 'COMMA',
  DOT = 'DOT',
}

interface Token {
  type: TokenType;
  value: string;
}

// Expression AST nodes
type ASTNode =
  | { type: 'number'; value: number }
  | { type: 'identifier'; name: string }
  | { type: 'binary'; op: string; left: ASTNode; right: ASTNode }
  | { type: 'unary'; op: string; operand: ASTNode }
  | { type: 'function'; name: string; args: ASTNode[] }
  | { type: 'vector2'; x: ASTNode; y: ASTNode }
  | { type: 'vector3'; x: ASTNode; y: ASTNode; z: ASTNode }
  | { type: 'matrix2x2'; a: ASTNode; b: ASTNode; c: ASTNode; d: ASTNode };

// Result types
export type FormulaResult =
  | { type: 'vector2'; value: Vec2 }
  | { type: 'vector3'; value: Vec3 }
  | { type: 'matrix2x2'; value: Mat2x2 }
  | { type: 'matrix3x3'; value: Matrix3x3 }
  | { type: 'scalar'; value: number }
  | { type: 'error'; error: string };

export interface FormulaContext {
  vectors: Record<string, Vec2 | Vec3>;
  matrices: Record<string, Mat2x2 | Matrix3x3>;
  functions: Record<string, (...args: any[]) => any>;
}

export interface FormulaBarConfig {
  showHistory: boolean;
  showSuggestions: boolean;
  maxHistory: number;
}

/**
 * Tokenizer for mathematical expressions.
 */
function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0;

  while (pos < input.length) {
    const char = input[pos];

    // Skip whitespace
    if (/\s/.test(char)) {
      pos++;
      continue;
    }

    // Numbers (including decimals)
    if (/[0-9]/.test(char) || (char === '.' && /[0-9]/.test(input[pos + 1]))) {
      let num = '';
      while (pos < input.length && /[0-9.]/.test(input[pos])) {
        num += input[pos];
        pos++;
      }
      tokens.push({ type: TokenType.NUMBER, value: num });
      continue;
    }

    // Identifiers (variables, functions)
    if (/[a-zA-Z_]/.test(char)) {
      let id = '';
      while (pos < input.length && /[a-zA-Z0-9_]/.test(input[pos])) {
        id += input[pos];
        pos++;
      }
      tokens.push({ type: TokenType.IDENTIFIER, value: id });
      continue;
    }

    // Operators
    if (char === '+' || char === '-' || char === '*' || char === '/') {
      tokens.push({ type: TokenType.OPERATOR, value: char });
      pos++;
      continue;
    }

    // Cross product symbol
    if (
      char === '×' ||
      (char === 'x' && input[pos + 1] === ' ' && /[a-zA-Z]/.test(input[pos + 2]))
    ) {
      tokens.push({ type: TokenType.OPERATOR, value: '×' });
      pos++;
      continue;
    }

    // Dot product symbol
    if (char === '·') {
      tokens.push({ type: TokenType.OPERATOR, value: '·' });
      pos++;
      continue;
    }

    // Parentheses
    if (char === '(') {
      tokens.push({ type: TokenType.LPAREN, value: '(' });
      pos++;
      continue;
    }

    if (char === ')') {
      tokens.push({ type: TokenType.RPAREN, value: ')' });
      pos++;
      continue;
    }

    // Comma
    if (char === ',') {
      tokens.push({ type: TokenType.COMMA, value: ',' });
      pos++;
      continue;
    }

    // Semicolon (statement separator)
    if (char === ';') {
      pos++;
      continue;
    }

    // Unknown character
    pos++;
  }

  return tokens;
}

/**
 * Parser for mathematical expressions.
 */
class FormulaParser {
  private tokens: Token[];
  private pos: number = 0;
  private context: FormulaContext;

  constructor(input: string, context: FormulaContext) {
    this.tokens = tokenize(input);
    this.context = context;
  }

  private current(): Token | null {
    return this.pos < this.tokens.length ? this.tokens[this.pos] : null;
  }

  private consume(expected?: TokenType): Token {
    const token = this.current();
    if (!token) {
      throw new Error('Unexpected end of expression');
    }
    if (expected && token.type !== expected) {
      throw new Error(`Expected ${expected}, got ${token.type}`);
    }
    this.pos++;
    return token;
  }

  private match(...types: TokenType[]): boolean {
    const token = this.current();
    return token !== null && types.includes(token.type);
  }

  parse(): ASTNode {
    if (this.tokens.length === 0) {
      throw new Error('Empty expression');
    }
    return this.parseExpression();
  }

  private parseExpression(): ASTNode {
    return this.parseAdditive();
  }

  private parseAdditive(): ASTNode {
    let left = this.parseMultiplicative();

    while (this.match(TokenType.OPERATOR) && ['+', '-'].includes(this.current()!.value)) {
      const op = this.consume().value;
      const right = this.parseMultiplicative();
      left = { type: 'binary', op, left, right };
    }

    return left;
  }

  private parseMultiplicative(): ASTNode {
    let left = this.parseUnary();

    while (this.match(TokenType.OPERATOR) && ['*', '/', '×', '·'].includes(this.current()!.value)) {
      const op = this.consume().value;
      const right = this.parseUnary();
      left = { type: 'binary', op, left, right };
    }

    return left;
  }

  private parseUnary(): ASTNode {
    if (this.match(TokenType.OPERATOR) && ['-'].includes(this.current()!.value)) {
      const op = this.consume().value;
      const operand = this.parseUnary();
      return { type: 'unary', op, operand };
    }

    return this.parsePrimary();
  }

  private parsePrimary(): ASTNode {
    const token = this.current();

    if (!token) {
      throw new Error('Unexpected end of expression');
    }

    // Number
    if (token.type === TokenType.NUMBER) {
      this.consume();
      return { type: 'number', value: parseFloat(token.value) };
    }

    // Identifier (variable or function)
    if (token.type === TokenType.IDENTIFIER) {
      const name = this.consume().value;

      // Check if it's a function call
      if (this.match(TokenType.LPAREN)) {
        this.consume(); // consume '('
        const args: ASTNode[] = [];

        if (!this.match(TokenType.RPAREN)) {
          args.push(this.parseExpression());
          while (this.match(TokenType.COMMA)) {
            this.consume(); // consume ','
            args.push(this.parseExpression());
          }
        }

        this.consume(); // consume ')'
        return { type: 'function', name, args };
      }

      return { type: 'identifier', name };
    }

    // Parenthesized expression
    if (this.match(TokenType.LPAREN)) {
      this.consume();
      const expr = this.parseExpression();
      this.consume(TokenType.RPAREN);
      return expr;
    }

    throw new Error(`Unexpected token: ${token.value}`);
  }
}

/**
 * Evaluator for AST nodes.
 */
class FormulaEvaluator {
  private context: FormulaContext;

  constructor(context: FormulaContext) {
    this.context = context;
  }

  evaluate(node: ASTNode): FormulaResult {
    switch (node.type) {
      case 'number':
        return { type: 'scalar', value: node.value };

      case 'identifier':
        return this.resolveIdentifier(node.name);

      case 'binary':
        return this.evaluateBinary(node.op, node.left, node.right);

      case 'unary':
        return this.evaluateUnary(node.op, node.operand);

      case 'function':
        return this.evaluateFunction(node.name, node.args);

      default:
        return { type: 'error', error: `Unknown node type: ${node.type}` };
    }
  }

  private resolveIdentifier(name: string): FormulaResult {
    // Check vectors first
    if (this.context.vectors[name]) {
      const vec = this.context.vectors[name];
      if ('z' in vec) {
        return { type: 'vector3', value: vec as Vec3 };
      }
      return { type: 'vector2', value: vec as Vec2 };
    }

    // Check matrices
    if (this.context.matrices[name]) {
      const mat = this.context.matrices[name];
      if ('m00' in mat) {
        return { type: 'matrix3x3', value: mat as Matrix3x3 };
      }
      return { type: 'matrix2x2', value: mat as Mat2x2 };
    }

    // Check built-in constants
    switch (name.toLowerCase()) {
      case 'pi':
        return { type: 'scalar', value: Math.PI };
      case 'e':
        return { type: 'scalar', value: Math.E };
      case 'i':
        return { type: 'vector2', value: { x: 1, y: 0 } };
      case 'j':
        return { type: 'vector2', value: { x: 0, y: 1 } };
    }

    return { type: 'error', error: `Unknown identifier: ${name}` };
  }

  private evaluateBinary(op: string, left: ASTNode, right: ASTNode): FormulaResult {
    const leftResult = this.evaluate(left);
    const rightResult = this.evaluate(right);

    // Handle errors
    if (leftResult.type === 'error') return leftResult;
    if (rightResult.type === 'error') return rightResult;

    // Addition
    if (op === '+') {
      if (leftResult.type === 'vector2' && rightResult.type === 'vector2') {
        return {
          type: 'vector2',
          value: {
            x: leftResult.value.x + rightResult.value.x,
            y: leftResult.value.y + rightResult.value.y,
          },
        };
      }
      if (leftResult.type === 'vector3' && rightResult.type === 'vector3') {
        return {
          type: 'vector3',
          value: {
            x: leftResult.value.x + rightResult.value.x,
            y: leftResult.value.y + rightResult.value.y,
            z: leftResult.value.z + rightResult.value.z,
          },
        };
      }
      if (leftResult.type === 'scalar' && rightResult.type === 'scalar') {
        return { type: 'scalar', value: leftResult.value + rightResult.value };
      }
      return { type: 'error', error: `Cannot add ${leftResult.type} and ${rightResult.type}` };
    }

    // Subtraction
    if (op === '-') {
      if (leftResult.type === 'vector2' && rightResult.type === 'vector2') {
        return {
          type: 'vector2',
          value: {
            x: leftResult.value.x - rightResult.value.x,
            y: leftResult.value.y - rightResult.value.y,
          },
        };
      }
      if (leftResult.type === 'vector3' && rightResult.type === 'vector3') {
        return {
          type: 'vector3',
          value: {
            x: leftResult.value.x - rightResult.value.x,
            y: leftResult.value.y - rightResult.value.y,
            z: leftResult.value.z - rightResult.value.z,
          },
        };
      }
      if (leftResult.type === 'scalar' && rightResult.type === 'scalar') {
        return { type: 'scalar', value: leftResult.value - rightResult.value };
      }
      return {
        type: 'error',
        error: `Cannot subtract ${rightResult.type} from ${leftResult.type}`,
      };
    }

    // Multiplication
    if (op === '*' || op === '×' || op === '·') {
      // Dot product (Vector2 · Vector2) - check BEFORE scalar multiplication
      if (op === '·' && leftResult.type === 'vector2' && rightResult.type === 'vector2') {
        return {
          type: 'scalar',
          value:
            leftResult.value.x * rightResult.value.x + leftResult.value.y * rightResult.value.y,
        };
      }

      // Dot product (Vector3 · Vector3)
      if (op === '·' && leftResult.type === 'vector3' && rightResult.type === 'vector3') {
        return {
          type: 'scalar',
          value:
            leftResult.value.x * rightResult.value.x +
            leftResult.value.y * rightResult.value.y +
            leftResult.value.z * rightResult.value.z,
        };
      }

      // Cross product (Vector3 × Vector3) - check BEFORE scalar multiplication
      if (op === '×' && leftResult.type === 'vector3' && rightResult.type === 'vector3') {
        return {
          type: 'vector3',
          value: {
            x: leftResult.value.y * rightResult.value.z - leftResult.value.z * rightResult.value.y,
            y: leftResult.value.z * rightResult.value.x - leftResult.value.x * rightResult.value.z,
            z: leftResult.value.x * rightResult.value.y - leftResult.value.y * rightResult.value.x,
          },
        };
      }

      // Scalar * Scalar
      if (leftResult.type === 'scalar' && rightResult.type === 'scalar') {
        return { type: 'scalar', value: leftResult.value * rightResult.value };
      }

      // Scalar * Vector2
      if (leftResult.type === 'scalar' && rightResult.type === 'vector2') {
        return {
          type: 'vector2',
          value: {
            x: leftResult.value * rightResult.value.x,
            y: leftResult.value * rightResult.value.y,
          },
        };
      }
      if (leftResult.type === 'vector2' && rightResult.type === 'scalar') {
        return {
          type: 'vector2',
          value: {
            x: leftResult.value.x * rightResult.value,
            y: leftResult.value.y * rightResult.value,
          },
        };
      }

      // Scalar * Vector3
      if (leftResult.type === 'scalar' && rightResult.type === 'vector3') {
        return {
          type: 'vector3',
          value: {
            x: leftResult.value * rightResult.value.x,
            y: leftResult.value * rightResult.value.y,
            z: leftResult.value * rightResult.value.z,
          },
        };
      }
      if (leftResult.type === 'vector3' && rightResult.type === 'scalar') {
        return {
          type: 'vector3',
          value: {
            x: leftResult.value.x * rightResult.value,
            y: leftResult.value.y * rightResult.value,
            z: leftResult.value.z * rightResult.value,
          },
        };
      }

      return {
        type: 'error',
        error: `Cannot multiply ${leftResult.type} ${op} ${rightResult.type}`,
      };
    }

    // Division
    if (op === '/') {
      if (leftResult.type === 'scalar' && rightResult.type === 'scalar') {
        if (rightResult.value === 0) {
          return { type: 'error', error: 'Division by zero' };
        }
        return { type: 'scalar', value: leftResult.value / rightResult.value };
      }
      if (leftResult.type === 'vector2' && rightResult.type === 'scalar') {
        if (rightResult.value === 0) {
          return { type: 'error', error: 'Division by zero' };
        }
        return {
          type: 'vector2',
          value: {
            x: leftResult.value.x / rightResult.value,
            y: leftResult.value.y / rightResult.value,
          },
        };
      }
      if (leftResult.type === 'vector3' && rightResult.type === 'scalar') {
        if (rightResult.value === 0) {
          return { type: 'error', error: 'Division by zero' };
        }
        return {
          type: 'vector3',
          value: {
            x: leftResult.value.x / rightResult.value,
            y: leftResult.value.y / rightResult.value,
            z: leftResult.value.z / rightResult.value,
          },
        };
      }
      return { type: 'error', error: `Cannot divide ${leftResult.type} by ${rightResult.type}` };
    }

    return { type: 'error', error: `Unknown operator: ${op}` };
  }

  private evaluateUnary(op: string, operand: ASTNode): FormulaResult {
    const result = this.evaluate(operand);
    if (result.type === 'error') return result;

    if (op === '-') {
      if (result.type === 'scalar') {
        return { type: 'scalar', value: -result.value };
      }
      if (result.type === 'vector2') {
        return { type: 'vector2', value: { x: -result.value.x, y: -result.value.y } };
      }
      if (result.type === 'vector3') {
        return {
          type: 'vector3',
          value: { x: -result.value.x, y: -result.value.y, z: -result.value.z },
        };
      }
      return { type: 'error', error: `Cannot negate ${result.type}` };
    }

    return { type: 'error', error: `Unknown unary operator: ${op}` };
  }

  private evaluateFunction(name: string, args: ASTNode[]): FormulaResult {
    const argResults = args.map((arg) => this.evaluate(arg));

    // Check for errors in arguments
    for (const arg of argResults) {
      if (arg.type === 'error') return arg;
    }

    // Built-in functions
    switch (name.toLowerCase()) {
      case 'norm':
      case 'length':
      case 'abs':
        if (argResults[0].type === 'vector2') {
          const v = argResults[0].value as Vec2;
          return { type: 'scalar', value: Math.sqrt(v.x * v.x + v.y * v.y) };
        }
        if (argResults[0].type === 'vector3') {
          const v = argResults[0].value as Vec3;
          return { type: 'scalar', value: Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) };
        }
        if (argResults[0].type === 'scalar') {
          return { type: 'scalar', value: Math.abs(argResults[0].value) };
        }
        return { type: 'error', error: 'norm() requires a vector or scalar' };

      case 'dot':
        if (argResults.length !== 2) return { type: 'error', error: 'dot() requires 2 arguments' };
        if (argResults[0].type === 'vector2' && argResults[1].type === 'vector2') {
          const a = argResults[0].value as Vec2;
          const b = argResults[1].value as Vec2;
          return { type: 'scalar', value: a.x * b.x + a.y * b.y };
        }
        return { type: 'error', error: 'dot() requires two vectors' };

      case 'cross':
        if (argResults.length !== 2)
          return { type: 'error', error: 'cross() requires 2 arguments' };
        if (argResults[0].type === 'vector3' && argResults[1].type === 'vector3') {
          const a = argResults[0].value as Vec3;
          const b = argResults[1].value as Vec3;
          return {
            type: 'vector3',
            value: {
              x: a.y * b.z - a.z * b.y,
              y: a.z * b.x - a.x * b.z,
              z: a.x * b.y - a.y * b.x,
            },
          };
        }
        return { type: 'error', error: 'cross() requires two 3D vectors' };

      case 'det':
        // Placeholder - would need actual matrix determinant implementation
        return { type: 'error', error: 'det() not yet implemented' };

      default:
        // Check user-defined functions
        if (this.context.functions[name]) {
          try {
            const result = this.context.functions[name](
              ...argResults.map((r) => (r.type === 'scalar' ? r.value : r))
            );
            return { type: 'scalar', value: result };
          } catch (e) {
            return { type: 'error', error: `Function ${name} failed: ${e}` };
          }
        }
        return { type: 'error', error: `Unknown function: ${name}` };
    }
  }
}

/**
 * FormulaBar class for parsing and evaluating mathematical expressions.
 */
export class FormulaBar {
  private context: FormulaContext;
  private history: string[] = [];
  private config: Required<FormulaBarConfig>;

  constructor(config?: Partial<FormulaBarConfig>) {
    this.config = {
      showHistory: config?.showHistory ?? true,
      showSuggestions: config?.showSuggestions ?? true,
      maxHistory: config?.maxHistory ?? 50,
    };

    this.context = {
      vectors: {},
      matrices: {},
      functions: {},
    };
  }

  /**
   * Set the current vectors in context.
   */
  setVectors(vectors: Record<string, Vec2 | Vec3>): void {
    this.context.vectors = vectors;
  }

  /**
   * Set the current matrices in context.
   */
  setMatrices(matrices: Record<string, Mat2x2 | Matrix3x3>): void {
    this.context.matrices = matrices;
  }

  /**
   * Add a custom function.
   */
  addFunction(name: string, fn: (...args: any[]) => any): void {
    this.context.functions[name] = fn;
  }

  /**
   * Evaluate an expression string.
   */
  evaluate(expression: string): FormulaResult {
    try {
      const parser = new FormulaParser(expression, this.context);
      const ast = parser.parse();
      const evaluator = new FormulaEvaluator(this.context);
      const result = evaluator.evaluate(ast);

      // Add to history if not empty and not duplicate of last
      if (expression.trim()) {
        if (this.history[this.history.length - 1] !== expression) {
          this.history.push(expression);
          if (this.history.length > this.config.maxHistory) {
            this.history.shift();
          }
        }
      }

      return result;
    } catch (e) {
      return { type: 'error', error: e instanceof Error ? e.message : String(e) };
    }
  }

  /**
   * Get expression history.
   */
  getHistory(): string[] {
    return [...this.history];
  }

  /**
   * Clear history.
   */
  clearHistory(): void {
    this.history = [];
  }

  /**
   * Get suggestions based on context.
   */
  getSuggestions(): string[] {
    const suggestions: string[] = [];

    // Vector operations
    suggestions.push('a + b (vector addition)');
    suggestions.push('a - b (vector subtraction)');
    suggestions.push('k * a (scalar multiplication)');
    suggestions.push('a · b (dot product)');
    suggestions.push('norm(a) (vector magnitude)');

    // 3D operations
    suggestions.push('a × b (cross product)');

    // Functions
    suggestions.push('norm(v), dot(a,b), cross(a,b)');

    return suggestions;
  }

  /**
   * Get configuration.
   */
  getConfig(): Required<FormulaBarConfig> {
    return { ...this.config };
  }

  /**
   * Set configuration.
   */
  setConfig(config: Partial<FormulaBarConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

/**
 * Create a FormulaBar instance.
 */
export function createFormulaBar(config?: Partial<FormulaBarConfig>): FormulaBar {
  return new FormulaBar(config);
}
