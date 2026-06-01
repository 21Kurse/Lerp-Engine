---
aliases:
  - FormulaBar.ts
tags:
  - blueprint
  - feature
  - interaction
  - parser
  - expression
  - formula
  - ast
type: file
related:
  - '[[vector2d.ts]]'
  - '[[matrix2x2.ts]]'
  - '[[vector3d.ts]]'
tests: []
tested_by: []
---

# 📐 Formula Bar — Mathematical Expression Parser

**Path:** `src/features/interactions/FormulaBar.ts`
**Role:** Parses and evaluates mathematical expressions containing vector/matrix operations, supporting addition, subtraction, scalar multiplication, dot product, cross product, and built-in functions.

---

## Block 1: Lexer & Token Types

### The Logic

`tokenize(input)` converts the expression string into a `Token[]` array. Token types: `NUMBER`, `IDENTIFIER`, `OPERATOR` (`+`, `-`, `*`, `/`, `×`, `·`), `LPAREN`, `RPAREN`, `COMMA`. Numbers match `/[0-9.]+/`. Identifiers match `/[a-zA-Z_][a-zA-Z0-9_]*/`. The Unicode symbols `×` (cross product) and `·` (dot product) are recognized as operators. Unknown characters are silently skipped.

```typescript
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

    // ... parentheses, comma, semicolon handling

    // Unknown character — silently skip
    pos++;
  }
  return tokens;
}
```

_Code Annotations:_ The `TokenType` enum and `Token` interface define the lexer's output vocabulary. The `x` heuristic on line 29 (`char === 'x' && input[pos + 1] === ' ' && /[a-zA-Z]/.test(input[pos + 2])`) looks ahead two characters to distinguish the cross-product operator from the variable name `x` — e.g. `a x b` is tokenized as `a × b`, but `xVar` stays as a single identifier.

### The Architecture Connection

The lexer is the first stage of a classic 3-stage compiler: lex → parse → evaluate. By separating tokenization, we can handle multi-character tokens (numbers, identifiers) and Unicode symbols uniformly, giving the parser a clean token stream.

### The 'Why'

**Unicode operator support:** `×` and `·` match standard mathematical notation. The fallback `x` detection (`char === 'x'` followed by space + letter) is a heuristic for keyboards without `×` — it checks if `x` is acting as an operator between identifiers rather than as a variable name.

---

## Block 2: Recursive-Descent Parser

### The Logic

`FormulaParser` implements recursive descent with operator precedence: `parseAdditive` → `parseMultiplicative` → `parseUnary` → `parsePrimary`. Each level binds tighter: `+`/`-` are weakest, `*`/`/`/`×`/`·` are intermediate, unary `-` is stronger, and primary (numbers, identifiers, function calls, parenthesized expressions) is strongest. Function calls: `name(arg1, arg2, ...)`.

```typescript
class FormulaParser {
  private tokens: Token[];
  private pos: number = 0;

  constructor(input: string, context: FormulaContext) {
    this.tokens = tokenize(input);
  }

  // ... current(), consume(), match() helper methods

  parse(): ASTNode {
    if (this.tokens.length === 0) throw new Error('Empty expression');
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

  // ... parsePrimary() handles numbers, identifiers, function calls, parens
}
```

_Code Annotations:_ Each `parse*` method consumes tokens at its precedence level and delegates to the next tighter level for its operands. The `while` loops in `parseAdditive` and `parseMultiplicative` chain left-associative operators (so `a - b - c` becomes `(- (- a b) c)`). The `parseUnary` method calls itself recursively, allowing `-(-3)`.

### The Math Connection

The parse tree mirrors the order of operations: `3 * a + b` parses as `(+ (* 3 a) b)`, not `(* 3 (+ a b))`. This enforces that scalar multiplication binds tighter than addition — mathematically correct since $3\vec{a} + \vec{b} \ne 3(\vec{a} + \vec{b})$.

### The 'Why'

**Recursive descent over Pratt parser:** Recursive descent is simpler to implement for a fixed-grammar expression parser. The operator count is small (6 operators), so the 4-level precedence cascade is manageable. A Pratt parser would be overkill for this grammar size.

