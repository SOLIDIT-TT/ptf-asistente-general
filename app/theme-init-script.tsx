export function ThemeInitScript() {
  const code = `
    (function () {
      try {
        var stored = localStorage.getItem('theme');
        var isDark = stored ? stored === 'dark' : true; // default: oscuro, como el mock
        document.documentElement.classList.toggle('dark', isDark);
      } catch (e) {}
    })();
  `;
  // eslint-disable-next-line react/no-danger
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
