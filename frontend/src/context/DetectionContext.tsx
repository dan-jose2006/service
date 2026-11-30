import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Analysis, DetectionItem } from '../types';

interface DetectionContextType {
  selectedFile: File | null;
  setSelectedFile: (file: File | null) => void;
  previewUrl: string | null;
  setPreviewUrl: (url: string | null) => void;
  fileType: 'image' | 'video';
  setFileType: (type: 'image' | 'video') => void;
  confidenceThreshold: number;
  setConfidenceThreshold: (val: number) => void;
  analysisResult: Analysis | null;
  setAnalysisResult: (result: Analysis | null) => void;
  viewMode: 'annotated' | 'original';
  setViewMode: (mode: 'annotated' | 'original') => void;
  selectedDetection: DetectionItem | null;
  setSelectedDetection: (item: DetectionItem | null) => void;
  errorMsg: string | null;
  setErrorMsg: (msg: string | null) => void;
  resetDetection: () => void;
}

const DetectionContext = createContext<DetectionContextType | undefined>(undefined);

export const DetectionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileType, setFileType] = useState<'image' | 'video'>('image');
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.40);
  const [analysisResult, setAnalysisResult] = useState<Analysis | null>(null);
  const [viewMode, setViewMode] = useState<'annotated' | 'original'>('annotated');
  const [selectedDetection, setSelectedDetection] = useState<DetectionItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetDetection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileType('image');
    setAnalysisResult(null);
    setErrorMsg(null);
    setSelectedDetection(null);
  };

  return (
    <DetectionContext.Provider
      value={{
        selectedFile,
        setSelectedFile,
        previewUrl,
        setPreviewUrl,
        fileType,
        setFileType,
        confidenceThreshold,
        setConfidenceThreshold,
        analysisResult,
        setAnalysisResult,
        viewMode,
        setViewMode,
        selectedDetection,
        setSelectedDetection,
        errorMsg,
        setErrorMsg,
        resetDetection,
      }}
    >
      {children}
    </DetectionContext.Provider>
  );
};

export const useDetection = () => {
  const ctx = useContext(DetectionContext);
  if (!ctx) {
    throw new Error('useDetection must be used within a DetectionProvider');
  }
  return ctx;
};
