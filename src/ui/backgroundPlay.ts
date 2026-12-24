import { EventEmitter } from "../utils/EventEmitter";
import { saveGame } from "../SaveObject";

/**
 * Phones slow down, then freeze pages in the background, except those playing media. While this mode is on, the game
 * plays a sound that cannot be heard. It must not be fully silent, because browsers ignore silent pages.
 */
export const BackgroundPlayEvents = new EventEmitter<[]>();

const storageKey = "bitburner-mobile-background-play";
const sampleRate = 8000;
/** Media shorter than a few seconds do not get a notification, which is what keeps the page alive. */
const seconds = 20;
/** Too low for the speaker of a phone, and about a thousand times quieter than music. */
const frequency = 30;
const amplitude = 40;

/** A mono 16-bit WAV file. It holds a whole number of waves, so that it repeats without a click. */
export function createQuietSound(): ArrayBuffer {
  const samples = sampleRate * seconds;
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const writeText = (offset: number, text: string) =>
    Array.from(text).forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
  writeText(0, "RIFF");
  view.setUint32(4, 36 + samples * 2, true);
  writeText(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    view.setInt16(44 + i * 2, Math.round(amplitude * Math.sin((2 * Math.PI * frequency * i) / sampleRate)), true);
  }
  return buffer;
}

let enabled = false;
let audio: HTMLAudioElement | null = null;

function remember(value: boolean): void {
  try {
    if (value) localStorage.setItem(storageKey, "on");
    else localStorage.removeItem(storageKey);
  } catch (error) {
    console.error(error);
  }
}

function getAudio(): HTMLAudioElement {
  if (audio) return audio;
  audio = new Audio(URL.createObjectURL(new Blob([createQuietSound()], { type: "audio/wav" })));
  audio.loop = true;
  audio.addEventListener("playing", () => BackgroundPlayEvents.emit());
  audio.addEventListener("pause", () => BackgroundPlayEvents.emit());
  return audio;
}

/** "interrupted" when another app took the sound over, or before the first touch after opening the game. */
export function getBackgroundPlayState(): "off" | "on" | "interrupted" {
  if (!enabled) return "off";
  return audio && !audio.paused ? "on" : "interrupted";
}

/** Browsers only allow a sound to start during a touch. */
async function play(): Promise<void> {
  try {
    await getAudio().play();
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: "Bitburner", artist: "Tes scripts continuent" });
      navigator.mediaSession.setActionHandler("play", () => void play());
      navigator.mediaSession.setActionHandler("pause", () => setBackgroundPlay(false));
    }
  } catch (error) {
    console.warn("Could not keep the game running in the background", error);
  }
  BackgroundPlayEvents.emit();
}

export function setBackgroundPlay(value: boolean): void {
  enabled = value;
  remember(value);
  if (value) void play();
  else audio?.pause();
  BackgroundPlayEvents.emit();
}

/** To call once, when the game has been loaded. */
export function initBackgroundPlay(): void {
  try {
    enabled = localStorage.getItem(storageKey) === "on";
  } catch {
    enabled = false;
  }
  // Start again after the game was closed or another app took the sound over.
  document.addEventListener(
    "pointerup",
    () => {
      if (getBackgroundPlayState() === "interrupted") void play();
    },
    true,
  );
  // The phone may close the game at any time once it is in the background.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveGame(false).catch(console.error);
    else if (getBackgroundPlayState() === "interrupted") void play();
  });
}
