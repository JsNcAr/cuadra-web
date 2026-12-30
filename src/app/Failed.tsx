/** A page that could not be drawn, such as after a new version left its file behind. */
import { useMessages } from '../i18n/messages';

export function Failed() {
  const text = useMessages();
  return (
    <div role="alert">
      <p>{text.pageFailed}</p>
      <button
        type="button"
        className="button"
        onClick={() => {
          location.reload();
        }}
      >
        {text.retry}
      </button>
    </div>
  );
}
