"use client";

import { useEffect, useRef } from "react";
import * as fabric from "fabric";
import { CREATIVE_FONT_OPTIONS } from "@/lib/fonts/creative-fonts";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";

export interface CanvasTextElement {
  id: string;
  type: "text";
  x: number;
  y: number;
  width: number;
  rotation: number;
  text: string;
  fontFamily: string;
  fontSize: number;
  fill: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: "left" | "center" | "right";
  letterSpacing: number;
}

export interface CanvasImageElement {
  id: string;
  type: "image";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  src: string;
}

export type CanvasElement = CanvasTextElement | CanvasImageElement;

export interface CanvasBackground {
  mode: "solid" | "gradient" | "image";
  color: string;
  gradientFrom: string;
  gradientTo: string;
  image: string | null;
}

export interface CanvasFrame {
  width: number; // 0 = no frame
  color: string;
  style: "solid" | "dashed" | "dotted";
}

export const DEFAULT_FRAME: CanvasFrame = { width: 0, color: "#ffffff", style: "solid" };

export interface CanvasScene {
  width: number;
  height: number;
  background: CanvasBackground;
  frame?: CanvasFrame;
  elements: CanvasElement[];
}

// Tags the frame's fabric.Rect so it stays out of the elements list and can
// always be re-raised above whatever else gets added to the canvas.
const FRAME_ID = "__frame__";

let idCounter = 0;
export function newElementId() {
  idCounter += 1;
  return `el_${Date.now()}_${idCounter}`;
}

// A plain-data snapshot of whatever's selected — this is what the page's
// top bar renders controls from, so it never has to touch fabric objects
// directly (the canvas stays fully encapsulated in this file).
export interface SelectionInfo {
  kind: "text" | "image";
  fontFamily: string;
  fontSize: number;
  fill: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: "left" | "center" | "right";
}

export interface CanvasEditorHandle {
  getScene: () => CanvasScene;
  getDataUrl: (pixelRatio?: number, format?: "png" | "jpeg") => string;
  setBackground: (bg: CanvasBackground) => void;
  setFrame: (frame: CanvasFrame) => void;
  addText: () => void;
  addImage: (file: File) => void;
  addImageFromUrl: (url: string) => void;
  deleteSelected: () => void;
  reorder: (dir: "front" | "back") => void;
  setTextProp: (patch: Partial<fabric.TOptions<fabric.TextboxProps>>) => void;
  undo: () => void;
  redo: () => void;
}

interface FabricObjectData {
  id: string;
}

function applyBackground(canvas: fabric.Canvas, bg: CanvasBackground, width: number, height: number) {
  if (bg.mode === "image" && bg.image) {
    fabric.FabricImage.fromURL(bg.image, { crossOrigin: "anonymous" }).then((img) => {
      img.set({
        scaleX: width / (img.width || width),
        scaleY: height / (img.height || height),
        originX: "left",
        originY: "top",
      });
      canvas.backgroundImage = img;
      canvas.backgroundColor = "";
      canvas.requestRenderAll();
    });
  } else if (bg.mode === "gradient") {
    canvas.backgroundImage = undefined;
    canvas.backgroundColor = new fabric.Gradient({
      type: "linear",
      coords: { x1: 0, y1: 0, x2: 0, y2: height },
      colorStops: [
        { offset: 0, color: bg.gradientFrom },
        { offset: 1, color: bg.gradientTo },
      ],
    });
    canvas.requestRenderAll();
  } else {
    canvas.backgroundImage = undefined;
    canvas.backgroundColor = bg.color;
    canvas.requestRenderAll();
  }
}

