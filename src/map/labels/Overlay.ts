/**
 * Draws a layout over the map. Elements are kept per area and only moved, so a
 * frame costs little. Positions are set through the style object, which the
 * security policy allows; style attributes are not used.
 */
import { lineHeight, type Card, type Label } from './layout';

export interface CardText {
  name: string;
  price: string;
  color: string | null;
}

interface Events {
  pick: (code: string) => void;
  point: (code: string | null) => void;
}

const SVG = 'http://www.w3.org/2000/svg';

export class Overlay {
  private readonly root = document.createElement('div');
  /** Holds everything, so that a pan can move it all at once. */
  private readonly sheet = document.createElement('div');
  private readonly arrows = document.createElementNS(SVG, 'svg');
  private readonly labels = new Map<string, HTMLElement>();
  private readonly cards = new Map<string, { button: HTMLElement; line: SVGElement }>();
  private readonly context = document.createElement('canvas').getContext('2d');
  private readonly widths = new Map<string, number>();
  private readonly events: Events;

  constructor(parent: HTMLElement, events: Events) {
    this.events = events;
    this.root.className = 'overlay';
    this.arrows.setAttribute('class', 'arrows');
    this.arrows.setAttribute('aria-hidden', 'true');
    this.sheet.className = 'sheet';
    this.sheet.append(this.arrows);
    this.root.append(this.sheet);
    parent.append(this.root);
  }

  /** Width of bold text in the page's font. */
  measure = (text: string, size: number): number => {
    const key = `${size} ${text}`;
    let width = this.widths.get(key);
    if (width === undefined) {
      if (this.context) this.context.font = `700 ${size}px system-ui, sans-serif`;
      width = this.context?.measureText(text).width ?? text.length * size * 0.6;
      this.widths.set(key, width);
    }
    return width;
  };

  /** Slides the last drawing along with the map, which costs almost nothing. */
  shift(x: number, y: number): void {
    this.sheet.style.transform = `translate(${x}px, ${y}px)`;
  }

  draw(labels: Label[], cards: Card[], texts: Map<string, CardText>): void {
    this.sheet.style.transform = '';
    this.drawLabels(labels);
    this.drawCards(cards, texts);
  }

  remove(): void {
    this.root.remove();
  }

  private drawLabels(labels: Label[]): void {
    const used = new Set<string>();
    for (const label of labels) {
      used.add(label.code);
      let element = this.labels.get(label.code);
      if (!element) {
        element = document.createElement('div');
        element.setAttribute('aria-hidden', 'true');
        this.labels.set(label.code, element);
        this.sheet.append(element);
      }
      const content = `${label.size}|${label.lines.map((l) => `${l.kind}:${l.text}`).join('|')}`;
      if (element.dataset.content !== content) {
        element.dataset.content = content;
        element.className = 'label';
        element.style.fontSize = `${label.size}px`;
        element.replaceChildren(
          ...label.lines.map((line) => {
            const span = document.createElement('span');
            span.className = line.kind;
            span.textContent = line.text;
            span.style.lineHeight = `${lineHeight(line, label.size) - (line.kind === 'count' ? 2 : 0)}px`;
            return span;
          }),
        );
      }
      const [left, top, right] = label.box;
      element.style.width = `${right - left}px`;
      element.style.transform = `translate(${left}px, ${top}px)`;
    }
    for (const [code, element] of this.labels) {
      if (used.has(code)) continue;
      element.remove();
      this.labels.delete(code);
    }
  }

  private drawCards(cards: Card[], texts: Map<string, CardText>): void {
    const used = new Set<string>();
    for (const card of cards) {
      const text = texts.get(card.code);
      if (!text) continue;
      used.add(card.code);
      const { button, line } = this.cards.get(card.code) ?? this.createCard(card.code);
      const content = `${text.name}|${text.price}|${text.color ?? ''}`;
      if (button.dataset.content !== content) {
        button.dataset.content = content;
        const [name, price] = [document.createElement('strong'), document.createElement('span')];
        name.textContent = text.name;
        price.textContent = text.price;
        button.style.borderLeftColor = text.color ?? '';
        button.replaceChildren(name, price);
      }
      button.style.transform = `translate(${card.box[0]}px, ${card.box[1]}px)`;
      line.setAttribute('points', card.arrow.map((p) => p.join(',')).join(' '));
    }
    for (const [code, { button, line }] of this.cards) {
      if (used.has(code)) continue;
      button.remove();
      line.remove();
      this.cards.delete(code);
    }
  }

  private createCard(code: string) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    const line = document.createElementNS(SVG, 'polyline');
    const point = (on: boolean) => () => {
      line.classList.toggle('lit', on);
      this.events.point(on ? code : null);
    };
    button.addEventListener('pointerenter', point(true));
    button.addEventListener('pointerleave', point(false));
    button.addEventListener('focus', point(true));
    button.addEventListener('blur', point(false));
    button.addEventListener('click', () => {
      this.events.pick(code);
    });
    this.arrows.append(line);
    this.sheet.append(button);
    const card = { button, line };
    this.cards.set(code, card);
    return card;
  }
}
