/**
 * BackButton — navigates to the previous page, or to a fallback route
 * if there's no browser history to go back to. (Phase 8: kit look, 44px target.)
 */
import { useNavigate } from 'react-router-dom';
import { Icons } from '../../ui/kit';

export default function BackButton({ fallback = '/', label = 'Back', className = '' }) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`ae-label inline-flex min-h-[44px] items-center gap-2 text-ink-muted hover:text-accent ${className}`}
    >
      <Icons.ChevronLeft className="h-4 w-4" />
      {label}
    </button>
  );
}
