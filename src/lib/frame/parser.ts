// A parser for the Python expression subset the teaching engine shows: names, literals, lists, dicts,
// attribute access, calls (with keyword arguments), subscripts (with slices and `a, b` tuples),
// arithmetic, comparisons (chained, as in Python), & | ~, and / or / not, and one-parameter lambdas.
// One expression; it may span lines inside brackets, as in a method chain wrapped in parentheses.
// Precedence follows Python, so `a > 1 & b < 2` parses the way Python does (a classic pitfall).

import type { Span } from './types.ts';
import { TeachError } from './errors.ts';

export type BinOp = '+' | '-' | '*' | '/' | '//' | '%' | '**' | '&' | '|' | '^';
export type CmpOp = '==' | '!=' | '<' | '<=' | '>' | '>=' | 'in' | 'not in' | 'is' | 'is not';

export interface Slice {
	type: 'slice';
	start?: Expr;
	stop?: Expr;
	step?: Expr;
	span: Span;
}

export type Expr = { span: Span } & (
	| { type: 'name'; name: string }
	| { type: 'num'; value: number; float: boolean }
	| { type: 'str'; value: string }
	| { type: 'const'; value: boolean | null }
	| { type: 'list'; items: Expr[] }
	| { type: 'dict'; entries: { key: Expr; value: Expr }[] }
	| { type: 'tuple'; items: Expr[] }
	| { type: 'attr'; object: Expr; name: string; nameSpan: Span }
	| { type: 'call'; func: Expr; args: Expr[]; kwargs: { name: string; value: Expr }[] }
	| { type: 'subscript'; object: Expr; keys: (Expr | Slice)[] }
	| { type: 'binop'; op: BinOp; left: Expr; right: Expr }
	| { type: 'unary'; op: '-' | '+' | '~' | 'not'; operand: Expr }
	| { type: 'compare'; left: Expr; ops: { op: CmpOp; right: Expr }[] }
	| { type: 'boolop'; op: 'and' | 'or'; values: Expr[] }
	| { type: 'lambda'; params: string[]; body: Expr }
);

// --- lexer ---

type TokType = 'name' | 'num' | 'str' | 'op' | 'end';
interface Token {
	type: TokType;
	text: string;
	value?: string | number;
	float?: boolean;
	start: number;
	end: number;
}

const KEYWORDS = new Set([
	'and',
	'or',
	'not',
	'in',
	'is',
	'lambda',
	'True',
	'False',
	'None',
	'if',
	'else',
	'for'
]);
const OPS = [
	'**',
	'//',
	'==',
	'!=',
	'<=',
	'>=',
	'+',
	'-',
	'*',
	'/',
	'%',
	'<',
	'>',
	'&',
	'|',
	'^',
	'~',
	'(',
	')',
	'[',
	']',
	'{',
	'}',
	',',
	'.',
	':',
	'='
];

