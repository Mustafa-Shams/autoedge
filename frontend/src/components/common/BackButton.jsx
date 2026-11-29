/**
 * BackButton — navigates to the previous page, or to a fallback route
 * if there's no browser history to go back to. (Phase 9a: kit label link, 44px target.)
 */
import { useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";

export default function BackButton({ fallback = "/", label = "Back", className = "", onClick }) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate(fallback, { replace: true });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`ae-label inline-flex min-h-[44px] items-center gap-1.5 text-ink-muted transition-colors hover:text-accent ${className}`}
    >
      <ChevronLeft aria-hidden="true" className="h-4 w-4" />
      {label}
    </button>
  );
}
