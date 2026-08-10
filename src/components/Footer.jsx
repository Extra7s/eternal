const FOOTER_LINKS = [
  {
    heading: 'Collections',
    links: [
      { name: "Men's Watches", href: '/men-product' },
      { name: "Women's Watches", href: '/women-product' },
      { name: 'New Edition', href: '/product' },
    ],
  },
  {
    heading: 'Eternal',
    links: [
      { name: 'Our Universe', href: '/about' },
      { name: 'Accessories', href: '/accessories' },
      { name: 'Time', href: '/gallery' },
    ],
  },
]

const CONTACT_LINKS = [
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    ),
    details: ['+33 642849852'],
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
    details: ['Paris, France'],
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="16" x="2" y="4" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    ),
    details: ['oficial@eternalstore.com'],
  },
]

const SOCIAL_LINKS = [
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/webxnep',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/webxnepal/',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/webxnepal/',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
]

export default function Footer() {
  return (
    <footer className="relative h-auto min-h-[55svh] bg-[#040707]">
      <div className="via-primary/60 absolute top-0 right-0 left-0 h-px bg-linear-to-r from-transparent to-transparent" />

      <div className="relative z-10 flex flex-col px-4 py-4 md:px-8 lg:px-16 lg:py-8 xl:px-24">
        <div className="flex flex-col-reverse lg:flex-row">
          <div className="flex flex-col items-center gap-4 pt-8 pb-16 lg:w-1/2 lg:gap-8">
            <div className="flex w-full flex-col justify-between gap-8 lg:flex-row">
              {FOOTER_LINKS.map((column) => (
                <div key={column.heading} className="text-center lg:text-left">
                  <h4 className="mb-4 text-[10px] font-bold uppercase tracking-[0.3em] text-primary/80 sm:text-xs">
                    {column.heading}
                  </h4>
                  <ul className="space-y-2 lg:space-y-4">
                    {column.links.map((link) => (
                      <li key={link.name}>
                        <a
                          href={link.href}
                          className="text-xs font-normal tracking-[0.15em] text-zinc-500 transition-colors hover:text-white"
                        >
                          {link.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
                <h4 className="mb-4 text-[10px] font-bold uppercase tracking-[0.3em] text-primary/80 sm:text-xs">
                  Get in Touch
                </h4>
                <div className="mb-8 space-y-4">
                  {CONTACT_LINKS.map((contact, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col items-center gap-2 lg:flex-row lg:items-start lg:gap-3"
                    >
                      <div className="mt-0.5 shrink-0 text-primary/60">{contact.icon}</div>
                      <div>
                        {contact.details.map((detail, dIdx) => (
                          <p
                            key={dIdx}
                            className="text-xs leading-relaxed tracking-widest text-zinc-500"
                          >
                            {detail}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-center gap-5 md:justify-start">
                  {SOCIAL_LINKS.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={social.label}
                      className="group/social relative flex size-10 items-center justify-center rounded-full border border-zinc-800 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:bg-primary/5"
                    >
                      <span className="text-zinc-500 transition-colors duration-300 group-hover/social:text-primary">
                        {social.icon}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="via-zinc-800 h-px bg-linear-to-r from-transparent to-transparent" />
          <div className="flex flex-col items-center justify-between gap-4 pt-8 lg:flex-row">
            <div className="flex flex-col items-center gap-1 md:flex-row md:items-center">
              <p className="font-normal text-white opacity-70">Design &amp; Developed by</p>
              <a
                href="https://www.webxnepal.com"
                target="_blank"
                rel="noreferrer"
                className="opacity-70 transition-opacity hover:opacity-100"
              >
                <div className="w-[12vw] md:w-[3vw] lg:w-[3vw]">
                  <img
                    src="/logo/webx-logo.png"
                    alt="WebX Logo"
                    className="h-auto w-full"
                  />
                </div>
              </a>
            </div>

            <div className="relative pr-[8%]">
              <img
                src="/logo/eternal-gold.svg"
                alt="Eternal"
                className="h-auto w-32 object-contain md:w-44 lg:w-32"
              />
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
