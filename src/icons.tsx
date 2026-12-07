export function Icon({ name, size = 20 }: { name: 'arrow' | 'diagonal' | 'down' | 'close' | 'menu' | 'plus' | 'check' | 'chevron'; size?: number }) {
  const paths = {
    arrow: 'M4 12h15m-6-6 6 6-6 6',
    diagonal: 'M6 18 18 6M8 6h10v10',
    down: 'M12 4v15m-6-6 6 6 6-6',
    close: 'm6 6 12 12M18 6 6 18',
    menu: 'M4 8h16M4 16h16',
    plus: 'M12 5v14M5 12h14',
    check: 'm5 12 5 5 9-10',
    chevron: 'm6 9 6 6 6-6',
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export function Logo() {
  return <><svg width="35" height="35" viewBox="0 0 36 36" fill="none" aria-hidden="true"><rect width="36" height="36" rx="4" fill="currentColor"/><path d="M21 8.5h-5l-8 8v6l5 5h7l8-8v-5M17 25v-7l8-8m-4.5 0H25v4.5" stroke="var(--logo-mark, #f7f7f5)" strokeWidth="2.1" strokeLinecap="square" strokeLinejoin="bevel"/></svg><span>контур<span className="logo-dot">.</span></span></>;
}
