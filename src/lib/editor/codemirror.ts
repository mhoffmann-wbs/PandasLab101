// CodeMirror setup for the SQL and Python panels. Imported dynamically (client only).
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { MySQL, PostgreSQL, SQLite, sql } from '@codemirror/lang-sql';
import {
	HighlightStyle,
	bracketMatching,
	indentUnit,
	syntaxHighlighting
} from '@codemirror/language';
import { Compartment, EditorState, Prec, type Extension } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, placeholder } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import type { Dialect } from '#lib/sql/types.ts';

const langs = { postgres: PostgreSQL, sqlite: SQLite, mysql: MySQL };

// Colours come from the theme tokens, so light/dark switch without reconfiguring.
const highlight = HighlightStyle.define([
	{ tag: tags.keyword, color: 'var(--code-keyword)', fontWeight: '600' },
	{ tag: [tags.string, tags.special(tags.string)], color: 'var(--code-string)' },
	{ tag: [tags.number, tags.bool, tags.null], color: 'var(--code-number)' },
	{ tag: [tags.function(tags.variableName), tags.typeName], color: 'var(--code-title)' },
	{ tag: [tags.lineComment, tags.blockComment], color: 'var(--muted)', fontStyle: 'italic' }
]);

const theme = EditorView.theme({
	'&': { fontSize: '0.92rem', background: 'var(--surface)', color: 'var(--ink)' },
	'&.cm-focused': { outline: '2px solid var(--accent)', outlineOffset: '-1px' },
	'.cm-content': { fontFamily: 'var(--mono)', padding: '0.5rem 0', caretColor: 'var(--ink)' },
	'.cm-gutters': {
		background: 'var(--surface-2)',
		color: 'var(--muted)',
		border: 'none',
		fontFamily: 'var(--mono)'
	},
	'.cm-cursor': { borderLeftColor: 'var(--ink)' },
	'&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
		background: 'color-mix(in srgb, var(--accent) 25%, transparent) !important'
	},
	'.cm-matchingBracket': { background: 'color-mix(in srgb, var(--accent) 20%, transparent)' }
});

export interface SqlEditor {
	view: EditorView;
	setDialect(d: Dialect): void;
	setText(text: string): void;
	getText(): string;
	destroy(): void;
}

interface EditorOptions {
	parent: HTMLElement;
	text: string;
	label: string;
	onRun: () => void;
	onChange: (text: string) => void;
}

/** What both editors share: line numbers, history, Ctrl/⌘+Enter runs, theme, change events. */
function createEditor(opts: EditorOptions, extensions: Extension[]): EditorView {
	const run = () => {
		opts.onRun();
		return true;
	};
	return new EditorView({
		parent: opts.parent,
		state: EditorState.create({
			doc: opts.text,
			extensions: [
				lineNumbers(),
				history(),
				bracketMatching(),
				// Mod is ⌘ on macOS; Ctrl-Enter too, so the button's "Ctrl + Enter" holds everywhere.
				Prec.highest(keymap.of(['Mod-Enter', 'Ctrl-Enter'].map((key) => ({ key, run })))),
				keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
				...extensions,
				syntaxHighlighting(highlight),
				theme,
				EditorView.lineWrapping,
				EditorView.contentAttributes.of({ 'aria-label': opts.label }),
				EditorView.updateListener.of((u) => {
					if (u.docChanged) opts.onChange(u.state.doc.toString());
				})
			]
		})
	});
}

function replaceAll(view: EditorView, text: string) {
	view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
}

export function createSqlEditor(opts: EditorOptions & { dialect: Dialect }): SqlEditor {
	const language = new Compartment();
	const view = createEditor(opts, [
		language.of(sql({ dialect: langs[opts.dialect], upperCaseKeywords: true })),
		placeholder('SELECT …')
	]);
	return {
		view,
		setDialect(d) {
			view.dispatch({
				effects: language.reconfigure(sql({ dialect: langs[d], upperCaseKeywords: true }))
			});
		},
		setText: (text) => replaceAll(view, text),
		getText: () => view.state.doc.toString(),
		destroy: () => view.destroy()
	};
}

export interface PythonEditor {
	view: EditorView;
	setText(text: string): void;
	destroy(): void;
}

export function createPythonEditor(opts: EditorOptions): PythonEditor {
	// Python indents with four spaces; the default indent unit is two.
	const view = createEditor(opts, [python(), indentUnit.of('    ')]);
	return { view, setText: (text) => replaceAll(view, text), destroy: () => view.destroy() };
}
