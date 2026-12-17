const Select = ({
  label,
  id,
  name,
  value,
  onChange,
  options = [],
  placeholder = '',
  error = '',
  required = false,
  className = '',
  ...rest
}) => {
  const selectId = id || name;
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-slate-200"
        >
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      <select
        id={selectId}
        name={name}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-stone-900 transition-colors dark:bg-slate-900 dark:text-slate-100 ${
          error
            ? 'border-red-500 focus:border-red-500'
            : 'border-stone-300 focus:border-brand-500 dark:border-slate-700 dark:focus:border-brand-500'
        } ${className}`}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
};

export default Select;
