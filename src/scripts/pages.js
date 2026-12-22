import { Home } from './home.js';
import { About } from './about.js';
import { Print } from './print.js';
import { Contact } from './contact.js';
export const PAGES = { home: Home, about: About, print: Print, contact: Contact };

// Starts the picture on the current page. Returns { refresh, destroy }; always call destroy() before leaving the page.
export function mountPage(options) {
  const root = document.querySelector('[data-scene]'), Page = PAGES[root?.dataset.scene];
  if (!Page) return { refresh() {}, destroy() {} };
  const scene = new Page(root, options); scene.mount();
  return scene;
}
