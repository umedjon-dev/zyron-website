import { DocsNav } from "@/components/docs-nav";
import { DOC_GROUPS } from "@/lib/docs";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid gap-x-8 pt-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <DocsNav groups={DOC_GROUPS} />
      {children}
    </div>
  );
}
