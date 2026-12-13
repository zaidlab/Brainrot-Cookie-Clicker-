import type {ButtonHTMLAttributes, ReactNode} from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  children: ReactNode;
}

export function IconButton({
  label,
  active = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`toy-btn min-h-12 min-w-12 rounded-2xl inline-flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114] ${
        active
          ? 'bg-[#CC2E4B] text-white'
          : 'bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8]'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