---

## Block 3: Type-Aware Evaluator

### The Logic

`FormulaEvaluator.evaluate(node)` dispatches on `ASTNode.type`. Binary operations are type-polymorphic: `+` on vectors = element-wise addition, `*` on scalar × vector = scalar multiplication, `·` on vectors = dot product, `×` on 3D vectors = cross product. `FormulaResult` is a discriminated union: `{ type: 'vector2' | 'vector3' | 'matrix2x2' | 'matrix3x3' | 'scalar' | 'error'; value/error }`. Type mismatches return `{ type: 'error', error: 'Cannot add X and Y' }`.

```typescript
export type FormulaResult =
  | { type: 'vector2'; value: Vec2 }
  | { type: 'vector3'; value: Vec3 }
  | { type: 'matrix2x2'; value: Mat2x2 }
  | { type: 'matrix3x3'; value: Matrix3x3 }
  | { type: 'scalar'; value: number }
  | { type: 'error'; error: string };

class FormulaEvaluator {
  private context: FormulaContext;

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

  private evaluateBinary(op: string, left: ASTNode, right: ASTNode): FormulaResult {
    const leftResult = this.evaluate(left);
    const rightResult = this.evaluate(right);

    if (leftResult.type === 'error') return leftResult;
    if (rightResult.type === 'error') return rightResult;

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
      if (leftResult.type === 'scalar' && rightResult.type === 'scalar') {
        return { type: 'scalar', value: leftResult.value + rightResult.value };
      }
      return { type: 'error', error: `Cannot add ${leftResult.type} and ${rightResult.type}` };
    }

    // Dot product (Vector · Vector) — checked BEFORE scalar multiplication
    if (op === '·' && leftResult.type === 'vector2' && rightResult.type === 'vector2') {
      return {
        type: 'scalar',
        value: leftResult.value.x * rightResult.value.x + leftResult.value.y * rightResult.value.y,
      };
    }

    // Cross product (Vector3 × Vector3) — checked BEFORE scalar multiplication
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

    // ... subtraction, scalar × vector, division, and remaining type combinations

    return { type: 'error', error: `Cannot multiply ${leftResult.type} ${op} ${rightResult.type}` };
  }
}
```

_Code Annotations:_ The `FormulaResult` discriminated union means every branch of the evaluator returns a tagged value — callers always know what they got. Error operands short-circuit immediately (lines 20-21), preventing cascading errors inside nested expressions. The `×` and `·` operators are checked before the `*` scalar-multiplication fallthrough so that `a · b` returns a scalar dot product, not a type error.

### The Architecture Connection

The evaluator uses result-type checking to determine which operation to apply — equivalent to runtime type dispatch. This is necessary because the parser doesn't know whether `a * b` is scalar multiplication, matrix multiplication, or cross product until the identifiers are resolved against the context.

### The 'Why'

**Error as a result type, not an exception:** Returning `{ type: 'error', error: msg }` instead of throwing allows the UI to display the error inline (e.g., "Cannot add vector2 and scalar") without crashing the evaluation loop. The error propagates upward: any binary operation with an error operand returns the error.

---

## Block 4: Built-in Functions & Context

### The Logic

Built-in functions: `norm(v)` / `length(v)` / `abs(v)` → magnitude, `dot(a, b)` → dot product, `cross(a, b)` → cross product. Built-in constants: `pi` → $\pi$, `e` → $e$, `i` → `(1, 0)`, `j` → `(0, 1)`. `FormulaContext` maps identifier names to vectors/matrices/functions. `addFunction(name, fn)` registers user-defined functions. History tracks the last `maxHistory` (default 50) expressions.

