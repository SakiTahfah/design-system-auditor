import { Loader2 } from 'lucide-react';

interface ScanViewProps {
  onScan: (scope: 'selection' | 'page' | 'document') => void;
  isScanning: boolean;
  hasSelection: boolean;
}

export function ScanView({ isScanning }: ScanViewProps) {
  return (
    <div
      className="relative w-full h-full overflow-hidden bg-white"
      style={{
        backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.13) 1.5px, transparent 1.5px)',
        backgroundSize: '28px 28px',
      }}
    >
      {/* Frame selection illustration */}
      <div className="absolute" style={{ left: 86, top: 132 }}>
        {/* Blue filled box */}
        <div
          className="absolute"
          style={{
            left: 6,
            top: 6,
            width: 200,
            height: 200,
            backgroundColor: 'rgba(12,140,233,0.2)',
            border: '8px solid #0c8ce9',
          }}
        />
        {/* Corner handles */}
        {[
          { left: 0,   top: 0   },
          { left: 191, top: 0   },
          { left: 0,   top: 191 },
          { left: 191, top: 191 },
        ].map((pos, i) => (
          <div
            key={i}
            className="absolute bg-white"
            style={{
              left: pos.left,
              top: pos.top,
              width: 20,
              height: 20,
              border: '4px solid #0c8ce9',
            }}
          />
        ))}
      </div>

      {/* Instruction text */}
      {isScanning ? (
        <div
          className="absolute flex flex-col items-center gap-2"
          style={{ left: '50%', top: 'calc(50% + 71px)', transform: 'translateX(-50%)' }}
        >
          <Loader2 className="w-5 h-5 text-[#0c8ce9] animate-spin" />
          <p className="text-[16px] font-semibold text-[rgba(0,0,0,0.6)] text-center w-[304px] leading-[22px]">
            Scanning…
          </p>
        </div>
      ) : (
        <p
          className="absolute text-[16px] font-semibold text-[rgba(0,0,0,0.6)] text-center leading-[22px]"
          style={{ left: '50%', top: 'calc(50% + 71px)', transform: 'translateX(-50%)', width: 304 }}
        >
          Click on any frame, screen or section to scan for values unlinked to tokens.
        </p>
      )}
    </div>
  );
}
