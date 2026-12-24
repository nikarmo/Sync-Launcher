import React, { useEffect, useRef } from 'react';
import { useLauncher, useNav } from '../context/LauncherContext';

interface SyncMapCanvasProps {
  compact?: boolean;
  onMapClick?: () => void;
}

export const SyncMapCanvas: React.FC<SyncMapCanvasProps> = ({ compact = false, onMapClick }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { pois, isDark } = useLauncher();
  const { nav } = useNav();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(100, rect.width);
    const h = Math.max(100, rect.height);

    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Sync 3 Day vs Night map palette
    const palette = isDark
      ? {
          land: '#09090b',
          park: '#0d1912',
          water: '#0c1622',
          block: '#131316',
          localRoad: '#232329',
          arterialCasing: '#050506',
          arterial: '#35353e',
          highwayCasing: '#382610',
          highway: '#a6742e',
          routeCasing: '#ffffff',
          route: '#2691f7',
          label: '#e4e4e7',
          labelHalo: '#09090b',
          poiFill: '#18181b',
          poiStroke: '#4ea5f7',
        }
      : {
          land: '#f1efe9',
          park: '#d6e8d2',
          water: '#b5d7f5',
          block: '#e7e4dc',
          localRoad: '#ffffff',
          arterialCasing: '#c2cfde',
          arterial: '#ffffff',
          highwayCasing: '#d99a3b',
          highway: '#f7c96e',
          routeCasing: '#ffffff',
          route: '#105dab',
          label: '#1d324c',
          labelHalo: '#f1efe9',
          poiFill: '#105dab',
          poiStroke: '#ffffff',
        };

    // Base fill
    ctx.fillStyle = palette.land;
    ctx.fillRect(0, 0, w, h);

    // Center camera on vehicle
    const zoom = compact ? nav.zoom * 0.88 : nav.zoom;
    ctx.save();
    ctx.translate(w / 2, nav.viewMode === '3d' ? h * 0.62 : h * 0.54);

    if (nav.viewMode === '3d') {
      // Subtle automotive perspective foreshortening
      ctx.scale(1.08, 0.72);
    }
    ctx.scale(zoom, zoom);

    // Heading-up rotation
    const rotationRad =
      nav.viewMode === '2d-north' ? 0 : (-nav.headingDeg * Math.PI) / 180;
    ctx.rotate(rotationRad);
    ctx.translate(-nav.carX, -nav.carY);

    // Water body (Riverfront along bottom/east edge)
    ctx.fillStyle = palette.water;
    ctx.beginPath();
    ctx.moveTo(-200, 860);
    ctx.quadraticCurveTo(350, 820, 620, 870);
    ctx.quadraticCurveTo(920, 910, 1200, 800);
    ctx.lineTo(1200, 1250);
    ctx.lineTo(-200, 1250);
    ctx.closePath();
    ctx.fill();

    // Parks / greenbelts
    const parks = [
      { x: 60, y: 120, rw: 150, rh: 110 },
      { x: 560, y: 310, rw: 175, rh: 155 },
      { x: 280, y: 560, rw: 190, rh: 120 },
      { x: 830, y: 110, rw: 160, rh: 120 },
    ];
    ctx.fillStyle = palette.park;
    for (const p of parks) {
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.rw, p.rh, 18);
      ctx.fill();
    }

    // Subtle urban building footprints
    ctx.fillStyle = palette.block;
    const blocks = [
      [275, 295, 70, 55],
      [365, 295, 95, 55],
      [275, 375, 80, 95],
      [375, 375, 85, 85],
      [560, 555, 85, 110],
      [665, 555, 80, 110],
      [560, 140, 170, 85],
      [285, 140, 180, 85],
    ];
    for (const [bx, by, bw, bh] of blocks) {
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 6);
      ctx.fill();
    }

    // Minor grid streets
    ctx.strokeStyle = palette.localRoad;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = 100; x <= 940; x += 140) {
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 840);
    }
    for (let y = 120; y <= 820; y += 130) {
      ctx.moveTo(40, y);
      ctx.lineTo(980, y);
    }
    ctx.stroke();

    // Major arterials (Woodward, Michigan, Jefferson, Washington, Fort)
    const arterials: Array<[number, number, number, number]> = [
      [240, 20, 240, 860],
      [520, 20, 520, 860],
      [780, 20, 780, 860],
      [20, 260, 1020, 260],
      [20, 520, 1020, 520],
      [20, 720, 1020, 720],
    ];
    // Casing
    ctx.strokeStyle = palette.arterialCasing;
    ctx.lineWidth = 17;
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of arterials) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    // Fill
    ctx.strokeStyle = palette.arterial;
    ctx.lineWidth = 13;
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of arterials) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();

    // Diagonal Express Highway (I-94)
    ctx.strokeStyle = palette.highwayCasing;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(-40, 145);
    ctx.quadraticCurveTo(460, 80, 1060, 185);
    ctx.stroke();

    ctx.strokeStyle = palette.highway;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(-40, 145);
    ctx.quadraticCurveTo(460, 80, 1060, 185);
    ctx.stroke();

    // Active Navigation Route Polyline
    if (nav.activeDestination) {
      const dest = nav.activeDestination;
      // Orthogonal route from car -> corner -> destination
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.strokeStyle = palette.routeCasing;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(nav.carX, nav.carY);
      ctx.lineTo(dest.x, nav.carY);
      ctx.lineTo(dest.x, dest.y);
      ctx.stroke();

      ctx.strokeStyle = palette.route;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(nav.carX, nav.carY);
      ctx.lineTo(dest.x, nav.carY);
      ctx.lineTo(dest.x, dest.y);
      ctx.stroke();
    }

    // POI Markers
    for (const poi of pois) {
      const isActiveDest = nav.activeDestination?.id === poi.id;
      ctx.save();
      ctx.translate(poi.x, poi.y);
      ctx.rotate(-rotationRad); // Keep marker upright

      ctx.beginPath();
      ctx.arc(0, 0, isActiveDest ? 13 : 8, 0, Math.PI * 2);
      ctx.fillStyle = isActiveDest ? '#d94826' : palette.poiFill;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = palette.poiStroke;
      ctx.stroke();

      if (!compact || isActiveDest) {
        ctx.font = `600 12px "DM Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = palette.labelHalo;
        ctx.strokeText(poi.name, 0, -16);
        ctx.fillStyle = palette.label;
        ctx.fillText(poi.name, 0, -16);
      }
      ctx.restore();
    }

    // Street Name Labels (upright relative to screen)
    const labels = [
      { text: 'Woodward Ave', x: 520, y: 390 },
      { text: 'Michigan Ave', x: 380, y: 260 },
      { text: 'Jefferson Ave', x: 650, y: 720 },
      { text: 'Washington Blvd', x: 240, y: 410 },
      { text: 'I-94 Express', x: 480, y: 112 },
      { text: 'Fort St', x: 650, y: 520 },
    ];

    ctx.font = `600 11px "DM Sans", sans-serif`;
    ctx.textAlign = 'center';
    for (const lbl of labels) {
      ctx.save();
      ctx.translate(lbl.x, lbl.y);
      ctx.rotate(-rotationRad);
      ctx.lineWidth = 4;
      ctx.strokeStyle = palette.labelHalo;
      ctx.strokeText(lbl.text, 0, 4);
      ctx.fillStyle = palette.label;
      ctx.fillText(lbl.text, 0, 4);
      ctx.restore();
    }

    // Vehicle GPS Chevron (Iconic Ford Sync 3 Blue-White Arrow)
    ctx.save();
    ctx.translate(nav.carX, nav.carY);
    ctx.rotate((nav.headingDeg * Math.PI) / 180);

    // Subtle soft halo ring
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? 'rgba(28, 126, 214, 0.28)' : 'rgba(16, 93, 171, 0.18)';
    ctx.fill();

    // White disc
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#105dab';
    ctx.stroke();

    // Directional Cobalt Chevron
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7.5, 7);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(-7.5, 7);
    ctx.closePath();
    ctx.fillStyle = '#105dab';
    ctx.fill();

    ctx.restore();
    ctx.restore();
    ctx.restore();
  }, [nav, pois, isDark, compact]);

  return (
    <canvas
      ref={canvasRef}
      onClick={onMapClick}
      className="w-full h-full block cursor-pointer"
      aria-label="Interactive automotive navigation map"
    />
  );
};
