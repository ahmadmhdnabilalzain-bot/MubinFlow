/** Hands bytes to the browser as a file to save. */
export function download(name: string, bytes: Uint8Array, mime: string)
  : void {
  const url = URL.createObjectURL(new Blob([bytes as unknown as BlobPart],
    { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
