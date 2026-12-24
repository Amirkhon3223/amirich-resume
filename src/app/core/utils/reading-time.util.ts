const WORDS_PER_MINUTE = 230;
const SECONDS_STEP = 5;

export const readingTimeLabel = (text: string): string => {
  const seconds = (text.split(/\s+/).length / WORDS_PER_MINUTE) * 60;

  if (seconds < 55) {
    return `${Math.round(seconds / SECONDS_STEP) * SECONDS_STEP} seconds`;
  }

  const minutes = Math.max(1, Math.round(seconds / 30) / 2);
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
};
