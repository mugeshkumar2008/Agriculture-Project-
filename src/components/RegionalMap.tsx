import React from 'react';
import { MapPin } from 'lucide-react';

export interface MapMarker {
  id: number | string;
  label: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  kind: 'equipment' | 'mandi';
}

interface RegionalMapProps {
  markers: MapMarker[];
  selectedId?: number | string | null;
  onSelect?: (id: number | string) => void;
  title?: string;
}

// Bounds covering Tamil Nadu & neighboring agricultural corridors
const MIN_LAT = 9.5;
const MAX_LAT = 12.2;
const MIN_LNG = 76.4;
const MAX_LNG = 79.8;

function project(lat: number, lng: number) {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 560 + 40;
  const y = 300 - ((lat - MIN_LAT) / (MAX_LAT - MIN_LAT)) * 250;
  return {
    x: Math.max(24, Math.min(616, x)),
    y: Math.max(24, Math.min(316, y)),
  };
}

export const RegionalMap: React.FC<RegionalMapProps> = ({
  markers,
  selectedId,
  onSelect,
  title = 'Regional Spatial Locator (Tamil Nadu Agricultural Corridor)',
}) => {
  const selected = markers.find((m) => m.id === selectedId) || markers[0] || null;

  return (
    <div className="bg-white border border-[#DCE4DC] rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#DCE4DC] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#142018]">
          <MapPin className="w-4 h-4 text-[#1E5631]" />
          <span>{title}</span>
        </div>
        <div className="text-xs text-[#4A5D50] tabular-nums">
          {markers.length} pinned locations
        </div>
      </div>

      <div className="relative bg-[#EFF4EE]">
        <svg viewBox="0 0 640 340" className="w-full h-64 sm:h-72 block" role="img" aria-label={title}>
          {/* Subtle coordinate grid */}
          {[80, 160, 240].map((y) => (
            <line key={y} x1="0" y1={y} x2="640" y2={y} stroke="#DCE4DC" strokeWidth="1" strokeDasharray="4 4" />
          ))}
          {[140, 280, 420, 560].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="340" stroke="#DCE4DC" strokeWidth="1" strokeDasharray="4 4" />
          ))}

          {/* Stylized regional contour */}
          <path
            d="M 55 280 Q 95 160 140 105 Q 250 45 430 70 Q 560 95 575 185 Q 515 265 370 305 Q 190 315 55 280 Z"
            fill="#E3ECE1"
            stroke="#C8D6C7"
            strokeWidth="1.5"
          />

          {/* River Cauvery visual corridor */}
          <path
            d="M 110 115 Q 240 120 355 155 T 555 195"
            fill="none"
            stroke="#9AC4C9"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.7"
          />

          {/* District Reference Labels */}
          {[
            { name: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
            { name: 'Erode', lat: 11.341, lng: 77.7172 },
            { name: 'Salem', lat: 11.6643, lng: 78.146 },
            { name: 'Thanjavur', lat: 10.787, lng: 79.1378 },
            { name: 'Madurai', lat: 9.9252, lng: 78.1198 },
          ].map((city) => {
            const p = project(city.lat, city.lng);
            return (
              <text
                key={city.name}
                x={p.x}
                y={p.y + 18}
                textAnchor="middle"
                className="fill-[#627567] text-[10px] font-medium select-none"
              >
                {city.name}
              </text>
            );
          })}

          {/* Pinned Markers */}
          {markers.map((marker) => {
            const pos = project(marker.latitude, marker.longitude);
            const isSelected = selected?.id === marker.id;
            const fill = marker.kind === 'equipment' ? '#1E5631' : '#B45309';

            return (
              <g
                key={marker.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                onClick={() => onSelect?.(marker.id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle r="14" fill={fill} opacity="0.18" />
                )}
                <circle
                  r={isSelected ? 7.5 : 5.5}
                  fill={fill}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {selected && (
        <div className="px-4 py-3 border-t border-[#DCE4DC] bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#142018] truncate">{selected.label}</p>
            <p className="text-xs text-[#4A5D50] truncate">{selected.subtitle}</p>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#4A5D50] shrink-0">
            {selected.latitude.toFixed(4)}°N, {selected.longitude.toFixed(4)}°E
          </div>
        </div>
      )}
    </div>
  );
};
