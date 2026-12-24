import React from 'react';
import { cn } from '../utils/cn';

const Input = React.forwardRef(function Input({
    id,
    label,
    type = 'text',
    value,
    onChange,
    placeholder,
    error,
    required,
    className,
    ...props
  }, ref) {
  return (
    <div className={cn('mb-4', className)}>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        ref={ref}
        placeholder={placeholder}
        required={required}
        className={cn(
          'w-full px-4 py-3 rounded-xl border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all',
          error && 'border-red-500 focus:ring-red-500',
          !error && 'border-gray-300 hover:border-gray-400'
        )}
        {...props}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
});

export default Input;