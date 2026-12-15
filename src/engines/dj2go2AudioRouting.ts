import { MenahemAudioEngine } from './djAudioEngine';

export interface DJ2GO2AudioRouteResult {
  masterDeviceLabel: string;
  cueDeviceLabel: string;
  dualBusActive: boolean;
}

export async function bindDJ2GO2AudioOutputs(
  engine: MenahemAudioEngine
): Promise<DJ2GO2AudioRouteResult> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.enumerateDevices
  ) {
    return {
      masterDeviceLabel: 'Salida Estándar del Sistema',
      cueDeviceLabel: 'Bus Interno Web Audio (Audífonos)',
      dualBusActive: false,
    };
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const outputs = devices.filter((d) => d.kind === 'audiooutput');
    const dj2Main = outputs.find((d) => {
      const l = d.label.toLowerCase();
      return l.includes('dj2go2') && (l.includes('main') || l.includes('master') || l.includes('1-2'));
    });
    const dj2Cue = outputs.find((d) => {
      const l = d.label.toLowerCase();
      return l.includes('dj2go2') && (l.includes('headphone') || l.includes('cue') || l.includes('3-4') || l.includes('phono'));
    });

    const ctxWithSink = engine.ctx as AudioContext & { setSinkId?: (id: string) => Promise<void> };
    let dualBusActive = false;

    if (dj2Main && typeof ctxWithSink.setSinkId === 'function') {
      try {
        await ctxWithSink.setSinkId(dj2Main.deviceId);
      } catch {
        // Browser permission fallback
      }
    }

    if (dj2Cue) {
      dualBusActive = await engine.setCueOutputDevice(dj2Cue.deviceId);
    } else if (outputs.length > 1) {
      const alt = outputs.find((d) => d.deviceId !== 'default');
      if (alt) {
        dualBusActive = await engine.setCueOutputDevice(alt.deviceId);
      }
    }

    return {
      masterDeviceLabel: dj2Main?.label || outputs[0]?.label || 'Salida Master Principal',
      cueDeviceLabel: dj2Cue?.label || 'Bus PFL Audífonos + DJ Monkey AI',
      dualBusActive,
    };
  } catch {
    return {
      masterDeviceLabel: 'Salida Master Principal',
      cueDeviceLabel: 'Bus PFL Audífonos',
      dualBusActive: false,
    };
  }
}