function applyFrame(canvas: fabric.Canvas, frame: CanvasFrame, width: number, height: number) {
  const existing = canvas.getObjects().find((o) => (o.get("data") as FabricObjectData | undefined)?.id === FRAME_ID);
  if (existing) canvas.remove(existing);
  if (!frame || frame.width <= 0) {
    canvas.requestRenderAll();
    return;
  }
  const strokeWidth = frame.width;
  const rect = new fabric.Rect({
    originX: "left",
    originY: "top",
    left: strokeWidth / 2,
    top: strokeWidth / 2,
    width: Math.max(0, width - strokeWidth),
    height: Math.max(0, height - strokeWidth),
    fill: "transparent",
    stroke: frame.color,
    strokeWidth,
    strokeDashArray:
      frame.style === "dashed" ? [strokeWidth * 2.5, strokeWidth * 1.75] : frame.style === "dotted" ? [0.001, strokeWidth * 1.9] : undefined,
    strokeLineCap: frame.style === "dotted" ? "round" : "butt",
    strokeUniform: true,
    selectable: false,
    evented: false,
    hoverCursor: "default",
  });
  rect.set("data", { id: FRAME_ID } satisfies FabricObjectData);
  canvas.add(rect);
  canvas.bringObjectToFront(rect);
  canvas.requestRenderAll();
}

function bringFrameToFront(canvas: fabric.Canvas) {
  const frameObj = canvas.getObjects().find((o) => (o.get("data") as FabricObjectData | undefined)?.id === FRAME_ID);
  if (frameObj) canvas.bringObjectToFront(frameObj);
}

// Reads the live canvas back into our plain-data scene format. Resize
// handles leave their mark as scaleX/scaleY on the fabric object rather
// than mutating width/fontSize directly — normalizeScale() (called on
// every object:modified) folds that back into width/fontSize immediately
// for text and shapes, so those are a straight property read. Images are
// the exception: their scale is left as-is (see normalizeScale), so we
// read the display size via getScaledWidth/getScaledHeight instead.
function serializeScene(canvas: fabric.Canvas, width: number, height: number, background: CanvasBackground, frame: CanvasFrame): CanvasScene {
  const elements: CanvasElement[] = canvas
    .getObjects()
    .filter((obj) => (obj.get("data") as FabricObjectData | undefined)?.id !== FRAME_ID)
    .map((obj) => {
      const id = (obj.get("data") as FabricObjectData | undefined)?.id || newElementId();
      if (obj instanceof fabric.Textbox) {
        return {
          id,
          type: "text",
          x: obj.left ?? 0,
          y: obj.top ?? 0,
          width: obj.width ?? 200,
          rotation: obj.angle ?? 0,
          text: obj.text ?? "",
          fontFamily: obj.fontFamily ?? CREATIVE_FONT_OPTIONS[1].value,
          fontSize: obj.fontSize ?? 24,
          fill: (obj.fill as string) ?? "#ffffff",
          bold: obj.fontWeight === "bold" || obj.fontWeight === 700,
          italic: obj.fontStyle === "italic",
          underline: obj.underline === true,
          align: (obj.textAlign as "left" | "center" | "right") ?? "center",
          // Fabric's charSpacing is thousandths-of-an-em; we store letterSpacing
          // as plain px (matching every other size field) and convert both ways.
          letterSpacing: ((obj.charSpacing ?? 0) / 1000) * (obj.fontSize ?? 24),
        } satisfies CanvasTextElement;
      }
      const img = obj as fabric.FabricImage;
      // Images keep their scaleX/scaleY (normalizeScale skips them — folding
      // scale into width/height would clip the source bitmap instead of
      // resizing it), so read the on-canvas display size via getScaledWidth,
      // not the raw (unscaled) width/height.
      return {
        id,
        type: "image",
        x: img.left ?? 0,
        y: img.top ?? 0,
        width: img.getScaledWidth() || 200,
        height: img.getScaledHeight() || 200,
        rotation: img.angle ?? 0,
        src: img.getSrc(),
      } satisfies CanvasImageElement;
    });
  return { width, height, background, frame, elements };
}

// Folds any resize-handle scale factor back into width/fontSize (text) or
// width/height (images), then pins scale at 1 — keeps our serialized data
// model scale-free, and keeps text crisp (Fabric re-wraps/re-renders the
// glyphs at the new font size instead of stretching a bitmap).
function normalizeScale(obj: fabric.FabricObject) {
  const scaleX = obj.scaleX ?? 1;
  const scaleY = obj.scaleY ?? 1;
  if (scaleX === 1 && scaleY === 1) return;
  if (obj instanceof fabric.Textbox) {
    obj.set({
      width: (obj.width ?? 200) * scaleX,
      fontSize: Math.max(6, Math.round((obj.fontSize ?? 24) * scaleY)),
      scaleX: 1,
      scaleY: 1,
    });
  } else if (!(obj instanceof fabric.FabricImage)) {
    // Images: width/height are the source crop rect, not a display box —
    // baking scale into them clips the bitmap instead of resizing it.
    // Leave scaleX/scaleY as-is; Fabric already scales the drawn image correctly.
    obj.set({
      width: (obj.width ?? 200) * scaleX,
      height: (obj.height ?? 200) * scaleY,
      scaleX: 1,
      scaleY: 1,
    });
  }
  obj.setCoords();
}

