import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLauncher, useNav } from './LauncherContext';
import { ShownRoute, useOsmRoute } from '../hooks/useOsmRoute';
import { spokenPrompt } from '../i18n/turnTexts';
import { GOOGLE_MAPS_API_KEY } from '../lib/mapsKey';
import { measureRouteProgress, OFF_ROUTE_METERS } from '../lib/routeProgress';
import { nextVoicePrompt, SILENT_SO_FAR, Turn, upcomingTurn } from '../lib/routeTurns';
import { speak, stopSpeaking } from '../utils/androidBridge';
import { isGmpQuotaExceeded } from '../utils/navHandoff';

interface NextTurn {
  turn: Turn;
  distanceM: number;
  arrived: boolean;
}

interface RouteGuideValue {
  shown: ShownRoute | null;
  nextTurn: NextTurn | null;
  /** False with Google's map, which brings its own route without directions */
  available: boolean;
  /** The head unit cannot speak the chosen language */
  voiceMissing: boolean;
  forgetVoiceMissing: () => void;
  /** Waze or another navigation open in a window next to the map does the talking */
  setOtherNavigationOpen: (open: boolean) => void;
}

const RouteGuideContext = createContext<RouteGuideValue | null>(null);

/** Follows the route on every screen, so directions are spoken also with the music in front. */
export const RouteGuideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, lang, t, setRouteSummary, activeCall, incomingCall } = useLauncher();
  const { nav } = useNav();
  const available =
    settings.mapProvider === 'osm' || !GOOGLE_MAPS_API_KEY || isGmpQuotaExceeded();
  const { gpsCoords, mapCenter } = nav;
  const position = gpsCoords ? { lat: gpsCoords.lat, lng: gpsCoords.lon } : mapCenter;
  const shown = useOsmRoute(position, available ? nav.activeMapDestination : null, setRouteSummary);

  const [voiceMissing, setVoiceMissing] = useState(false);
  const [otherNavigationOpen, setOtherNavigationOpen] = useState(false);
  useEffect(() => {
    const onVoice = (e: Event) => {
      const status = (e as CustomEvent<{ status?: string }>).detail?.status;
      setVoiceMissing(status === 'no-language' || status === 'no-engine');
    };
    window.addEventListener('sync3-android-voice', onVoice);
    return () => window.removeEventListener('sync3-android-voice', onVoice);
  }, []);

  const [nextTurn, setNextTurn] = useState<NextTurn | null>(null);
  const lastRef = useRef({
    route: null as ShownRoute['route'] | null,
    remainingM: undefined as number | undefined,
    voice: SILENT_SO_FAR,
    destKey: null as string | null,
    arrived: false,
  });

  const quiet =
    !settings.voiceGuidance || otherNavigationOpen || Boolean(activeCall || incomingCall);
  useEffect(() => {
    if (quiet) stopSpeaking();
  }, [quiet]);

  const lat = gpsCoords?.lat;
  const lng = gpsCoords?.lon;
  const latestRef = useRef({ quiet, lang, units: settings.units, speedMph: nav.speedMph, t });
  latestRef.current = { quiet, lang, units: settings.units, speedMph: nav.speedMph, t };
  useEffect(() => {
    const last = lastRef.current;
    if (!shown) {
      if (last.destKey !== null) stopSpeaking();
      lastRef.current = { ...last, route: null, destKey: null, arrived: false };
      setNextTurn(null);
      return;
    }
    if (lat === undefined || lng === undefined || !shown.route.turns.length) {
      setNextTurn(null);
      return;
    }
    const { route, destKey } = shown;
    const now = latestRef.current;
    // Over another app the driver hears that app, as with the speed warning
    const say = (text: string) => {
      if (!now.quiet && !document.hidden) speak(text, now.lang);
    };

    const words: string[] = [];
    if (last.destKey !== destKey) {
      last.destKey = destKey;
      last.arrived = false;
      words.push(`${now.t.nav.routeReady}.`);
    }
    if (last.route !== route) {
      last.route = route;
      last.remainingM = route.distanceMeters;
      last.voice = SILENT_SO_FAR;
    }

    const progress = measureRouteProgress(route, { lat, lng }, last.remainingM);
    if (progress.offRouteMeters > OFF_ROUTE_METERS) {
      if (words.length) say(words[0]);
      setNextTurn(null);
      return;
    }
    const remainingM = progress.distanceMeters;
    last.remainingM = remainingM;

    if (!last.arrived) {
      const { state, prompt } = nextVoicePrompt(
        last.voice,
        route.turns,
        remainingM,
        now.speedMph / 2.23694
      );
      last.voice = state;
      if (prompt) {
        // Driving on past the destination must not start a stream of directions back to it
        last.arrived = prompt.turn.kind === 'arrive' && prompt.distanceM === null;
        words.push(spokenPrompt(prompt, now.lang, now.units));
      }
    }
    if (words.length) say(words.join(' '));
    const index = upcomingTurn(route.turns, remainingM);
    const turn = last.arrived ? route.turns[route.turns.length - 1] : route.turns[index];
    setNextTurn(
      turn
        ? {
            turn,
            distanceM: last.arrived ? 0 : Math.max(0, remainingM - turn.atM),
            arrived: last.arrived,
          }
        : null
    );
  }, [shown, lat, lng]);

  const value = useMemo(
    () => ({
      shown,
      nextTurn,
      available,
      voiceMissing,
      forgetVoiceMissing: () => setVoiceMissing(false),
      setOtherNavigationOpen,
    }),
    [shown, nextTurn, available, voiceMissing]
  );
  return <RouteGuideContext.Provider value={value}>{children}</RouteGuideContext.Provider>;
};

export function useRouteGuide(): RouteGuideValue {
  const ctx = useContext(RouteGuideContext);
  if (!ctx) throw new Error('useRouteGuide must be used within RouteGuideProvider');
  return ctx;
}
