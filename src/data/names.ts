/** The boundary layer writes names in capitals, localidades without accents. */
const ACCENTED: Record<string, string> = {
  '01': 'Usaquén',
  '04': 'San Cristóbal',
  '09': 'Fontibón',
  '10': 'Engativá',
  '14': 'Los Mártires',
  '17': 'La Candelaria',
  '19': 'Ciudad Bolívar',
};
const SMALL = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y']);
const ROMAN = /^(i{1,3}|iv|vi{0,3}|ix|x)$/;

export function zoneName(level: 'localidad' | 'barrio', code: string, name: string): string {
  const fixed = level === 'localidad' ? ACCENTED[code] : undefined;
  if (fixed) return fixed;
  return name
    .toLocaleLowerCase('es')
    .split(' ')
    .map((word, i) => {
      if (ROMAN.test(word)) return word.toLocaleUpperCase('es');
      if (i > 0 && SMALL.has(word)) return word;
      return word.charAt(0).toLocaleUpperCase('es') + word.slice(1);
    })
    .join(' ');
}