function toSelectionInfo(obj: fabric.FabricObject | null | undefined): SelectionInfo | null {
  if (!obj) return null;
  if (obj instanceof fabric.Textbox) {
    return {
      kind: "text",
      fontFamily: obj.fontFamily ?? CREATIVE_FONT_OPTIONS[1].value,
      fontSize: Math.round(obj.fontSize ?? 24),
      fill: String(obj.fill ?? "#ffffff"),
      bold: obj.fontWeight === "bold" || obj.fontWeight === 700,
      italic: obj.fontStyle === "italic",
      underline: obj.underline === true,
      align: (obj.textAlign as "left" | "center" | "right") ?? "center",
    };
  }
  return { kind: "image", fontFamily: "", fontSize: 0, fill: "", bold: false, italic: false, underline: false, align: "center" };
}

interface CanvasEditorProps {
  initialScene: CanvasScene;
  displayWidth: number;
  displayHeight: number;
  onReady?: (handle: CanvasEditorHandle) => void;
  onSelectionChange?: (info: SelectionInfo | null) => void;
  onHistoryChange?: (state: { canUndo: boolean; canRedo: boolean }) => void;
}

export default function CanvasEditor({ initialScene, displayWidth, displayHeight, onReady, onSelectionChange, onHistoryChange }: CanvasEditorProps) {
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const backgroundRef = useRef<CanvasBackground>(initialScene.background);
  const frameRef = useRef<CanvasFrame>(initialScene.frame ?? DEFAULT_FRAME);
  const sceneSizeRef = useRef({ width: initialScene.width, height: initialScene.height });
  const onSelectionChangeRef = useRef(onSelectionChange);
  useEffect(() => {
    onSelectionChangeRef.current = onSelectionChange;
  }, [onSelectionChange]);
  const onHistoryChangeRef = useRef(onHistoryChange);
  useEffect(() => {
    onHistoryChangeRef.current = onHistoryChange;
  }, [onHistoryChange]);

  useEffect(() => {
    if (!canvasElRef.current) return undefined;
    const canvas = new fabric.Canvas(canvasElRef.current, {
      preserveObjectStacking: true,
      selectionColor: "rgba(1,119,207,0.1)",
      selectionBorderColor: "#0177cf",
    });
    fabricRef.current = canvas;
    const scale = displayWidth / initialScene.width;
    canvas.setDimensions({ width: displayWidth, height: displayHeight });
    canvas.setZoom(scale);

    const { width, height, background, elements } = initialScene;
    sceneSizeRef.current = { width, height };
    applyBackground(canvas, background, width, height);

    let disposed = false;

    // Fabric measures text at creation time. Canvas-only fonts may not have
    // started loading yet, so document.fonts.ready alone can resolve too early.
    const setup = async () => {
      try {
        await Promise.allSettled(elements.map((el) => {
          if (el.type !== "text") return;
          const style = el.italic ? "italic" : "normal";
          const weight = el.bold ? 700 : 400;
          return document.fonts.load(`${style} ${weight} ${el.fontSize}px ${el.fontFamily}`, el.text);
        }));
      } catch {
        // Font Loading API unavailable — fall back to laying out immediately.
      }
      if (disposed) return;

      elements.forEach((el) => {
        if (el.type === "text") {
          const tb = new fabric.Textbox(el.text, {
            left: el.x,
            top: el.y,
            originX: "left",
            originY: "top",
            width: el.width,
            angle: el.rotation,
            fontFamily: el.fontFamily,
            fontSize: el.fontSize,
            fill: el.fill,
            fontWeight: el.bold ? "bold" : "normal",
            fontStyle: el.italic ? "italic" : "normal",
            underline: el.underline,
            textAlign: el.align,
            charSpacing: el.fontSize ? (el.letterSpacing / el.fontSize) * 1000 : 0,
          });
          tb.set("data", { id: el.id } satisfies FabricObjectData);
          canvas.add(tb);
        } else {
          fabric.FabricImage.fromURL(el.src, { crossOrigin: "anonymous" }).then((img) => {
            if (disposed) return;
            img.set({
              left: el.x,
              top: el.y,
              originX: "left",
              originY: "top",
              angle: el.rotation,
              scaleX: el.width / (img.width || el.width),
              scaleY: el.height / (img.height || el.height),
            });
            img.set("data", { id: el.id } satisfies FabricObjectData);
            canvas.add(img);
            bringFrameToFront(canvas);
            canvas.requestRenderAll();
          });
        }
      });
      applyFrame(canvas, frameRef.current, width, height);
      canvas.requestRenderAll();
      afterInitialLoad();
    };

    let checkpointTimer: ReturnType<typeof setTimeout> | null = null;
    let keyHandler: ((e: KeyboardEvent) => void) | null = null;

    const afterInitialLoad = () => {
      // Undo/redo: a plain stack of full-canvas JSON snapshots. Checkpoints
      // are taken after any settled change (object added/removed/modified,
      // background swap, or a toolbar edit) rather than continuously while
      // dragging, so one drag/resize/typing session collapses into one step.
      const history: { stack: string[]; index: number; suspended: boolean } = { stack: [], index: -1, suspended: false };
      const emitHistory = () => onHistoryChangeRef.current?.({ canUndo: history.index > 0, canRedo: history.index < history.stack.length - 1 });
      const checkpoint = (immediate = false) => {
        if (history.suspended) return;
        const commit = () => {
          const json = JSON.stringify(canvas.toObject(["data"]));
          if (json === history.stack[history.index]) return;
          history.stack = history.stack.slice(0, history.index + 1);
          history.stack.push(json);
          if (history.stack.length > 60) history.stack.shift();
          history.index = history.stack.length - 1;
          emitHistory();
        };
        if (immediate) {
          if (checkpointTimer) clearTimeout(checkpointTimer);
          commit();
        } else {
          if (checkpointTimer) clearTimeout(checkpointTimer);
          checkpointTimer = setTimeout(commit, 400);
        }
      };
      checkpoint(true); // baseline state, so undo can always return to the starting design

      const restoreSnapshot = (json: string) => {
        history.suspended = true;
        canvas.discardActiveObject();
        canvas.loadFromJSON(JSON.parse(json)).then(() => {
          canvas.requestRenderAll();
          history.suspended = false;
          onSelectionChangeRef.current?.(null);
        });
      };
      const undo = () => {
        if (history.index <= 0) return;
        history.index -= 1;
        restoreSnapshot(history.stack[history.index]);
        emitHistory();
      };
      const redo = () => {
        if (history.index >= history.stack.length - 1) return;
        history.index += 1;
        restoreSnapshot(history.stack[history.index]);
        emitHistory();
      };

      const emitSelection = () => onSelectionChangeRef.current?.(toSelectionInfo(canvas.getActiveObject()));
      const onModified = (e: { target?: fabric.FabricObject }) => {
        if (e.target) normalizeScale(e.target);
        emitSelection();
        checkpoint(true);
      };
      canvas.on("selection:created", emitSelection);
      canvas.on("selection:updated", emitSelection);
      canvas.on("selection:cleared", () => onSelectionChangeRef.current?.(null));
      canvas.on("object:modified", onModified);
      canvas.on("object:added", () => checkpoint(true));
      canvas.on("object:removed", () => checkpoint(true));
      canvas.on("text:changed", () => {
        emitSelection();
        checkpoint();
      });

      const deleteSelected = () => {
        const obj = canvas.getActiveObject();
        if (!obj) return;
        canvas.remove(obj);
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        onSelectionChangeRef.current?.(null);
      };

      const insertImageFromSrc = (src: string) => {
        fabric.FabricImage.fromURL(src, { crossOrigin: "anonymous" }).then((img) => {
          const { width: w, height: h } = sceneSizeRef.current;
          const maxW = w * 0.4;
          const naturalW = img.width || maxW;
          const s = Math.min(1, maxW / naturalW);
          img.set({
            left: w * 0.5 - (naturalW * s) / 2,
            top: h * 0.5 - ((img.height || maxW) * s) / 2,
            originX: "left",
            originY: "top",
            scaleX: s,
            scaleY: s,
          });
          img.set("data", { id: newElementId() } satisfies FabricObjectData);
          canvas.add(img);
          bringFrameToFront(canvas);
          canvas.setActiveObject(img);
          canvas.requestRenderAll();
        });
      };

      const handler: CanvasEditorHandle = {
        getScene: () => {
          canvas.getObjects().forEach(normalizeScale);
          return serializeScene(canvas, sceneSizeRef.current.width, sceneSizeRef.current.height, backgroundRef.current, frameRef.current);
        },
        getDataUrl: (pixelRatio = 2, format = "png") => {
          const prevZoom = canvas.getZoom();
          const prevW = canvas.getWidth();
          const prevH = canvas.getHeight();
          canvas.discardActiveObject();
          canvas.setZoom(1);
          canvas.setDimensions({ width: sceneSizeRef.current.width, height: sceneSizeRef.current.height });
          canvas.renderAll();
          const url = canvas.toDataURL({ format, multiplier: pixelRatio, ...(format === "jpeg" ? { quality: 0.95 } : {}) });
          canvas.setZoom(prevZoom);
          canvas.setDimensions({ width: prevW, height: prevH });
          canvas.renderAll();
          return url;
        },
        setBackground: (bg) => {
          backgroundRef.current = bg;
          applyBackground(canvas, bg, sceneSizeRef.current.width, sceneSizeRef.current.height);
          checkpoint();
        },
        setFrame: (frame) => {
          frameRef.current = frame;
          applyFrame(canvas, frame, sceneSizeRef.current.width, sceneSizeRef.current.height);
          checkpoint();
        },
        addText: () => {
          const { width: w, height: h } = sceneSizeRef.current;
          const tb = new fabric.Textbox("New Text", {
            left: w * 0.5 - 150,
            top: h * 0.5 - 20,
            originX: "left",
            originY: "top",
            width: 300,
            fontFamily: CREATIVE_FONT_OPTIONS[1].value,
            fontSize: 32,
            fill: "#ffffff",
            textAlign: "center",
          });
          tb.set("data", { id: newElementId() } satisfies FabricObjectData);
          canvas.add(tb);
          bringFrameToFront(canvas);
          canvas.setActiveObject(tb);
          canvas.requestRenderAll();
        },
        addImage: (file) => {
          const sizeError = checkImageFile(file, IMAGE_SPECS.generic);
          if (sizeError) { alert(sizeError); return; }
          const reader = new FileReader();
          reader.onload = () => {
            const src = typeof reader.result === "string" ? reader.result : "";
            if (!src) return;
            insertImageFromSrc(src);
          };
          reader.readAsDataURL(file);
        },
        addImageFromUrl: (url) => insertImageFromSrc(url),
        deleteSelected,
        reorder: (dir) => {
          const obj = canvas.getActiveObject();
          if (!obj) return;
          if (dir === "front") canvas.bringObjectToFront(obj);
          else canvas.sendObjectToBack(obj);
          bringFrameToFront(canvas);
          canvas.requestRenderAll();
          checkpoint(true);
        },
        setTextProp: (patch) => {
          const obj = canvas.getActiveObject();
          if (!obj) return;
          obj.set(patch);
          obj.setCoords();
          canvas.requestRenderAll();
          emitSelection();
          checkpoint();
        },
        undo,
        redo,
      };
      onReady?.(handler);

      keyHandler = (e: KeyboardEvent) => {
        const obj = canvas.getActiveObject();
        const active = document.activeElement;
        const isTyping = active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.tagName === "SELECT");
        const isEditingText = obj instanceof fabric.Textbox && obj.isEditing;
        if (isTyping || isEditingText) return;

        const meta = e.metaKey || e.ctrlKey;
        if (meta && e.key.toLowerCase() === "z") {
          e.preventDefault();
          if (e.shiftKey) redo();
          else undo();
          return;
        }
        if (meta && e.key.toLowerCase() === "y") {
          e.preventDefault();
          redo();
          return;
        }
        if (!obj) return;
        if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          deleteSelected();
        }
      };
      window.addEventListener("keydown", keyHandler);
    };

    setup();

    return () => {
      disposed = true;
      if (checkpointTimer) clearTimeout(checkpointTimer);
      if (keyHandler) window.removeEventListener("keydown", keyHandler);
      canvas.dispose();
      fabricRef.current = null;
    };
    // Runs once — the editor owns its own imperative state from here on;
    // updates flow out via the onReady/onSelectionChange callbacks, not
    // back in via props.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="overflow-hidden border border-slate-800 shadow-xl" style={{ width: displayWidth, height: displayHeight }}>
      <canvas ref={canvasElRef} />
    </div>
  );
}

