import { DestroyRef, ElementRef, Signal, afterNextRender, inject } from '@angular/core';

export const followReadingLine = (
  rows: Signal<readonly ElementRef<HTMLElement>[]>,
  onChange: (index: number) => void,
): void => {
  const destroyRef = inject(DestroyRef);

  afterNextRender(() => {
    if (matchMedia('(hover: hover)').matches) {
      return;
    }

    const follow = (): void => {
      const progress = scrollY / (document.documentElement.scrollHeight - innerHeight || 1);
      const line = innerHeight * (0.5 + progress * 0.5);
      onChange(rows().filter(({ nativeElement }) => nativeElement.getBoundingClientRect().top < line).length - 1);
    };

    addEventListener('scroll', follow, { passive: true });
    destroyRef.onDestroy(() => removeEventListener('scroll', follow));
  });
};
