import React from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';

interface SwapSidesButtonProps {
  onClick: () => void;
  className: string;
  iconClass: string;
  buttonRef?: React.Ref<HTMLButtonElement>;
}

/** The launcher's own button, for when Android does not let one float over the apps. */
export const SwapSidesButton: React.FC<SwapSidesButtonProps> = ({ onClick, className, iconClass, buttonRef }) => {
  const { t } = useLauncher();
  return (
    <button
      type="button"
      ref={buttonRef}
      onClick={onClick}
      aria-label={t.nav.swapSides}
      title={t.nav.swapSides}
      className={`sync-press flex items-center justify-center border ${className}`}
      style={{
        backgroundColor: 'var(--sync-surface-raised)',
        borderColor: 'var(--sync-border-strong)',
        color: 'var(--sync-accent)',
      }}
    >
      <ArrowLeftRight className={iconClass} />
    </button>
  );
};
