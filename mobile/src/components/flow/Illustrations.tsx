import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';

export function GoogleLogoIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <Path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </Svg>
  );
}

/** Pantalla 02: Smartphone with 75% water tank + cloud sync arrows + security shield */
export function CreateAccountIllustration() {
  return (
    <Svg width={200} height={120}
      viewBox="0 0 260 156"
      fill="none"
    >
      {/* Soft organic background clouds */}
      <Ellipse cx="92" cy="108" rx="68" ry="32" fill="#E3F0FB" />
      <Ellipse cx="170" cy="112" rx="64" ry="28" fill="#E8F3FC" />
      <Ellipse cx="132" cy="86" rx="74" ry="42" fill="#EAF4FD" />

      {/* Phone outer frame */}
      <Rect
        x="76"
        y="30"
        width="74"
        height="112"
        rx="13"
        fill="#FFFFFF"
        stroke="#006BB8"
        strokeWidth="3.2"
      />
      {/* Top phone speaker bar */}
      <Rect x="103" y="37" width="20" height="3" rx="1.5" fill="#93C5FD" />

      {/* Tank inside phone */}
      <Rect
        x="96"
        y="53"
        width="34"
        height="8"
        rx="4"
        fill="#BAE6FD"
        stroke="#0088DB"
        strokeWidth="1.6"
      />
      <Rect
        x="88"
        y="59"
        width="50"
        height="64"
        rx="10"
        fill="#F0F8FF"
        stroke="#0088DB"
        strokeWidth="2"
      />
      {/* Water fill 75% inside phone tank */}
      <ClipPath id="phoneTankClip">
        <Rect x="89.5" y="60.5" width="47" height="61" rx="8.5" />
      </ClipPath>
      <G clipPath="url(#phoneTankClip)">
        <Path
          d="M88 78C96 73 105 73 113 78C121 83 130 83 140 77V125H88V78Z"
          fill="#38BDF8"
        />
        <Path
          d="M88 83C96 79 105 80 113 84C121 88 130 87 140 82V125H88V83Z"
          fill="#0284C7"
        />
      </G>
      {/* 75% label inside tank */}
      <SvgText
        x="113"
        y="102"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="14.5"
        fontWeight="800"
        fontFamily="Inter, sans-serif"
      >
        75%
      </SvgText>
      <SvgText
        x="113"
        y="112"
        textAnchor="middle"
        fill="#E0F2FE"
        fontSize="5.8"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
      >
        Nivel de agua
      </SvgText>

      {/* Cloud with sync arrows (top right) */}
      <Path
        d="M144 56H186C194.284 56 201 49.284 201 41C201 33.428 195.388 27.168 188.089 26.148C185.792 16.332 176.98 9 166.45 9C154.17 9 144.21 18.96 144.21 31.24C144.21 31.92 144.24 32.59 144.3 33.25C138.01 34.59 133.3 40.17 133.3 46.85C133.3 51.9 138.09 56 144 56Z"
        fill="#E0F2FE"
        stroke="#0EA5E9"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Sync arrows inside cloud */}
      <Path
        d="M159 38V27M159 27L155.5 30.5M159 27L162.5 30.5"
        stroke="#0284C7"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M172 28V39M172 39L168.5 35.5M172 39L175.5 35.5"
        stroke="#0284C7"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Security shield with checkmark (bottom right) */}
      <Path
        d="M178 86L198 93.5V109.5C198 122.4 189.4 133.7 178 137.5C166.6 133.7 158 122.4 158 109.5V93.5L178 86Z"
        fill="#0284C7"
      />
      <Path
        d="M178 86L198 93.5V109.5C198 122.4 189.4 133.7 178 137.5V86Z"
        fill="#0369A1"
        opacity="0.25"
      />
      <Path
        d="M170.5 111.5L175.5 116.5L186.5 105.5"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Pantalla 04: Envelope with user badge and soft clouds */
export function EmailSignupIllustration() {
  return (
    <Svg width={180} height={99}
      viewBox="0 0 240 132"
      fill="none"
    >
      {/* Background clouds */}
      <Ellipse cx="76" cy="86" rx="54" ry="26" fill="#E4F1FC" />
      <Ellipse cx="164" cy="84" rx="52" ry="28" fill="#E8F4FD" />
      <Ellipse cx="120" cy="68" rx="64" ry="34" fill="#ECF5FD" />

      {/* Envelope body */}
      <Rect
        x="62"
        y="44"
        width="116"
        height="74"
        rx="11"
        fill="#E0F2FE"
        stroke="#0284C7"
        strokeWidth="2.6"
      />
      {/* Envelope inner white triangle & flap */}
      <Path
        d="M65 48L120 88L175 48"
        fill="#FFFFFF"
        stroke="#0284C7"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <Path
        d="M66 114L103 82M174 114L137 82"
        stroke="#7DD3FC"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Overlapping circular user profile badge */}
      <Circle
        cx="120"
        cy="34"
        r="24"
        fill="#BCE3FC"
        stroke="#7DD3FC"
        strokeWidth="1.8"
      />
      <Circle cx="120" cy="27.5" r="7.5" fill="#0284C7" />
      <Path
        d="M106 47.5C107.8 41.2 113.3 37.5 120 37.5C126.7 37.5 132.2 41.2 134 47.5"
        fill="#0284C7"
      />
    </Svg>
  );
}

