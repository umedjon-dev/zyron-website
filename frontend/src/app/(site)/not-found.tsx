import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mt-10 p-8 sm:p-14">
      <h1 className="text-4xl sm:text-6xl">Такой страницы нет</h1>
      <p className="mt-4 max-w-xl text-lg text-soft">Возможно, её удалили или в адресе опечатка. Начните с главной или загляните в документацию.</p>
      <div className="mt-7 flex flex-wrap gap-2.5">
        <Link href="/" className="btn btn-brand">
          На главную
        </Link>
        <Link href="/docs" className="btn btn-plain">
          Документация
        </Link>
      </div>
    </div>
  );
}
