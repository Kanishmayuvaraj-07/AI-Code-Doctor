import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import type { ProgrammingLanguage } from '../shared/types';
import { LANGUAGE_LABELS } from '../shared/types';

type TokenType =
  | 'plain'
  | 'keyword'
  | 'string'
  | 'comment'
  | 'number'
  | 'type'
  | 'func';

interface Token {
  type: TokenType;
  value: string;
}

const KEYWORDS_BY_LANG: Record<ProgrammingLanguage, Set<string>> = {
  python: new Set([
    'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or',
    'import', 'from', 'as', 'class', 'try', 'except', 'finally', 'raise', 'with',
    'pass', 'break', 'continue', 'lambda', 'yield', 'True', 'False', 'None', 'is',
    'async', 'await', 'global', 'nonlocal', 'assert', 'del',
  ]),
  javascript: new Set([
    'function', 'const', 'let', 'var', 'return', 'if', 'else', 'for', 'while', 'do',
    'switch', 'case', 'default', 'break', 'continue', 'new', 'class', 'extends',
    'import', 'export', 'from', 'try', 'catch', 'finally', 'throw', 'async', 'await',
    'true', 'false', 'null', 'undefined', 'this', 'typeof', 'instanceof', 'of', 'in',
  ]),
  java: new Set([
    'public', 'private', 'protected', 'static', 'final', 'void', 'class', 'interface',
    'extends', 'implements', 'new', 'return', 'if', 'else', 'for', 'while', 'do',
    'switch', 'case', 'default', 'break', 'continue', 'try', 'catch', 'finally',
    'throw', 'throws', 'import', 'package', 'true', 'false', 'null', 'this', 'super',
    'boolean', 'int', 'long', 'double', 'float', 'char', 'byte', 'short',
  ]),
  cpp: new Set([
    'include', 'using', 'namespace', 'int', 'long', 'double', 'float', 'char', 'bool',
    'void', 'auto', 'const', 'static', 'return', 'if', 'else', 'for', 'while', 'do',
    'switch', 'case', 'default', 'break', 'continue', 'class', 'struct', 'public',
    'private', 'protected', 'template', 'typename', 'new', 'delete', 'true', 'false',
    'nullptr', 'try', 'catch', 'throw', 'size_t', 'std',
  ]),
};

const BUILTIN_TYPES = new Set([
  'String', 'Integer', 'Double', 'Boolean', 'List', 'Map', 'Set', 'Deque', 'ArrayDeque',
  'System', 'Math', 'Console', 'Promise', 'Array', 'Object', 'Error', 'ValueError',
  'IllegalStateException', 'vector', 'string', 'cout', 'cin', 'endl', 'print', 'len',
  'range', 'console', 'setTimeout', 'clearTimeout',
]);

