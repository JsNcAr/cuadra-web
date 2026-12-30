/** Pages of text: how it works, the methodology and the data. */
import type { ReactNode } from 'react';

export interface Section {
  heading: string;
  paragraphs?: string[];
  list?: string[];
}

export function Sections({ sections }: { sections: Section[] }) {
  return sections.map(({ heading, paragraphs = [], list }) => (
    <section key={heading}>
      <h2>{heading}</h2>
      {paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {list && (
        <ul>
          {list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  ));
}

export function Prose({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="prose">
      <h1>{title}</h1>
      {children}
    </article>
  );
}
