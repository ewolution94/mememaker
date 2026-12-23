// Four pages: the deck (/), every template at once (/all), a template opened fresh (/t/<id>), and a meme kept
// on this device (/edit#<id>: behind the #, so no request ever carries the id).

import { template } from '../../shared/templates.mjs';

export type Route = { page: 'home' } | { page: 'all' } | { page: 'template'; id: string } | { page: 'edit'; id: string };

export function parse(pathname: string, hash: string): Route {
  const t = /^\/t\/([a-z0-9-]+)\/?$/.exec(pathname);
  if (t && template(t[1])) return { page: 'template', id: t[1] };
  if (/^\/edit\/?$/.test(pathname) && /^#[a-z0-9]{4,}$/.test(hash)) return { page: 'edit', id: hash.slice(1) };
  if (/^\/all\/?$/.test(pathname)) return { page: 'all' };
  return { page: 'home' };
}
const here = () => parse(location.pathname, location.hash);

class Router {
  route = $state.raw<Route>(here());
  /** How far down /all was scrolled when a meme was opened. */
  #allAt = 0;

  constructor() {
    if (this.route.page === 'home' && location.pathname !== '/') history.replaceState(null, '', '/');
    addEventListener('popstate', () => (this.route = here()));
  }

  go(path: string) {
    this.#allAt = this.route.page === 'all' ? scrollY : 0;
    history.pushState({ inside: true }, '', path);
    this.route = here();
  }

  /** The way out: back through the history when there is one, so Back doesn't pile up; else the deck. */
  leave() {
    if (history.state?.inside) history.back();
    else {
      history.replaceState(null, '', '/');
      this.route = here();
    }
  }

  /**
   * A fresh template turned into a kept meme: the address changes, the page doesn't. The editor calls this on
   * every change, so only the first one touches the history: Safari throws after 100 calls in 10 seconds.
   */
  settle(id: string) {
    const path = `/edit#${id}`;
    if (location.pathname + location.hash !== path) history.replaceState(history.state, '', path);
  }

  get allAt() {
    return this.#allAt;
  }
}
export const router = new Router();
