import React, { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Ellipse } from 'react-native-svg';
import type { AdArtKind } from '@/types/ad';

/** Gota de agua centrada en (0,0), ~24 px de alto. */
const DROP = 'M0,-14 C7,-4 12,2 12,8 A12,12 0 0 1 -12,8 C-12,2 -7,-4 0,-14 Z';

/** Mezcla un color #RRGGBB con negro para el degradado de fondo. */
function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * (1 - amount))));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')}`;
}

/** Ilustración del anuncio. Vector propio: no hay imágenes externas ni de terceros. */
export const AdArt: React.FC<{
  kind: AdArtKind;
  color: string;
  height?: number;
  width?: number | string;
  /** `banner`: el dibujo completo, alineado a la derecha, con el fondo llenando el resto. `thumb`: recorte cuadrado de la parte derecha. */
  fit?: 'banner' | 'thumb';
}> = ({ kind, color, height = 110, width = '100%', fit = 'banner' }) => {
  // Id único por instancia: con ids repetidos, la web usa el degradado de otra pantalla oculta y el fondo desaparece.
  const id = `ad${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={width as number} height={height} viewBox="0 0 320 140" preserveAspectRatio={fit === 'thumb' ? 'xMaxYMid slice' : 'xMaxYMid meet'}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="320" y2="140">
          <Stop offset="0" stopColor={color} />
          <Stop offset="1" stopColor={shade(color, 0.45)} />
        </LinearGradient>
        <LinearGradient id={`${id}-w`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#7DD3FC" />
          <Stop offset="1" stopColor="#0284C7" />
        </LinearGradient>
      </Defs>
      <Rect x="-1500" y="-1500" width="3320" height="3140" fill={`url(#${id})`} />

      {/* Fondo decorativo: burbujas y gotas */}
      <Circle cx="34" cy="108" r="46" fill="#fff" opacity={0.07} />
      <Circle cx="96" cy="26" r="22" fill="#fff" opacity={0.08} />
      <Circle cx="300" cy="14" r="30" fill="#fff" opacity={0.06} />
      <G transform="translate(52 52) scale(1.1)" opacity={0.22}>
        <Path d={DROP} fill="#fff" />
      </G>
      <G transform="translate(132 104) scale(0.8)" opacity={0.18}>
        <Path d={DROP} fill="#fff" />
      </G>
      <G transform="translate(150 30) scale(0.6)" opacity={0.2}>
        <Path d={DROP} fill="#fff" />
      </G>

      {kind === 'tank' && (
        <G>
          <Ellipse cx="240" cy="124" rx="52" ry="7" fill="#000" opacity={0.18} />
          <Rect x="196" y="30" width="88" height="92" rx="16" fill="#F8FAFC" />
          <Rect x="196" y="62" width="88" height="60" rx="16" fill={`url(#${id}-w)`} />
          <Rect x="196" y="62" width="88" height="14" fill={`url(#${id}-w)`} />
          <Path d="M196 62 Q 218 52 240 62 T 284 62 L 284 70 L 196 70 Z" fill="#BAE6FD" opacity={0.7} />
          <Rect x="196" y="48" width="88" height="5" fill="#CBD5E1" />
          <Rect x="196" y="92" width="88" height="5" fill="#fff" opacity={0.35} />
          <Rect x="222" y="22" width="36" height="12" rx="6" fill="#E2E8F0" />
          <Rect x="228" y="16" width="24" height="8" rx="4" fill="#94A3B8" />
          <Rect x="278" y="104" width="22" height="9" rx="3" fill="#475569" />
          <Rect x="296" y="101" width="6" height="15" rx="2" fill="#334155" />
        </G>
      )}

      {kind === 'cistern' && (
        <G>
          <Rect x="156" y="52" width="150" height="76" rx="12" fill="#E2E8F0" />
          <Rect x="164" y="60" width="134" height="60" rx="8" fill={`url(#${id}-w)`} />
          <Path d="M164 76 Q 181 68 198 76 T 231 76 T 264 76 T 298 76 L 298 90 L 164 90 Z" fill="#BAE6FD" opacity={0.55} />
          <Rect x="150" y="44" width="162" height="14" rx="7" fill="#CBD5E1" />
          <Rect x="236" y="30" width="46" height="16" rx="8" fill="#94A3B8" />
          <Rect x="244" y="24" width="30" height="9" rx="4" fill="#64748B" />
          <Path d="M156 96 L120 96" stroke="#E2E8F0" strokeWidth={9} strokeLinecap="round" />
          <Circle cx="120" cy="96" r="7" fill="#F8FAFC" />
          <G transform="translate(200 98) scale(0.7)">
            <Path d={DROP} fill="#fff" opacity={0.9} />
          </G>
        </G>
      )}

      {kind === 'filter' && (
        <G>
          <Ellipse cx="236" cy="126" rx="44" ry="6" fill="#000" opacity={0.18} />
          <Rect x="204" y="22" width="64" height="16" rx="6" fill="#475569" />
          <Rect x="212" y="38" width="48" height="78" rx="10" fill="#F1F5F9" />
          {[48, 60, 72, 84, 96].map((y) => (
            <Rect key={y} x="212" y={y} width="48" height="5" fill="#CBD5E1" />
          ))}
          <Rect x="204" y="116" width="64" height="12" rx="6" fill="#475569" />
          <Rect x="266" y="26" width="26" height="8" rx="3" fill="#94A3B8" />
          <Rect x="180" y="26" width="26" height="8" rx="3" fill="#94A3B8" />
          <G transform="translate(172 82) scale(1.5)">
            <Path d={DROP} fill="#7DD3FC" />
            <Path d="M-5 6 A6 6 0 0 0 0 12" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.8} />
          </G>
        </G>
      )}

      {kind === 'pipes' && (
        <G>
          <Path d="M150 112 L214 112 L214 54 L292 54" stroke="#E2E8F0" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M150 112 L214 112 L214 54 L292 54" stroke="#94A3B8" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.6} />
          <Rect x="202" y="32" width="24" height="10" rx="3" fill="#475569" />
          <Rect x="212" y="40" width="4" height="14" fill="#475569" />
          <Circle cx="214" cy="26" r="13" fill="#F59E0B" />
          <Circle cx="214" cy="26" r="5" fill="#92400E" />
          <Rect x="270" y="46" width="12" height="16" rx="3" fill="#F8FAFC" />
          <Rect x="168" y="104" width="12" height="16" rx="3" fill="#F8FAFC" />
          <G transform="translate(292 78) scale(0.9)">
            <Path d={DROP} fill="#7DD3FC" />
          </G>
        </G>
      )}

      {kind === 'pump' && (
        <G>
          <Ellipse cx="238" cy="126" rx="56" ry="6" fill="#000" opacity={0.18} />
          <Rect x="186" y="72" width="104" height="50" rx="12" fill="#F1F5F9" />
          <Rect x="186" y="72" width="104" height="14" rx="7" fill="#CBD5E1" />
          <Circle cx="206" cy="70" r="28" fill="#F8FAFC" />
          <Circle cx="206" cy="70" r="18" fill="#CBD5E1" />
          <Circle cx="206" cy="70" r="8" fill="#475569" />
          <Rect x="244" y="46" width="34" height="30" rx="8" fill="#E2E8F0" />
          {[52, 58, 64, 70].map((y) => (
            <Rect key={y} x="244" y={y} width="34" height="2.5" fill="#94A3B8" />
          ))}
          <Path d="M206 42 L206 22 L160 22" stroke="#E2E8F0" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Rect x="270" y="112" width="26" height="8" rx="3" fill="#475569" />
          <G transform="translate(150 22) scale(0.8)">
            <Path d={DROP} fill="#7DD3FC" />
          </G>
        </G>
      )}
      {kind === 'truck' && (
        <G>
          <Ellipse cx="228" cy="126" rx="76" ry="6" fill="#000" opacity={0.18} />
          <Rect x="178" y="44" width="118" height="54" rx="27" fill="#F8FAFC" />
          <Rect x="178" y="62" width="118" height="18" fill={`url(#${id}-w)`} />
          <Rect x="178" y="50" width="118" height="4" fill="#CBD5E1" opacity={0.8} />
          <G transform="translate(237 71) scale(0.62)">
            <Path d={DROP} fill="#fff" />
          </G>
          <Rect x="146" y="98" width="156" height="9" rx="3" fill="#334155" />
          <Path d="M146 98 L146 68 Q146 58 156 58 L176 58 L176 98 Z" fill="#E2E8F0" />
          <Rect x="151" y="64" width="20" height="16" rx="3" fill="#7DD3FC" />
          <Rect x="294" y="82" width="12" height="7" rx="2" fill="#475569" />
          {[166, 236, 276].map((cx) => (
            <G key={cx}>
              <Circle cx={cx} cy="108" r="12" fill="#1E293B" />
              <Circle cx={cx} cy="108" r="5" fill="#94A3B8" />
            </G>
          ))}
        </G>
      )}
    </Svg>
  );
};
