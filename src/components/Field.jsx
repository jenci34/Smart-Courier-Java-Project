// Defined at module level on purpose. A component created inside a render function gets remounted on every
// keystroke, which drops focus and makes text appear to freeze. Keep every form field built from this component.
export default function Field({ label, type = 'text', required = true, placeholder = '', value, onChange, name, min, max, step, autoComplete }) {
 return (
  <label className="field">
   <span>{label}{required ? ' *' : ''}</span>
   <input
    name={name}
    type={type}
    required={required}
    value={value ?? ''}
    placeholder={placeholder}
    min={min}
    max={max}
    step={step}
    autoComplete={autoComplete}
    onChange={(e) => onChange(e.target.value)}
   />
  </label>
 );
}
