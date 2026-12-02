/** Decorative sky and sea behind every page. Colours come from the day / night theme variables. */
export function SeaBackdrop() {
  return (
    <div aria-hidden="true" className="sea-backdrop">
      <div className="sea-stars" />
    </div>
  );
}
