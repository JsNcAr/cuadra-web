import { useEffect, useState, type ReactNode } from 'react';
import { useMessages } from '../i18n/messages';
import { loadSettings, type Settings } from './settings';
import { SettingsContext } from './settingsContext';

type State = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; settings: Settings };

/** Shows the pages once the settings are in; says so while loading or when it fails. */
export function SettingsGate({ children }: { children: ReactNode }) {
  const text = useMessages();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    loadSettings().then(
      (settings) => {
        if (current) setState({ status: 'ready', settings });
      },
      () => {
        if (current) setState({ status: 'failed' });
      },
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  if (state.status === 'ready') {
    return <SettingsContext value={state.settings}>{children}</SettingsContext>;
  }
  if (state.status === 'loading') return <p role="status">{text.loading}</p>;
  return (
    <div role="alert">
      <p>{text.settingsFailed}</p>
      <button
        type="button"
        className="button"
        onClick={() => {
          setState({ status: 'loading' });
          setAttempt((n) => n + 1);
        }}
      >
        {text.retry}
      </button>
    </div>
  );
}
