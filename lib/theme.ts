/**
 * Tema claro / oscuro, del lado del cliente.
 *
 * La clase `dark` en <html> la pone theme-init-script antes de pintar (así no
 * hay parpadeo). Desde acá solo la cambiamos, la guardamos y avisamos con un
 * evento para que cualquier control que muestre el tema se actualice.
 */

export const THEME_EVENT = 'themechange';

// Mismos colores que --paper en globals.css: la barra del navegador y del
// sistema acompaña al tema elegido a mano, no solo al del sistema.
const THEME_COLOR = { light: '#f6f1e7', dark: '#171513' };

export function isDarkTheme(): boolean {
  return document.documentElement.classList.contains('dark');
}

export function setDarkTheme(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.setAttribute('content', dark ? THEME_COLOR.dark : THEME_COLOR.light);
  });
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  } catch {
    // Navegación privada o almacenamiento bloqueado: el tema dura hasta recargar.
  }
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { dark } }));
}
