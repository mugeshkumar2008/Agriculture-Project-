import React from 'react';

interface DataPoint {
  label: string;
  primary: number;
  secondary?: number;
}

interface TelemetryChartProps {
  data: DataPoint[];
  primaryLabel: string;
  primaryUnit: string;
  secondaryLabel?: string;
  secondaryUnit?: string;
  primaryColor?: string;
  secondaryColor?: string;
  height?: number;
}

export const TelemetryChart: React.FC<TelemetryChartProps> = ({
  data,
  primaryLabel,
  primaryUnit,
  secondaryLabel,
  secondaryUnit,
  primaryColor = '#1E5631',
  secondaryColor = '#D97706',
  height = 170,
}) => {
  if (data.length === 0) {
    return (
      <div className="h-40 flex items-center justify-center border border-dashed border-[#DCE4DC] rounded-lg text-xs text-[#4A5D50]">
        No time-series readings available yet.
      </div>
    );
  }

  const width = 560;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const primaryVals = data.map((d) => d.primary);
  const pMin = Math.floor(Math.min(...primaryVals) - 2);
  const pMax = Math.ceil(Math.max(...primaryVals) + 2);
  const pRange = Math.max(1, pMax - pMin);

  const secondaryVals = data.map((d) => d.secondary).filter((v): v is number => typeof v === 'number');
  const hasSecondary = secondaryVals.length === data.length;
  const sMin = hasSecondary ? Math.floor(Math.min(...secondaryVals) - 5) : 0;
  const sMax = hasSecondary ? Math.ceil(Math.max(...secondaryVals) + 5) : 100;
  const sRange = Math.max(1, sMax - sMin);

  const xFor = (i: number) => (data.length === 1 ? padL + innerW / 2 : padL + (i / (data.length - 1)) * innerW);
  const yPrimary = (v: number) => padT + innerH - ((v - pMin) / pRange) * innerH;
  const ySecondary = (v: number) => padT + innerH - ((v - sMin) / sRange) * innerH;

  const primaryPath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${yPrimary(d.primary)}`).join(' ');
  const secondaryPath = hasSecondary
    ? data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${ySecondary(d.secondary!)}`).join(' ')
    : '';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2 text-xs text-[#4A5D50]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#142018]">
            <span className="w-2.5 h-0.5 inline-block" style={{ backgroundColor: primaryColor }} />
            {primaryLabel} ({primaryUnit})
          </span>
          {hasSecondary && secondaryLabel && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#142018]">
              <span className="w-2.5 h-0.5 inline-block" style={{ backgroundColor: secondaryColor }} />
              {secondaryLabel} ({secondaryUnit})
            </span>
          )}
        </div>
        <span className="font-mono tabular-nums">
          Latest: {data[data.length - 1].primary}
          {primaryUnit}
          {hasSecondary ? ` · ${data[data.length - 1].secondary}${secondaryUnit}` : ''}
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        {[0, 0.5, 1].map((t) => {
          const y = padT + t * innerH;
          const val = Math.round(pMax - t * pRange);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E8EDE7" strokeWidth="1" />
              <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-[#627567] text-[10px] font-mono">
                {val}
              </text>
            </g>
          );
        })}

        {hasSecondary && (
          <path d={secondaryPath} fill="none" stroke={secondaryColor} strokeWidth="1.75" strokeDasharray="4 3" />
        )}
        <path d={primaryPath} fill="none" stroke={primaryColor} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />

        {data.map((d, i) => (
          <g key={i}>
            <circle cx={xFor(i)} cy={yPrimary(d.primary)} r="3" fill={primaryColor} />
            {(data.length <= 8 || i % 2 === 0 || i === data.length - 1) && (
              <text
                x={xFor(i)}
                y={height - 6}
                textAnchor="middle"
                className="fill-[#627567] text-[10px] font-mono"
              >
                {d.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};
