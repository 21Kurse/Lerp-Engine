import { useRef, useEffect } from 'react';

interface ScrubbableLabelProps {
  label: string;
  onScrub: (delta: number) => void;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  step?: number;
}

export function ScrubbableLabel({
  label,
  onScrub,
  className,
  style,
  title,
  step = 1,
}: ScrubbableLabelProps) {
  const isDragging = useRef(false);
  const lastX = useRef<number | null>(null);

  useEffect(() => {
    const handleGlobalPointerMove = (e: PointerEvent) => {
      if (!isDragging.current) return;

      // Calculate delta manually to avoid issues with e.movementX across browsers
      if (lastX.current !== null) {
        const rawDelta = e.clientX - lastX.current;
        if (rawDelta !== 0) {
          onScrub(rawDelta * step);
          lastX.current = e.clientX;
        }
      }
    };

    const handleGlobalPointerUp = () => {
      if (isDragging.current) {
        isDragging.current = false;
        lastX.current = null;
        document.body.style.cursor = ''; // Reset cursor
      }
    };

    window.addEventListener('pointermove', handleGlobalPointerMove);
    window.addEventListener('pointerup', handleGlobalPointerUp);
    return () => {
      window.removeEventListener('pointermove', handleGlobalPointerMove);
      window.removeEventListener('pointerup', handleGlobalPointerUp);
    };
  }, [onScrub, step]);

  return (
    <label
      className={`cursor-ew-resize select-none ${className || ''}`}
      style={style}
      title={title}
      onPointerDown={(e) => {
        isDragging.current = true;
        lastX.current = e.clientX;
        document.body.style.cursor = 'ew-resize';
        // e.preventDefault(); might block focus if we wanted it, but good for drag
      }}
    >
      {label}
    </label>
  );
}
