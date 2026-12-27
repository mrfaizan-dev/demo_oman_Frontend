'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import { safeImageUrl } from '@/lib/wholesale-utils';

export interface FormattedAnswerProps {
  text: string;
  rtl?: boolean;
  variant?: 'light' | 'dark';
}

/**
 * Normalizes minor markdown formatting quirks returned by LLM/JSON payloads
 * (such as escaped "\n" sequences or missing space after heading "#" hashes)
 * so the Markdown compiler renders clean formatted output without raw markers.
 */
export function normalizeAnswerMarkdown(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\r\n/g, '\n')
    // Convert literal escaped newlines if an answer string was double-encoded
    .replace(/\\n/g, '\n')
    // Ensure ATX headings like "###Heading" get a space so they compile as headings
    .replace(/^(#{1,6})([^\s#])/gm, '$1 $2')
    // Convert Unicode bullet glyphs at line starts into standard markdown list items
    .replace(/^[•·]\s+/gm, '- ')
    // Collapse excessive consecutive blank lines
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function FormattedAnswer({
  text,
  rtl = false,
  variant = 'light',
}: FormattedAnswerProps) {
  const isDark = variant === 'dark';
  const normalized = normalizeAnswerMarkdown(text);

  const linkClass = isDark
    ? 'font-medium text-[#53BDEB] underline decoration-[#53BDEB]/50 underline-offset-2 hover:text-[#7FD1F5]'
    : 'font-medium text-forest underline decoration-forest/40 underline-offset-2 hover:text-forest-deep';

  const strongClass = isDark ? 'font-bold text-white' : 'font-bold text-ink';
  const headingClass = isDark
    ? 'font-bold leading-snug text-white mt-2.5 mb-1 first:mt-0'
    : 'font-bold leading-snug text-forest-deep mt-2.5 mb-1 first:mt-0';
  const codeClass = isDark
    ? 'rounded bg-black/30 px-1.5 py-0.5 font-mono text-[0.9em] text-[#25D366]'
    : 'rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[0.9em] text-forest-deep';
  const blockquoteClass = isDark
    ? 'my-2 border-s-2 border-[#00A884] ps-3 text-[#AEBAC1]'
    : 'my-2 border-s-2 border-forest ps-3 text-ink-secondary';
  const borderClass = isDark ? 'border-white/15' : 'border-line';
  const thClass = isDark
    ? 'bg-white/5 px-2.5 py-1.5 text-start font-semibold text-white'
    : 'bg-surface-muted px-2.5 py-1.5 text-start font-semibold text-ink';

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className={`break-words leading-relaxed ${
        isDark ? 'text-[14.2px] text-[#E9EDEF]' : 'text-[15px] text-ink'
      }`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
          h1: ({ children }) => (
            <h3 className={`${headingClass} ${isDark ? 'text-[16px]' : 'text-[17px]'}`}>
              {children}
            </h3>
          ),
          h2: ({ children }) => (
            <h4 className={`${headingClass} ${isDark ? 'text-[15px]' : 'text-[16px]'}`}>
              {children}
            </h4>
          ),
          h3: ({ children }) => (
            <h5 className={`${headingClass} ${isDark ? 'text-[14.5px]' : 'text-[15px]'}`}>
              {children}
            </h5>
          ),
          h4: ({ children }) => <h6 className={`${headingClass} text-[14.5px]`}>{children}</h6>,
          h5: ({ children }) => <h6 className={`${headingClass} text-[14px]`}>{children}</h6>,
          h6: ({ children }) => <h6 className={`${headingClass} text-[14px]`}>{children}</h6>,
          strong: ({ children }) => <strong className={strongClass}>{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          del: ({ children }) => <del className="line-through opacity-75">{children}</del>,
          ul: ({ children }) => (
            <ul className="my-2 list-disc space-y-1 ps-5 last:mb-0">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 list-decimal space-y-1 ps-5 last:mb-0">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className={blockquoteClass}>{children}</blockquote>
          ),
          hr: () => <hr className={`my-2.5 border-0 border-t ${borderClass}`} />,
          code: ({ className, children }) => {
            const isBlock = Boolean(className);
            if (isBlock) {
              return (
                <code className="block overflow-x-auto rounded-lg bg-black/85 p-3 font-mono text-[12.5px] leading-relaxed text-[#E9EDEF]">
                  {children}
                </code>
              );
            }
            return <code className={codeClass}>{children}</code>;
          },
          pre: ({ children }) => <pre className="my-2 overflow-x-auto last:mb-0">{children}</pre>,
          a: ({ href, children }) => {
            const safeHref = safeImageUrl(href);
            if (!safeHref) return <span>{children}</span>;
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                {children}
              </a>
            );
          },
          table: ({ children }) => (
            <div className={`my-2 overflow-x-auto rounded-lg border ${borderClass}`}>
              <table className="w-full border-collapse text-[13px] tabular-nums">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead className={`border-b ${borderClass}`}>{children}</thead>,
          tr: ({ children }) => <tr className={`border-b last:border-b-0 ${borderClass}`}>{children}</tr>,
          th: ({ children }) => <th className={thClass}>{children}</th>,
          td: ({ children }) => <td className="px-2.5 py-1.5 align-top">{children}</td>,
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
