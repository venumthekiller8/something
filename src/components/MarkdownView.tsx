import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Prism from 'prismjs';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-yaml';

interface MarkdownViewProps {
  source: string;
  className?: string;
}

/**
 * Renders trusted, author-controlled markdown. We use react-markdown +
 * remark-gfm for tables, task lists, autolinks. Code blocks are
 * highlighted with Prism after render. Source is trusted (it's our
 * own content) but react-markdown's default no-raw-html behavior is
 * preserved as a defense-in-depth measure.
 */
export function MarkdownView({ source, className = '' }: MarkdownViewProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) Prism.highlightAllUnder(ref.current);
  }, [source]);
  return (
    <div ref={ref} className={`prose-recon ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code(props) {
            const { children, className: cn, ...rest } = props;
            const lang = /language-(\w+)/.exec(cn || '')?.[1];
            return (
              <code
                className={lang ? `language-${lang}` : undefined}
                {...rest}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
