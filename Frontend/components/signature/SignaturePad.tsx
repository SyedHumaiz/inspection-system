'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface SignaturePadRef {
  getDataURL: () => string | null;
  clear: () => void;
  loadDataURL: (dataUrl: string) => void;
}

interface SignaturePadProps {
  disabled?: boolean;
  className?: string;
}

const SignaturePad = forwardRef<SignaturePadRef, SignaturePadProps>(
  ({ disabled = false, className = '' }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const isDrawing = useRef(false);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      // Set canvas internal dimensions (separate from CSS size)
      // This is critical for proper drawing
      canvas.width = 600;  // Fixed width for consistent drawing
      canvas.height = 200; // Fixed height

      // Initialize context
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#000';
      }

      if (disabled) {
        canvas.style.cursor = 'default';
      } else {
        canvas.style.cursor = 'crosshair';
      }
    }, [disabled]);

    const getContext = () => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      return canvas.getContext('2d', { willReadFrequently: true });
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (disabled) return;
      isDrawing.current = true;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const ctx = getContext();
      if (!ctx) return;

      // Scale mouse coordinates to canvas internal coordinates
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;

      ctx.beginPath();
      ctx.moveTo(x, y);
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawing.current || disabled) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const ctx = getContext();
      if (!ctx) return;

      // Scale mouse coordinates to canvas internal coordinates
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;

      ctx.lineTo(x, y);
      ctx.stroke();
    };

    const handleMouseUp = () => {
      isDrawing.current = false;
      const ctx = getContext();
      if (ctx) {
        ctx.closePath();
      }
    };

    const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (disabled) return;
      e.preventDefault();
      isDrawing.current = true;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const ctx = getContext();
      if (!ctx) return;

      // Scale touch coordinates to canvas internal coordinates
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      
      const touch = e.touches[0];
      const x = (touch.clientX - rect.left) * scaleX;
      const y = (touch.clientY - rect.top) * scaleY;

      ctx.beginPath();
      ctx.moveTo(x, y);
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (!isDrawing.current || disabled) return;
      e.preventDefault();

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const ctx = getContext();
      if (!ctx) return;

      // Scale touch coordinates to canvas internal coordinates
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      
      const touch = e.touches[0];
      const x = (touch.clientX - rect.left) * scaleX;
      const y = (touch.clientY - rect.top) * scaleY;

      ctx.lineTo(x, y);
      ctx.stroke();
    };

    const handleTouchEnd = () => {
      isDrawing.current = false;
      const ctx = getContext();
      if (ctx) {
        ctx.closePath();
      }
    };

    const isEmpty = (): boolean => {
      const canvas = canvasRef.current;
      if (!canvas) return true;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return true;

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return imageData.data.every((pixel, index) => {
        return index % 4 === 3 ? pixel === 0 : true;
      });
    };

    useImperativeHandle(
      ref,
      () => ({
        getDataURL: () => {
          const canvas = canvasRef.current;
          if (!canvas) return null;
          const empty = isEmpty();
          const url = empty ? null : canvas.toDataURL('image/png');
          return url;
        },
        clear: () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          }
        },
        loadDataURL: (dataUrl: string) => {
          const canvas = canvasRef.current;
          if (!canvas) return;

          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;

          const img = new Image();
          img.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
          };
          img.src = dataUrl;
        },
      }),
      [disabled]
    );

    return (
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`border-2 border-gray-300 rounded-lg bg-white touch-none ${
          disabled ? 'opacity-60' : ''
        } ${className}`}
        style={{
          display: 'block',
          width: '100%',
          height: '150px',
          cursor: disabled ? 'default' : 'crosshair',
        }}
      />
    );
  }
);

SignaturePad.displayName = 'SignaturePad';

export default SignaturePad;
