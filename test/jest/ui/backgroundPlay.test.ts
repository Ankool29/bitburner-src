import { createQuietSound } from "../../../src/ui/backgroundPlay";

it("creates a sound that is very quiet but not silent, and loops smoothly", () => {
  const view = new DataView(createQuietSound());
  const samples = Array.from({ length: (view.byteLength - 44) / 2 }, (_, i) => view.getInt16(44 + i * 2, true));
  const loudest = Math.max(...samples.slice(0, 8000));
  expect(loudest).toBeGreaterThan(0);
  expect(loudest / 32768).toBeLessThan(0.002);
  expect(samples[0]).toBe(0);
  expect(Math.abs(samples[samples.length - 1])).toBeLessThan(2);
});
