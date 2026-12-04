export const H2 = ({ size = 'md', children }: { size?: 'sm' | 'md' | 'lg'; children: React.ReactNode }) => {
  const sizeClasses = {
    sm: 'text-base leading-5',
    md: 'text-[22px] leading-7 tracking-[-0.03em]',
    lg: 'text-[26px] leading-8 tracking-[-0.035em]',
  };

  return <h2 className={`font-medium text-foreground ${sizeClasses[size]}`}>{children}</h2>;
};
