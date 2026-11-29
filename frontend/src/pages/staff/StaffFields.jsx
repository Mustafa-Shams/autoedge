import { useState } from "react";
import { Eye, EyeOff, Wand2 } from "lucide-react";
import { Button } from "../../ui/kit";
import FormField from "../../components/common/FormField";

/* Staff fields (Phase 9c): the shared FormField look; same password rules, generator and show/hide toggle. */
export function StaffField({ label, required, hint, error, className, children }) {
  return <FormField label={label} required={required} hint={hint} error={error} className={className}>{children}</FormField>;
}

function generatePassword() {
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return "Ae9!" + Array.from(bytes, (value) => characters[value % characters.length]).join("");
}

export function StaffPasswordFields({ value, confirm, onChange, temporary = false, errors = {} }) {
  const [show, setShow] = useState(false);
  const type = show ? "text" : "password";
  function generate() {
    const password = generatePassword();
    onChange(password, password);
    setShow(true);
  }
  return (
    <fieldset className="space-y-3">
      <legend className="sr-only">{temporary ? "Temporary password" : "Password"}</legend>
      <div className="grid gap-5 sm:grid-cols-2">
        <StaffField label={temporary ? "Temporary password" : "Password"} required error={errors.password}>
          <input className="input" type={type} name="password" autoComplete="new-password" minLength={8} required aria-invalid={Boolean(errors.password)}
            value={value} onChange={(event) => onChange(event.target.value, confirm)} />
        </StaffField>
        <StaffField label="Confirm password" required error={errors.confirm_password}>
          <input className="input" type={type} name="confirm_password" autoComplete="new-password" minLength={8} required aria-invalid={Boolean(errors.confirm_password)}
            value={confirm} onChange={(event) => onChange(value, event.target.value)} />
        </StaffField>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="ghost" size="sm" className="!px-2" onClick={generate} icon={<Wand2 aria-hidden="true" className="h-4 w-4" />}>Generate strong password</Button>
        <Button type="button" variant="ghost" size="sm" className="!px-2" onClick={() => setShow(!show)} aria-pressed={show}
          icon={show ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}>{show ? "Hide password" : "Show password"}</Button>
      </div>
      <p className="text-sm text-ink-muted">Use at least eight characters, including a letter and a number.</p>
    </fieldset>
  );
}
