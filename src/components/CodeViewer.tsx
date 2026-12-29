import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ProgrammingLanguage } from '../shared/types';
import { LANGUAGE_LABELS } from '../shared/types';
import { renderHighlightedToken, tokenizeLine } from './CodeEditor';

interface CodeViewerProps {
  code: string;
  language: ProgrammingLanguage;
  title?: string;
  maxHeightClass?: string;
}

export function CodeViewer({
  code,
  language,
  title,
  maxHeightClass = 'max-h-[420px]',
}: CodeViewerProps) {
  const [copied, setCopied] = useState(false);
  const lines = useMemo(() => code.replace(/\r\n/g, '\n').split('\n'), [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard denial
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[#1E293B] bg-[#0D1424]">
      <div className="flex items-center justify-between border-b border-[#1E293B] bg-[#111827] px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="font-medium text-slate-200">{title ?? 'Output Code'}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">{LANGUAGE_LABELS[language]}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="tabular-nums text-slate-500">
            {lines.length} {lines.length === 1 ? 'line' : 'lines'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#334155] bg-[#0B1120] px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-[#3B82F6] hover:text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy Code'}
        </button>
      </div>

      <div className={`overflow-auto ${maxHeightClass}`}>
        <div className="flex min-w-max py-3.5">
          <div
            aria-hidden="true"
            className="code-editor-layer w-11 shrink-0 select-none border-r border-[#1E293B] pr-3 text-right tabular-nums text-[#475569]"
          >
            {lines.map((_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>
          <pre className="code-editor-layer flex-1 pl-4 pr-6 text-[#E2E8F0]">
            <code>
              {lines.map((line, idx) => {
                const tokens = tokenizeLine(line, language);
                return (
                  <div key={idx}>
                    {line.length === 0
                      ? '\u00A0'
                      : tokens.map((token, tIdx) => renderHighlightedToken(token, tIdx))}
                  </div>
                );
              })}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}
