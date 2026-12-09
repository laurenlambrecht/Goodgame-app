// Online demo only: full screen on phones; on wide screens, the app at phone size, centered on the brand black.
const css = `
html, body { background: #0a0908; overscroll-behavior: none; }
body { -webkit-tap-highlight-color: transparent; }
@media (min-width: 600px) {
  body { display: flex; align-items: center; justify-content: center; }
  #root { flex: none !important; width: 400px; height: min(860px, calc(100vh - 48px)) !important; border-radius: 44px; overflow: hidden;
    box-shadow: 0 0 0 10px #1b1915, 0 0 0 12px #f7ca3c, 0 30px 80px rgba(0,0,0,.6); }
}
`;
if (typeof document !== 'undefined') {
  const el = document.createElement('style');
  el.textContent = css;
  document.head.appendChild(el);
}
export {};
