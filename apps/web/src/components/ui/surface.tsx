import type { HTMLAttributes, ReactNode } from "react";

type SurfaceProps = Readonly<
  HTMLAttributes<HTMLElement> & {
    children: ReactNode;
    raised?: boolean;
    inset?: boolean;
  }
>;

export function Surface({
  children,
  className = "",
  raised = false,
  inset = false,
  ...props
}: SurfaceProps) {
  const variant = raised ? " surface--raised" : inset ? " surface--inset" : "";
  return (
    <section className={`surface${variant} ${className}`.trim()} {...props}>
      {children}
    </section>
  );
}

export function Divider() {
  return <hr className="divider" />;
}

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "error";

export function Badge({
  children,
  tone = "neutral",
  dot = false,
}: Readonly<{
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
}>) {
  return (
    <span className={`badge badge--${tone}`}>
      {dot ? <span aria-hidden="true" className="badge__dot" /> : null}
      {children}
    </span>
  );
}
