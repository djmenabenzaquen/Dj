export type DmxPaletteId = 'club-rgb' | 'fuego' | 'oceano' | 'estrobo-blanco';

export interface DmxLightingFrame {
  red: number;
  green: number;
  blue: number;
  strobe: number;
  dimmer: number;
  isChorus: boolean;
}

export interface DmxPaletteOption {
  id: DmxPaletteId;
  label: string;
  swatch: string;
}

export const DMX_PALETTE_OPTIONS: DmxPaletteOption[] = [
  { id: 'club-rgb', label: 'Club RGB', swatch: '#22c55e' },
  { id: 'fuego', label: 'Fuego', swatch: '#f97316' },
  { id: 'oceano', label: 'Océano', swatch: '#0ea5e9' },
  { id: 'estrobo-blanco', label: 'Estrobo Blanco', swatch: '#e2e8f0' },
];

export function computeDmxFromEnergy(
  bassEnergy: number,
  isChorus: boolean,
  dimmer0to1 = 1,
  palette: DmxPaletteId = 'club-rgb'
): DmxLightingFrame {
  const clamped = Math.max(0, Math.min(1, bassEnergy));
  const dimmer = Math.max(0, Math.min(1, dimmer0to1));

  let rawR = 0;
  let rawG = 0;
  let rawB = 0;

  if (palette === 'fuego') {
    rawR = Math.round(140 + clamped * 115);
    rawG = Math.round((isChorus ? 130 : 55) * clamped);
    rawB = Math.round(isChorus ? 35 : 8);
  } else if (palette === 'oceano') {
    rawR = Math.round(isChorus ? 55 : 15);
    rawG = Math.round(80 + clamped * 165);
    rawB = Math.round(140 + clamped * 115);
  } else if (palette === 'estrobo-blanco') {
    const level = Math.round(110 + clamped * 145);
    rawR = level;
    rawG = level;
    rawB = level;
  } else {
    // Club RGB reactive palette
    rawR = Math.round(clamped * 255);
    rawG = isChorus ? Math.round(160 + clamped * 95) : Math.round((1 - clamped * 0.4) * 140);
    rawB = Math.round((1 - clamped * 0.35) * 235);
  }

  return {
    red: Math.min(255, Math.round(rawR * dimmer)),
    green: Math.min(255, Math.round(rawG * dimmer)),
    blue: Math.min(255, Math.round(rawB * dimmer)),
    strobe: isChorus && dimmer > 0.05 ? Math.min(255, Math.round(180 + clamped * 75)) : 0,
    dimmer: Math.round(dimmer * 255),
    isChorus,
  };
}

export function buildDmx512UniversePacket(
  startChannel: number,
  frame: DmxLightingFrame
): Uint8Array {
  const universe = new Uint8Array(513);
  universe[0] = 0; // DMX512 Start Code
  const ch = Math.max(1, Math.min(508, Math.floor(startChannel)));
  universe[ch] = frame.dimmer;
  universe[ch + 1] = frame.red;
  universe[ch + 2] = frame.green;
  universe[ch + 3] = frame.blue;
  universe[ch + 4] = frame.strobe;
  return universe;
}

export interface WebSerialPortLike {
  open: (options: { baudRate: number; stopBits?: number }) => Promise<void>;
  close: () => Promise<void>;
  writable?: WritableStream<Uint8Array> | null;
}

export async function connectUsbDmxSerial(): Promise<{
  ok: boolean;
  port: WebSerialPortLike | null;
  message: string;
}> {
  if (typeof navigator === 'undefined') {
    return { ok: false, port: null, message: 'Entorno sin navegador.' };
  }
  const navWithSerial = navigator as unknown as {
    serial?: { requestPort: () => Promise<WebSerialPortLike> };
  };
  if (!navWithSerial.serial || typeof navWithSerial.serial.requestPort !== 'function') {
    return {
      ok: false,
      port: null,
      message:
        'Tu navegador no expone Web Serial aquí. Usa Chrome/Edge en ventana completa para interfaz USB-DMX física; la simulación visual DMX funciona en tiempo real.',
    };
  }
  try {
    const port = await navWithSerial.serial.requestPort();
    await port.open({ baudRate: 250000, stopBits: 2 });
    return {
      ok: true,
      port,
      message: 'Interfaz USB-DMX conectada a 250,000 baudios (DMX512 activo).',
    };
  } catch (err) {
    return {
      ok: false,
      port: null,
      message:
        err instanceof Error
          ? `Conexión USB-DMX cancelada o bloqueada: ${err.message}`
          : 'No se pudo abrir el puerto USB-DMX.',
    };
  }
}
