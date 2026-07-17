import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";

/* ============================================================
   CHASSE AUX RISQUES AÉROPORTUAIRE
   Jeu de sensibilisation SST — animation QSE
   Mission 1 : « Rotation sous pression »
   ============================================================ */

const C = {
  nuit: "#0B1E3A",
  nuitProfond: "#071426",
  jaune: "#FFC81E",
  orange: "#F07818",
  rouge: "#E23B2E",
  vert: "#2FA466",
  gris: "#97A3B4",
  metal: "#5B6675",
};

const GAME_DURATION = 300; // 5 minutes
const MAX_HINTS = 3;
const PTS_RISK = 50;
const PTS_QUIZ = 20;
const PTS_WRONG = -10;
const PTS_HINT = -15;
const BONUS_ALL = 100;
const PTS_CRITICAL_MISSED = -30;

/* ------------------- Données des 15 risques ------------------- */
const RISKS = [
  {
    id: 1, critical: true,
    name: "FOD au sol",
    zone: { x: 553, y: 543, r: 38 },
    danger: "Un objet métallique se trouve au sol, à proximité immédiate de l'entrée d'air du moteur.",
    consequence: "Un objet au sol peut être aspiré par un moteur, endommager un équipement ou provoquer une chute. Il doit être retiré immédiatement.",
    prevention: "Retirer l'objet, le placer dans un bac FOD et vérifier la zone avant tout mouvement avion.",
    quiz: {
      q: "Vous découvrez un FOD près de l'avion. Quelle action doit être réalisée en priorité ?",
      options: ["Continuer l'activité", "Retirer l'objet et vérifier la zone", "Attendre la fin de l'opération"],
      correct: 1,
      explain: "Le FOD doit être retiré immédiatement et déposé dans un bac FOD. La zone est ensuite vérifiée : un seul objet peut endommager un moteur ou blesser un agent.",
    },
  },
  {
    id: 2, critical: false,
    name: "Chariot non freiné",
    zone: { x: 800, y: 655, r: 46 },
    danger: "Un chariot bagages est stationné sans frein ni cale, légèrement désaxé.",
    consequence: "Un chariot non immobilisé peut se déplacer et heurter un agent, un engin ou l'avion.",
    prevention: "Serrer le frein de parc, caler les roues et vérifier l'immobilisation avant de quitter l'équipement.",
  },
  {
    id: 3, critical: false,
    name: "Câble GPU dans le passage",
    zone: { x: 302, y: 520, r: 42 },
    danger: "Le câble du groupe électrogène traverse le cheminement piéton sans protection.",
    consequence: "Le câble crée un risque de chute et peut être endommagé par un engin. Le cheminement doit être sécurisé.",
    prevention: "Repositionner le câble hors du cheminement ou installer un passage de câble balisé.",
  },
  {
    id: 4, critical: false,
    name: "Agent sans protection auditive",
    zone: { x: 702, y: 498, r: 42 },
    danger: "Un agent travaille en zone bruyante, à proximité du moteur, sans casque ni bouchons.",
    consequence: "L'exposition au bruit peut provoquer une dégradation progressive et irréversible de l'audition.",
    prevention: "Porter systématiquement les protections auditives dans les zones signalées comme bruyantes.",
  },
  {
    id: 5, critical: false,
    name: "Agent sans gilet haute visibilité",
    zone: { x: 1058, y: 775, r: 44 },
    danger: "Un agent circule sur la voie de service sans gilet haute visibilité.",
    consequence: "La haute visibilité permet aux conducteurs de repérer les piétons dans un environnement présentant de nombreux mouvements d'engins.",
    prevention: "Porter le gilet haute visibilité en permanence côté piste, de jour comme de nuit.",
  },
  {
    id: 6, critical: true,
    name: "Conducteur au téléphone",
    zone: { x: 428, y: 608, r: 48 },
    danger: "Le conducteur du tracteur bagages consulte son téléphone au volant.",
    consequence: "Le téléphone réduit l'attention et augmente fortement le risque de collision.",
    prevention: "Aucune utilisation du téléphone en conduite. L'engin doit être arrêté et sécurisé avant tout usage.",
    quiz: {
      q: "Un conducteur doit répondre à un appel urgent. Que doit-il faire ?",
      options: ["Répondre en roulant lentement", "S'arrêter dans une zone sûre, immobiliser l'engin, puis répondre", "Répondre en gardant une main sur le volant"],
      correct: 1,
      explain: "Toute utilisation du téléphone en conduite est interdite côté piste. L'engin doit être arrêté et immobilisé dans une zone sûre avant de répondre.",
    },
  },
  {
    id: 7, critical: false,
    name: "Agent dans l'angle mort d'un engin en recul",
    zone: { x: 1300, y: 640, r: 46 },
    danger: "Un agent marche juste derrière un tracteur qui effectue une marche arrière.",
    consequence: "Le conducteur peut ne pas voir le piéton. Il faut rester hors des angles morts et respecter les cheminements.",
    prevention: "Ne jamais passer derrière un engin en mouvement. Établir un contact visuel avec le conducteur avant de s'approcher.",
  },
  {
    id: 8, critical: false,
    name: "Bagage dans une voie de circulation",
    zone: { x: 900, y: 788, r: 40 },
    danger: "Un bagage est posé au milieu de la voie de service.",
    consequence: "Un objet dans une voie peut provoquer une chute, gêner une évacuation ou entraîner une collision.",
    prevention: "Maintenir les voies dégagées en permanence et replacer immédiatement tout objet abandonné.",
  },
  {
    id: 9, critical: false,
    name: "Escabeau mal positionné",
    zone: { x: 452, y: 400, r: 45 },
    danger: "L'escabeau d'accès est instable : il repose de travers et n'est pas correctement sécurisé.",
    consequence: "Un équipement d'accès mal positionné peut provoquer une chute de hauteur ou heurter l'avion.",
    prevention: "Positionner l'escabeau sur un sol plan, verrouiller les stabilisateurs et vérifier la garde avec le fuselage.",
  },
  {
    id: 10, critical: false,
    name: "Fuite sous un engin",
    zone: { x: 196, y: 568, r: 38 },
    danger: "Une flaque de fluide est visible sous le groupe de parc (GPU).",
    consequence: "Une fuite peut provoquer une glissade, un incendie, une pollution ou signaler une défaillance du matériel.",
    prevention: "Baliser la zone, utiliser un kit absorbant et signaler l'engin pour mise à l'arrêt et maintenance.",
    quiz: {
      q: "Vous constatez une fuite sous un engin en service. Quelle action doit être réalisée en priorité ?",
      options: ["Continuer l'activité", "Sécuriser la zone et signaler l'anomalie", "Attendre la fin de l'opération"],
      correct: 1,
      explain: "La zone doit être balisée et la fuite signalée immédiatement : glissade, incendie et pollution sont des risques directs. L'engin est retiré du service.",
    },
  },
  {
    id: 11, critical: false,
    name: "Mauvaise posture de manutention",
    zone: { x: 1140, y: 505, r: 45 },
    danger: "Un agent soulève un bagage dos courbé, en torsion, loin du corps.",
    consequence: "Les torsions et les flexions du dos augmentent le risque de troubles musculosquelettiques.",
    prevention: "Plier les genoux, garder le dos droit, rapprocher la charge du corps et pivoter avec les pieds.",
  },
  {
    id: 12, critical: false,
    name: "Charge instable sur chariot",
    zone: { x: 668, y: 630, r: 46 },
    danger: "Des bagages sont empilés trop haut et de manière déséquilibrée sur un chariot.",
    consequence: "Une charge instable peut tomber sur un agent ou se renverser pendant le déplacement.",
    prevention: "Respecter la hauteur maximale de chargement, répartir les charges et fermer les rideaux ou filets.",
  },
  {
    id: 13, critical: false,
    name: "Absence de cône de sécurité",
    zone: { x: 1002, y: 565, r: 46 },
    danger: "Le tapis bagages positionné contre l'avion n'est pas balisé par un cône.",
    consequence: "Le balisage permet de rendre l'équipement visible et de limiter les risques de collision.",
    prevention: "Positionner les cônes réglementaires dès la mise en place de l'équipement au poste.",
  },
  {
    id: 14, critical: true,
    name: "Accès extincteur encombré",
    zone: { x: 1462, y: 498, r: 50 },
    danger: "Des caisses de matériel sont stockées devant le point extincteur du poste avion.",
    consequence: "Les équipements d'urgence doivent toujours rester visibles, accessibles et immédiatement utilisables.",
    prevention: "Dégager immédiatement l'accès et ne jamais stocker de matériel devant un moyen de secours.",
  },
  {
    id: 15, critical: true,
    name: "Batterie de bagage endommagée",
    zone: { x: 598, y: 738, r: 42 },
    danger: "Une batterie lithium déformée, en surchauffe, est visible dans un bagage ouvert.",
    consequence: "Une batterie lithium endommagée peut provoquer un départ de feu difficile à maîtriser. La situation doit être signalée immédiatement.",
    prevention: "Ne pas charger le bagage, isoler la zone, alerter la hiérarchie et appliquer la procédure marchandises dangereuses.",
    quiz: {
      q: "Une batterie déformée est découverte dans un bagage. Quelle est la bonne réaction ?",
      options: ["Charger le bagage rapidement en soute", "Isoler le bagage et alerter immédiatement", "Refroidir la batterie et poursuivre le chargement"],
      correct: 1,
      explain: "Une batterie lithium endommagée peut s'enflammer à tout moment, y compris en vol. Le bagage est isolé et l'alerte donnée sans délai : il ne doit jamais être chargé.",
    },
  },
];

