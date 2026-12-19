import { spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import readline from 'readline';

export interface PcVolumeState {
  volume: number;
  muted: boolean;
}

const PS_AUDIO_SCRIPT = `
Add-Type -TypeDefinition @'
using System;
using System.Globalization;
using System.Runtime.InteropServices;

[ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
    int RegisterControlChangeNotify(IntPtr pNotify);
    int UnregisterControlChangeNotify(IntPtr pNotify);
    int GetChannelCount(out uint pnChannelCount);
    int SetMasterVolumeLevel(float fLevelDB, ref Guid pguidEventContext);
    int SetMasterVolumeLevelScalar(float fLevel, ref Guid pguidEventContext);
    int GetMasterVolumeLevel(out float pfLevelDB);
    int GetMasterVolumeLevelScalar(out float pfLevel);
    int SetChannelVolumeLevel(uint nChannel, float fLevelDB, ref Guid pguidEventContext);
    int SetChannelVolumeLevelScalar(uint nChannel, float fLevel, ref Guid pguidEventContext);
    int GetChannelVolumeLevel(uint nChannel, out float pfLevelDB);
    int GetChannelVolumeLevelScalar(uint nChannel, out float pfLevel);
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, ref Guid pguidEventContext);
    int GetMute([MarshalAs(UnmanagedType.Bool)] out bool pbMute);
}

[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
    int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
}

[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
    int EnumAudioEndpoints(int dataFlow, int dwStateMask, out IntPtr ppDevices);
    int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice ppEndpoint);
}

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
class MMDeviceEnumeratorComObject {}

public class VintteaAudio {
    private static IAudioEndpointVolume GetVol() {
        var enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
        IMMDevice dev;
        Marshal.ThrowExceptionForHR(enumerator.GetDefaultAudioEndpoint(0, 1, out dev));
        Guid iid = typeof(IAudioEndpointVolume).GUID;
        object volObj;
        Marshal.ThrowExceptionForHR(dev.Activate(ref iid, 23, IntPtr.Zero, out volObj));
        return (IAudioEndpointVolume)volObj;
    }

    public static string GetState() {
        var vol = GetVol();
        float level;
        bool muted;
        Marshal.ThrowExceptionForHR(vol.GetMasterVolumeLevelScalar(out level));
        Marshal.ThrowExceptionForHR(vol.GetMute(out muted));
        return string.Format(CultureInfo.InvariantCulture, "VOL:{0:F3}|{1}", level, muted ? 1 : 0);
    }

    public static string SetVolume(float level) {
        var vol = GetVol();
        float clamped = Math.Max(0f, Math.Min(1f, level));
        Guid eventContext = Guid.Empty;
        Marshal.ThrowExceptionForHR(vol.SetMasterVolumeLevelScalar(clamped, ref eventContext));
        if (clamped > 0.001f) {
            bool muted;
            Marshal.ThrowExceptionForHR(vol.GetMute(out muted));
            if (muted) {
                Marshal.ThrowExceptionForHR(vol.SetMute(false, ref eventContext));
            }
        }
        return GetState();
    }

    public static string AdjustVolume(float delta) {
        var vol = GetVol();
        float current;
        Marshal.ThrowExceptionForHR(vol.GetMasterVolumeLevelScalar(out current));
        float target = Math.Max(0f, Math.Min(1f, current + delta));
        Guid eventContext = Guid.Empty;
        Marshal.ThrowExceptionForHR(vol.SetMasterVolumeLevelScalar(target, ref eventContext));
        if (delta > 0f && target > 0.001f) {
            bool muted;
            Marshal.ThrowExceptionForHR(vol.GetMute(out muted));
            if (muted) {
                Marshal.ThrowExceptionForHR(vol.SetMute(false, ref eventContext));
            }
        }
        return GetState();
    }

    public static string ToggleMute() {
        var vol = GetVol();
        bool muted;
        Marshal.ThrowExceptionForHR(vol.GetMute(out muted));
        Guid eventContext = Guid.Empty;
        Marshal.ThrowExceptionForHR(vol.SetMute(!muted, ref eventContext));
        return GetState();
    }
}
'@
[Console]::Out.WriteLine("READY")
[Console]::Out.Flush()

while ($null -ne ($line = [Console]::In.ReadLine())) {
    $cmd = $line.Trim()
    if (-not $cmd) { continue }
    try {
        $parts = $cmd.Split([char[]]@(' ', [char]9), [System.StringSplitOptions]::RemoveEmptyEntries)
        $op = if ($parts.Length -ge 1) { $parts[0] } else { '' }
        if ($op -eq 'get') {
            [Console]::Out.WriteLine([VintteaAudio]::GetState())
        } elseif ($op -eq 'volume' -and $parts.Length -ge 2) {
            $val = [float]::Parse($parts[1], [System.Globalization.CultureInfo]::InvariantCulture)
            [Console]::Out.WriteLine([VintteaAudio]::SetVolume($val))
        } elseif ($op -eq 'delta' -and $parts.Length -ge 2) {
            $val = [float]::Parse($parts[1], [System.Globalization.CultureInfo]::InvariantCulture)
            [Console]::Out.WriteLine([VintteaAudio]::AdjustVolume($val))
        } elseif ($op -eq 'mute') {
            [Console]::Out.WriteLine([VintteaAudio]::ToggleMute())
        } else {
            [Console]::Out.WriteLine("ERR:unknown")
        }
    } catch {
        [Console]::Out.WriteLine("ERR:" + $_.Exception.Message)
    }
    [Console]::Out.Flush()
}
`;

interface PendingRequest {
  command: string;
  resolve: (state: PcVolumeState | null) => void;
}

class PcVolumeController {
  private proc: ChildProcessWithoutNullStreams | null = null;
  private ready = false;
  private queue: PendingRequest[] = [];
  private inFlight: PendingRequest | null = null;
  private inFlightTimer: NodeJS.Timeout | null = null;

  private ensureWorker() {
    if (process.platform !== 'win32') return;
    if (this.proc && !this.proc.killed) return;

    this.ready = false;
    const encoded = Buffer.from(PS_AUDIO_SCRIPT, 'utf16le').toString('base64');
    const proc = spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-EncodedCommand', encoded], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    this.proc = proc;

    proc.stderr.on('data', (chunk: Buffer) => {
      console.error(`[Vinttea] PC volume worker: ${chunk.toString().trim()}`);
    });

    const rl = readline.createInterface({ input: proc.stdout });
    rl.on('line', (rawLine) => {
      const line = rawLine.trim();
      if (!line) return;

      if (line === 'READY') {
        this.ready = true;
        this.pumpQueue();
        return;
      }

      if (this.inFlight && (line.startsWith('VOL:') || line.startsWith('ERR:'))) {
        const req = this.inFlight;
        this.inFlight = null;
        if (this.inFlightTimer) {
          clearTimeout(this.inFlightTimer);
          this.inFlightTimer = null;
        }
        req.resolve(this.parseLine(line));
        if (line.startsWith('ERR:')) {
          console.error(`[Vinttea] PC volume command failed: ${line.slice(4)}`);
        }
        this.pumpQueue();
      }
    });

    proc.on('exit', () => {
      this.proc = null;
      this.ready = false;
      if (this.inFlight) {
        const req = this.inFlight;
        this.inFlight = null;
        if (this.inFlightTimer) {
          clearTimeout(this.inFlightTimer);
          this.inFlightTimer = null;
        }
        req.resolve(null);
      }
      while (this.queue.length > 0) {
        this.queue.shift()?.resolve(null);
      }
    });
  }

  private parseLine(line: string): PcVolumeState | null {
    if (!line.startsWith('VOL:')) return null;
    const payload = line.slice(4);
    const [volStr, muteStr] = payload.split('|');
    const volume = Number.parseFloat(volStr);
    if (!Number.isFinite(volume)) return null;
    return {
      volume: Math.max(0, Math.min(1, volume)),
      muted: muteStr === '1',
    };
  }

  private pumpQueue() {
    if (!this.ready || this.inFlight || !this.proc || this.queue.length === 0) return;

    const next = this.queue.shift()!;
    this.inFlight = next;
    this.inFlightTimer = setTimeout(() => {
      if (this.inFlight === next) {
        this.inFlight = null;
        next.resolve(null);
        this.pumpQueue();
      }
    }, 4000);

    try {
      this.proc.stdin.write(next.command + '\n');
    } catch {
      if (this.inFlightTimer) {
        clearTimeout(this.inFlightTimer);
        this.inFlightTimer = null;
      }
      this.inFlight = null;
      next.resolve(null);
      this.pumpQueue();
    }
  }

  private sendCommand(command: string): Promise<PcVolumeState | null> {
    if (process.platform !== 'win32') return Promise.resolve(null);
    this.ensureWorker();
    return new Promise((resolve) => {
      this.queue.push({ command, resolve });
      this.pumpQueue();
    });
  }

  init() {
    this.ensureWorker();
  }

  getState(): Promise<PcVolumeState | null> {
    return this.sendCommand('get');
  }

  setVolume(level: number): Promise<PcVolumeState | null> {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(level) ? level : 0.5));
    return this.sendCommand(`volume ${clamped.toFixed(3)}`);
  }

  adjustVolume(delta: number): Promise<PcVolumeState | null> {
    const safeDelta = Number.isFinite(delta) ? delta : 0.05;
    return this.sendCommand(`delta ${safeDelta.toFixed(3)}`);
  }

  toggleMute(): Promise<PcVolumeState | null> {
    return this.sendCommand('mute');
  }

  dispose() {
    if (this.proc && !this.proc.killed) {
      try {
        this.proc.stdin.end();
        this.proc.kill();
      } catch {}
    }
    this.proc = null;
    this.ready = false;
  }
}

export const pcVolumeController = new PcVolumeController();
