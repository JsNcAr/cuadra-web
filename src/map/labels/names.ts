/** Names locals already use in short. */
const SHORT: Record<string, string> = {
  'Rafael Uribe Uribe': 'R. Uribe',
  'Antonio Nariño': 'A. Nariño',
  'La Candelaria': 'Candelaria',
  'Ciudad Bolívar': 'C. Bolívar',
  'Barrios Unidos': 'B. Unidos',
  'Puente Aranda': 'P. Aranda',
  'San Cristóbal': 'S. Cristóbal',
  'Los Mártires': 'Mártires',
};

/** Ways to write a name: whole, in two lines, a word a line, then short. */
export function nameLayouts(name: string): string[][] {
  const words = name.split(' ');
  const layouts = [[name]];
  if (words.length > 1) {
    const halves = words.slice(1).map((_, i) => {
      return [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')];
    });
    const longest = (lines: string[]) => Math.max(...lines.map((l) => l.length));
    halves.sort((a, b) => longest(a) - longest(b));
    layouts.push(halves[0] ?? words);
  }
  if (words.length > 2) layouts.push(words);
  const short = SHORT[name];
  if (short) {
    layouts.push([short]);
    if (short.includes(' ')) layouts.push(short.split(' '));
  }
  return layouts;
}