const HINT_PHRASES = [
  "Observez les voies de circulation et les cheminements.",
  "Vérifiez les équipements proches de l'avion.",
  "Regardez les postures et les équipements des agents.",
];

const RETENIR = [
  "Je reste attentif aux mouvements des engins.",
  "Je maintiens les voies de circulation dégagées.",
  "Je signale immédiatement toute fuite ou dégradation.",
  "Je respecte les cheminements et les zones de sécurité.",
  "Je vérifie la stabilité des équipements.",
  "Je protège ma santé en portant les EPI adaptés.",
  "Je n'hésite pas à interrompre une opération si un danger grave est présent.",
];

const RISK_LIBRARY = [
  { icon: "🔩", title: "FOD — objets au sol", text: "Tout objet abandonné sur l'aire peut être aspiré par un moteur, crever un pneu ou provoquer une chute." },
  { icon: "🚜", title: "Collisions engins / piétons", text: "Angles morts, marches arrière, vitesse, téléphone : la coactivité engins-piétons est la première cause d'accident grave sur piste." },
  { icon: "🦺", title: "EPI et visibilité", text: "Gilet haute visibilité, protections auditives, gants, chaussures : les EPI protègent dans un environnement bruyant et en mouvement permanent." },
  { icon: "📦", title: "Manutention et TMS", text: "Postures en torsion, charges lourdes, gestes répétés : les troubles musculosquelettiques sont la première cause de maladie professionnelle." },
  { icon: "🛞", title: "Équipements non sécurisés", text: "Chariots non freinés, charges instables, escabeaux mal positionnés : un équipement mal immobilisé devient un projectile." },
  { icon: "🛢️", title: "Fuites et produits", text: "Une fuite hydraulique ou carburant crée un risque de glissade, d'incendie et de pollution. Elle se signale immédiatement." },
  { icon: "🔥", title: "Incendie et batteries lithium", text: "Une batterie endommagée peut s'enflammer sans prévenir. Les moyens de secours doivent rester accessibles en permanence." },
  { icon: "🚧", title: "Balisage et signalisation", text: "Cônes, marquages au sol, zones d'évolution contrôlée : le balisage rend les dangers visibles avant qu'ils ne surprennent." },
];

/* ------------------- Utilitaires ------------------- */
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function levelFor(pct) {
  if (pct <= 40) return { label: "Vigilance à renforcer", color: C.rouge, icon: "⚠️" };
  if (pct <= 70) return { label: "Bon niveau d'observation", color: C.orange, icon: "👁️" };
  if (pct <= 90) return { label: "Très bon réflexe prévention", color: C.jaune, icon: "🛡️" };
  return { label: "Expert de la chasse aux risques", color: C.vert, icon: "🏆" };
}

/* ------------------- Éléments UI partagés ------------------- */
function HazardBar({ h = 8 }) {
  return <div style={{ height: h, background: `repeating-linear-gradient(-45deg, ${C.jaune} 0 16px, ${C.nuitProfond} 16px 32px)` }} />;
}

function Btn({ children, onClick, variant = "primary", className = "", small = false, disabled = false }) {
  const base = `font-semibold tracking-wide transition-all duration-150 rounded-md select-none ${small ? "px-3 py-1.5 text-sm" : "px-6 py-3"} ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer active:translate-y-px"}`;
  const styles = {
    primary: { background: C.jaune, color: C.nuitProfond, boxShadow: "0 3px 0 #b58a00" },
    dark: { background: "#152B4E", color: "#E8EEF7", border: "1px solid #2A4570" },
    danger: { background: C.rouge, color: "#fff", boxShadow: "0 3px 0 #8f1f16" },
    green: { background: C.vert, color: "#fff", boxShadow: "0 3px 0 #1d6b41" },
    ghost: { background: "transparent", color: C.gris, border: "1px solid #33455F" },
  };
  return (
    <button className={`${base} ${className}`} style={styles[variant]} onClick={disabled ? undefined : onClick} disabled={disabled}>
      {children}
    </button>
  );
}

function Panel({ children, className = "" }) {
  return (
    <div className={`rounded-xl border ${className}`} style={{ background: "rgba(13,31,58,0.92)", borderColor: "#24406B", boxShadow: "0 10px 40px rgba(0,0,0,0.45)" }}>
      {children}
    </div>
  );
}

/* ============================================================
   SCÈNE SVG — Poste avion de nuit, rotation en cours
   viewBox 1600 × 900
   ============================================================ */

function Cone({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx="0" cy="2" rx="16" ry="5" fill="#000" opacity="0.35" />
      <path d="M -14 0 L -3 -30 L 3 -30 L 14 0 Z" fill="#F07818" />
      <rect x="-9" y="-20" width="18" height="6" fill="#fff" opacity="0.9" />
      <rect x="-17" y="-2" width="34" height="4" rx="2" fill="#C85A08" />
    </g>
  );
}

function Bag({ x, y, w = 26, h = 18, color = "#7A4E2D", rot = 0 }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`}>
      <rect x={-w / 2} y={-h} width={w} height={h} rx="4" fill={color} stroke="#00000055" />
      <rect x={-w / 6} y={-h - 4} width={w / 3} height="5" rx="2" fill="#00000066" />
    </g>
  );
}

/* Agent de piste stylisé */
function Agent({ x, y, vest = true, ear = true, pose = "stand", flip = false, jacket = "#33507A" }) {
  const bodyColor = vest ? C.jaune : jacket;
  const sc = flip ? -1 : 1;
  return (
    <g transform={`translate(${x},${y}) scale(${sc},1)`}>
      <ellipse cx="0" cy="2" rx="20" ry="6" fill="#000" opacity="0.35" />
      {pose === "stand" && (
        <g>
          <rect x="-7" y="-38" width="6" height="22" rx="3" fill="#22314A" />
          <rect x="1" y="-38" width="6" height="22" rx="3" fill="#22314A" />
          <rect x="-10" y="-64" width="20" height="30" rx="7" fill={bodyColor} />
          {vest && <><rect x="-10" y="-56" width="20" height="4" fill="#C9CFD8" /><rect x="-10" y="-48" width="20" height="4" fill="#C9CFD8" /></>}
          <rect x="-13" y="-62" width="5" height="22" rx="2.5" fill={bodyColor} />
          <rect x="8" y="-62" width="5" height="22" rx="2.5" fill={bodyColor} />
          <circle cx="0" cy="-72" r="8" fill="#E8B98B" />
          <path d="M -9 -74 A 9 9 0 0 1 9 -74 L 9 -71 L -9 -71 Z" fill="#F5F7FA" />
          {ear && <><circle cx="-7" cy="-72" r="3.5" fill={C.orange} /><circle cx="7" cy="-72" r="3.5" fill={C.orange} /><path d="M -7 -78 A 8 8 0 0 1 7 -78" fill="none" stroke={C.orange} strokeWidth="2.5" /></>}
        </g>
      )}
      {pose === "walk" && (
        <g>
          <rect x="-9" y="-38" width="6" height="23" rx="3" fill="#22314A" transform="rotate(12)" />
          <rect x="2" y="-38" width="6" height="23" rx="3" fill="#22314A" transform="rotate(-10)" />
          <rect x="-10" y="-64" width="20" height="30" rx="7" fill={bodyColor} />
          {vest && <><rect x="-10" y="-56" width="20" height="4" fill="#C9CFD8" /><rect x="-10" y="-48" width="20" height="4" fill="#C9CFD8" /></>}
          <rect x="-14" y="-62" width="5" height="22" rx="2.5" fill={bodyColor} transform="rotate(14)" />
          <rect x="9" y="-63" width="5" height="22" rx="2.5" fill={bodyColor} transform="rotate(-12)" />
          <circle cx="0" cy="-72" r="8" fill="#E8B98B" />
          <path d="M -9 -74 A 9 9 0 0 1 9 -74 L 9 -71 L -9 -71 Z" fill="#F5F7FA" />
          {ear && <><circle cx="-7" cy="-72" r="3.5" fill={C.orange} /><circle cx="7" cy="-72" r="3.5" fill={C.orange} /></>}
        </g>
      )}
      {pose === "lift" && (
        <g>
          {/* dos courbé en torsion, charge loin du corps */}
          <rect x="-8" y="-34" width="6" height="20" rx="3" fill="#22314A" />
          <rect x="2" y="-34" width="6" height="20" rx="3" fill="#22314A" transform="rotate(-6)" />
          <path d="M -6 -34 Q -2 -58 18 -60 L 24 -52 Q 4 -50 4 -32 Z" fill={bodyColor} />
          {vest && <path d="M -3 -44 Q 8 -54 20 -56" stroke="#C9CFD8" strokeWidth="4" fill="none" />}
          <rect x="18" y="-56" width="5" height="18" rx="2.5" fill={bodyColor} transform="rotate(-38 20 -56)" />
          <rect x="22" y="-58" width="5" height="18" rx="2.5" fill={bodyColor} transform="rotate(-52 24 -58)" />
          <circle cx="24" cy="-62" r="8" fill="#E8B98B" />
          <path d="M 15 -64 A 9 9 0 0 1 33 -64 L 33 -61 L 15 -61 Z" fill="#F5F7FA" />
          <rect x="30" y="-52" width="26" height="18" rx="4" fill="#6E4423" stroke="#00000055" />
        </g>
      )}
    </g>
  );
}

function Chariot({ x, y, tilt = 0, chocked = true, overload = false }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${tilt})`}>
      <ellipse cx="0" cy="14" rx="62" ry="8" fill="#000" opacity="0.3" />
      <rect x="-58" y="-34" width="116" height="38" rx="4" fill="#4A5566" stroke="#2C3440" strokeWidth="2" />
      <rect x="-58" y="-38" width="116" height="8" rx="3" fill="#5B6675" />
      <path d="M -58 -34 L -58 -70 M 58 -34 L 58 -70 M -58 -70 L 58 -70" stroke="#7A8698" strokeWidth="3" fill="none" />
      <circle cx="-38" cy="8" r="10" fill="#1B2430" stroke="#000" /><circle cx="-38" cy="8" r="4" fill="#5B6675" />
      <circle cx="38" cy="8" r="10" fill="#1B2430" stroke="#000" /><circle cx="38" cy="8" r="4" fill="#5B6675" />
      {chocked && <><path d="M -52 14 l 8 0 l 0 -8 z" fill={C.jaune} /><path d="M 52 14 l -8 0 l 0 -8 z" fill={C.jaune} /></>}
      {!overload ? (
        <g><Bag x={-28} y={-36} /><Bag x={2} y={-36} color="#3E5C46" /><Bag x={30} y={-36} color="#54452F" /></g>
      ) : (
        <g>
          <Bag x={-30} y={-36} /><Bag x={-2} y={-36} color="#3E5C46" /><Bag x={26} y={-36} color="#54452F" />
          <Bag x={-18} y={-54} color="#6B3A3A" rot={-7} /><Bag x={12} y={-53} color="#41526B" rot={5} />
          <Bag x={-4} y={-71} color="#7A4E2D" rot={-14} /><Bag x={22} y={-69} color="#3E5C46" rot={18} />
        </g>
      )}
    </g>
  );
}

