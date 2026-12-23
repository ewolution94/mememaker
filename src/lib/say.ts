// One toast at a time, so its Undo always belongs to the latest change.
import { toast, type ToastOptions } from '../../vendor/ewo/elements/toaster.js';

let last: (() => void) | undefined;
export function say(message: string, options?: ToastOptions) {
  last?.();
  last = toast(message, options);
}
