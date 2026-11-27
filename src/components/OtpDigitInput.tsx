import React, { useEffect, useRef } from 'react';

interface OtpDigitInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function OtpDigitInput({
  value,
  onChange,
  disabled = false,
  autoFocus = true,
}: OtpDigitInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, idx) => value[idx] || '');

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [autoFocus]);

  const setDigitAt = (index: number, char: string) => {
    const next = [...digits];
    next[index] = char;
    onChange(next.join('').slice(0, 6));
  };

  const handleChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      setDigitAt(index, '');
      return;
    }

    if (raw.length > 1) {
      const next = raw.length >= 6 ? Array(6).fill('') : [...digits];
      let cursor = raw.length >= 6 ? 0 : index;
      for (const ch of raw) {
        if (cursor >= 6) break;
        next[cursor] = ch;
        cursor++;
      }
      onChange(next.join('').slice(0, 6));
      const focusTarget = Math.min(cursor, 5);
      inputRefs.current[focusTarget]?.focus();
      return;
    }

    setDigitAt(index, raw);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        e.preventDefault();
        setDigitAt(index, '');
      } else if (index > 0) {
        e.preventDefault();
        setDigitAt(index - 1, '');
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    e.preventDefault();

    const next = pasted.length >= 6 ? Array(6).fill('') : [...digits];
    let cursor = pasted.length >= 6 ? 0 : index;
    for (const ch of pasted) {
      if (cursor >= 6) break;
      next[cursor] = ch;
      cursor++;
    }
    onChange(next.join('').slice(0, 6));
    const focusTarget = Math.min(cursor, 5);
    inputRefs.current[focusTarget]?.focus();
  };

  return (
    <div className="grid grid-cols-6 gap-2 sm:gap-3" role="group" aria-label="6-digit verification code">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          autoComplete="one-time-code"
          aria-label={`Digit ${index + 1}`}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => handlePaste(index, e)}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full h-13 sm:h-14 text-center font-display text-2xl font-extrabold border border-zinc-300 bg-white text-[#0A0A0A] focus:outline-none focus:border-[#000000] focus:ring-2 focus:ring-[#000000] transition-colors disabled:opacity-50"
        />
      ))}
    </div>
  );
}
