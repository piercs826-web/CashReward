import { useRef, useState } from 'react';
import { PRIZES, pickPrizeIndex, rotationForIndex, type Prize } from '../lib/wheel';

interface WheelProps {
  onResult: (prize: Prize) => void;
  canSpin: boolean;
}

export default function Wheel({ onResult, canSpin }: WheelProps) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const spin = () => {
    if (spinning || !canSpin) return;
    setSpinning(true);
    const index = pickPrizeIndex();
    const next = rotationForIndex(index, rotation);
    setRotation(next);
    const prize = PRIZES[index];
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setSpinning(false);
      onResult(prize);
    }, 5600);
  };

  const segment = 360 / PRIZES.length;

  return (
    <div className="relative mx-auto w-fit select-none">
      {/* pointer */}
      <div className="absolute left-1/2 top-[-18px] z-20 -translate-x-1/2">
        <div className="h-0 w-0 border-x-[12px] border-t-[22px] border-x-transparent border-t-brand-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
      </div>

      <div className="wheel-shadow overflow-hidden rounded-full">
        <svg
          width="340"
          height="340"
          viewBox="0 0 340 340"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: 'transform 5.5s cubic-bezier(0.15, 0.9, 0.25, 1)',
          }}
        >
          {PRIZES.map((prize, i) => {
            const start = (i * 360) / PRIZES.length - 90 - segment / 2;
            const end = start + segment;
            const mid = ((start + end) / 2) * (Math.PI / 180);
            const r = 170;
            const x1 = 170 + r * Math.cos((start * Math.PI) / 180);
            const y1 = 170 + r * Math.sin((start * Math.PI) / 180);
            const x2 = 170 + r * Math.cos((end * Math.PI) / 180);
            const y2 = 170 + r * Math.sin((end * Math.PI) / 180);
            const largeArc = segment > 180 ? 1 : 0;
            const labelR = 112;
            const lx = 170 + labelR * Math.cos(mid);
            const ly = 170 + labelR * Math.sin(mid);
            const angleDeg = (mid * 180) / Math.PI + 90;
            return (
              <g key={prize.key}>
                <path
                  d={`M 170 170 L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`}
                  fill={prize.color}
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1"
                />
                <text
                  x={lx}
                  y={ly}
                  fill="#f1f5f9"
                  fontSize={prize.type === 'jackpot' ? 12 : 14}
                  fontWeight="700"
                  fontFamily="Sora, sans-serif"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${angleDeg} ${lx} ${ly})`}
                >
                  {prize.short}
                </text>
              </g>
            );
          })}
          <circle cx="170" cy="170" r="34" fill="#0b0e17" stroke="#10b981" strokeWidth="3" />
          <text x="170" y="176" textAnchor="middle" fill="#34d399" fontSize="16" fontWeight="800" fontFamily="Sora, sans-serif">
            SPIN
          </text>
        </svg>
      </div>

      <button
        onClick={spin}
        disabled={spinning || !canSpin}
        className="btn-primary absolute left-1/2 top-1/2 z-10 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full text-sm disabled:opacity-60"
      >
        {spinning ? '…' : 'SPIN'}
      </button>
    </div>
  );
}
