"use client";

import { useRef, useState } from "react";
import type { DocAnalysis, TypeCommercant } from "./types";

type FacingMode = "environment" | "user";

export function useDocumentUpload(
  typeCommercant: TypeCommercant,
  onDocumentChange: (file: File | null, fileName: string) => void
) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const [cnibFileName, setCnibFileName] = useState<string>("");
  const [cnibPreview, setCnibPreview] = useState<string | null>(null);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<FacingMode>("environment");
  const [cameraLoading, setCameraLoading] = useState(false);
  const [verifyingDoc, setVerifyingDoc] = useState(false);
  const [docAnalysis, setDocAnalysis] = useState<DocAnalysis | null>(null);

  const startCamera = async (targetMode?: FacingMode) => {
    setCameraLoading(true);
    const modeToUse = targetMode || facingMode;

    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
    }

    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error("API caméra non supportée");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: modeToUse }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      setCameraStream(stream);
      setShowCameraModal(true);
      setCameraLoading(false);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(console.error);
        }
      }, 150);
    } catch (err) {
      console.warn("Échec lancement caméra direct, déclenchement du capteur natif:", err);
      setCameraLoading(false);
      fallbackInputRef.current?.click();
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      setCameraStream(null);
    }
    setShowCameraModal(false);
  };

  const flipCamera = () => {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    startCamera(next);
  };

  /**
   * Aucune authentification automatique n'est simulée : le fichier est simplement
   * transmis à l'administration pour une vérification manuelle.
   */
  const analyzeDocument = (file: File, previewUrl?: string) => {
    setVerifyingDoc(false);
    setDocAnalysis({
      status: "ready",
      docType: typeCommercant === "solo" ? "Pièce d'identité (CNIB)" : "Registre du Commerce (RCCM)",
      details: [
        `Fichier sélectionné : ${file.name}`,
        "Aucune vérification automatique n'est effectuée.",
        "Votre document sera examiné manuellement par l'équipe Vendam.",
      ],
    });
    void previewUrl;
  };

  const acceptFile = (file: File, displayName: string, url: string | null) => {
    setCnibFileName(displayName);
    setCnibPreview(url);
    onDocumentChange(file, displayName);
  };

  const clearDocument = () => {
    setCnibFileName("");
    setCnibPreview(null);
    setDocAnalysis(null);
    onDocumentChange(null, "");
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const file = new File([blob], `CNIB_PHOTO_${Date.now()}.jpg`, { type: "image/jpeg" });
              const displayName = `Photo_CNIB_${new Date().toLocaleTimeString().replace(/:/g, "-")}.jpg`;
              const url = URL.createObjectURL(blob);
              acceptFile(file, displayName, url);
              stopCamera();
              analyzeDocument(file, url);
            }
          },
          "image/jpeg",
          0.92
        );
      }
    }
  };

  return {
    videoRef,
    canvasRef,
    fallbackInputRef,
    state: {
      cnibFileName,
      cnibPreview,
      showCameraModal,
      cameraLoading,
      verifyingDoc,
      docAnalysis,
    },
    actions: {
      startCamera,
      stopCamera,
      flipCamera,
      acceptFile,
      clearDocument,
      capturePhoto,
      analyzeDocument,
    },
  };
}

export type DocumentState = ReturnType<typeof useDocumentUpload>["state"];
export type DocumentActions = ReturnType<typeof useDocumentUpload>["actions"];