function Tracteur({ x, y, flip = false, phone = false, reversing = false }) {
  const sc = flip ? -1 : 1;
  return (
    <g transform={`translate(${x},${y}) scale(${sc},1)`}>
      <ellipse cx="0" cy="16" rx="70" ry="9" fill="#000" opacity="0.35" />
      <rect x="-64" y="-30" width="128" height="40" rx="6" fill="#D9A400" stroke="#8f6c00" strokeWidth="2" />
      <rect x="-64" y="-14" width="128" height="6" fill={C.nuitProfond} opacity="0.8" />
      <rect x="-58" y="-66" width="52" height="40" rx="6" fill="#2C3E5C" stroke="#1B2740" strokeWidth="2" />
      <rect x="-52" y="-60" width="40" height="22" rx="3" fill="#9FC4E8" opacity="0.85" />
      {/* conducteur */}
      <circle cx="-32" cy="-52" r="7" fill="#E8B98B" />
      <path d="M -40 -54 A 8 8 0 0 1 -24 -54 L -24 -51 L -40 -51 Z" fill="#F5F7FA" />
      <rect x="-41" y="-46" width="18" height="16" rx="5" fill={C.jaune} />
      {phone && (
        <g>
          <rect x="-26" y="-52" width="7" height="12" rx="2" fill="#111827" stroke="#4ADE80" strokeWidth="1" transform="rotate(18 -22 -46)" />
          <circle cx="-20" cy="-56" r="1.6" fill="#4ADE80" />
        </g>
      )}
      <circle cx="-40" cy="12" r="13" fill="#1B2430" stroke="#000" strokeWidth="2" /><circle cx="-40" cy="12" r="5" fill="#5B6675" />
      <circle cx="42" cy="12" r="13" fill="#1B2430" stroke="#000" strokeWidth="2" /><circle cx="42" cy="12" r="5" fill="#5B6675" />
      <circle cx="-6" cy="-72" r="5" fill={C.orange} className="crx-beacon" />
      {reversing && (
        <g>
          <circle cx="62" cy="-8" r="5" fill="#fff" className="crx-beacon" />
          <circle cx="62" cy="-22" r="5" fill="#fff" className="crx-beacon" />
          <text x="86" y="-40" fontSize="22" fill="#fff" opacity="0.75" style={{ fontFamily: "monospace" }} transform={flip ? "scale(-1,1)" : ""}>{"))"}</text>
        </g>
      )}
    </g>
  );
}

