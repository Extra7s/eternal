import AnimatedText from './AnimatedText'

const VARIANTS = {
  solid: 'bg-primary text-black border-2 border-primary hover:bg-white hover:border-white',
  outlineWhite:
    'bg-transparent text-white border-2 border-zinc-600 hover:bg-zinc-800 hover:text-foreground',
  outlineBlack:
    'bg-transparent text-background border-2 border-background hover:bg-background hover:text-foreground',
}

export default function Button({
  label,
  onClick,
  href,
  variant = 'outlineWhite',
  className = '',
  type = 'button',
}) {
  const classes = `w-fit px-8 py-3 transition-all duration-500 cursor-pointer text-sm md:text-base font-medium inline-flex items-center justify-center gap-2 group overflow-hidden ${VARIANTS[variant]} ${className}`

  const content = (
    <AnimatedText className="text-inherit uppercase tracking-widest">
      {label}
    </AnimatedText>
  )

  return href ? (
    <a href={href} onClick={onClick} className={classes}>
      {content}
    </a>
  ) : (
    <button type={type} onClick={onClick}  className={classes} aria-label={label}>
      {content}
    </button>
  )
}