export function tokenizeLine(line: string, language: ProgrammingLanguage): Token[] {
  const keywords = KEYWORDS_BY_LANG[language];
  const tokens: Token[] = [];
  let i = 0;

  while (i < line.length) {
    const rest = line.slice(i);

    // Line comments
    if (
      (language === 'python' && line[i] === '#') ||
      (language !== 'python' && rest.startsWith('//'))
    ) {
      tokens.push({ type: 'comment', value: rest });
      break;
    }

    // C++ preprocessor directive
    if (language === 'cpp' && i === 0 && line.trimStart().startsWith('#')) {
      tokens.push({ type: 'keyword', value: line });
      break;
    }

    // Strings (single, double, backtick)
    const ch = line[i];
    if (ch === '"' || ch === "'" || (language === 'javascript' && ch === '`')) {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === ch) {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ type: 'string', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[a-zA-Z_]/.test(line[i - 1]))) {
      let j = i + 1;
      while (j < line.length && /[0-9._]/.test(line[j])) j += 1;
      tokens.push({ type: 'number', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Identifiers / keywords
    if (/[a-zA-Z_@]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[a-zA-Z0-9_]/.test(line[j])) j += 1;
      const word = line.slice(i, j);
      if (word.startsWith('@') && language === 'python') {
        tokens.push({ type: 'type', value: word });
      } else if (keywords.has(word)) {
        tokens.push({ type: 'keyword', value: word });
      } else if (BUILTIN_TYPES.has(word)) {
        tokens.push({ type: 'type', value: word });
      } else if (line[j] === '(') {
        tokens.push({ type: 'func', value: word });
      } else {
        tokens.push({ type: 'plain', value: word });
      }
      i = j;
      continue;
    }

    // Whitespace or punctuation
    let j = i + 1;
    while (j < line.length && !/[a-zA-Z0-9_@"'`#/]/.test(line[j])) j += 1;
    tokens.push({ type: 'plain', value: line.slice(i, j) });
    i = j;
  }

  return tokens;
}

export function renderHighlightedToken(token: Token, key: number): ReactNode {
  switch (token.type) {
    case 'keyword':
      return (
        <span key={key} className="text-[#A78BFA]">
          {token.value}
        </span>
      );
    case 'string':
      return (
        <span key={key} className="text-[#6EE7B7]">
          {token.value}
        </span>
      );
    case 'comment':
      return (
        <span key={key} className="italic text-[#64748B]">
          {token.value}
        </span>
      );
    case 'number':
      return (
        <span key={key} className="text-[#FCD34D]">
          {token.value}
        </span>
      );
    case 'type':
      return (
        <span key={key} className="text-[#67E8F9]">
          {token.value}
        </span>
      );
    case 'func':
      return (
        <span key={key} className="text-[#60A5FA]">
          {token.value}
        </span>
      );
    default:
      return <span key={key}>{token.value}</span>;
  }
}

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: ProgrammingLanguage;
  onLanguageChange: (language: ProgrammingLanguage) => void;
  highlightedLines?: number[];
  onLoadSample?: () => void;
  placeholder?: string;
  minHeightClass?: string;
}

export function CodeEditor({
  value,
  onChange,
  language,
  onLanguageChange,
  highlightedLines = [],
  onLoadSample,
  placeholder = 'Paste your code here...',
  minHeightClass = 'min-h-[340px]',
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const lines = useMemo(() => value.split('\n'), [value]);
  const errorLineSet = useMemo(() => new Set(highlightedLines), [highlightedLines]);

  const handleScroll = () => {
    const el = textareaRef.current;
    if (!el) return;
    if (preRef.current) {
      preRef.current.scrollTop = el.scrollTop;
      preRef.current.scrollLeft = el.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = el.scrollTop;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const indent = '    ';
      const nextValue = value.slice(0, start) + indent + value.slice(end);
      onChange(nextValue);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + indent.length;
          textareaRef.current.selectionEnd = start + indent.length;
        }
      });
    }
  };

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard denied in restricted iframe
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[#1E293B] bg-[#0D1424]">
      {/* Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] bg-[#111827] px-4 py-2.5">
        <div className="flex items-center gap-1 rounded-lg bg-[#0B1120] p-1">
          {(['python', 'javascript', 'java', 'cpp'] as ProgrammingLanguage[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onLanguageChange(lang)}
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                language === lang
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-400 hover:bg-[#1E293B] hover:text-slate-200'
              }`}
            >
              {LANGUAGE_LABELS[lang]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {onLoadSample && (
            <button
              type="button"
              onClick={onLoadSample}
              className="whitespace-nowrap shrink-0 rounded-md border border-[#334155] px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:border-[#3B82F6] hover:text-white"
            >
              Load Sample
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            disabled={!value}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-[#1E293B] hover:text-white disabled:opacity-40"
            aria-label="Copy source code"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => onChange('')}
            disabled={!value}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-300 disabled:opacity-40"
            aria-label="Clear editor"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Editor Surface */}
      <div className={`relative flex max-h-[520px] flex-1 overflow-hidden ${minHeightClass}`}>
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="code-editor-layer w-12 shrink-0 select-none overflow-hidden border-r border-[#1E293B] bg-[#0B1120] py-4 pr-3 text-right tabular-nums text-[#475569]"
        >
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const isError = errorLineSet.has(lineNum);
            return (
              <div
                key={lineNum}
                className={isError ? 'font-semibold text-red-400' : ''}
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        {/* Highlighted Underlay + Editable Textarea */}
        <div className="relative flex-1 overflow-hidden">
          <div
            ref={preRef}
            aria-hidden="true"
            className="code-editor-layer pointer-events-none absolute inset-0 overflow-hidden py-4 pl-4 pr-6 text-[#E2E8F0]"
          >
            {lines.map((line, idx) => {
              const lineNum = idx + 1;
              const isError = errorLineSet.has(lineNum);
              const tokens = tokenizeLine(line, language);
              return (
                <div
                  key={idx}
                  className={
                    isError
                      ? '-ml-4 -mr-6 bg-red-500/12 pl-4 pr-6'
                      : ''
                  }
                >
                  {line.length === 0
                    ? '\u00A0'
                    : tokens.map((token, tIdx) => renderHighlightedToken(token, tIdx))}
                </div>
              );
            })}
          </div>

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label={`${LANGUAGE_LABELS[language]} code editor`}
            className="code-editor-layer relative z-10 h-full w-full resize-none overflow-auto bg-transparent py-4 pl-4 pr-6 text-transparent caret-[#60A5FA] placeholder:text-[#475569] focus:outline-none"
          />
        </div>
      </div>

      {/* Subtle Footer Metadata */}
      <div className="flex items-center justify-between border-t border-[#1E293B] bg-[#0B1120] px-4 py-2 text-xs text-[#64748B] tabular-nums">
        <span>
          {LANGUAGE_LABELS[language]} · {lines.length} {lines.length === 1 ? 'line' : 'lines'} · {value.length.toLocaleString()} characters
        </span>
        <span>Tab inserts 4 spaces</span>
      </div>
    </div>
  );
}
