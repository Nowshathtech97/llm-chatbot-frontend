import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';

import CodeBlock from './CodeBlock';

/**
 * Recursively flattens React nodes into plain text (used for copy).
 */
function nodeToText(node) {
  if (node === null || node === undefined || node === false) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeToText).join('');
  if (typeof node === 'object' && node.props) return nodeToText(node.props.children);
  return '';
}

function PreBlock({ children }) {
  const child = Array.isArray(children) ? children[0] : children;
  const className = child?.props?.className || '';
  const match = /language-([\w-]+)/.exec(className);
  const language = match ? match[1] : '';
  const rawText = nodeToText(children).replace(/\n$/, '');

  return (
    <CodeBlock language={language} rawText={rawText}>
      {children}
    </CodeBlock>
  );
}

const components = {
  pre: PreBlock,
  table({ children }) {
    return (
      <div className="table-wrap">
        <table>{children}</table>
      </div>
    );
  },
  a({ children, ...props }) {
    return (
      <a target="_blank" rel="noreferrer noopener" {...props}>
        {children}
      </a>
    );
  },
};

/**
 * Renders AI responses as sanitised Markdown. Raw HTML is intentionally NOT
 * enabled, so model output can never be executed as HTML.
 */
export default function MarkdownRenderer({ content }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: true, ignoreMissing: true }]]}
        components={components}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}
