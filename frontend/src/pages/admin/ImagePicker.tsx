import { useRef, useState } from "react";
import { uploadImages } from "../../lib/api";
import { CloseIcon, ImageIcon } from "../../components/icons";

// Choix de l'image d'un événement : envoyer une photo depuis l'ordinateur / le téléphone, ou coller une adresse web
export default function ImagePicker({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setSending(true);
    setError(null);
    try {
      const [url] = await uploadImages([files[0]]);
      onChange(url);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="relative flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-rose-dark bg-field sm:w-48">
        {value ? (
          <>
            <img src={value} alt="Aperçu" className="h-full w-full object-cover" />
            <button type="button" onClick={() => onChange("")} aria-label="Retirer l'image"
              className="absolute right-1.5 top-1.5 rounded-full bg-cream p-1 shadow hover:bg-rose">
              <CloseIcon size={16} />
            </button>
          </>
        ) : (
          <ImageIcon size={36} className="text-rose-dark" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <input ref={input} type="file" accept="image/*,.heic,.heif" className="hidden"
          onChange={(e) => pick(e.target.files)} />
        <button type="button" className="btn-secondary justify-center" disabled={sending} onClick={() => input.current?.click()}>
          <ImageIcon size={16} /> {sending ? "Envoi…" : value ? "Changer la photo" : "Envoyer une photo"}
        </button>
        <span className="text-xs font-normal text-bordeaux/60">JPG, PNG, WebP, GIF ou HEIC (iPhone), 25 Mo maximum. Ou collez une adresse :</span>
        <input type="url" placeholder="https://…" className="field !mt-0"
          value={value.startsWith("/uploads/") ? "" : value} onChange={(e) => onChange(e.target.value)} />
        {error && <p className="alert-error">{error}</p>}
      </div>
    </div>
  );
}
