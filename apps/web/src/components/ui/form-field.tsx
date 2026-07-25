import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";

type FormFieldProps = Readonly<{
  children: ReactNode;
  error?: string;
  helper?: string;
  id: string;
  label: string;
}>;

export function FormField({
  children,
  error,
  helper,
  id,
  label,
}: FormFieldProps) {
  const descriptionId = `${id}-description`;
  return (
    <div className="form-field">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      {children}
      <p
        className={`form-helper${error ? " form-helper--error" : ""}`}
        id={descriptionId}
      >
        {error ?? helper ?? "\u00a0"}
      </p>
    </div>
  );
}

export function Input({
  className = "",
  ...props
}: Readonly<InputHTMLAttributes<HTMLInputElement>>) {
  return <input className={`input ${className}`.trim()} {...props} />;
}

export function Select({
  children,
  className = "",
  ...props
}: Readonly<SelectHTMLAttributes<HTMLSelectElement>>) {
  return (
    <select className={`input select ${className}`.trim()} {...props}>
      {children}
    </select>
  );
}

export function Checkbox({
  children,
  id,
  ...props
}: Readonly<
  InputHTMLAttributes<HTMLInputElement> & { children: ReactNode; id: string }
>) {
  return (
    <label className="checkbox" htmlFor={id}>
      <input id={id} type="checkbox" {...props} />
      <span>{children}</span>
    </label>
  );
}
