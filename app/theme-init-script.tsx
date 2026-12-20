export function ThemeInitScript() {
  const code = `
    (function () {
      try {
        var stored = localStorage.getItem('theme');
        // Sin preferencia guardada, sigue al sistema (claro u oscuro del celu/PC)
        var isDark = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.classList.toggle('dark', isDark);
      } catch (e) {}
    })();
  `;
  // eslint-disable-next-line react/no-danger
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
