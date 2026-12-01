/* ANOTAÇÃO DO PROJETO
 * CAMPO REUTILIZÁVEL: padroniza os campos dos formulários e recebe os valores e eventos da página que o utiliza.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

export default function Field({ label, id, type = 'text', value, onChange, placeholder, autoComplete, required = true }) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
      />
    </label>
  );
}