export function CanvasBackgroundControls({
  background,
  onChange,
  presetImages,
}: {
  background: CanvasBackground;
  onChange: (bg: CanvasBackground) => void;
  // Optional gallery of ready-made background image URLs shown above the
  // upload dropzone (e.g. certificate background presets) — omit for
  // creators (Poster/Ad) that only support a custom upload.
  presetImages?: string[];
}) {
  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const sizeError = checkImageFile(file, IMAGE_SPECS.background);
    if (sizeError) { alert(sizeError); return; }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onChange({ ...background, mode: "image", image: reader.result });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
        {(["solid", "gradient", "image"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => onChange({ ...background, mode: m })}
            className={`flex-1 py-1.5 text-[11px] font-bold capitalize ${
              background.mode === m ? "bg-primary text-white" : "bg-slate-50 dark:bg-slate-900 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {background.mode === "solid" && (
        <div className="flex items-center gap-2">
          <input type="color" value={background.color} onChange={(e) => onChange({ ...background, color: e.target.value })} className="w-8 h-8 rounded border-none cursor-pointer bg-transparent" />
          <span className="text-xs font-mono text-slate-550 dark:text-slate-450 uppercase">{background.color}</span>
        </div>
      )}

      {background.mode === "gradient" && (
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <input type="color" value={background.gradientFrom} onChange={(e) => onChange({ ...background, gradientFrom: e.target.value })} className="w-8 h-8 rounded border-none cursor-pointer bg-transparent" />
            <span className="text-[10px] text-slate-400">From</span>
          </div>
          <div className="flex items-center gap-2">
            <input type="color" value={background.gradientTo} onChange={(e) => onChange({ ...background, gradientTo: e.target.value })} className="w-8 h-8 rounded border-none cursor-pointer bg-transparent" />
            <span className="text-[10px] text-slate-400">To</span>
          </div>
        </div>
      )}

      {background.mode === "image" && (
        <div className="space-y-2">
          {presetImages && presetImages.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Preset Backgrounds</p>
              <div className="grid grid-cols-3 gap-2.5">
                {presetImages.map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => onChange({ ...background, mode: "image", image: src })}
                    className={`aspect-[4/3] rounded-lg overflow-hidden border-2 bg-slate-100 dark:bg-slate-800 transition-colors ${
                      background.image === src ? "border-primary ring-2 ring-primary/30" : "border-slate-200 dark:border-slate-700 hover:border-slate-350 dark:hover:border-slate-500"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="Preset background" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="border border-dashed border-slate-200 dark:border-slate-750 rounded-xl p-4 text-center hover:border-slate-350 dark:hover:border-slate-650 transition-colors relative">
            <input type="file" accept="image/*" onChange={handleImageFile} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
            <svg className="w-6 h-6 mx-auto text-slate-400 mb-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Click to upload a background photo</p>
            <ImageSpecHint spec={IMAGE_SPECS.background} className="text-[10px] text-slate-400 mt-1" />
          </div>
          {background.image && (
            <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={background.image} alt="Background preview" className="w-10 h-10 rounded object-cover shrink-0" />
              <span className="text-xs text-slate-650 dark:text-slate-300 flex-1">Custom background applied</span>
              <button type="button" onClick={() => onChange({ ...background, image: null, mode: "solid" })} className="text-xs font-bold text-red-500 hover:underline shrink-0">Remove</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
