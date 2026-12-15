import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, Power, Sparkles, Usb, Zap } from 'lucide-react';
import {
  buildDmx512UniversePacket,
  computeDmxFromEnergy,
  connectUsbDmxSerial,
  DMX_PALETTE_OPTIONS,
  DmxPaletteId,
  WebSerialPortLike,
} from '../engines/dmxLightingEngine';

interface DmxLightingRackProps {
  beatEnergy: number;
  activeBpm: number;
}

export const DmxLightingRack: React.FC<DmxLightingRackProps> = ({ beatEnergy, activeBpm }) => {
  const [palette, setPalette] = useState<DmxPaletteId>('club-rgb');
  const [dimmer, setDimmer] = useState(0.9);
  const [autoChorus, setAutoChorus] = useState(true);
  const [manualChorus, setManualChorus] = useState(false);
  const [blackout, setBlackout] = useState(false);
  const [startChannel, setStartChannel] = useState(1);
  const [usbStatus, setUsbStatus] = useState<string>(
    'Simulador DMX512 en vivo · Listo para USB-DMX'
  );
  const [usbConnected, setUsbConnected] = useState(false);
  const serialPortRef = useRef<WebSerialPortLike | null>(null);

  const isChorus = !blackout && (manualChorus || (autoChorus && beatEnergy >= 0.72));

  const frame = useMemo(
    () => computeDmxFromEnergy(beatEnergy, isChorus, blackout ? 0 : dimmer, palette),
    [beatEnergy, isChorus, blackout, dimmer, palette]
  );

  useEffect(() => {
    const port = serialPortRef.current;
    if (!usbConnected || !port?.writable) return;
    const packet = buildDmx512UniversePacket(startChannel, frame);
    let cancelled = false;
    (async () => {
      try {
        const writer = port.writable?.getWriter();
        if (!writer || cancelled) return;
        await writer.write(packet);
        writer.releaseLock();
      } catch {
        // Ignore transient serial write errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [usbConnected, startChannel, frame]);

  useEffect(() => {
    return () => {
      const port = serialPortRef.current;
      if (port) {
        void port.close().catch(() => {});
      }
    };
  }, []);

  const handleToggleUsb = async () => {
    if (usbConnected && serialPortRef.current) {
      await serialPortRef.current.close().catch(() => {});
      serialPortRef.current = null;
      setUsbConnected(false);
      setUsbStatus('USB-DMX desconectado · Modo simulador en cabina');
      return;
    }
    const res = await connectUsbDmxSerial();
    setUsbStatus(res.message);
    if (res.ok && res.port) {
      serialPortRef.current = res.port;
      setUsbConnected(true);
    }
  };

  const fixtures = [
    {
      name: 'PAR Izq',
      r: frame.red,
      g: frame.green,
      b: frame.blue,
      ch: startChannel,
    },
    {
      name: 'Moving Head A',
      r: frame.isChorus ? Math.min(255, frame.red + 40) : frame.blue,
      g: frame.green,
      b: frame.red,
      ch: startChannel + 5,
    },
    {
      name: 'Moving Head B',
      r: frame.blue,
      g: frame.isChorus ? Math.min(255, frame.green + 40) : frame.red,
      b: frame.green,
      ch: startChannel + 10,
    },
    {
      name: 'PAR Der',
      r: frame.red,
      g: frame.green,
      b: frame.blue,
      ch: startChannel + 15,
    },
  ];

  return (
    <section className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] p-3 space-y-3 text-xs text-[var(--cabin-text)]">
      {/* Header & Main Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
          <div>
            <h3 className="font-display font-extrabold text-sm">
              Control de Luces DMX512 · Sincronizado al Ritmo ({activeBpm.toFixed(1)} BPM)
            </h3>
            <p className="text-[11px] text-[var(--cabin-muted)]">{usbStatus}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoChorus((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${
              autoChorus
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-muted)]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Auto-Coro {autoChorus ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => {
              setBlackout(false);
              setManualChorus((v) => !v);
            }}
            className={`px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
              manualChorus
                ? 'bg-amber-500 text-black'
                : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-text)] hover:border-amber-500/60'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Coro / Estrobo
          </button>

          <button
            type="button"
            onClick={() => setBlackout((v) => !v)}
            className={`px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
              blackout
                ? 'bg-red-600 text-white'
                : 'border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-[var(--cabin-text)] hover:border-red-500/60'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {blackout ? 'BLACKOUT ON' : 'Blackout'}
          </button>

          <button
            type="button"
            onClick={() => void handleToggleUsb()}
            className={`px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
              usbConnected
                ? 'bg-emerald-600 text-white'
                : 'bg-blue-600 hover:bg-blue-500 text-white'
            }`}
          >
            <Usb className="w-3.5 h-3.5" />
            {usbConnected ? 'USB DMX Conectado' : 'Conectar USB DMX'}
          </button>
        </div>
      </div>

      {/* Live 4-Fixture Stage Rig Preview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {fixtures.map((fx) => {
          const rgbStr = `rgb(${fx.r}, ${fx.g}, ${fx.b})`;
          return (
            <div
              key={fx.name}
              className="rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] p-2.5 flex items-center gap-3"
            >
              <div
                className="w-10 h-10 rounded-full border border-white/25 shrink-0 transition-all duration-100"
                style={{
                  backgroundColor: blackout ? '#18181b' : rgbStr,
                  boxShadow: blackout
                    ? 'none'
                    : `0 0 ${frame.isChorus ? 22 : 12}px ${rgbStr}`,
                }}
              />
              <div className="min-w-0">
                <p className="font-display font-bold text-xs truncate">{fx.name}</p>
                <p className="font-mono-tech text-[10px] text-[var(--cabin-muted)]">
                  CH {fx.ch} · RGB({fx.r},{fx.g},{fx.b})
                </p>
                <p className="font-mono-tech text-[10px] text-amber-500">
                  {frame.strobe > 0 ? `STROBE ${frame.strobe}` : `DIM ${frame.dimmer}`}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Palette, Dimmer & Channel Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-tech text-[11px] font-bold text-[var(--cabin-muted)] uppercase">
            Paleta:
          </span>
          {DMX_PALETTE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPalette(opt.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                palette === opt.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/30"
                style={{ backgroundColor: opt.swatch }}
              />
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2">
            <span className="font-mono-tech text-[11px] text-[var(--cabin-muted)]">Dimmer:</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={dimmer}
              onChange={(e) => {
                setBlackout(false);
                setDimmer(Number(e.target.value));
              }}
              className="w-24 accent-amber-500 cursor-pointer"
            />
            <span className="font-mono-tech font-bold w-8 text-right">
              {Math.round((blackout ? 0 : dimmer) * 100)}%
            </span>
          </label>

          <label className="inline-flex items-center gap-1.5">
            <span className="font-mono-tech text-[11px] text-[var(--cabin-muted)]">
              Canal Inicial:
            </span>
            <input
              type="number"
              min={1}
              max={496}
              value={startChannel}
              onChange={(e) =>
                setStartChannel(Math.max(1, Math.min(496, Number(e.target.value) || 1)))
              }
              className="w-16 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] px-2 py-0.5 font-mono-tech text-xs"
            />
          </label>
        </div>
      </div>
    </section>
  );
};
