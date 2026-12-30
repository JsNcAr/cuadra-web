import { useState, type ReactNode } from 'react';
import { useMessages } from '../../i18n/messages';

export type Tab = 'filters' | 'list' | 'zone';
export type Size = 'closed' | 'half' | 'full';
const SIZES: Size[] = ['closed', 'half', 'full'];

interface Props {
  tab: Tab;
  onTab: (tab: Tab) => void;
  /** The height of the sheet on a phone. */
  size: Size;
  onSize: (size: Size) => void;
  /** The match count, or that nothing matches. */
  status: string;
  /** What the count leaves out. */
  aside: string | null;
  filtered: boolean;
  onClear: () => void;
  zone: ReactNode;
  children: ReactNode;
}

/** A column beside the map, or a sheet under it on a phone (docs/UX.md). */
export function Sidebar(props: Props) {
  const text = useMessages().filters;
  const [open, setOpen] = useState(true);
  const { tab, size } = props;
  const step = (by: number) => {
    props.onSize(SIZES[SIZES.indexOf(size) + by] ?? size);
  };

  return (
    <aside className="sidebar" data-open={open} data-size={size} aria-label={text.panel}>
      <button
        type="button"
        className="button collapse"
        aria-expanded={open}
        aria-label={open ? text.collapse : text.expand}
        onClick={() => {
          setOpen(!open);
        }}
      >
        {open ? '‹' : '›'}
      </button>
      <div className="count">
        <strong role="status">{props.status}</strong>
        {props.filtered && (
          <button type="button" className="button" onClick={props.onClear}>
            {text.clear}
          </button>
        )}
        <span className="sheet-buttons choice">
          <button
            type="button"
            className="button"
            aria-label={text.lower}
            disabled={size === 'closed'}
            onClick={() => {
              step(-1);
            }}
          >
            ▼
          </button>
          <button
            type="button"
            className="button"
            aria-label={text.raise}
            disabled={size === 'full'}
            onClick={() => {
              step(1);
            }}
          >
            ▲
          </button>
        </span>
      </div>
      {props.aside && <p className="aside">{props.aside}</p>}
      <div className="tabs choice" role="group" aria-label={text.panel}>
        {(['filters', 'list', 'zone'] as const).map((value) => (
          <button
            key={value}
            type="button"
            // Only a phone shows a zone here; on a desktop the map does.
            className={value === 'zone' ? 'button zone-tab' : 'button'}
            aria-pressed={tab === value}
            onClick={() => {
              props.onTab(value);
              if (size === 'closed') props.onSize('half');
            }}
          >
            {text.tabs[value]}
          </button>
        ))}
      </div>
      <div className="pane">{tab === 'zone' ? props.zone : props.children}</div>
    </aside>
  );
}
