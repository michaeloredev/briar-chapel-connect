// Applies the stored theme before the browser paints, so a dark-mode visitor
// never sees a white flash. A plain string, inlined into a <script> by the
// root layout and the global error page; anything imported as code would run
// after hydration, far too late.
export const NO_FLASH_THEME_SCRIPT = `(function(){try{var s=localStorage.getItem('theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;var c=document.documentElement.classList;c.toggle('dark',d);c.toggle('light',!d);}catch(e){}})();`;
