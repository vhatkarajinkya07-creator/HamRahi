import { useState, useCallback, useEffect } from "react";
import Cropper from "react-easy-crop";
import getCroppedImg from "../../utils/cropImage";
import { Button } from "primereact/button";

export default function ImageCropModal({
  isOpen,
  imageSrc,
  type = "avatar", // "avatar" or "cover"
  onCancel,
  onSave, // (blobFile, progressCallback) => Promise
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const [stage, setStage] = useState("idle"); // "idle" | "optimizing" | "uploading" | "saving" | "done"
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  // Reset modal state whenever modal is opened or a new image source is selected
  useEffect(() => {
    if (isOpen) {
      setStage("idle");
      setProgress(0);
      setErrorMsg("");
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      setCroppedAreaPixels(null);
    }
  }, [isOpen, imageSrc]);

  const onCropComplete = useCallback((_, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleRotate = () => {
    setRotation((r) => (r + 90) % 360);
  };

  const handleSave = async () => {
    if (!croppedAreaPixels || !imageSrc) return;

    setErrorMsg("");
    setStage("optimizing");
    setProgress(10);

    try {
      // Target dimensions: 512x512 for avatar, 1600x500 for cover
      const targetWidth = type === "avatar" ? 512 : 1600;
      const targetHeight = type === "avatar" ? 512 : 500;
      const fileName = type === "avatar" ? "avatar.jpg" : "cover.jpg";

      // 1. Crop & Compress Image locally
      const croppedResult = await getCroppedImg(
        imageSrc,
        croppedAreaPixels,
        rotation,
        targetWidth,
        targetHeight,
        fileName
      );

      setStage("uploading");
      setProgress(25);

      // 2. Pass file to parent onSave handler with upload progress listener
      await onSave(croppedResult.file, (uploadPercent) => {
        // Map upload percent 0-100 to overall stage progress 25-90%
        const mappedProgress = Math.min(90, 25 + Math.round((uploadPercent * 65) / 100));
        setProgress(mappedProgress);
      });

      setStage("saving");
      setProgress(95);

    } catch (err) {
      console.error("Failed to crop/upload image:", err);
      setStage("idle");
      setErrorMsg(err.response?.data?.message || "Failed to process image. Please try again.");
    }
  };

  if (!isOpen || !imageSrc) return null;

  const isAvatar = type === "avatar";
  const aspect = isAvatar ? 1 : 16 / 5;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-opacity">
      <div className="relative w-full max-w-xl rounded-[32px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl space-y-5 text-[var(--text-primary)]">
        
        {/* Modal Title Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2">
            <i className={`pi ${isAvatar ? "pi-user" : "pi-image"} text-xl text-[var(--theme-primary)]`} />
            <h3 className="text-xl font-bold tracking-tight">
              {isAvatar ? "Crop & Adjust Profile Picture" : "Crop & Adjust Cover Banner"}
            </h3>
          </div>
          {stage === "idle" && (
            <button
              type="button"
              onClick={onCancel}
              className="grid h-9 w-9 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            >
              <i className="pi pi-times text-base" />
            </button>
          )}
        </div>

        {/* Cropper Container */}
        <div className="relative h-[320px] w-full rounded-2xl overflow-hidden bg-black/40 border border-[var(--border-subtle)]">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={aspect}
            cropShape={isAvatar ? "round" : "rect"}
            showGrid={!isAvatar}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        {/* Editing Controls (Zoom & Rotate) */}
        {stage === "idle" && (
          <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1">
                <i className="pi pi-search-minus text-sm text-[var(--text-secondary)]" />
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full h-2 rounded-lg bg-[var(--bg-base)] accent-[var(--theme-primary)] cursor-pointer"
                />
                <i className="pi pi-search-plus text-sm text-[var(--text-secondary)]" />
              </div>

              <button
                type="button"
                onClick={handleRotate}
                className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--theme-primary)] transition-all active:scale-95 shrink-0"
              >
                <i className="pi pi-refresh text-xs" />
                <span>Rotate 90°</span>
              </button>
            </div>
          </div>
        )}

        {/* Multi-Stage Upload Progress Bar */}
        {stage !== "idle" && (
          <div className="space-y-2 py-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-[var(--theme-primary)] flex items-center gap-2">
                <i className="pi pi-spin pi-spinner text-sm" />
                {stage === "optimizing" && "Optimizing & Compressing Image..."}
                {stage === "uploading" && "Uploading to Secure Cloud Storage..."}
                {stage === "saving" && "Saving Profile Updates..."}
                {stage === "done" && "Completed Successfully!"}
              </span>
              <span className="text-[var(--text-secondary)]">{progress}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-[var(--bg-base)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--theme-primary)] via-[var(--color-sky)] to-[var(--color-violet)] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Error Feedback */}
        {errorMsg && (
          <p className="text-xs font-bold text-red-500 bg-red-500/10 border border-red-400/30 p-3 rounded-xl">
            {errorMsg}
          </p>
        )}

        {/* Actions Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] pt-4">
          <Button
            label="Cancel"
            outlined
            disabled={stage !== "idle"}
            onClick={onCancel}
            className="font-bold"
          />
          <Button
            label={stage !== "idle" ? "Processing..." : "Save & Upload"}
            icon="pi pi-check"
            loading={stage !== "idle"}
            disabled={stage !== "idle"}
            onClick={handleSave}
            className="font-bold"
          />
        </div>

      </div>
    </div>
  );
}
