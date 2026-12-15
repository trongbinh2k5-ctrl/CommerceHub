import { flushSync } from 'react-dom';

type ViewTransitionDoc = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

export function withViewTransition(update: () => void, after?: () => void) {
  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = typeof document !== 'undefined' ? (document as ViewTransitionDoc) : undefined;
  if (reduced || !doc?.startViewTransition) {
    update();
    after?.();
    return;
  }
  const transition = doc.startViewTransition(() => {
    flushSync(update);
  });
  if (after) transition.finished.finally(after);
}