function lex(code: string, query: boolean): Token[] {
	const tokens: Token[] = [];
	let i = 0;
	let depth = 0;
	while (i < code.length) {
		const c = code[i];
		if (c === '#') {
			while (i < code.length && code[i] !== '\n') i++;
			continue;
		}
		if (c === '\n') {
			// Outside brackets a line break ends the expression: only one is allowed.
			if (depth === 0 && code.slice(i).trim() !== '' && !code.slice(i).trim().startsWith('#'))
				throw new TeachError(
					'unsupported',
					'one expression only (wrap a multi-line chain in parentheses)'
				);
			i++;
			continue;
		}
		if (/\s/.test(c) || (c === '\\' && code[i + 1] === '\n')) {
			i += c === '\\' ? 2 : 1;
			continue;
		}
		const start = i;
		if (/[A-Za-z_]/.test(c)) {
			while (i < code.length && /\w/.test(code[i])) i++;
			// String prefixes: f-strings and bytes are not part of the subset.
			if (/^[fFbB]$|^(rf|fr|rb|br)$/i.test(code.slice(start, i)) && /['"]/.test(code[i] ?? ''))
				throw new TeachError('unsupported', 'f-strings and byte strings');
			if (/^[rR]$/.test(code.slice(start, i)) && /['"]/.test(code[i] ?? '')) {
				const s = readString(code, i, true);
				tokens.push({
					type: 'str',
					text: code.slice(start, s.end),
					value: s.value,
					start,
					end: s.end
				});
				i = s.end;
				continue;
			}
			tokens.push({ type: 'name', text: code.slice(start, i), start, end: i });
			continue;
		}
		if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] ?? ''))) {
			const m = /^(\d[\d_]*)?(\.\d*)?([eE][+-]?\d+)?/.exec(code.slice(i))!;
			const text = m[0];
			i += text.length;
			if (/[A-Za-z_]/.test(code[i] ?? ''))
				throw new TeachError('syntax', `invalid number literal: ${code.slice(start, i + 1)}`);
			const float = text.includes('.') || /[eE]/.test(text);
			tokens.push({
				type: 'num',
				text,
				value: Number(text.replaceAll('_', '')),
				float,
				start,
				end: i
			});
			continue;
		}
		if (c === '"' || c === "'") {
			const s = readString(code, i, false);
			tokens.push({
				type: 'str',
				text: code.slice(start, s.end),
				value: s.value,
				start,
				end: s.end
			});
			i = s.end;
			continue;
		}
		if (query && (c === '@' || c === '`'))
			throw new TeachError('unsupported', c === '@' ? '@variables in query()' : 'backtick names');
		const op = OPS.find((o) => code.startsWith(o, i));
		if (!op) throw new TeachError('syntax', `invalid character '${c}'`);
		// query() rewrites & and | to `and` and `or` before parsing, so they bind loosely there.
		if (query && (op === '&' || op === '|')) {
			i += 1;
			tokens.push({ type: 'name', text: op === '&' ? 'and' : 'or', start, end: i });
			continue;
		}
		if (op === '(' || op === '[' || op === '{') depth++;
		if (op === ')' || op === ']' || op === '}') depth--;
		i += op.length;
		tokens.push({ type: 'op', text: op, start, end: i });
	}
	tokens.push({ type: 'end', text: '', start: code.length, end: code.length });
	return tokens;
}

function readString(code: string, at: number, raw: boolean): { value: string; end: number } {
	const q = code[at];
	if (code.startsWith(q.repeat(3), at))
		throw new TeachError('unsupported', 'triple-quoted strings');
	let i = at + 1;
	let value = '';
	while (i < code.length && code[i] !== q) {
		if (code[i] === '\n') break;
		if (code[i] === '\\' && !raw) {
			const n = code[i + 1];
			const map: Record<string, string> = { n: '\n', t: '\t', '\\': '\\', "'": "'", '"': '"' };
			value += map[n] ?? `\\${n}`;
			i += 2;
			continue;
		}
		value += code[i++];
	}
	if (code[i] !== q) throw new TeachError('syntax', 'unterminated string literal');
	return { value, end: i + 1 };
}

// --- parser ---

class Parser {
	private pos = 0;
	constructor(
		private tokens: Token[],
		private code: string
	) {}

	private get tok(): Token {
		return this.tokens[this.pos];
	}
	private isOp(text: string): boolean {
		return this.tok.type === 'op' && this.tok.text === text;
	}
	private isKw(text: string): boolean {
		return this.tok.type === 'name' && this.tok.text === text;
	}
	private atEnd(): boolean {
		return this.tok.type === 'end';
	}
	private next(): Token {
		return this.tokens[this.pos++];
	}
	private expectOp(text: string): Token {
		if (!this.isOp(text)) this.fail(`expected '${text}'`);
		return this.next();
	}
	private fail(message: string): never {
		const t = this.tok;
		const near = t.type === 'end' ? 'at the end' : `near '${t.text}'`;
		throw new TeachError('syntax', `${message} ${near}`);
	}
	private span(start: number): Span {
		return { start, end: this.tokens[this.pos - 1].end };
	}

	parseAll(): Expr {
		if (this.atEnd()) this.fail('empty code');
		const e = this.expr();
		if (this.isOp('=') && e.type === 'name')
			throw new TeachError('unsupported', 'assignments (write only the expression)');
		if (!this.atEnd()) this.fail('unexpected text');
		return e;
	}

	/** expr: lambda | or_test */
	expr(): Expr {
		if (this.isKw('lambda')) {
			const start = this.next().start;
			const params: string[] = [];
			while (!this.isOp(':')) {
				if (this.tok.type !== 'name' || KEYWORDS.has(this.tok.text))
					this.fail('expected a parameter');
				params.push(this.next().text);
				if (!this.isOp(':')) this.expectOp(',');
			}
			this.next();
			const body = this.expr();
			return { type: 'lambda', params, body, span: this.span(start) };
		}
		const e = this.orTest();
		if (this.isKw('if'))
			throw new TeachError('unsupported', 'conditional expressions (x if c else y)');
		return e;
	}

