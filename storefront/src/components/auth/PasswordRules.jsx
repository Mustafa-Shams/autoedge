import { validatePassword } from '../../utils/validators';
import { Icons, cx } from '../../ui/kit';

/*
 * The password rules, ticking off as they are met (sign up and reset password, F1: one list for both pages).
 * The rules are the messages of utils/validators validatePassword, in its order.
 */
const PASSWORD_RULES = ['At least 8 characters', 'At least one uppercase letter', 'At least one lowercase letter',
  'At least one digit', 'At least one special character'];

export default function PasswordRules({ password }) {
  const result = validatePassword(password);
  return (
    <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2" aria-label="Password rules">
      {PASSWORD_RULES.map((rule) => {
        const met = Boolean(password) && !result.errors.includes(rule);
        return (
          <li key={rule} className={cx('flex items-center gap-2', met ? 'text-success' : 'text-ink-muted')}>
            {met ? <Icons.Check className="h-4 w-4 shrink-0" /> : <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />}
            <span>{rule}<span className="sr-only">{met ? ' (met)' : ' (not met yet)'}</span></span>
          </li>
        );
      })}
    </ul>
  );
}
