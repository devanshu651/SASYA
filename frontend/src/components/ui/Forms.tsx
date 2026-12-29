import { useId, useState, type ReactNode, type ComponentProps } from 'react';
import { Eye, EyeOff, Search, AlertCircle } from 'lucide-react';
import { IconButton } from './Buttons';
type FieldAttrs = {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
};
export function ValidationMessage({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <p role="alert" id={id} className="validation">
      <AlertCircle size={14} />
      {children}
    </p>
  );
}
export function FormField({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (attrs: FieldAttrs) => ReactNode;
}) {
  const id = useId(),
    message = id + '-message';
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        ...(hint || error ? { 'aria-describedby': message } : {}),
      })}
      {error ? (
        <ValidationMessage id={message}>{error}</ValidationMessage>
      ) : hint ? (
        <p className="field-hint" id={message}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
export function Input(props: ComponentProps<'input'>) {
  return <input {...props} className={`control ${props.className ?? ''}`} />;
}
export function Textarea(props: ComponentProps<'textarea'>) {
  return (
    <textarea
      rows={3}
      {...props}
      className={`control ${props.className ?? ''}`}
    />
  );
}
export function Select(props: ComponentProps<'select'>) {
  return <select {...props} className={`control ${props.className ?? ''}`} />;
}
export function PasswordInput(props: ComponentProps<'input'>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="input-wrap">
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        className="with-action"
      />
      <IconButton
        label={visible ? 'Hide password' : 'Show password'}
        variant="ghost"
        size="sm"
        disabled={props.disabled}
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </IconButton>
    </div>
  );
}
export function SearchInput(props: ComponentProps<'input'>) {
  return (
    <div className="input-wrap search-input">
      <Search size={16} />
      <Input {...props} type="search" />
    </div>
  );
}
type ChoiceProps = Omit<ComponentProps<'input'>, 'type'> & { label: string };
export function Checkbox({ label, ...props }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...props} type="checkbox" />
      {label}
    </label>
  );
}
export function Switch({ label, ...props }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...props} className="switch" type="checkbox" role="switch" />
      {label}
    </label>
  );
}
export function RadioGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="field-label">{label}</legend>
      <div className="row">
        {options.map((option) => (
          <label key={option} className="choice">
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
