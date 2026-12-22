const KB = 1024;
const SHOW_FROM = 0.8;

// Shows the space left once the text nears the limit. It is not a live region, so screen
// readers read it with the textarea's description instead of on every key press.
export default function SizeHint({ used, limit }) {
  if (used < limit * SHOW_FROM) return null;

  const limitText = `${limit / KB} KB`;
  const over = used > limit;

  let message;
  if (over) {
    const tenths = Math.ceil(((used - limit) * 10) / KB);
    message = `${(tenths / 10).toFixed(1)} KB over the ${limitText} limit. Shorten the text to send it.`;
  } else {
    const tenths = Math.floor(((limit - used) * 10) / KB);
    const left = tenths === 0 ? 'Less than 0.1 KB' : `${(tenths / 10).toFixed(1)} KB`;
    message = `${left} left of ${limitText}`;
  }

  return (
    <p id="size-hint" className={over ? 'hint size-hint over' : 'hint size-hint'}>
      {message}
    </p>
  );
}