	private orTest(): Expr {
		return this.boolChain('or', () => this.andTest());
	}
	private andTest(): Expr {
		return this.boolChain('and', () => this.notTest());
	}
	private boolChain(op: 'and' | 'or', operand: () => Expr): Expr {
		const start = this.tok.start;
		const first = operand();
		if (!this.isKw(op)) return first;
		const values = [first];
		while (this.isKw(op)) {
			this.next();
			values.push(operand());
		}
		return { type: 'boolop', op, values, span: this.span(start) };
	}
	private notTest(): Expr {
		if (this.isKw('not')) {
			const start = this.next().start;
			const operand = this.notTest();
			return { type: 'unary', op: 'not', operand, span: this.span(start) };
		}
		return this.comparison();
	}
	private cmpOp(): CmpOp | null {
		const t = this.tok;
		if (t.type === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(t.text)) {
			this.next();
			return t.text as CmpOp;
		}
		if (this.isKw('in')) {
			this.next();
			return 'in';
		}
		if (this.isKw('not') && this.tokens[this.pos + 1]?.text === 'in') {
			this.pos += 2;
			return 'not in';
		}
		if (this.isKw('is')) {
			this.next();
			if (this.isKw('not')) {
				this.next();
				return 'is not';
			}
			return 'is';
		}
		return null;
	}
	private comparison(): Expr {
		const start = this.tok.start;
		const left = this.binary(0);
		const ops: { op: CmpOp; right: Expr }[] = [];
		for (let op = this.cmpOp(); op; op = this.cmpOp()) ops.push({ op, right: this.binary(0) });
		return ops.length ? { type: 'compare', left, ops, span: this.span(start) } : left;
	}

	// Binary operators by Python precedence, lowest first. `**` is handled in power().
	private static LEVELS: BinOp[][] = [['|'], ['^'], ['&'], ['+', '-'], ['*', '/', '//', '%']];
	private binary(level: number): Expr {
		if (level === Parser.LEVELS.length) return this.unary();
		const start = this.tok.start;
		let left = this.binary(level + 1);
		while (this.tok.type === 'op' && (Parser.LEVELS[level] as string[]).includes(this.tok.text)) {
			const op = this.next().text as BinOp;
			const right = this.binary(level + 1);
			left = { type: 'binop', op, left, right, span: this.span(start) };
		}
		return left;
	}
	private unary(): Expr {
		if (this.isOp('-') || this.isOp('+') || this.isOp('~')) {
			const t = this.next();
			const operand = this.unary();
			return { type: 'unary', op: t.text as '-' | '+' | '~', operand, span: this.span(t.start) };
		}
		return this.power();
	}
	private power(): Expr {
		const start = this.tok.start;
		const base = this.postfix();
		if (!this.isOp('**')) return base;
		this.next();
		const exp = this.unary(); // right-associative, binds tighter than unary on the left only
		return { type: 'binop', op: '**', left: base, right: exp, span: this.span(start) };
	}

