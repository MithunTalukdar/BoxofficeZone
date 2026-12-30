"use client";

import { jsPDF } from "jspdf";

// Downloads an image data URL (from CanvasEditor's export) directly — works
// for any format the browser encoded it as (PNG, JPEG, ...).
export function downloadPng(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export const downloadJpeg = downloadPng;

// Wraps the same PNG in a single-page PDF sized to match its pixel dimensions.
export function downloadPdf(dataUrl: string, width: number, height: number, filename: string) {
  const orientation = width >= height ? "landscape" : "portrait";
  const doc = new jsPDF({ unit: "pt", orientation, format: [width, height] });
  doc.addImage(dataUrl, "PNG", 0, 0, width, height);
  doc.save(filename);
}