function Scene({ svgInnerRef, found, hintZoneId, missMarkers, debrief = false, revealed = [] }) {
  const zoneState = (r) => {
    if (debrief) return found.has(r.id) ? "found" : "missed";
    if (found.has(r.id)) return "found";
    return "hidden";
  };
  return (
    <g ref={svgInnerRef}>
      {/* ---------- Ciel de nuit ---------- */}
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#050D1C" /><stop offset="0.7" stopColor="#0C2244" /><stop offset="1" stopColor="#173563" />
        </linearGradient>
        <linearGradient id="tarmac" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#39424E" /><stop offset="1" stopColor="#252C36" />
        </linearGradient>
        <radialGradient id="lamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity="0.55" /><stop offset="1" stopColor="#FFE9A8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fuselage" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4F7FA" /><stop offset="0.55" stopColor="#D7DEE7" /><stop offset="1" stopColor="#9AA6B4" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="1600" height="300" fill="url(#sky)" />
      {[...Array(26)].map((_, i) => (
        <circle key={i} cx={(i * 137 + 60) % 1600} cy={(i * 53) % 170 + 12} r={i % 4 === 0 ? 1.6 : 1} fill="#fff" opacity={0.35 + (i % 3) * 0.2} />
      ))}
      {/* Terminal au loin */}
      <rect x="0" y="196" width="1600" height="70" fill="#101E36" />
      <rect x="60" y="160" width="360" height="106" rx="6" fill="#152847" />
      {[...Array(9)].map((_, i) => <rect key={i} x={80 + i * 38} y={176} width="24" height="16" fill="#FFD97A" opacity="0.7" />)}
      <rect x="1180" y="140" width="90" height="126" fill="#152847" />
      <rect x="1195" y="150" width="60" height="40" rx="4" fill="#8FD0FF" opacity="0.5" />
      <rect x="1210" y="190" width="30" height="76" fill="#0E1C33" />
      {/* Mâts d'éclairage */}
      {[500, 1420].map((mx) => (
        <g key={mx}>
          <rect x={mx - 4} y={70} width="8" height="196" fill="#1B2A44" />
          <rect x={mx - 30} y={62} width="60" height="12" rx="4" fill="#22385E" />
          <circle cx={mx} cy={70} r="90" fill="url(#lamp)" />
          {[-20, 0, 20].map((o) => <circle key={o} cx={mx + o} cy={68} r="5" fill="#FFE9A8" />)}
        </g>
      ))}

      {/* ---------- Tarmac ---------- */}
      <rect x="0" y="266" width="1600" height="634" fill="url(#tarmac)" />
      {[420, 840, 1260].map((jx) => <line key={jx} x1={jx} y1="266" x2={jx - 120} y2="900" stroke="#1D242D" strokeWidth="3" opacity="0.6" />)}
      <line x1="0" y1="520" x2="1600" y2="520" stroke="#1D242D" strokeWidth="3" opacity="0.5" />

      {/* Ligne axiale jaune du poste */}
      <line x1="740" y1="900" x2="740" y2="620" stroke={C.jaune} strokeWidth="8" opacity="0.9" />
      <line x1="700" y1="620" x2="780" y2="620" stroke={C.jaune} strokeWidth="8" />
      <text x="752" y="720" fill={C.jaune} fontSize="26" opacity="0.9" style={{ fontFamily: "monospace", fontWeight: 700 }}>K12</text>

      {/* Zone d'évolution contrôlée (ligne rouge) */}
      <path d="M 120 620 Q 740 560 1380 620" fill="none" stroke={C.rouge} strokeWidth="5" strokeDasharray="26 16" opacity="0.85" />

      {/* Voie de service */}
      <rect x="0" y="740" width="1600" height="120" fill="#2A313B" />
      <line x1="0" y1="740" x2="1600" y2="740" stroke="#E8EEF7" strokeWidth="5" />
      <line x1="0" y1="860" x2="1600" y2="860" stroke="#E8EEF7" strokeWidth="5" />
      <line x1="0" y1="800" x2="1600" y2="800" stroke="#E8EEF7" strokeWidth="4" strokeDasharray="42 30" opacity="0.85" />

      {/* Cheminement piéton (bandes blanches) traversé par le câble GPU */}
      <g opacity="0.9">
        {[...Array(9)].map((_, i) => (
          <rect key={i} x={286} y={560 + i * 38} width="70" height="18" fill="#E8EEF7" opacity="0.8" transform={`skewX(-6)`} />
        ))}
      </g>

      {/* ---------- Avion ---------- */}
      <g>
        <ellipse cx="740" cy="365" rx="470" ry="26" fill="#000" opacity="0.3" />
        {/* dérive */}
        <path d="M 1080 262 L 1160 112 L 1226 112 L 1180 268 Z" fill="#1F4E8C" />
        <path d="M 1160 112 L 1226 112 L 1210 150 L 1178 150 Z" fill={C.jaune} />
        {/* stabilisateur */}
        <path d="M 1090 288 L 1236 262 L 1250 276 L 1120 306 Z" fill="#B9C3CF" />
        {/* fuselage */}
        <path d="M 316 300 Q 322 252 420 246 L 1120 246 Q 1198 250 1214 292 Q 1198 330 1120 336 L 430 340 Q 330 336 316 300 Z" fill="url(#fuselage)" stroke="#7C8794" strokeWidth="2" />
        {/* cockpit */}
        <path d="M 336 282 Q 352 262 396 258 L 396 276 L 344 292 Z" fill="#12233E" />
        {/* bande de livrée */}
        <path d="M 330 312 L 1190 312 Q 1178 326 1120 330 L 430 334 Q 356 330 330 312 Z" fill="#1F4E8C" />
        {/* hublots */}
        {[...Array(18)].map((_, i) => <circle key={i} cx={470 + i * 38} cy={282} r="5.5" fill="#12233E" />)}
        {/* porte avant + soute arrière ouverte */}
        <rect x="424" y="262" width="26" height="44" rx="6" fill="#39537A" stroke="#12233E" />
        <rect x="920" y="300" width="58" height="34" rx="5" fill="#0D1A2E" stroke="#39537A" strokeWidth="2" />
        <text x="620" y="272" fontSize="20" fill="#39537A" style={{ fontFamily: "monospace", fontWeight: 700 }}>F-HSST</text>
        {/* aile vers le spectateur */}
        <path d="M 700 336 L 560 552 L 690 566 L 828 340 Z" fill="#C4CDD8" stroke="#7C8794" strokeWidth="2" />
        {/* réacteur sous l'aile */}
        <g>
          <ellipse cx="618" cy="492" rx="52" ry="40" fill="#8E99A7" stroke="#4B555F" strokeWidth="3" />
          <ellipse cx="586" cy="492" rx="16" ry="34" fill="#12233E" stroke="#4B555F" strokeWidth="3" />
          <ellipse cx="586" cy="492" rx="7" ry="16" fill="#39537A" />
          <path d="M 640 458 L 662 440 L 672 452 L 652 468 Z" fill="#8E99A7" />
          <path d="M 560 452 q 26 -10 52 0" stroke={C.rouge} strokeWidth="4" fill="none" />
        </g>
        {/* train avant */}
        <rect x="392" y="336" width="8" height="34" fill="#39424E" />
        <circle cx="396" cy="376" r="12" fill="#151B22" stroke="#000" />
        {/* train principal */}
        <rect x="880" y="338" width="9" height="40" fill="#39424E" />
        <circle cx="878" cy="384" r="14" fill="#151B22" stroke="#000" /><circle cx="893" cy="384" r="14" fill="#151B22" stroke="#000" />
        <circle cx="396" cy="335" r="4" fill={C.rouge} className="crx-beacon" />
      </g>

      {/* ---------- FOD près du moteur (R1) ---------- */}
      <g transform="translate(553,545)">
        <ellipse cx="0" cy="4" rx="18" ry="5" fill="#000" opacity="0.3" />
        <path d="M -14 0 L 10 -8 L 16 -2 L -6 6 Z" fill="#AEB9C6" stroke="#5B6675" strokeWidth="2" />
        <circle cx="10" cy="-5" r="4" fill="#7C8794" stroke="#4B555F" />
      </g>

      {/* ---------- GPU + câble + fuite (R3, R10) ---------- */}
      <g>
        <ellipse cx="190" cy="540" rx="72" ry="9" fill="#000" opacity="0.35" />
        {/* fuite (R10) */}
        <path d="M 160 556 q 30 -12 66 2 q 24 10 6 18 q -44 12 -74 -2 q -16 -10 2 -18 Z" fill="#12233E" opacity="0.9" />
        <ellipse cx="196" cy="562" rx="26" ry="6" fill="#4ADE80" opacity="0.14" />
        <rect x="130" y="452" width="124" height="82" rx="8" fill="#D9A400" stroke="#8f6c00" strokeWidth="3" />
        <rect x="142" y="464" width="56" height="30" rx="4" fill="#1B2740" />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={210} y1={468 + i * 9} x2={244} y2={468 + i * 9} stroke="#8f6c00" strokeWidth="4" />)}
        <text x="146" y="522" fontSize="16" fill="#1B2740" style={{ fontFamily: "monospace", fontWeight: 800 }}>GPU 28V</text>
        <circle cx="142" cy="540" r="9" fill="#1B2430" /><circle cx="242" cy="540" r="9" fill="#1B2430" />
        {/* câble traversant le cheminement (R3) */}
        <path d="M 254 508 Q 320 540 372 470 Q 392 430 380 352" fill="none" stroke="#0A0E14" strokeWidth="7" strokeLinecap="round" />
        <path d="M 254 508 Q 320 540 372 470" fill="none" stroke="#39424E" strokeWidth="2" opacity="0.6" />
      </g>

      {/* ---------- Escabeau mal positionné (R9) ---------- */}
      <g transform="translate(444,362) rotate(7)">
        <ellipse cx="10" cy="76" rx="40" ry="7" fill="#000" opacity="0.3" />
        <path d="M -18 74 L 6 -18 L 14 -18 L 34 74" fill="none" stroke="#8E99A7" strokeWidth="7" />
        {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-12 + i * 4.4} y1={58 - i * 17} x2={30 - i * 3.4} y2={58 - i * 17} stroke="#AEB9C6" strokeWidth="5" />)}
        <rect x="0" y="-24" width="22" height="8" rx="3" fill="#D9A400" />
        <rect x="26" y="66" width="16" height="10" rx="2" fill="#7A4E2D" />
      </g>

      {/* ---------- Tapis bagages sans cône (R13) + agent posture (R11) ---------- */}
      <g>
        <ellipse cx="1000" cy="580" rx="90" ry="10" fill="#000" opacity="0.35" />
        <path d="M 942 352 L 1058 546 L 1032 560 L 918 366 Z" fill="#4A5566" stroke="#2C3440" strokeWidth="2" />
        <path d="M 936 358 L 1046 548" stroke="#8E99A7" strokeWidth="4" strokeDasharray="10 12" />
        <rect x="1006" y="530" width="70" height="44" rx="6" fill="#D9A400" stroke="#8f6c00" strokeWidth="2" />
        <circle cx="1022" cy="580" r="10" fill="#1B2430" /><circle cx="1062" cy="580" r="10" fill="#1B2430" />
        <Bag x={986} y={452} rot={-58} color="#3E5C46" />
        <Bag x={952} y={392} rot={-58} />
      </g>
      <Agent x={1140} y={560} pose="lift" vest ear />
      <g><Bag x={1176} y={568} /><Bag x={1206} y={566} color="#41526B" /></g>

      {/* ---------- Agents autour du moteur : R4 sans casque, témoin conforme ---------- */}
      <Agent x={702} y={548} pose="stand" vest ear={false} />
      <Agent x={860} y={530} pose="stand" vest ear flip />

      {/* ---------- Train tracteur + chariots (R6, R12, R2) ---------- */}
      <Tracteur x={428} y={648} phone />
      <path d="M 494 646 L 512 650" stroke="#1B2430" strokeWidth="5" />
      <Chariot x={578} y={648} />
      <path d="M 638 648 L 610 650" stroke="#1B2430" strokeWidth="5" />
      <Chariot x={700} y={652} overload />
      <Chariot x={806} y={664} tilt={-3.5} chocked={false} />

      {/* ---------- Batterie endommagée (R15) ---------- */}
      <g transform="translate(596,742)">
        <ellipse cx="0" cy="8" rx="30" ry="7" fill="#000" opacity="0.3" />
        <path d="M -26 6 L -22 -14 L 20 -14 L 26 6 Z" fill="#6B3A3A" stroke="#00000066" />
        <path d="M -22 -14 L -10 -22 L 24 -20 L 20 -14 Z" fill="#8A4B4B" />
        <rect x="-6" y="-12" width="20" height="12" rx="2" fill="#374151" stroke="#111827" transform="rotate(-8)" />
        <path d="M -4 -10 q 4 -3 8 0 q 4 3 8 0" stroke={C.orange} strokeWidth="2" fill="none" transform="rotate(-8)" />
        <path className="crx-smoke" d="M 6 -18 q -4 -8 2 -14 q 6 -6 2 -14" stroke="#9CA3AF" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
        <circle cx="8" cy="-14" r="2.5" fill={C.orange} className="crx-beacon" />
      </g>

      {/* ---------- Tracteur en recul + agent angle mort (R7) ---------- */}
      <Tracteur x={1206} y={656} flip reversing />
      <Agent x={1304} y={664} pose="walk" vest ear flip />

      {/* ---------- Voie de service : bagage (R8) + agent sans gilet (R5) ---------- */}
      <Bag x={900} y={800} w={34} h={24} color="#54452F" rot={8} />
      <Agent x={1058} y={812} pose="walk" vest={false} ear jacket="#2E3947" />
      <Agent x={190} y={812} pose="walk" vest ear />

      {/* ---------- Point extincteur encombré (R14) ---------- */}
      <g transform="translate(1452,430)">
        <rect x="-6" y="0" width="12" height="96" fill="#39424E" />
        <rect x="-34" y="-8" width="68" height="64" rx="6" fill={C.rouge} stroke="#8f1f16" strokeWidth="3" />
        <rect x="-24" y="2" width="48" height="40" rx="4" fill="#B22B20" />
        <path d="M -8 8 v 28 M -8 8 h 12 q 6 0 6 8" stroke="#fff" strokeWidth="5" fill="none" />
        <text x="-31" y="-14" fontSize="14" fill="#fff" style={{ fontFamily: "monospace", fontWeight: 800 }}>EXTINCTEUR</text>
        {/* caisses devant */}
        <g transform="translate(-8,96)">
          <rect x="-44" y="-34" width="52" height="34" rx="3" fill="#7A4E2D" stroke="#00000066" />
          <rect x="6" y="-30" width="46" height="30" rx="3" fill="#8A6A3B" stroke="#00000066" />
          <rect x="-24" y="-62" width="50" height="30" rx="3" fill="#6E4423" stroke="#00000066" />
          <line x1="-44" y1="-17" x2="8" y2="-17" stroke="#00000044" strokeWidth="3" />
        </g>
      </g>

      {/* ---------- Cônes conformes (décor) ---------- */}
      <Cone x={330} y={330} /> <Cone x={700} y={606} /> <Cone x={906} y={412} /> <Cone x={1240} y={380} s={0.9} />

      {/* ---------- Marqueurs de mauvais clic ---------- */}
      {missMarkers.map((m) => (
        <g key={m.key} transform={`translate(${m.x},${m.y})`} className="crx-miss">
          <line x1="-14" y1="-14" x2="14" y2="14" stroke={C.rouge} strokeWidth="6" strokeLinecap="round" />
          <line x1="14" y1="-14" x2="-14" y2="14" stroke={C.rouge} strokeWidth="6" strokeLinecap="round" />
        </g>
      ))}

      {/* ---------- Indice : zone qui clignote ---------- */}
      {hintZoneId != null && (() => {
        const r = RISKS.find((k) => k.id === hintZoneId);
        return <circle cx={r.zone.x} cy={r.zone.y} r={r.zone.r + 16} fill="none" stroke={C.jaune} strokeWidth="5" strokeDasharray="14 10" className="crx-hint" />;
      })()}

      {/* ---------- Anneaux des risques trouvés / oubliés ---------- */}
      {RISKS.map((r) => {
        const st = zoneState(r);
        if (st === "hidden") return null;
        const col = st === "found" ? C.vert : C.rouge;
        return (
          <g key={r.id}>
            <circle cx={r.zone.x} cy={r.zone.y} r={r.zone.r} fill={col} opacity="0.12" />
            <circle cx={r.zone.x} cy={r.zone.y} r={r.zone.r} fill="none" stroke={col} strokeWidth="5" strokeDasharray={st === "missed" ? "12 8" : "none"} className={revealed.includes(r.id) ? "crx-pop" : ""} />
            <g transform={`translate(${r.zone.x + r.zone.r * 0.72},${r.zone.y - r.zone.r * 0.72})`}>
              <circle r="15" fill={col} />
              {st === "found"
                ? <path d="M -6 0 L -2 5 L 7 -5" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                : <text x="0" y="5.5" textAnchor="middle" fontSize="17" fill="#fff" fontWeight="800">!</text>}
            </g>
            {debrief && (
              <text x={r.zone.x} y={r.zone.y + r.zone.r + 24} textAnchor="middle" fontSize="19" fontWeight="700" fill={col} style={{ paintOrder: "stroke", stroke: "#071426", strokeWidth: 5 }}>{r.id}. {r.name}</text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/* ============================================================
   VISIONNEUSE — zoom fluide + déplacement + clics
   ============================================================ */
function SceneViewer({ found, hintZoneId, missMarkers, onRiskFound, onWrongClick, debrief = false, revealed = [], locked = false }) {
  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const innerRef = useRef(null);
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const drag = useRef(null);

  const clampView = useCallback((v) => {
    const s = Math.min(4, Math.max(1, v.s));
    const minX = 1600 * (1 - s), minY = 900 * (1 - s);
    return { s, x: Math.min(0, Math.max(minX, v.x)), y: Math.min(0, Math.max(minY, v.y)) };
  }, []);

  const toBase = useCallback((clientX, clientY) => {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = clientX; pt.y = clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }, []);

  /* Zoom molette centré sur le curseur */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const p = toBase(e.clientX, e.clientY);
      setView((v) => {
        const f = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        const s = Math.min(4, Math.max(1, v.s * f));
        const k = s / v.s;
        return clampView({ s, x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k });
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [toBase, clampView]);

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toBase(e.clientX, e.clientY);
    drag.current = { startX: e.clientX, startY: e.clientY, vx: view.x, vy: view.y, px: p.x, py: p.y, moved: false };
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.startX, dy = e.clientY - drag.current.startY;
    if (Math.abs(dx) + Math.abs(dy) > 7) drag.current.moved = true;
    if (drag.current.moved) {
      const svg = svgRef.current;
      const rect = svg.getBoundingClientRect();
      const kx = 1600 / rect.width, ky = 900 / rect.height;
      setView(clampView({ s: view.s, x: drag.current.vx + dx * kx, y: drag.current.vy + dy * ky }));
    }
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved || locked || debrief) return;
    /* Clic : conversion en coordonnées scène (en tenant compte du zoom) */
    const p = toBase(e.clientX, e.clientY);
    const sx = (p.x - view.x) / view.s, sy = (p.y - view.y) / view.s;
    let hit = null;
    for (const r of RISKS) {
      const dx = sx - r.zone.x, dy = sy - r.zone.y;
      if (dx * dx + dy * dy <= (r.zone.r + 8) * (r.zone.r + 8)) { hit = r; break; }
    }
    if (hit && !found.has(hit.id)) onRiskFound(hit);
    else if (!hit) onWrongClick(sx, sy);
  };

  const zoomBtn = (f) => setView((v) => {
    const s = Math.min(4, Math.max(1, v.s * f));
    const k = s / v.s;
    const cx = 800, cy = 450;
    return clampView({ s, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
  });

  return (
    <div ref={wrapRef} className="relative w-full h-full overflow-hidden select-none" style={{ touchAction: "none", cursor: drag.current?.moved ? "grabbing" : "crosshair", background: "#050D1C" }}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}>
      <svg ref={svgRef} viewBox="0 0 1600 900" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
        <g transform={`translate(${view.x} ${view.y}) scale(${view.s})`}>
          <Scene svgInnerRef={innerRef} found={found} hintZoneId={hintZoneId} missMarkers={missMarkers} debrief={debrief} revealed={revealed} />
        </g>
      </svg>
      {/* Commandes de zoom */}
      <div className="absolute bottom-3 right-3 flex flex-col gap-2">
        {[["＋", 1.3], ["－", 1 / 1.3]].map(([t, f]) => (
          <button key={t} onClick={(e) => { e.stopPropagation(); zoomBtn(f); }} onPointerDown={(e) => e.stopPropagation()}
            className="w-11 h-11 rounded-lg text-xl font-bold"
            style={{ background: "rgba(13,31,58,0.9)", color: "#E8EEF7", border: "1px solid #2A4570" }}>{t}</button>
        ))}
        <button onClick={(e) => { e.stopPropagation(); setView({ s: 1, x: 0, y: 0 }); }} onPointerDown={(e) => e.stopPropagation()}
          className="w-11 h-11 rounded-lg text-sm font-bold"
          style={{ background: "rgba(13,31,58,0.9)", color: "#E8EEF7", border: "1px solid #2A4570" }}>⤢</button>
      </div>
      <div className="absolute bottom-3 left-3 text-xs px-2.5 py-1.5 rounded-md pointer-events-none" style={{ background: "rgba(7,20,38,0.75)", color: C.gris }}>
        Molette / pincer : zoom — Glisser : déplacer — Cliquer : signaler un risque
      </div>
    </div>
  );
}

/* ============================================================
   ÉCRANS
   ============================================================ */

function Header({ onHome, right = null, sub = null }) {
  return (
    <div>
      <div className="flex items-center justify-between px-4 md:px-6 py-3" style={{ background: C.nuitProfond }}>
        <button onClick={onHome} className="flex items-center gap-3 cursor-pointer text-left">
          <div className="w-9 h-9 rounded-md flex items-center justify-center text-xl" style={{ background: C.jaune }}>🛫</div>
          <div>
            <div className="crx-display text-lg md:text-xl leading-none" style={{ color: "#F5F7FA" }}>CHASSE AUX RISQUES <span style={{ color: C.jaune }}>AÉROPORTUAIRE</span></div>
            {sub && <div className="text-xs mt-0.5" style={{ color: C.gris }}>{sub}</div>}
          </div>
        </button>
        {right}
      </div>
      <HazardBar h={6} />
    </div>
  );
}

function HomeScreen({ go }) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: `radial-gradient(1200px 600px at 50% -10%, #16325C 0%, ${C.nuitProfond} 60%)` }}>
      <HazardBar h={10} />
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 text-center">
        <div className="text-xs tracking-[0.35em] mb-5 px-4 py-1.5 rounded-full border" style={{ color: C.jaune, borderColor: "#33455F" }}>ANIMATION SÉCURITÉ · QSE / SST</div>
        <h1 className="crx-display text-5xl md:text-7xl leading-[0.95] max-w-4xl" style={{ color: "#F5F7FA" }}>
          CHASSE AUX RISQUES<br /><span style={{ color: C.jaune }}>AÉROPORTUAIRE</span>
        </h1>
        <p className="mt-5 text-lg md:text-xl font-medium" style={{ color: C.gris }}>Repérez les dangers avant qu'un accident ne survienne.</p>
        <p className="mt-6 max-w-2xl text-base md:text-lg leading-relaxed" style={{ color: "#C6D2E2" }}>
          Une opération est en cours autour d'un avion. Plusieurs anomalies peuvent provoquer un accident. <strong style={{ color: "#F5F7FA" }}>Saurez-vous toutes les repérer ?</strong>
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Btn onClick={() => go("briefing", { animator: false })} className="text-lg px-8">▶ Commencer la partie</Btn>
          <Btn variant="dark" onClick={() => go("rules")}>Comment jouer</Btn>
          <Btn variant="dark" onClick={() => go("library")}>Voir les risques</Btn>
          <Btn variant="ghost" onClick={() => go("briefing", { animator: true })}>🎛 Mode animateur QSE</Btn>
        </div>
        <div className="mt-12 grid grid-cols-3 gap-4 md:gap-8 text-center">
          {[["15", "risques à détecter"], ["5 min", "de mission"], ["3", "indices disponibles"]].map(([n, t]) => (
            <div key={t}>
              <div className="crx-display text-3xl md:text-4xl" style={{ color: C.jaune }}>{n}</div>
              <div className="text-xs md:text-sm mt-1" style={{ color: C.gris }}>{t}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="text-center text-xs pb-4" style={{ color: "#3E5170" }}>Quart d'heure sécurité · Accueil sécurité · Intégration · Journée de sensibilisation</div>
      <HazardBar h={10} />
    </div>
  );
}

function RulesScreen({ go }) {
  const steps = [
    ["🔍", "Observez la scène", "Une rotation avion est en cours. Zoomez et déplacez-vous dans l'image pour inspecter chaque zone : engins, agents, marquages, équipements."],
    ["👆", "Cliquez sur les anomalies", "Chaque situation dangereuse identifiée rapporte 50 points et ouvre une fiche pédagogique : danger, conséquence, prévention."],
    ["❌", "Évitez les clics au hasard", "Un clic sur une zone sans risque retire 10 points. Observez avant de cliquer, comme sur le terrain."],
    ["💡", "Utilisez les indices", "3 indices maximum. Un indice fait clignoter une zone et coûte 15 points."],
    ["⚡", "Répondez aux questions éclair", "Certains risques déclenchent une question courte : +20 points par bonne réponse."],
    ["🏁", "Terminez la mission", "La partie s'arrête au bout de 5 minutes ou quand les 15 risques sont trouvés. Un débriefing complet vous attend."],
  ];
  return (
    <div className="min-h-screen" style={{ background: C.nuitProfond }}>
      <Header onHome={() => go("home")} sub="Comment jouer" />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h2 className="crx-display text-4xl mb-6" style={{ color: "#F5F7FA" }}>COMMENT <span style={{ color: C.jaune }}>JOUER</span></h2>
        <div className="space-y-3">
          {steps.map(([ic, t, d]) => (
            <Panel key={t} className="p-4 flex gap-4 items-start">
              <div className="text-2xl w-10 text-center shrink-0">{ic}</div>
              <div>
                <div className="font-bold" style={{ color: "#F5F7FA" }}>{t}</div>
                <div className="text-sm mt-1 leading-relaxed" style={{ color: C.gris }}>{d}</div>
              </div>
            </Panel>
          ))}
        </div>
        <div className="mt-6 flex gap-3">
          <Btn onClick={() => go("briefing", { animator: false })}>▶ Commencer la partie</Btn>
          <Btn variant="ghost" onClick={() => go("home")}>Retour à l'accueil</Btn>
        </div>
      </div>
    </div>
  );
}

function LibraryScreen({ go }) {
  return (
    <div className="min-h-screen" style={{ background: C.nuitProfond }}>
      <Header onHome={() => go("home")} sub="Les grandes familles de risques piste" />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h2 className="crx-display text-4xl mb-2" style={{ color: "#F5F7FA" }}>LES RISQUES <span style={{ color: C.jaune }}>DU TERRAIN</span></h2>
        <p className="text-sm mb-6" style={{ color: C.gris }}>Les familles de risques présentes en escale. Elles se cachent toutes dans la scène de jeu… à vous de les retrouver.</p>
        <div className="grid md:grid-cols-2 gap-3">
          {RISK_LIBRARY.map((r) => (
            <Panel key={r.title} className="p-4 flex gap-4 items-start">
              <div className="text-2xl w-10 text-center shrink-0">{r.icon}</div>
              <div>
                <div className="font-bold" style={{ color: "#F5F7FA" }}>{r.title}</div>
                <div className="text-sm mt-1 leading-relaxed" style={{ color: C.gris }}>{r.text}</div>
              </div>
            </Panel>
          ))}
        </div>
        <div className="mt-6 flex gap-3">
          <Btn onClick={() => go("briefing", { animator: false })}>▶ Commencer la partie</Btn>
          <Btn variant="ghost" onClick={() => go("home")}>Retour à l'accueil</Btn>
        </div>
      </div>
    </div>
  );
}

function BriefingScreen({ go, animator }) {
  const [noTimer, setNoTimer] = useState(false);
  return (
    <div className="min-h-screen" style={{ background: C.nuitProfond }}>
      <Header onHome={() => go("home")} sub={animator ? "Mode animateur QSE" : "Briefing de mission"} />
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="text-xs tracking-[0.3em] mb-3" style={{ color: C.orange }}>MISSION 01 {animator && "· MODE ANIMATEUR"}</div>
        <h2 className="crx-display text-5xl md:text-6xl leading-none" style={{ color: "#F5F7FA" }}>ROTATION<br /><span style={{ color: C.jaune }}>SOUS PRESSION</span></h2>
        <Panel className="p-5 mt-6">
          <p className="leading-relaxed" style={{ color: "#C6D2E2" }}>
            Un avion vient d'arriver au poste <strong style={{ color: C.jaune }}>K12</strong>. Les équipes doivent effectuer rapidement le déchargement, le chargement et la préparation du prochain départ.
            Plusieurs opérations sont réalisées en même temps autour de l'avion : assistance électrique, bagages, accès cabine, circulation d'engins.
          </p>
          <p className="mt-3 font-semibold" style={{ color: "#F5F7FA" }}>Dans la précipitation, des situations dangereuses sont apparues. Identifiez-les avant qu'un accident ne survienne.</p>
        </Panel>
        <div className="grid grid-cols-3 gap-3 mt-4">
          {[["⏱", noTimer ? "Sans chrono" : "5:00", "temps de mission"], ["⚠️", "15", "risques à détecter"], ["💡", "3", "indices disponibles"]].map(([ic, n, t]) => (
            <Panel key={t} className="p-4 text-center">
              <div className="text-xl">{ic}</div>
              <div className="crx-display text-2xl mt-1" style={{ color: C.jaune }}>{n}</div>
              <div className="text-xs mt-0.5" style={{ color: C.gris }}>{t}</div>
            </Panel>
          ))}
        </div>
        {animator && (
          <Panel className="p-4 mt-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={noTimer} onChange={(e) => setNoTimer(e.target.checked)} className="w-5 h-5 accent-yellow-400" />
              <div>
                <div className="font-semibold" style={{ color: "#F5F7FA" }}>Partie sans chronomètre</div>
                <div className="text-xs mt-0.5" style={{ color: C.gris }}>Recommandé pour échanger avec le groupe après chaque risque identifié.</div>
              </div>
            </label>
            <div className="text-xs mt-3 pt-3 border-t" style={{ color: C.gris, borderColor: "#24406B" }}>
              🎛 Pendant la partie, une barre animateur permet de mettre en pause, révéler un indice ou une anomalie, afficher la solution et passer au débriefing.
            </div>
          </Panel>
        )}
        <div className="mt-6 flex gap-3">
          <Btn className="text-lg px-8" onClick={() => go("game", { animator, noTimer })}>🚀 Lancer la mission</Btn>
          <Btn variant="ghost" onClick={() => go("home")}>Retour</Btn>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   PARTIE — HUD, modales, barre animateur
   ============================================================ */

function RiskModal({ risk, points, onClose, onQuiz }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(4,10,20,0.75)", backdropFilter: "blur(3px)" }}>
      <Panel className="w-full max-w-lg overflow-hidden crx-pop-in">
        <div className="px-5 py-3 flex items-center justify-between" style={{ background: C.vert }}>
          <div className="font-bold text-white flex items-center gap-2 text-lg">✔ Risque identifié</div>
          <div className="crx-display text-2xl text-white">+{points} pts</div>
        </div>
        <HazardBar h={5} />
        <div className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="crx-display text-2xl" style={{ color: "#F5F7FA" }}>{risk.name}</div>
            {risk.critical && <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ background: C.rouge, color: "#fff" }}>CRITIQUE</span>}
          </div>
          {[["⚠️ Le danger", risk.danger, C.orange], ["💥 La conséquence possible", risk.consequence, C.rouge], ["🛡 La bonne mesure de prévention", risk.prevention, C.vert]].map(([t, d, col]) => (
            <div key={t} className="mb-3 pl-3" style={{ borderLeft: `4px solid ${col}` }}>
              <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: col }}>{t}</div>
              <div className="text-sm leading-relaxed" style={{ color: "#C6D2E2" }}>{d}</div>
            </div>
          ))}
          <div className="mt-4 flex justify-end gap-2">
            {risk.quiz ? <Btn onClick={onQuiz}>⚡ Question éclair</Btn> : <Btn onClick={onClose}>Continuer la chasse</Btn>}
          </div>
        </div>
      </Panel>
    </div>
  );
}

function QuizModal({ quiz, onDone }) {
  const [picked, setPicked] = useState(null);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(4,10,20,0.75)", backdropFilter: "blur(3px)" }}>
      <Panel className="w-full max-w-lg overflow-hidden crx-pop-in">
        <div className="px-5 py-3 font-bold text-lg" style={{ background: C.orange, color: C.nuitProfond }}>⚡ Question éclair · +{PTS_QUIZ} pts</div>
        <HazardBar h={5} />
        <div className="p-5">
          <div className="font-semibold mb-4" style={{ color: "#F5F7FA" }}>{quiz.q}</div>
          <div className="space-y-2">
            {quiz.options.map((o, i) => {
              let style = { background: "#152B4E", color: "#E8EEF7", border: "1px solid #2A4570" };
              if (picked !== null) {
                if (i === quiz.correct) style = { background: C.vert, color: "#fff", border: `1px solid ${C.vert}` };
                else if (i === picked) style = { background: C.rouge, color: "#fff", border: `1px solid ${C.rouge}` };
                else style = { ...style, opacity: 0.5 };
              }
              return (
                <button key={i} disabled={picked !== null} onClick={() => setPicked(i)}
                  className="w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-all" style={style}>
                  {String.fromCharCode(65 + i)}. {o}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="mt-4">
              <div className="text-sm p-3 rounded-lg leading-relaxed" style={{ background: "#0E2140", color: "#C6D2E2", border: "1px solid #24406B" }}>
                <strong style={{ color: picked === quiz.correct ? C.vert : C.rouge }}>{picked === quiz.correct ? "✔ Bonne réponse. " : "✘ Ce n'était pas la bonne réponse. "}</strong>
                {quiz.explain}
              </div>
              <div className="mt-3 flex justify-end">
                <Btn onClick={() => onDone(picked === quiz.correct)}>Continuer la chasse</Btn>
              </div>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

function GameScreen({ go, animator, noTimer }) {
  const [found, setFound] = useState(() => new Set());
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(GAME_DURATION);
  const [hints, setHints] = useState(MAX_HINTS);
  const [wrong, setWrong] = useState(0);
  const [quizOK, setQuizOK] = useState(0);
  const [paused, setPaused] = useState(false);
  const [timerOn, setTimerOn] = useState(!noTimer);
  const [modal, setModal] = useState(null); // {risk, points, phase:'info'|'quiz'}
  const [missMarkers, setMissMarkers] = useState([]);
  const [hintZoneId, setHintZoneId] = useState(null);
  const [toast, setToast] = useState(null);
  const [revealed, setRevealed] = useState([]);
  const [lock, setLock] = useState(false);
  const startRef = useRef(Date.now());
  const stats = useRef({ hintsUsed: 0 });

  const finish = useCallback((f, sc, wr, qok) => {
    const missedCritical = RISKS.filter((r) => r.critical && !f.has(r.id)).length;
    const bonus = f.size === RISKS.length ? BONUS_ALL : 0;
    const final = Math.max(0, sc + bonus + missedCritical * PTS_CRITICAL_MISSED);
    go("result", {
      animator, noTimer,
      result: {
        score: final, bonus, missedCritical,
        found: [...f], wrong: wr, quizOK: qok,
        timeUsed: noTimer ? Math.round((Date.now() - startRef.current) / 1000) : GAME_DURATION - Math.max(0, time),
        hintsUsed: stats.current.hintsUsed,
      },
    });
  }, [go, animator, noTimer, time]);

  /* Chronomètre */
  useEffect(() => {
    if (!timerOn || paused || modal) return;
    if (time <= 0) { finish(found, score, wrong, quizOK); return; }
    const t = setTimeout(() => setTime((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [time, timerOn, paused, modal, finish, found, score, wrong, quizOK]);

  const showToast = (txt, color) => {
    setToast({ txt, color, key: Date.now() });
    setTimeout(() => setToast((t) => (t && Date.now() - t.key >= 1400 ? null : t)), 1500);
  };

  const handleFound = (risk, viaAnimator = false) => {
    if (found.has(risk.id)) return;
    const pts = viaAnimator ? 0 : PTS_RISK;
    const nf = new Set(found); nf.add(risk.id);
    setFound(nf);
    setScore((s) => s + pts);
    setRevealed((r) => [...r, risk.id]);
    setHintZoneId(null);
    showToast("✔ Risque identifié", C.vert);
    setModal({ risk, points: pts, phase: "info" });
  };

  const handleWrong = (x, y) => {
    if (lock || paused) return;
    setLock(true); setTimeout(() => setLock(false), 700);
    setWrong((w) => w + 1);
    setScore((s) => Math.max(0, s + PTS_WRONG));
    const key = Date.now();
    setMissMarkers((m) => [...m, { x, y, key }]);
    setTimeout(() => setMissMarkers((m) => m.filter((k) => k.key !== key)), 1100);
    showToast(`✘ Aucun risque identifié à cet endroit (${PTS_WRONG} pts)`, C.rouge);
  };

  const useHint = (free = false) => {
    if (!free && hints <= 0) return;
    const remaining = RISKS.filter((r) => !found.has(r.id));
    if (remaining.length === 0) return;
    const pick = remaining[Math.floor(Math.random() * remaining.length)];
    setHintZoneId(pick.id);
    setTimeout(() => setHintZoneId((h) => (h === pick.id ? null : h)), 6000);
    if (!free) { setHints((h) => h - 1); setScore((s) => Math.max(0, s + PTS_HINT)); stats.current.hintsUsed++; }
    const idx = MAX_HINTS - hints;
    showToast(`💡 ${HINT_PHRASES[Math.min(free ? 0 : idx, HINT_PHRASES.length - 1)]}`, C.jaune);
  };

  const closeModal = (risk) => {
    setModal(null);
    if (found.size === RISKS.length) setTimeout(() => finish(found, scoreRef.current, wrong, quizOK), 400);
  };
  const scoreRef = useRef(score); useEffect(() => { scoreRef.current = score; }, [score]);

  const revealOne = () => {
    const remaining = RISKS.filter((r) => !found.has(r.id));
    if (remaining.length) handleFound(remaining[0], true);
  };
  const revealAll = () => {
    const nf = new Set(RISKS.map((r) => r.id));
    setFound(nf); setModal(null);
    showToast("Solution complète affichée", C.jaune);
  };

  const pct = Math.round((found.size / RISKS.length) * 100);

  return (
    <div className="h-screen flex flex-col" style={{ background: C.nuitProfond }}>
      {/* ---- HUD ---- */}
      <div className="px-3 md:px-5 py-2 flex items-center gap-3 md:gap-5 flex-wrap" style={{ background: C.nuitProfond, borderBottom: "1px solid #1A2E4F" }}>
        <div className="crx-display text-base md:text-lg" style={{ color: "#F5F7FA" }}>ROTATION <span style={{ color: C.jaune }}>SOUS PRESSION</span></div>
        <div className="flex items-center gap-2 px-3 py-1 rounded-md" style={{ background: "#0E2140", border: "1px solid #24406B" }}>
          <span className="text-xs" style={{ color: C.gris }}>SCORE</span>
          <span className="crx-display text-xl" style={{ color: C.jaune }}>{score}</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 rounded-md" style={{ background: "#0E2140", border: "1px solid #24406B" }}>
          <span className="text-xs" style={{ color: C.gris }}>⏱</span>
          <span className="crx-display text-xl" style={{ color: !timerOn ? C.gris : time <= 30 ? C.rouge : "#F5F7FA" }}>
            {timerOn ? fmtTime(Math.max(0, time)) : "LIBRE"}
          </span>
          {paused && <span className="text-xs font-bold" style={{ color: C.orange }}>PAUSE</span>}
        </div>
        <div className="flex-1 min-w-[140px]">
          <div className="flex justify-between text-xs mb-1" style={{ color: C.gris }}>
            <span>Risques détectés : <strong style={{ color: "#F5F7FA" }}>{found.size}/{RISKS.length}</strong></span>
            <span>{pct}%</span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden" style={{ background: "#122647" }}>
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${C.orange}, ${C.jaune}, ${C.vert})` }} />
          </div>
        </div>
        <Btn small variant="dark" onClick={() => useHint(false)} disabled={hints <= 0}>💡 Indice ({hints})</Btn>
        <Btn small variant="ghost" onClick={() => go("home")}>Quitter</Btn>
      </div>

      {/* ---- Scène ---- */}
      <div className="flex-1 min-h-0 relative">
        <SceneViewer found={found} hintZoneId={hintZoneId} missMarkers={missMarkers}
          onRiskFound={handleFound} onWrongClick={handleWrong} revealed={revealed} locked={paused || !!modal} />
        {toast && (
          <div key={toast.key} className="absolute top-4 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-lg font-bold text-sm crx-toast pointer-events-none"
            style={{ background: toast.color, color: toast.color === C.jaune ? C.nuitProfond : "#fff", boxShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>
            {toast.txt}
          </div>
        )}
        {paused && (
          <div className="absolute inset-0 flex items-center justify-center" style={{ background: "rgba(4,10,20,0.8)", backdropFilter: "blur(4px)" }}>
            <div className="text-center">
              <div className="crx-display text-5xl mb-4" style={{ color: C.jaune }}>PAUSE</div>
              <Btn onClick={() => setPaused(false)}>▶ Reprendre</Btn>
            </div>
          </div>
        )}
      </div>

      {/* ---- Barre animateur QSE ---- */}
      {animator && (
        <div className="px-3 py-2 flex items-center gap-2 flex-wrap" style={{ background: "#0A1930", borderTop: `2px solid ${C.jaune}` }}>
          <span className="text-xs font-bold tracking-widest mr-1" style={{ color: C.jaune }}>🎛 ANIMATEUR</span>
          <Btn small variant="dark" onClick={() => setPaused((p) => !p)}>{paused ? "▶ Reprendre" : "⏸ Pause"}</Btn>
          <Btn small variant="dark" onClick={() => setTimerOn((t) => !t)}>{timerOn ? "⏱ Couper le chrono" : "⏱ Activer le chrono"}</Btn>
          <Btn small variant="dark" onClick={() => useHint(true)}>💡 Révéler un indice</Btn>
          <Btn small variant="dark" onClick={revealOne}>🎯 Révéler une anomalie</Btn>
          <Btn small variant="dark" onClick={revealAll}>🗺 Solution complète</Btn>
          <Btn small variant="green" onClick={() => finish(found, score, wrong, quizOK)}>📋 Débriefing</Btn>
          <Btn small variant="danger" onClick={() => go("game", { animator, noTimer, restartKey: Date.now() })}>↻ Recommencer</Btn>
        </div>
      )}

      {/* ---- Modales ---- */}
      {modal?.phase === "info" && (
        <RiskModal risk={modal.risk} points={modal.points}
          onClose={() => closeModal(modal.risk)}
          onQuiz={() => setModal({ ...modal, phase: "quiz" })} />
      )}
      {modal?.phase === "quiz" && (
        <QuizModal quiz={modal.risk.quiz} onDone={(ok) => {
          if (ok) { setScore((s) => s + PTS_QUIZ); setQuizOK((q) => q + 1); }
          closeModal(modal.risk);
        }} />
      )}
    </div>
  );
}

/* ============================================================
   RÉSULTAT + DÉBRIEFING
   ============================================================ */

function ResultScreen({ go, result, animator, noTimer }) {
  const foundSet = new Set(result.found);
  const pct = Math.round((foundSet.size / RISKS.length) * 100);
  const lvl = levelFor(pct);
  const missed = RISKS.length - foundSet.size;
  return (
    <div className="min-h-screen" style={{ background: C.nuitProfond }}>
      <Header onHome={() => go("home")} sub="Résultat de la mission" />
      <div className="max-w-3xl mx-auto px-4 py-8 text-center">
        <div className="text-6xl mb-2">{lvl.icon}</div>
        <div className="crx-display text-4xl md:text-5xl" style={{ color: lvl.color }}>{lvl.label.toUpperCase()}</div>
        <div className="mt-2 text-sm" style={{ color: C.gris }}>Mission « Rotation sous pression » terminée</div>

        <Panel className="mt-6 p-6">
          <div className="crx-display text-6xl" style={{ color: C.jaune }}>{result.score}<span className="text-2xl ml-2" style={{ color: C.gris }}>pts</span></div>
          {result.bonus > 0 && <div className="text-sm mt-1 font-bold" style={{ color: C.vert }}>+{result.bonus} pts de bonus : tous les risques trouvés !</div>}
          {result.missedCritical > 0 && <div className="text-sm mt-1 font-bold" style={{ color: C.rouge }}>{result.missedCritical} risque(s) critique(s) oublié(s) : {result.missedCritical * PTS_CRITICAL_MISSED} pts</div>}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
            {[
              ["✔", `${foundSet.size}/${RISKS.length}`, "risques trouvés", C.vert],
              ["✘", missed, "risques oubliés", C.rouge],
              ["👆", result.wrong, "mauvais clics", C.orange],
              ["⏱", fmtTime(result.timeUsed), "temps utilisé", "#F5F7FA"],
            ].map(([ic, n, t, col]) => (
              <div key={t} className="rounded-lg p-3" style={{ background: "#0E2140", border: "1px solid #24406B" }}>
                <div className="text-lg">{ic}</div>
                <div className="crx-display text-2xl" style={{ color: col }}>{n}</div>
                <div className="text-xs" style={{ color: C.gris }}>{t}</div>
              </div>
            ))}
          </div>
          <div className="mt-5">
            <div className="flex justify-between text-xs mb-1" style={{ color: C.gris }}><span>Taux de réussite</span><span>{pct}%</span></div>
            <div className="h-3 rounded-full overflow-hidden" style={{ background: "#122647" }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: lvl.color, transition: "width 1s ease" }} />
            </div>
          </div>
        </Panel>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Btn className="text-lg px-8" onClick={() => go("debrief", { result, animator, noTimer })}>📋 Voir le débriefing</Btn>
          <Btn variant="dark" onClick={() => go("game", { animator, noTimer, restartKey: Date.now() })}>↻ Rejouer</Btn>
          <Btn variant="ghost" onClick={() => go("home")}>Accueil</Btn>
        </div>
      </div>
    </div>
  );
}

function DebriefScreen({ go, result, animator, noTimer }) {
  const foundSet = new Set(result.found);
  const foundList = RISKS.filter((r) => foundSet.has(r.id));
  const missedList = RISKS.filter((r) => !foundSet.has(r.id));
  return (
    <div className="min-h-screen" style={{ background: C.nuitProfond }}>
      <Header onHome={() => go("home")} sub="Débriefing pédagogique" />
      <div className="max-w-6xl mx-auto px-4 py-6">
        <h2 className="crx-display text-4xl mb-4" style={{ color: "#F5F7FA" }}>SCÈNE <span style={{ color: C.jaune }}>CORRIGÉE</span></h2>
        <div className="rounded-xl overflow-hidden border" style={{ borderColor: "#24406B", height: "min(62vh, 640px)" }}>
          <SceneViewer found={foundSet} hintZoneId={null} missMarkers={[]} debrief onRiskFound={() => {}} onWrongClick={() => {}} />
        </div>

        <div className="grid md:grid-cols-2 gap-4 mt-6">
          <Panel className="p-5">
            <div className="font-bold text-lg mb-3 flex items-center gap-2" style={{ color: C.vert }}>✔ Risques correctement identifiés ({foundList.length})</div>
            {foundList.length === 0 && <div className="text-sm" style={{ color: C.gris }}>Aucun risque identifié cette fois-ci. Le débriefing est là pour ça !</div>}
            <div className="space-y-2">
              {foundList.map((r) => (
                <div key={r.id} className="flex gap-2 items-start text-sm">
                  <span style={{ color: C.vert }}>✔</span>
                  <span style={{ color: "#C6D2E2" }}><strong style={{ color: "#F5F7FA" }}>{r.id}. {r.name}</strong>{r.critical && <span className="ml-2 text-xs font-bold" style={{ color: C.rouge }}>CRITIQUE</span>}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel className="p-5">
            <div className="font-bold text-lg mb-3 flex items-center gap-2" style={{ color: C.rouge }}>✘ Risques oubliés ({missedList.length})</div>
            {missedList.length === 0 && <div className="text-sm font-semibold" style={{ color: C.vert }}>Aucun oubli : les 15 risques ont été détectés. Bravo !</div>}
            <div className="space-y-3">
              {missedList.map((r) => (
                <div key={r.id} className="text-sm pl-3" style={{ borderLeft: `3px solid ${C.rouge}` }}>
                  <div><strong style={{ color: "#F5F7FA" }}>{r.id}. {r.name}</strong>{r.critical && <span className="ml-2 text-xs font-bold" style={{ color: C.rouge }}>CRITIQUE</span>}</div>
                  <div className="mt-0.5 leading-relaxed" style={{ color: C.gris }}>{r.consequence}</div>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <Panel className="p-6 mt-6">
          <h3 className="crx-display text-3xl mb-4" style={{ color: "#F5F7FA" }}>CE QU'IL FAUT RETENIR <span style={{ color: C.jaune }}>SUR LE TERRAIN</span></h3>
          <div className="grid md:grid-cols-2 gap-x-8 gap-y-2.5">
            {RETENIR.map((m) => (
              <div key={m} className="flex gap-3 items-start text-sm">
                <span className="mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0" style={{ background: C.jaune, color: C.nuitProfond, fontWeight: 800 }}>✓</span>
                <span style={{ color: "#C6D2E2" }}>{m.charAt(0).toUpperCase() + m.slice(1)}</span>
              </div>
            ))}
          </div>
        </Panel>

        <div className="mt-6 mb-4 flex flex-wrap gap-3">
          <Btn onClick={() => go("game", { animator, noTimer, restartKey: Date.now() })}>↻ Recommencer la partie</Btn>
          <Btn variant="ghost" onClick={() => go("home")}>Retour à l'accueil</Btn>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   APPLICATION
   ============================================================ */
export default function App() {
  const [screen, setScreen] = useState("home");
  const [ctx, setCtx] = useState({});
  const go = (s, params = {}) => { setCtx((c) => ({ ...c, ...params })); setScreen(s); window.scrollTo(0, 0); };

  return (
    <div style={{ fontFamily: "'Barlow', system-ui, sans-serif" }}>
      <style>{`
        .crx-display { font-family: 'Barlow Condensed', 'Arial Narrow', sans-serif; font-weight: 800; letter-spacing: 0.02em; }
        @keyframes crx-beacon { 0%,100% { opacity: 1; } 50% { opacity: 0.25; } }
        .crx-beacon { animation: crx-beacon 1.1s ease-in-out infinite; }
        @keyframes crx-hint { 0%,100% { opacity: 1; stroke-width: 5; } 50% { opacity: 0.25; stroke-width: 9; } }
        .crx-hint { animation: crx-hint 0.7s ease-in-out infinite; }
        @keyframes crx-smoke { 0% { transform: translateY(0); opacity: 0.8; } 100% { transform: translateY(-10px); opacity: 0.1; } }
        .crx-smoke { animation: crx-smoke 1.6s ease-out infinite; }
        @keyframes crx-miss { 0% { opacity: 1; transform-origin: center; } 100% { opacity: 0; } }
        .crx-miss { animation: crx-miss 1.1s ease-out forwards; }
        @keyframes crx-pop { 0% { stroke-width: 14; opacity: 0.3; } 100% { stroke-width: 5; opacity: 1; } }
        .crx-pop { animation: crx-pop 0.5s ease-out; }
        @keyframes crx-pop-in { 0% { transform: scale(0.92) translateY(10px); opacity: 0; } 100% { transform: scale(1) translateY(0); opacity: 1; } }
        .crx-pop-in { animation: crx-pop-in 0.22s ease-out; }
        @keyframes crx-toast { 0% { transform: translate(-50%, -12px); opacity: 0; } 12% { transform: translate(-50%, 0); opacity: 1; } 85% { opacity: 1; } 100% { opacity: 0; } }
        .crx-toast { animation: crx-toast 1.5s ease forwards; }
        @media (prefers-reduced-motion: reduce) {
          .crx-beacon, .crx-hint, .crx-smoke { animation: none; }
        }
        button:focus-visible { outline: 3px solid ${C.jaune}; outline-offset: 2px; }
      `}</style>

      {screen === "home" && <HomeScreen go={go} />}
      {screen === "rules" && <RulesScreen go={go} />}
      {screen === "library" && <LibraryScreen go={go} />}
      {screen === "briefing" && <BriefingScreen go={go} animator={!!ctx.animator} />}
      {screen === "game" && <GameScreen key={ctx.restartKey || "g"} go={go} animator={!!ctx.animator} noTimer={!!ctx.noTimer} />}
      {screen === "result" && <ResultScreen go={go} result={ctx.result} animator={!!ctx.animator} noTimer={!!ctx.noTimer} />}
      {screen === "debrief" && <DebriefScreen go={go} result={ctx.result} animator={!!ctx.animator} noTimer={!!ctx.noTimer} />}
    </div>
  );
}
