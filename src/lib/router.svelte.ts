// Three pages: the gallery (/), a template opened fresh (/t/<id>), and a meme kept on this device
// (/edit#<id>: behind the #, so no request ever carries the id).

import { template } from '../../shared/templates.mjs';

export type Route = { page: 'home' } | { page: 'template'; id: string } | { page: 'edit'; id: string };

export function parse(pathname: string, hash: string): Route {
  const t = /^\/t\/([a-z0-9-]+)\/?$/.exec(pathname);
  if (t && template(t[1])) return { page: 'template', id: t[1] };
  if (/^\/edit\/?$/.test(pathname) && /^#[a-z0-9]{4,}$/.test(hash)) return { page: 'edit', id: hash.slice(1) };
  return { page: 'home' };
}
const here = () => parse(location.pathname, location.hash);

class Router {
  route = $state.raw<Route>(here());
  /** Where the gallery was scrolled to when a meme was opened. */
  #homeAt = 0;

  constructor() {
    if (this.route.page === 'home' && location.pathname !== '/') history.replaceState(null, '', '/');
    addEventListener('popstate', () => (this.route = here()));
  }

  go(path: string) {
    if (this.route.page === 'home') this.#homeAt = scrollY;
    history.pushState({ inside: true }, '', path);
    this.route = here();
  }

  /** The gallery. Back through the history when it came from there, so Back doesn't pile up. */
  home() {
    if (history.state?.inside) history.back();
    else {
      history.replaceState(null, '', '/');
      this.route = here();
    }
  }

  /** A fresh template turned into a kept meme: the address changes, the page doesn't. */
  settle(id: string) {
    history.replaceState(history.state, '', `/edit#${id}`);
  }

  get homeAt() {
    return this.#homeAt;
  }
}
export const router = new Router();
