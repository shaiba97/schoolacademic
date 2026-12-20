export type Rgb = { r: number; g: number; b: number };
export type Cmyk = { c: number; m: number; y: number; k: number };

function clampHex(hex: string): string {
  const value = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value;
  if (/^#[0-9a-fA-F]{3}$/.test(value)) {
    return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
  }
  return "#000000";
}

export function hexToRgb(hex: string): Rgb {
  const value = clampHex(hex);
  return {
    r: parseInt(value.slice(1, 3), 16),
    g: parseInt(value.slice(3, 5), 16),
    b: parseInt(value.slice(5, 7), 16),
  };
}

/** Standard HEX -> CMYK conversion: K = 1 - max(r,g,b), then C/M/Y from K. */
export function hexToCmyk(hex: string): Cmyk {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: ((1 - rn - k) / (1 - k)) * 100,
    m: ((1 - gn - k) / (1 - k)) * 100,
    y: ((1 - bn - k) / (1 - k)) * 100,
    k: k * 100,
  };
}

export function cmykToRgb(cmyk: Cmyk): Rgb {
  const c = cmyk.c / 100;
  const m = cmyk.m / 100;
  const y = cmyk.y / 100;
  const k = cmyk.k / 100;
  return {
    r: Math.round(255 * (1 - c) * (1 - k)),
    g: Math.round(255 * (1 - m) * (1 - k)),
    b: Math.round(255 * (1 - y) * (1 - k)),
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const to = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

/** On-screen CMYK soft proof: converted back and slightly less saturated. */
export function cmykSoftProof(hex: string): string {
  const rgb = cmykToRgb(hexToCmyk(hex));
  const grey = 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
  const mix = (channel: number) => channel + (grey - channel) * 0.12;
  return rgbToHex({ r: mix(rgb.r), g: mix(rgb.g), b: mix(rgb.b) });
}

export function formatCmyk(hex: string): string {
  const { c, m, y, k } = hexToCmyk(hex);
  return `C ${Math.round(c)}% · M ${Math.round(m)}% · Y ${Math.round(y)}% · K ${Math.round(k)}%`;
}
