// Shared by the server layout (inline script) and the client theme helpers,
// so it must not import anything client-only.
export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "theme";

/**
 * Runs before first paint: puts the saved theme (or, without one, the
 * system preference) on <html>, so the page never renders with the wrong
 * theme values and then jumps.
 */
export const themeScript = `(function(){var c=document.documentElement.classList;try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark")t=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";c.remove("light","dark");c.add(t)}catch(e){c.add("dark")}})()`;
