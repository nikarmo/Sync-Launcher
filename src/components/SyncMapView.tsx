import React from 'react';
import { useLauncher } from '../context/LauncherContext';
import { SyncGoogleMap } from './SyncGoogleMap';
import { SyncOsmMap } from './SyncOsmMap';

interface SyncMapViewProps {
  compact?: boolean;
  /** A new number brings the map back to the car. */
  recenterKey?: number;
  onMapClick?: () => void;
  onRouteError?: (msg: string | null) => void;
}

/**
 * Unified Sync 3 map host that cleanly separates OpenStreetMap (Leaflet + OSM + OSRM)
 * from Google Maps Platform (@vis.gl/react-google-maps + Routes API).
 */
export const SyncMapView: React.FC<SyncMapViewProps> = ({
  compact = false,
  recenterKey,
  onMapClick,
  onRouteError,
}) => {
  const { settings } = useLauncher();

  if (settings.mapProvider === 'osm') {
    return (
      <SyncOsmMap
        compact={compact}
        recenterKey={recenterKey}
        onMapClick={onMapClick}
        onRouteError={onRouteError}
      />
    );
  }

  return (
    <SyncGoogleMap compact={compact} onMapClick={onMapClick} onRouteError={onRouteError} />
  );
};
