import React from 'react';

export enum AppStep {
  UPLOAD = 'UPLOAD',
  RECORD = 'RECORD',
  EDIT = 'EDIT',
}

export interface VideoFilter {
  name: string;
  class: string; // Tailwind class or CSS filter string
  style: React.CSSProperties;
}

export type TransitionType = 'none' | 'fade' | 'slide' | 'zoom' | 'blur';

export const FILTERS: VideoFilter[] = [
  { name: 'Normal', class: '', style: {} },
  { name: 'B&W', class: 'grayscale', style: { filter: 'grayscale(100%)' } },
  { name: 'Sepia', class: 'sepia', style: { filter: 'sepia(100%)' } },
  { name: 'Vivid', class: 'contrast-125', style: { filter: 'contrast(125%) saturate(120%)' } },
  { name: 'Cyber', class: 'hue-rotate-90', style: { filter: 'hue-rotate(180deg) contrast(110%)' } },
  { name: 'Vintage', class: '', style: { filter: 'sepia(50%) contrast(80%) brightness(110%)' } },
];