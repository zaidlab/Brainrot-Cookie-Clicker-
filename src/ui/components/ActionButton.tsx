import type {ButtonHTMLAttributes, ReactNode} from 'react';

type ButtonVariant = 'primary' | 'buy' | 'secondary' | 'danger' | 'golden';

interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#CC2E4B] text-white hover:bg-[#B82540] disabled:bg-[#E8D7BC] disabled:text-[#5A3925]',
  buy: 'bg-[#0F8052] text-white hover:bg-[#0B6B44] disabled:bg-[#E8D7BC] disabled:text-[#5A3925]',
  secondary:
    'bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8] disabled:bg-[#E8D7BC] disabled:text-[#6E4731]',
  golden:
    'bg-[#FFC83D] text-[#3B2114] hover:bg-[#F5B922] disabled:bg-[#E8D7BC] disabled:text-[#5A3925]',
  danger:
    'bg-[#C81E1E] text-white hover:bg-[#A61717] disabled:bg-[#E8D7BC] disabled:text-[#5A3925]',
};

export function ActionButton({
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...rest
}: ActionButtonProps) {
  return (
    <button
      type={type}
      className={`toy-btn min-h-12 px-4 py-2 rounded-2xl font-display font-bold text-sm tracking-wide inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114] ${VARIANT_STYLES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
