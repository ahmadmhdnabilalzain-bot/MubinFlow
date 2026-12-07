import { useEffect, useState } from "react";
import { W } from "./words";
import s from "./broker-docread.module.css";

/**
 * What was dropped, shown back: a picture as itself, anything else as
 * a tile with its name, type and size. HEIC and other pictures a
 * browser cannot draw fall back to the tile.
 */
export function Preview(p: { file: File | null; name: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setBroken(false);
    if (p.file === null || !p.file.type.startsWith("image/")) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(p.file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [p.file]);
  const kb = p.file === null ? 0 : Math.max(1, Math.round(
    p.file.size / 1024));
  return (
    <div className={s.preview} aria-label={W.preview}>
      {url !== null && !broken ? (
        <img src={url} alt={p.name} onError={() => setBroken(true)} />
      ) : (
        <div className={s.tile}>
          <strong>{p.name}</strong>
          <span>{p.file === null ? "" : `${p.file.type || "file"}, ${kb} KB`}
          </span>
        </div>
      )}
    </div>
  );
}
