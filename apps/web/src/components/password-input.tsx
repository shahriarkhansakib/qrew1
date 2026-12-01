'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

interface PasswordInputProps {
  readonly id: string;
  readonly name: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly required?: boolean;
  readonly minLength?: number;
  readonly placeholder?: string;
  readonly autoComplete?: string;
  readonly testId?: string;
  readonly toggleTestId?: string;
}

export function PasswordInput({
  id,
  name,
  value,
  onChange,
  required,
  minLength,
  placeholder,
  autoComplete,
  testId,
  toggleTestId,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative flex items-center">
      <input
        id={id}
        name={name}
        data-testid={testId}
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="qrew-input pr-10"
      />
      <button
        type="button"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        data-testid={toggleTestId ?? `${id}-toggle`}
        onClick={() => setVisible((prev) => !prev)}
        className="absolute right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--qrew-muted)] transition-colors hover:bg-[var(--qrew-surface-muted)] hover:text-[var(--qrew-text)]"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
