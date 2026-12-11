const VARS = {
  ink: "--ink",
  ink3: "--ink-3",
  ink4: "--ink-4",
  ink5: "--ink-5",
  bg: "--bg",
  bg2: "--bg-2",
  card: "--card",
  dark: "--dark",
  dark3: "--dark-3",
  mint: "--mint",
  mint2: "--mint-2",
  mintDeep: "--mint-deep",
  mintSoft: "--mint-soft",
  amber: "--amber",
  amberSoft: "--amber-soft",
  terra: "--terra",
  terraSoft: "--terra-soft",
  blue: "--blue",
  blueSoft: "--blue-soft",
};

let cached = null;

// The scene is painted from the same CSS variables as the rest of the app, so
// a brand colour changed in styles.css changes the factory with it.
export function palette() {
  if (cached) return cached;
  const style = getComputedStyle(document.documentElement);
  cached = Object.fromEntries(
    Object.entries(VARS).map(([key, name]) => [key, style.getPropertyValue(name).trim()])
  );
  return cached;
}
