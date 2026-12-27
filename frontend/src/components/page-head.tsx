/** Заголовок внутренней страницы: строка поднимается из-под края, пояснение проявляется следом. */
export function PageHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="pt-8 pb-10 sm:pt-14 sm:pb-12">
      <h1 className="text-[min(11vw,4.5rem)] leading-none font-extrabold tracking-[-0.04em]">
        <span className="line-mask">
          <span className="line-rise">{title}</span>
        </span>
      </h1>
      {children && (
        <div className="appear mt-5 max-w-2xl text-lg text-soft sm:text-xl" style={{ animationDelay: "200ms" }}>
          {children}
        </div>
      )}
    </div>
  );
}
