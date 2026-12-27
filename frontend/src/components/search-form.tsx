import { Search } from "lucide-react";
import Form from "next/form";

export function SearchForm({ defaultValue, id, autoFocus }: { defaultValue?: string; id: string; autoFocus?: boolean }) {
  return (
    <Form action="/search" role="search" className="relative w-full">
      <label htmlFor={id} className="sr-only">
        Поиск по сайту
      </label>
      <Search size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-soft" aria-hidden />
      <input
        id={id}
        name="q"
        type="search"
        required
        minLength={2}
        maxLength={100}
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        placeholder="Найти в документации и новостях"
        className="h-14 w-full rounded-full border-2 border-transparent bg-white pr-5 pl-12 text-lg shadow-soft outline-none placeholder:text-soft focus:border-brand"
      />
    </Form>
  );
}
