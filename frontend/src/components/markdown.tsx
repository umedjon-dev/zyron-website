import Link from "next/link";
import { isValidElement, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { headingId } from "@/lib/headings";
import { CodeBlock } from "./code-block";

const plain = (node: ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(plain).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return plain(node.props.children);
  return "";
};

/** HTML внутри текста не выполняется: react-markdown выводит его как обычный текст. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: (props) => <h2 id={headingId(plain(props.children))}>{props.children}</h2>,
          h2: (props) => <h2 id={headingId(plain(props.children))}>{props.children}</h2>,
          a: ({ href = "", children: text }) =>
            href.startsWith("/") && !href.startsWith("/api/") ? <Link href={href}>{text}</Link> : <a href={href}>{text}</a>,
          // Картинки приходят из админки, их размеры заранее неизвестны.
          // eslint-disable-next-line @next/next/no-img-element
          img: ({ src, alt }) => <img src={src} alt={alt ?? ""} loading="lazy" />,
          table: (props) => (
            <div className="table-wrap">
              <table>{props.children}</table>
            </div>
          ),
          pre: (props) => {
            const code = props.children;
            if (!isValidElement<{ className?: string; children?: ReactNode }>(code)) return <pre>{code}</pre>;
            return (
              <CodeBlock
                code={plain(code.props.children).replace(/\n$/, "")}
                lang={code.props.className?.replace("language-", "")}
              />
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