```typescript
export interface FormulaContext {
  vectors: Record<string, Vec2 | Vec3>;
  matrices: Record<string, Mat2x2 | Matrix3x3>;
  functions: Record<string, (...args: any[]) => any>;
}

// Inside FormulaEvaluator:

private evaluateFunction(name: string, args: ASTNode[]): FormulaResult {
  const argResults = args.map((arg) => this.evaluate(arg));
  for (const arg of argResults) {
    if (arg.type === 'error') return arg;
  }

  switch (name.toLowerCase()) {
    case 'norm':
    case 'length':
    case 'abs':
      if (argResults[0].type === 'vector2') {
        const v = argResults[0].value as Vec2;
        return { type: 'scalar', value: Math.sqrt(v.x * v.x + v.y * v.y) };
      }
      if (argResults[0].type === 'scalar') {
        return { type: 'scalar', value: Math.abs(argResults[0].value) };
      }
      return { type: 'error', error: 'norm() requires a vector or scalar' };

    case 'dot':
      if (argResults.length !== 2)
        return { type: 'error', error: 'dot() requires 2 arguments' };
      // ... dot product computation for vector2/vector3

    case 'cross':
      if (argResults.length !== 2)
        return { type: 'error', error: 'cross() requires 2 arguments' };
      // ... cross product computation for vector3

    case 'det':
      return { type: 'error', error: 'det() not yet implemented' };

    default:
      // Check user-defined functions from context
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

// Inside resolveIdentifier — built-in constants:
  switch (name.toLowerCase()) {
    case 'pi': return { type: 'scalar', value: Math.PI };
    case 'e':  return { type: 'scalar', value: Math.E };
    case 'i':  return { type: 'vector2', value: { x: 1, y: 0 } };
    case 'j':  return { type: 'vector2', value: { x: 0, y: 1 } };
  }

// FormulaBar — public API entry point:

export class FormulaBar {
  private context: FormulaContext;
  private history: string[] = [];

  constructor(config?: Partial<FormulaBarConfig>) {
    this.context = { vectors: {}, matrices: {}, functions: {} };
  }

  evaluate(expression: string): FormulaResult {
    try {
      const parser = new FormulaParser(expression, this.context);
      const ast = parser.parse();
      const evaluator = new FormulaEvaluator(this.context);
      const result = evaluator.evaluate(ast);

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
}
```

_Code Annotations:_ Function name matching uses `.toLowerCase()` so `Norm(V)` and `norm(v)` are equivalent — convenient for a formula bar where users may capitalize unexpectedly. The `default` branch in `evaluateFunction` delegates to `this.context.functions[name]`, letting users extend the evaluator without modifying its source. The `FormulaBar.evaluate()` method wraps the entire parse-evaluate pipeline in a `try/catch`, converting parser exceptions into `{ type: 'error' }` results so the UI never sees a thrown exception. History deduplication (`last !== expression`) prevents the same expression from stack-loading on repeated evaluations.

### The 'Why'

**`i` and `j` as basis vectors:** In physics notation, $\hat{i}$ and $\hat{j}$ are the standard basis. Making them available as constants lets users type `3*i + 2*j` instead of creating a named vector — lower friction for quick calculations.

---

## Key Functions & Methods

| Method                               | Description                        |
| ------------------------------------ | ---------------------------------- |
| `evaluate(expression)`               | Parse + evaluate expression string |
| `setVectors(vectors)`                | Set available vector variables     |
| `setMatrices(matrices)`              | Set available matrix variables     |
| `addFunction(name, fn)`              | Register custom function           |
| `getHistory()` / `clearHistory()`    | Manage expression history          |
| `getSuggestions()`                   | Get autocomplete hints             |
| `getConfig()` / `setConfig(partial)` | Configuration access               |

## System Dependencies

- `Vec2`, `Vec3`, `Mat2x2` from `../../lib/math/types`
- `Matrix3x3` from `../../types/index`

## ⚠️ Edge Cases & Stability Concerns

- **`det(A)` not implemented:** The function returns an error. Matrix determinant is available through the computation pipeline but not wired into the formula evaluator.
- **Ambiguous `x` operator:** The heuristic `x` + space + letter may misidentify `xVar * 2` as `x × Var × 2`. Users must use `*` for multiplication when `x` is a variable name.
- **No matrix multiplication in evaluator:** `A * B` returns an error — only scalar × vector is supported. Matrix-matrix and matrix-vector multiplication are not wired through the formula system.
- **History grows unbounded without max:** `maxHistory = 50` trims the array, but each `evaluate()` call creates a new parser + evaluator instance, accumulating garbage between calls.