/** Pantalla 05: Smartphone with user silhouette, password dots, and water droplet check */
export function LoginIllustration() {
  return (
    <Svg width={180} height={99}
      viewBox="0 0 240 132"
      fill="none"
    >
      {/* Background clouds */}
      <Ellipse cx="78" cy="84" rx="58" ry="26" fill="#E3F0FB" />
      <Ellipse cx="164" cy="86" rx="56" ry="26" fill="#E8F3FC" />
      <Ellipse cx="120" cy="68" rx="64" ry="38" fill="#ECF5FD" />

      {/* Phone frame */}
      <Rect
        x="82"
        y="12"
        width="76"
        height="108"
        rx="14"
        fill="#FFFFFF"
        stroke="#0077CC"
        strokeWidth="3"
      />
      {/* Top notch / speaker */}
      <Rect x="108" y="19" width="24" height="3.2" rx="1.6" fill="#93C5FD" />

      {/* User avatar circle inside phone */}
      <Circle cx="120" cy="52" r="20" fill="#D8EEFD" />
      <Circle cx="120" cy="46.5" r="6.5" fill="#0284C7" />
      <Path
        d="M108 64.5C109.8 59.2 114.5 56 120 56C125.5 56 130.2 59.2 132 64.5"
        fill="#0284C7"
      />

      {/* Password dots pill inside phone */}
      <Rect x="97" y="81" width="46" height="12" rx="6" fill="#0284C7" />
      <Circle cx="106" cy="87" r="1.8" fill="#E0F2FE" />
      <Circle cx="113" cy="87" r="1.8" fill="#E0F2FE" />
      <Circle cx="120" cy="87" r="1.8" fill="#E0F2FE" />
      <Circle cx="127" cy="87" r="1.8" fill="#E0F2FE" />
      <Circle cx="134" cy="87" r="1.8" fill="#E0F2FE" />

      {/* Water droplet with checkmark overlapping bottom right */}
      <Path
        d="M159 68C159 68 143 85.2 143 97.5C143 106.3 150.2 113.5 159 113.5C167.8 113.5 175 106.3 175 97.5C175 85.2 159 68 159 68Z"
        fill="#E0F2FE"
        stroke="#0284C7"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <Path
        d="M152 97.5L156.8 102.2L166.5 92.2"
        stroke="#0284C7"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Pantalla 06: Blue water tank with top cap, wavy water, shine lines, and '+' badge */
export function PostSignupTankIllustration() {
  return (
    <Svg width={180} height={108}
      viewBox="0 0 240 144"
      fill="none"
    >
      {/* Background clouds */}
      <Ellipse cx="82" cy="96" rx="58" ry="26" fill="#E4F1FC" />
      <Ellipse cx="160" cy="96" rx="56" ry="24" fill="#E8F4FD" />
      <Ellipse cx="120" cy="82" rx="68" ry="38" fill="#ECF5FD" />

      {/* Tank top cap */}
      <Rect
        x="100"
        y="16"
        width="34"
        height="14"
        rx="5"
        fill="#BAE6FD"
        stroke="#0284C7"
        strokeWidth="2.2"
      />

      {/* Main Tank body */}
      <Rect
        x="72"
        y="28"
        width="90"
        height="98"
        rx="22"
        fill="#F0F8FF"
        stroke="#0284C7"
        strokeWidth="2.4"
      />

      {/* Water inside tank */}
      <ClipPath id="postTankClip">
        <Rect x="74" y="30" width="86" height="94" rx="20" />
      </ClipPath>
      <G clipPath="url(#postTankClip)">
        {/* Lighter upper water wave */}
        <Path
          d="M72 60C88 52 104 53 118 61C132 69 148 68 164 59V128H72V60Z"
          fill="#67C9F8"
        />
        {/* Deeper water fill */}
        <Path
          d="M72 72C88 65 104 67 118 75C132 83 148 81 164 73V128H72V72Z"
          fill="#1D9BF0"
        />
        {/* Vertical glass highlight on left */}
        <Rect x="81" y="38" width="12" height="76" rx="6" fill="#FFFFFF" opacity="0.32" />
      </G>

      {/* Sparkle / highlight rays top right */}
      <Path d="M167 26L173 16" stroke="#0284C7" strokeWidth="2.6" strokeLinecap="round" />
      <Path d="M174 34L185 27" stroke="#0284C7" strokeWidth="2.6" strokeLinecap="round" />
      <Path d="M177 44L187 44" stroke="#0284C7" strokeWidth="2.6" strokeLinecap="round" />

      {/* Plus badge bottom right */}
      <Circle
        cx="155"
        cy="108"
        r="21"
        fill="#FFFFFF"
        stroke="#0284C7"
        strokeWidth="2.6"
      />
      <Path
        d="M155 99V117M146 108H164"
        stroke="#0284C7"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Pantalla 01: Smart aquatic tank illustration matching the AquaSense family */
export function WelcomeHeroIllustration() {
  return (
    <Svg width={200} height={120}
      viewBox="0 0 260 156"
      fill="none"
    >
      <Ellipse cx="86" cy="108" rx="62" ry="28" fill="#E3F0FB" />
      <Ellipse cx="172" cy="108" rx="60" ry="26" fill="#E8F4FD" />
      <Ellipse cx="130" cy="86" rx="74" ry="42" fill="#ECF5FD" />

      {/* Tank cap */}
      <Rect
        x="108"
        y="22"
        width="44"
        height="14"
        rx="6"
        fill="#BAE6FD"
        stroke="#0284C7"
        strokeWidth="2.2"
      />
      {/* Tank body */}
      <Rect
        x="82"
        y="34"
        width="96"
        height="102"
        rx="24"
        fill="#FFFFFF"
        stroke="#006BB8"
        strokeWidth="2.6"
      />
      <ClipPath id="welcomeTankClip">
        <Rect x="85" y="37" width="90" height="96" rx="21" />
      </ClipPath>
      <G clipPath="url(#welcomeTankClip)">
        <Path
          d="M82 68C98 60 116 60 132 68C148 76 164 75 180 66V138H82V68Z"
          fill="#38BDF8"
        />
        <Path
          d="M82 77C98 70 116 71 132 79C148 87 164 85 180 77V138H82V77Z"
          fill="#0284C7"
        />
        <Rect x="92" y="45" width="11" height="78" rx="5.5" fill="#FFFFFF" opacity="0.28" />
      </G>
      <SvgText
        x="130"
        y="108"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="19"
        fontWeight="800"
        fontFamily="Inter, sans-serif"
      >
        82%
      </SvgText>
      {/* Sensor wave icon */}
      <Circle cx="186" cy="54" r="18" fill="#E0F2FE" stroke="#0EA5E9" strokeWidth="2.2" />
      <Path
        d="M186 44C186 44 180 50.8 180 55.2C180 58.6 182.7 61.3 186 61.3C189.3 61.3 192 58.6 192 55.2C192 50.8 186 44 186 44Z"
        fill="#0284C7"
      />
    </Svg>
  );
}

/** Paso 2 (Medición): Blue water tank + overlapping circular Wi-Fi sensor badge */
export function MeasurementSensorIllustration() {
  return (
    <Svg width={180} height={104}
      viewBox="0 0 260 150"
      fill="none"
    >
      {/* Background clouds */}
      <Ellipse cx="86" cy="100" rx="62" ry="26" fill="#E4F1FC" />
      <Ellipse cx="174" cy="100" rx="58" ry="26" fill="#E8F4FD" />
      <Ellipse cx="130" cy="84" rx="70" ry="38" fill="#ECF5FD" />

      {/* Tank top cap */}
      <Rect
        x="96"
        y="16"
        width="34"
        height="13"
        rx="5"
        fill="#BAE6FD"
        stroke="#0284C7"
        strokeWidth="2.2"
      />

      {/* Main Tank body */}
      <Rect
        x="68"
        y="27"
        width="90"
        height="98"
        rx="22"
        fill="#F0F8FF"
        stroke="#0284C7"
        strokeWidth="2.4"
      />

      <ClipPath id="measureTankClip">
        <Rect x="70" y="29" width="86" height="94" rx="20" />
      </ClipPath>
      <G clipPath="url(#measureTankClip)">
        <Path
          d="M68 58C84 50 100 51 114 59C128 67 144 66 160 57V128H68V58Z"
          fill="#67C9F8"
        />
        <Path
          d="M68 70C84 63 100 65 114 73C128 81 144 79 160 71V128H68V70Z"
          fill="#0284C7"
        />
        <Rect x="77" y="37" width="12" height="76" rx="6" fill="#FFFFFF" opacity="0.32" />
      </G>

      {/* Signal arcs top right */}
      <Path
        d="M170 43C174.5 38.5 181.5 38.5 186 43"
        stroke="#0088DB"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <Path
        d="M164 36C172 28 184 28 192 36"
        stroke="#0EA5E9"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <Path
        d="M158 29C169 18 187 18 198 29"
        stroke="#38BDF8"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Sensor lower stem */}
      <Rect
        x="151"
        y="112"
        width="16"
        height="14"
        rx="3"
        fill="#FFFFFF"
        stroke="#0284C7"
        strokeWidth="2.4"
      />

      {/* Circular sensor housing */}
      <Circle
        cx="159"
        cy="91"
        r="27"
        fill="#FFFFFF"
        stroke="#0284C7"
        strokeWidth="2.6"
      />
      {/* Wi-Fi arcs inside sensor */}
      <Path
        d="M145 86C152.7 78.3 165.3 78.3 173 86"
        stroke="#0284C7"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <Path
        d="M150 92C155 87 163 87 168 92"
        stroke="#0284C7"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <Circle cx="159" cy="98.5" r="2.6" fill="#0284C7" />
    </Svg>
  );
}

/** Option icon for Con sensor (Automática) */
export function SensorBoxOptionIcon() {
  return (
    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#E6F3FD', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <Path d="M9.5 10.5C12 8 16 8 18.5 10.5" stroke="#0088DB" strokeWidth="2" strokeLinecap="round" />
        <Path d="M6.5 7.8C10.6 3.8 17.4 3.8 21.5 7.8" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        <Rect x="6" y="13.5" width="16" height="9" rx="3" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.8" />
        <Circle cx="10.5" cy="18" r="1.1" fill="#0284C7" />
        <Circle cx="14" cy="18" r="1.1" fill="#0284C7" />
        <Circle cx="17.5" cy="18" r="1.1" fill="#0284C7" />
      </Svg>
    </View>
  );
}

/** Option icon for Manual */
export function ManualClipboardOptionIcon() {
  return (
    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#E6F3FD', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <Rect x="7" y="6" width="14" height="17" rx="2.5" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
        <Rect x="10.5" y="4.5" width="7" height="3" rx="1.5" fill="#7DD3FC" stroke="#0284C7" strokeWidth="1.4" />
        <Path d="M10 12L11.4 13.4L13.5 11.2" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M15 12.4H18.5" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" />
        <Path d="M10 16.5L11.4 17.9L13.5 15.7" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M15 16.9H18.5" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/** Paso 3 (Listo): Blue water tank with green checkmark badge */
export function SetupReadyIllustration() {
  return (
    <Svg width={170} height={102}
      viewBox="0 0 240 144"
      fill="none"
    >
      <Ellipse cx="82" cy="96" rx="58" ry="26" fill="#E4F1FC" />
      <Ellipse cx="160" cy="96" rx="56" ry="24" fill="#E8F4FD" />
      <Ellipse cx="120" cy="82" rx="68" ry="38" fill="#ECF5FD" />

      <Rect
        x="100"
        y="16"
        width="34"
        height="14"
        rx="5"
        fill="#BAE6FD"
        stroke="#0284C7"
        strokeWidth="2.2"
      />

      <Rect
        x="72"
        y="28"
        width="90"
        height="98"
        rx="22"
        fill="#F0F8FF"
        stroke="#0284C7"
        strokeWidth="2.4"
      />

      <ClipPath id="readyTankClip">
        <Rect x="74" y="30" width="86" height="94" rx="20" />
      </ClipPath>
      <G clipPath="url(#readyTankClip)">
        <Path
          d="M72 60C88 52 104 53 118 61C132 69 148 68 164 59V128H72V60Z"
          fill="#67C9F8"
        />
        <Path
          d="M72 72C88 65 104 67 118 75C132 83 148 81 164 73V128H72V72Z"
          fill="#1D9BF0"
        />
        <Rect x="81" y="38" width="12" height="76" rx="6" fill="#FFFFFF" opacity="0.32" />
      </G>

      <Path d="M167 26L173 16" stroke="#0284C7" strokeWidth="2.6" strokeLinecap="round" />
      <Path d="M174 34L185 27" stroke="#0284C7" strokeWidth="2.6" strokeLinecap="round" />
      <Path d="M177 44L187 44" stroke="#0284C7" strokeWidth="2.6" strokeLinecap="round" />

      <Circle
        cx="155"
        cy="108"
        r="21"
        fill="#1EA952"
        stroke="#FFFFFF"
        strokeWidth="3"
      />
      <Path
        d="M146.5 108.5L152.5 114.5L164 102"
        stroke="#FFFFFF"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

