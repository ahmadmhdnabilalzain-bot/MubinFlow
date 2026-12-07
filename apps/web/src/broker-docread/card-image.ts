import { withSampleLines } from "./png-mark";
import type { SampleDoc } from "./samples";

/**
 * A SAMPLE paper as a picture, drawn in the browser on a canvas. The
 * words it shows are also written inside the PNG (png-mark.ts) so the
 * demo reader can read the picture. Plain boxes and text: it copies no
 * real card's artwork, emblem or layout.
 */
const W = 720;
const H = 440;

export async function samplePng(d: SampleDoc): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  if (g === null) throw new Error("A picture cannot be drawn here.");
  g.fillStyle = "rgb(250 250 247)";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgb(90 90 90)";
  g.lineWidth = 3;
  g.strokeRect(10, 10, W - 20, H - 20);
  g.fillStyle = "rgb(30 30 30)";
  g.font = "bold 26px sans-serif";
  g.fillText(d.lines[0]!, 34, 58);
  g.font = "bold 16px sans-serif";
  g.fillText(d.lines[1]!, 34, 88);
  g.font = "20px sans-serif";
  d.lines.slice(2).forEach((l, i) => g.fillText(l, 34, 132 + i * 32));
  g.save();
  g.translate(W / 2, H / 2);
  g.rotate(-0.35);
  g.fillStyle = "rgb(200 40 40 / 0.22)";
  g.font = "bold 64px sans-serif";
  g.textAlign = "center";
  g.fillText("SAMPLE - fictional", 0, 0);
  g.restore();
  const blob: Blob | null = await new Promise((ok) =>
    canvas.toBlob(ok, "image/png"));
  if (blob === null) throw new Error("A picture could not be made.");
  return withSampleLines(new Uint8Array(await blob.arrayBuffer()), d.lines);
}
