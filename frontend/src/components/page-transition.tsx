import { ViewTransition } from "react";

/** Плавная смена страницы: старая гаснет, новая поднимается на место. */
export const PageTransition = ({ children }: { children: React.ReactNode }) => (
  <ViewTransition enter="page-in" exit="page-out" default="none">
    <div>{children}</div>
  </ViewTransition>
);
