type Rules = { pattern: RegExp; keywords: Set<string>; functions: Set<string> };

const words = (list: string) => new Set(list.split(" "));

const RULES: Record<string, Rules> = {
  zyron: {
    pattern: />>>[\s\S]*?<<<|>>.*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b\d+(?:\.\d+)?(?:e\d+)?\b|[A-Za-z_]\w*/g,
    keywords: words(
      "when maybe else cycle until within stop skip null func give emit true false nil and or not use blueprint this attempt rescue ensure trigger seal async await shl shr",
    ),
    functions: words(
      "show input len type whole real text set span iter next cancel logic rune octet list tuple map vector dynamic callable instance iterator stream module fault task",
    ),
  },
  python: {
    pattern: /#.*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*/g,
    keywords: words("if elif else for while in break continue pass def return yield True False None and or not import class self try except finally raise async await"),
    functions: words("print input len range Exception"),
  },
};

export function Highlight({ code, lang }: { code: string; lang?: string }) {
  const rules = lang ? RULES[lang] : undefined;
  if (!rules) return code;
  const parts: React.ReactNode[] = [];
  let end = 0;
  for (const match of code.matchAll(rules.pattern)) {
    const token = match[0];
    const kind = /^(>>|#)/.test(token)
      ? "com"
      : /^["']/.test(token)
        ? "str"
        : /^\d/.test(token)
          ? "num"
          : rules.keywords.has(token)
            ? "key"
            : rules.functions.has(token)
              ? "fn"
              : null;
    if (!kind) continue;
    parts.push(code.slice(end, match.index));
    parts.push(
      <span key={match.index} className={`tok-${kind}`}>
        {token}
      </span>,
    );
    end = match.index + token.length;
  }
  parts.push(code.slice(end));
  return parts;
}
