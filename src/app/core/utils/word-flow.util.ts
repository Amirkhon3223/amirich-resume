const MOVE_MS = 750;
const APPEAR_MS = 1400;
const APPEAR_DELAY_MS = 320;
const APPEAR_COLOR = '#ff5a36';
const EASING = 'cubic-bezier(0.3, 0.7, 0.1, 1)';

const isOnScreen = ({ top, bottom }: DOMRect): boolean => bottom > 0 && top < innerHeight;

const measure = (words: readonly HTMLElement[]): Map<HTMLElement, DOMRect> =>
  new Map(
    words
      .filter((word) => word.offsetParent !== null)
      .map((word) => [word, word.getBoundingClientRect()]),
  );

const move = (word: HTMLElement, before: DOMRect, after: DOMRect): Animation => {
  const shift = `translate(${before.left - after.left}px, ${before.top - after.top}px)`;
  const scale = `scale(${before.height / after.height})`;

  return word.animate([{ transform: `${shift} ${scale}` }, { transform: 'none' }], {
    duration: MOVE_MS,
    easing: EASING,
  });
};

const appear = (word: HTMLElement): Animation =>
  word.animate(
    [
      { opacity: 0, color: APPEAR_COLOR },
      { opacity: 1, color: APPEAR_COLOR, offset: 0.35 },
      { opacity: 1 },
    ],
    { duration: APPEAR_MS, delay: APPEAR_DELAY_MS, fill: 'backwards' },
  );

export const flowWords = async (
  container: HTMLElement,
  flowingClass: string,
  update: () => void,
): Promise<void> => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update();
    return;
  }

  const words = Array.from(container.querySelectorAll<HTMLElement>('[data-word]'));
  words.forEach((word) => word.getAnimations().forEach((animation) => animation.cancel()));

  const before = measure(words);
  container.classList.add(flowingClass);
  update();

  const animations = [...measure(words)]
    .filter(([word, after]) => isOnScreen(after) || isOnScreen(before.get(word) ?? after))
    .map(([word, after]) => {
      const previous = before.get(word);
      return previous ? move(word, previous, after) : appear(word);
    });

  const results = await Promise.allSettled(animations.map(({ finished }) => finished));

  if (results.every(({ status }) => status === 'fulfilled')) {
    container.classList.remove(flowingClass);
  }
};