	private postfix(): Expr {
		const start = this.tok.start;
		let e = this.atom();
		for (;;) {
			if (this.isOp('.')) {
				this.next();
				const t = this.tok;
				if (t.type !== 'name') this.fail('expected a name after "."');
				this.next();
				e = {
					type: 'attr',
					object: e,
					name: t.text,
					nameSpan: { start: t.start, end: t.end },
					span: this.span(start)
				};
			} else if (this.isOp('(')) {
				this.next();
				const args: Expr[] = [];
				const kwargs: { name: string; value: Expr }[] = [];
				while (!this.isOp(')')) {
					if (this.isOp('*') || this.isOp('**'))
						throw new TeachError('unsupported', '*args and **kwargs');
					if (this.tok.type === 'name' && this.tokens[this.pos + 1]?.text === '=') {
						const name = this.next().text;
						this.next();
						kwargs.push({ name, value: this.expr() });
					} else {
						if (kwargs.length) this.fail('positional argument after a keyword argument');
						args.push(this.expr());
					}
					if (!this.isOp(')')) this.expectOp(',');
				}
				this.next();
				e = { type: 'call', func: e, args, kwargs, span: this.span(start) };
			} else if (this.isOp('[')) {
				this.next();
				const keys: (Expr | Slice)[] = [];
				do {
					if (keys.length) this.next();
					if (this.isOp(']')) break;
					keys.push(this.subscriptItem());
				} while (this.isOp(','));
				this.expectOp(']');
				if (!keys.length) this.fail('empty subscript');
				e = { type: 'subscript', object: e, keys, span: this.span(start) };
			} else return e;
		}
	}
	private subscriptItem(): Expr | Slice {
		const start = this.tok.start;
		const part = () =>
			this.isOp(':') || this.isOp(']') || this.isOp(',') ? undefined : this.expr();
		const first = part();
		if (!this.isOp(':')) {
			if (!first) this.fail('expected an expression');
			return first;
		}
		this.next();
		const stop = part();
		let step: Expr | undefined;
		if (this.isOp(':')) {
			this.next();
			step = part();
		}
		return { type: 'slice', start: first, stop, step, span: this.span(start) };
	}

	private atom(): Expr {
		const t = this.tok;
		const start = t.start;
		if (t.type === 'num') {
			this.next();
			return { type: 'num', value: t.value as number, float: !!t.float, span: this.span(start) };
		}
		if (t.type === 'str') {
			this.next();
			let value = t.value as string;
			// Adjacent string literals concatenate.
			while (this.tok.type === 'str') value += this.next().value as string;
			return { type: 'str', value, span: this.span(start) };
		}
		if (t.type === 'name') {
			if (t.text === 'True' || t.text === 'False' || t.text === 'None') {
				this.next();
				const value = t.text === 'None' ? null : t.text === 'True';
				return { type: 'const', value, span: this.span(start) };
			}
			if (KEYWORDS.has(t.text)) this.fail('unexpected keyword');
			this.next();
			return { type: 'name', name: t.text, span: this.span(start) };
		}
		if (this.isOp('(')) {
			this.next();
			if (this.isOp(')')) {
				this.next();
				return { type: 'tuple', items: [], span: this.span(start) };
			}
			const first = this.expr();
			if (this.isOp(',')) {
				const items = [first];
				while (this.isOp(',')) {
					this.next();
					if (this.isOp(')')) break;
					items.push(this.expr());
				}
				this.expectOp(')');
				return { type: 'tuple', items, span: this.span(start) };
			}
			if (this.isKw('for')) throw new TeachError('unsupported', 'generator expressions');
			this.expectOp(')');
			// Keep the inner node, but let its span cover the parentheses (for highlighting).
			return { ...first, span: this.span(start) };
		}
		if (this.isOp('[')) {
			this.next();
			const items: Expr[] = [];
			while (!this.isOp(']')) {
				items.push(this.expr());
				if (this.isKw('for')) throw new TeachError('unsupported', 'list comprehensions');
				if (!this.isOp(']')) this.expectOp(',');
			}
			this.next();
			return { type: 'list', items, span: this.span(start) };
		}
		if (this.isOp('{')) {
			this.next();
			const entries: { key: Expr; value: Expr }[] = [];
			while (!this.isOp('}')) {
				if (this.isOp('**')) throw new TeachError('unsupported', '**unpacking in a dict');
				const key = this.expr();
				if (!this.isOp(':')) {
					if (this.isKw('for')) throw new TeachError('unsupported', 'comprehensions');
					throw new TeachError('unsupported', 'sets');
				}
				this.next();
				entries.push({ key, value: this.expr() });
				if (this.isKw('for')) throw new TeachError('unsupported', 'comprehensions');
				if (!this.isOp('}')) this.expectOp(',');
			}
			this.next();
			return { type: 'dict', entries, span: this.span(start) };
		}
		this.fail('expected an expression');
	}

	/** The source text of a span. */
	text(span: Span): string {
		return this.code.slice(span.start, span.end);
	}
}

/**
 * Parses one Python expression. Throws TeachError('syntax' | 'unsupported'). `query`: parse the
 * string of `DataFrame.query()`, where `&` and `|` mean `and` and `or` (pandas rewrites them).
 */
export function parse(code: string, { query = false }: { query?: boolean } = {}): Expr {
	return new Parser(lex(code, query), code).parseAll();
}
