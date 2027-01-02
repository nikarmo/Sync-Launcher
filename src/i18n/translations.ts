import { AndroidAppItem, AppLanguage, AppTiles, BarHeight, SignAtNight, ThemeMode } from '../types/launcher';
import type { ShareReceiverState } from '../utils/androidBridge';

export interface TranslationBundle {
  // Bottom Dock
  dock: {
    home: string;
    audio: string;
    climate: string;
    phone: string;
    nav: string;
    projection: string;
    carplay: string;
    apps: string;
    settings: string;
    diagnostics: string;
  };
  // Top Status Bar & Common
  common: {
    off: string;
    on: string;
    enabled: string;
    disabled: string;
    done: string;
    back: string;
    cancel: string;
    close: string;
    refresh: string;
    sync: string;
    retry: string;
    loading: string;
    allowAccess: string;
    enable: string;
    extTemp: string;
    feelsTemp: string;
    tapClockCalm: string;
    wifiDisconnected: string;
    signal: string;
    signalOfRadio: string;
    signalOfPhone: string;
    signalUnknown: string;
    battery: string;
    connected: string;
    paired: string;
    connect: string;
    disconnect: string;
    currentGps: string;
    frostWarning: string;
    iceWarning: string;
    sunrise: string;
    sunset: string;
    reset: string;
  };
  // Overlays
  overlays: {
    muted: string;
    audio: string;
    mute: string;
    unmute: string;
    tapToWake: string;
  };
  // Home Screen & Weather Tile
  home: {
    appsInWindow: string;
    favoriteApps: string;
    inWindow: string;
    moreApps: string;
    windowNotSupported: string;
    windowNotSupportedHint: string;
    developerOptions: string;
    navi: string;
    weather: string;
    openMap: string;
    maps: string;
    sources: string;
    keypad: string;
    noPhoneConnected: string;
    activeCall: string;
    endCall: string;
    openPhoneSync: string;
    androidApps: string;
    allApps: string;
    fmRadio: string;
    amRadio: string;
    btAudio: string;
    usbMedia: string;
    liveSuffix: string;
    weatherOffline: string;
    weatherSaved: string;
    allowContacts: string;
    openMeteoLive: string;
    feelsLike: string;
    rh: string;
    fiveDayCity: string;
    rainNow: string;
    wind: string;
    visibility: string;
    rainAndTemp: string;
    hourly: string;
    upcoming2h: string;
    rainWord: string;
    homePlace: string;
    workPlace: string;
    trip: string;
    collapseContacts: string;
    expandContacts: string;
  };
  // Audio Screen
  audio: {
    sound: string;
    soundSettings: string;
    treble: string;
    midrange: string;
    bass: string;
    occupancyMode: string;
    allSeats: string;
    driverFocus: string;
    balanceFade: string;
    front: string;
    rear: string;
    left: string;
    right: string;
    center: string;
    directTune: string;
    savePreset: string;
    tapPresetToSave: string;
    tapToOverwrite: string;
    seek: string;
    tuneMinus: string;
    tunePlus: string;
    enableNotifBanner: string;
    playlistQueue: string;
    openAppQueue: string;
    openSource: string;
    nowPlayingSource: string;
    waitingForAnyApp: string;
    queueUnavailable: string;
    recentTracks: string;
    /** {app} is the name of the source */
    waitingForApp: string;
    chooseMusic: string;
    showWhatPlays: string;
    enterFrequency: string;
    fmStereo: string;
    amClear: string;
    audioSuffix: string;
    netRadioSource: string;
    netRadioTitle: string;
    netRadioStationsBtn: string;
    netRadioBackToTuner: string;
    netRadioLive: string;
    netRadioConnecting: string;
    netRadioPaused: string;
    showStationLogo: string;
    showSongCover: string;
    searchingCover: string;
    noCover: string;
    netRadioError: string;
    netRadioRetry: string;
    netRadioSearchPlaceholder: string;
    netRadioCatAll: string;
    netRadioCatPop: string;
    netRadioCatRock: string;
    netRadioCatTalk: string;
    netRadioCatChill: string;
    netRadioPrevStation: string;
    netRadioNextStation: string;
    netRadioNoResults: string;
    netRadioNowPlaying: string;
    netRadioUpNext: string;
    netRadioStreamBtn: string;
    netRadioStreamModalTitle: string;
    netRadioStreamAuto: string;
    netRadioStreamAutoDesc: string;
    netRadioTabCatalog: string;
    netRadioTabOnline: string;
    netRadioTabCustom: string;
    netRadioOnlinePlaceholder: string;
    netRadioOnlineSearchBtn: string;
    netRadioOnlineSearching: string;
    netRadioOnlineEmpty: string;
    netRadioOnlineHint: string;
    netRadioAddToList: string;
    netRadioAdded: string;
    netRadioRemoveCustom: string;
    netRadioCustomName: string;
    netRadioCustomUrl: string;
    netRadioCustomLogo: string;
    netRadioCustomGenre: string;
    netRadioCustomSave: string;
    netRadioCustomUrlError: string;
    netRadioCustomBadge: string;
    dspShortBtn: string;
    dspOpenTitle: string;
    dspOpenBtn: string;
    dspOpenDesc: string;
    dspDetectedPkg: string;
    dspFallbackNotice: string;
  };
  // Climate Screen
  headlights: {
    on: string;
  };
  carWarnings: {
    hood: string;
    door: string;
    trunk: string;
    charging: string;
    battery: string;
    headlights: string;
  };
  doors: {
    open: string;
    frontLeft: string;
    frontRight: string;
    rearLeft: string;
    rearRight: string;
    trunk: string;
    hood: string;
  };
  climate: {
    driverZone: string;
    passengerZone: string;
    heat: string;
    cool: string;
    power: string;
    windshield: string;
    panelVents: string;
    floorVents: string;
    recirculate: string;
    maxDefrost: string;
    heatedWheel: string;
    fan: string;
    viewOnly: string;
    noCarData: string;
  };
  // Phone Screen
  phone: {
    keypad: string;
    recents: string;
    contacts: string;
    favorites: string;
    devices: string;
    onHold: string;
    mute: string;
    muted: string;
    hold: string;
    resume: string;
    privacy: string;
    autoSpeakerTitle: string;
    autoSpeakerShort: string;
    autoSpeakerDesc: string;
    switchToPhoneNow: string;
    switchedToPhone: string;
    handset: string;
    openPhoneApp: string;
    endCall: string;
    enterNumber: string;
    call: string;
    quickDialFavorites: string;
    recentCalls: string;
    btPhoneApp: string;
    allowCallLogBanner: string;
    noRecentCalls: string;
    noRecentCallsHint: string;
    openHeadUnitBtPhone: string;
    pairedBtPhones: string;
    btSettings: string;
    allowBtBanner: string;
    noPairedBt: string;
    noPairedBtHint: string;
    openBtSettings: string;
    connectedPhoneMedia: string;
    pairedStandby: string;
    favoriteContacts: string;
    phonebook: string;
    filterContacts: string;
    allowContactsBanner: string;
    noFavoritesYet: string;
    noMatchingContacts: string;
    noContactsFound: string;
    noFavoritesHint: string;
    noContactsHint: string;
    incomingCall: string;
    unknownNumber: string;
    answer: string;
    reject: string;
    hideCall: string;
  };
  // Links sent from a phone
  share: {
    title: string;
    addPhone: string;
    waitsForPhone: string;
    code: string;
    codeOn: string;
    codeOff: string;
    qrTitle: string;
    qrDesc: string;
    qrShow: string;
    qrHint: string;
    qrNoNetwork: string;
    forgetPhones: string;
    pairTitle: string;
    pairHint: string;
    pairAccept: string;
    pairReject: string;
    from: string;
    open: string;
    dismiss: string;
    waitForStop: string;
    noApp: string;
    states: Record<ShareReceiverState['state'], string>;
  };
  // Launcher updates & error log
  system: {
    defaultTitle: string;
    defaultOn: string;
    defaultOff: string;
    defaultSet: string;
    defaultChange: string;
    updateTitle: string;
    installedVersion: string;
    upToDate: string;
    checkFailed: string;
    checking: string;
    checkNow: string;
    available: string;
    install: string;
    later: string;
    downloading: string;
    installing: string;
    needsPermission: string;
    notNewer: string;
    updateFailed: string;
    browserOnly: string;
    errorLogTitle: string;
    errorLogEmpty: string;
    copy: string;
    share: string;
    clear: string;
    refresh: string;
  };
  // Navigation Screen
  nav: {
    showAppWindow: string;
    showBothWindows: string;
    swapSides: string;
    closeAppWindow: string;
    wideWindow: string;
    halfWindow: string;
    fullScreen: string;
    openingApp: string;
    fullMap: string;
    searchPlaceholder: string;
    searchingPlaces: string;
    noCoordinatesErr: string;
    placeDetailErr: string;
    searchUnavailable: string;
    typeDestinationHint: string;
    recentPlaces: string;
    foldRoute: string;
    unfoldRoute: string;
    activeRouteFallback: string;
    calculatingRoute: string;
    voiceOn: string;
    voiceOff: string;
    voiceReady: string;
    routeReady: string;
    arrived: string;
    noVoice: string;
    noVoiceAction: string;
    end: string;
    demoTitle: string;
    demoStages: Record<'approach' | 'tunnel' | 'silent' | 'exit', string>;
    openInWaze: string;
    searchDestination: string;
    eta: string;
    view2dNorth: string;
    view2dHead: string;
    homePlace: string;
    workPlace: string;
    setHome: string;
    setWork: string;
    saveAsHome: string;
    saveAsWork: string;
    savedAsHome: string;
    savedAsWork: string;
    useCurrentGps: string;
    tripDistance: string;
    tripTime: string;
    tripAvg: string;
    resetTrip: string;
    liveGps: string;
    speedLimit: string;
  };
  // Apps Screen
  apps: {
    categories: Record<'All' | AndroidAppItem['category'], string>;
    editApps: string;
    sortByName: string;
    dragToSort: string;
    openAs: Record<'full' | 'wide' | 'half', string>;
    addApp: string;
    noAppsInCategory: string;
    weatherTool: string;
    fuelTool: string;
    qrTool: string;
    addFromList: string;
    pinned: string;
    addInstalledTitle: string;
    addAppsTitle: string;
    pickerSubtitle: string;
    searchApps: string;
    noMatchingApps: string;
    added: string;
    add: string;
  };
  // Settings Screen
  settings: {
    title: string;
    tiles: {
      display: string;
      appearance: string;
      clock: string;
      audio: string;
      connectivity: string;
      vehicle: string;
      diagnostics: string;
      system: string;
    };
    themeModes: Record<ThemeMode, string>;
    skins: {
      sync34: { label: string; desc: string };
      'sync34-my20': { label: string; desc: string };
      'sync34-my20-oled': { label: string; desc: string };
      'sync34-my20-navy-oled': { label: string; desc: string };
      'sync34-my20-black': { label: string; desc: string };
      'sync34-my20-black-navy': { label: string; desc: string };
      'sync34-my20-sync4': { label: string; desc: string };
      performance: { label: string; desc: string };
      lincoln: { label: string; desc: string };
    };
    speedCompLevels: Record<'off' | 'low' | 'medium' | 'high', string>;
    displayMode: string;
    displayModeDesc: string;
    tunnelDim: string;
    tunnelDimDesc: string;
    darkAndroid: string;
    darkAndroidDesc: string;
    darkAndroidRefused: string;
    tunnelDemo: string;
    dayMap: string;
    dayMaps: Record<'classic' | 'light', string>;
    nightMap: string;
    mapLookDesc: string;
    nightMaps: Record<'dimmed' | 'black' | 'navy', string>;
    carArrow: string;
    carArrowDesc: string;
    carArrows: Record<'flat' | 'sharp' | 'classic', string>;
    uiScaleTitle: string;
    uiScaleDesc: string;
    uiScaleAuto: string;
    uiScaleActive: string;
    barHeightTitle: string;
    barHeightDesc: string;
    barHeights: Record<BarHeight, string>;
    appTilesTitle: string;
    appTilesDesc: string;
    appTiles: Record<keyof AppTiles, string>;
    hideTopBar: string;
    hideTopBarDesc: string;
    brightText: string;
    brightTextDesc: string;
    projectionKind: string;
    projectionKindDesc: string;
    uiFont: string;
    uiFontDesc: string;
    topBarFont: string;
    topBarFontDesc: string;
    fontSync: string;
    backlightBrightness: string;
    framePreviewTitle: string;
    framePreviewDesc: string;
    frameBox: string;
    fullScreen: string;
    calmScreen: string;
    calmScreenDesc: string;
    activateCalmScreen: string;
    oemColorSkin: string;
    appIcon: string;
    appIconDesc: string;
    appIcons: Record<'sync' | 'ford', string>;
    bootLogo: string;
    language: string;
    languageDesc: string;
    clockFormat: string;
    clockFormatDesc: string;
    hour24: string;
    hour12: string;
    measurementUnits: string;
    measurementUnitsDesc: string;
    imperialLabel: string;
    metricLabel: string;
    touchTone: string;
    touchToneDesc: string;
    speedCompVolume: string;
    speedCompVolumeDesc: string;
    volumeControlUi: string;
    volumeControlUiDesc: string;
    volumeInternalKnob: string;
    volumeInternalKnobDesc: string;
    volumeSystemBar: string;
    volumeSystemBarDesc: string;
    volumeOverApps: string;
    volumeOverAppsDesc: string;
    liveNowPlaying: string;
    liveNowPlayingGranted: string;
    liveNowPlayingPrompt: string;
    enableAccess: string;
    openAudioTone: string;
    audioSourcesTitle: string;
    audioSourcesDesc: string;
    audioSourcesMinHint: string;
    audioSourcesShort: string;
    autoResumeRadioTitle: string;
    autoResumeRadioDesc: string;
    dockTabsTitle: string;
    dockTabsDesc: string;
    dockTabsLockedHint: string;
    homeHidePhoneTitle: string;
    homeHidePhoneDesc: string;
    inVehicleWifi: string;
    connectedTo: string;
    disconnected: string;
    wifiOn: string;
    wifiOff: string;
    bluetoothDevices: string;
    native1TapCalling: string;
    callPhoneGranted: string;
    callPhonePrompt: string;
    callPhoneWebDesc: string;
    allow1TapCall: string;
    headUnitSimSignal: string;
    simBars: string;
    noSimDetected: string;
    grantPhoneState: string;
    canBusTitle: string;
    canVolUp: string;
    canVolDown: string;
    canTapClock: string;
    canProtocol: string;
    diagTitle: string;
    diagTileSubtitle: string;
    systemTileSubtitle: string;
    diagDesc: string;
    diagOpenBtn: string;
    diagScanBtn: string;
    diagScanning: string;
    diagSnifferStart: string;
    diagSnifferStop: string;
    diagCopyAll: string;
    diagShareAll: string;
    diagCarAppShare: string;
    diagCarAppPreparing: string;
    diagCarAppFailed: string;
    screenshotTitle: string;
    screenshotDesc: string;
    screenshotTake: string;
    screenshotShare: string;
    screenshotClear: string;
    diagCopied: string;
    diagCustomActionPlaceholder: string;
    diagAddAction: string;
    diagLiveEventsTitle: string;
    diagSystemScanTitle: string;
    diagNoEventsYet: string;
    diagHint: string;
    diagBrowserNotice: string;
    diagPinDock: string;
    diagUnpinDock: string;
    masterReset: string;
    masterResetDesc: string;
    confirmReset: string;
    resetDefaults: string;
    vehicleSubtitle: string;
    speedCompShort: string;
    beepShort: string;
    autoTwilightPrefix: string;
    adaptiveTempLine: string;
    adaptiveTempLineDesc: string;
    savedPlacesTitle: string;
    recentPlacesDesc: string;
    recentPlacesEmpty: string;
    recentPlacesClear: string;
    recentPlacesConfirm: string;
    recentPlacesRename: string;
    recentPlacesRemove: string;
    notSet: string;
    clear: string;
    brightnessMode: string;
    brightnessModeDesc: string;
    brightnessSunDesc: string;
    brightnessControllerTitle: string;
    brightnessControllerDesc: string;
    brightnessControllerApp: string;
    brightnessControllerAppDesc: string;
    brightnessControllerSystem: string;
    brightnessControllerSystemDesc: string;
    brightnessAuto: string;
    brightnessManual: string;
    dayBrightness: string;
    nightBrightness: string;
    currentBrightness: string;
    activeNow: string;
    systemBrightnessTitle: string;
    systemBrightnessGranted: string;
    systemBrightnessPrompt: string;
    showClimateTemps: string;
    showClimateTempsDesc: string;
    showClimateTab: string;
    showClimateTabDesc: string;
    climatePopup: string;
    climatePopupDesc: string;
    doorsPopup: string;
    doorsPopupDesc: string;
    doorQuiet: string;
    doorQuietDesc: string;
    doorQuietResume: string;
    doorQuietResumeDesc: string;
    coverOnRight: string;
    coverOnRightDesc: string;
    warningSound: string;
    warningSoundDesc: string;
    headlightsLamp: string;
    headlightsLampDesc: string;
    headlightsReminder: string;
    headlightsReminderDesc: string;
    headlightsReminderSpeed: string;
    carWarnings: string;
    carWarningsDesc: string;
    carPopupsOverApps: string;
    carPopupsOverAppsDesc: string;
    speedLimitMode: string;
    speedLimitModeDesc: string;
    speedLimitOff: string;
    speedLimitWidgets: string;
    speedLimitTopBar: string;
    signAtNight: string;
    signAtNightDesc: string;
    signLooks: Record<SignAtNight, string>;
    overspeedTitle: string;
    overspeedDesc: string;
    overspeedSound: string;
    callOverlayTitle: string;
    callOverlayDesc: string;
    iconStyleTitle: string;
    iconStyleDesc: string;
    iconStyleModern: string;
    iconStyleModernDesc: string;
    iconStyleSync34: string;
    iconStyleSync34Desc: string;
    iconStyleSync34My20: string;
    iconStyleSync34My20Desc: string;
    iconStyleCar: string;
    iconStyleCarDesc: string;
    dockSlideTitle: string;
    dockSlideDesc: string;
    dockSlideSpeedTitle: string;
    dockSlideSpeedDesc: string;
    dockSlideSpeedFast: string;
    dockSlideSpeedDefault: string;
    dockSlideSpeedSlower: string;
    dockSlideSpeedSlow: string;
    mapProviderTitle: string;
    mapProviderDesc: string;
    mapProviderOsm: string;
    mapProviderOsmDesc: string;
    mapProviderGoogle: string;
    mapProviderGoogleDesc: string;
    switchToOsm: string;
    autoStartTitle: string;
    autoStartDesc: string;
    autoStartAppsLabel: string;
    autoStartSelectedCount: string;
    autoStartEmptyHint: string;
    autoStartReturnTitle: string;
    autoStartReturnDesc: string;
    autoStartDelayLabel: string;
    autoStartResumeMediaTitle: string;
    autoStartResumeMediaDesc: string;
    autoStartTestBtn: string;
    autoStartTestSent: string;
    autoStartSearchPlaceholder: string;
    autoStartMoreApps: string;
    autoStartHideMoreApps: string;
  };
  // App Modals
  modals: {
    titles: Record<string, string>;
    obd: {
      engineSpeed: string;
      turboBoost: string;
      coolantTemp: string;
      batteryVoltage: string;
      oilPressure: string;
      instantEconomy: string;
      throttleSim: string;
    };
    eqPresets: Record<string, string>;
    weather: {
      searchCityPlaceholder: string;
      searchingCities: string;
      useGps: string;
      humidity: string;
      refreshError: string;
      rainAndTemp8h: string;
      rainLegend: string;
      tempLegend: string;
    };
    dashcam: {
      stopRecording: string;
      startRecording: string;
      lockClip: string;
      quality: string;
      sdStorage: string;
    };
    zlink: {
      title: string;
      pairedDesc: string;
      unpairedDesc: string;
      androidAuto: string;
      carPlay: string;
      launchNav: string;
      mediaControls: string;
    };
    calc: {
      distance: string;
      mpg: string;
      fuelPrice: string;
      estFuel: string;
      estCost: string;
    };
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  pl: {
    dock: {
      home: 'Ekran główny',
      audio: 'Audio',
      climate: 'Klimatyzacja',
      phone: 'Telefon',
      nav: 'Nawigacja',
      projection: 'Android Auto',
      carplay: 'CarPlay',
      apps: 'Aplikacje',
      settings: 'Ustawienia',
      diagnostics: 'Diagnostyka',
    },
    common: {
      off: 'WYŁ.',
      on: 'WŁ.',
      enabled: 'Włączone',
      disabled: 'Wyłączone',
      done: 'Gotowe',
      back: 'Wstecz',
      cancel: 'Anuluj',
      close: 'Zamknij',
      refresh: 'Odśwież',
      sync: 'Synchronizuj',
      retry: 'Ponów',
      loading: 'Ładowanie',
      allowAccess: 'Zezwól',
      enable: 'Włącz',
      extTemp: 'Zewn.',
      feelsTemp: 'Odczuw.',
      tapClockCalm: 'Dotknij zegara, aby włączyć Ekran Spokojny',
      wifiDisconnected: 'Wi-Fi rozłączone',
      signal: 'Sygnał',
      signalOfRadio: 'Zasięg karty SIM w radiu',
      signalOfPhone: 'Zasięg telefonu',
      signalUnknown: 'telefon go nie podał',
      battery: 'Bateria',
      connected: 'Połączono',
      paired: 'Sparowano',
      connect: 'Połącz',
      disconnect: 'Rozłącz',
      currentGps: 'Aktualny GPS',
      frostWarning: 'Uwaga: możliwe oblodzenie (≤ 3°C)',
      iceWarning: 'Uwaga: mróz / gołoledź (≤ 0°C)',
      sunrise: 'Wschód',
      sunset: 'Zachód',
      reset: 'Reset',
    },
    overlays: {
      muted: 'Wyciszone',
      audio: 'Audio',
      mute: 'Wycisz',
      unmute: 'Odcisz',
      tapToWake: 'Dotknij dowolnego miejsca, aby wybudzić ekran',
    },
    home: {
      appsInWindow: 'Otwieraj aplikacje w okienku',
      favoriteApps: 'Ulubione aplikacje',
      inWindow: 'W okienku',
      moreApps: 'Więcej',
      windowNotSupported: 'Radio otworzyło aplikację na pełnym ekranie',
      windowNotSupportedHint:
        'Nie każda aplikacja pozwala na okienko. Pomaga wymuszanie zmiany rozmiaru aplikacji w opcjach programisty i ponowne uruchomienie radia.',
      developerOptions: 'Opcje programisty',
      navi: 'Nawi',
      weather: 'Pogoda',
      openMap: 'Otwórz mapę',
      maps: 'Mapy',
      sources: 'Źródła',
      keypad: 'Klawiatura',
      noPhoneConnected: 'Brak telefonu',
      activeCall: 'Aktywne połączenie',
      endCall: 'Zakończ',
      openPhoneSync: 'Otwórz Telefon i synchronizuj kontakty',
      androidApps: 'Aplikacje Android',
      allApps: 'Wszystkie aplikacje',
      fmRadio: 'Radio FM',
      amRadio: 'Radio AM',
      btAudio: 'Audio Bluetooth',
      usbMedia: 'Media USB',
      liveSuffix: 'Na żywo',
      weatherOffline: 'Pogoda offline',
      weatherSaved: 'Zapisana pogoda z',
      allowContacts: 'Zezwól na dostęp do kontaktów',
      openMeteoLive: 'Open-Meteo na żywo',
      feelsLike: 'Odczuwalna',
      rh: 'Wilgotność',
      fiveDayCity: '5 dni / Miasto',
      rainNow: 'Opady teraz',
      wind: 'Wiatr',
      visibility: 'Widoczność',
      rainAndTemp: 'Opady i Temp.',
      hourly: 'Godzinowa',
      upcoming2h: 'Prognoza co 2 godziny',
      rainWord: 'opadów',
      homePlace: 'Dom',
      workPlace: 'Praca',
      trip: 'Trasa',
      collapseContacts: 'Zwiń kontakty',
      expandContacts: 'Rozwiń kontakty',
    },
    audio: {
      sound: 'Dźwięk',
      soundSettings: 'Ustawienia dźwięku',
      treble: 'Wysokie',
      midrange: 'Średnie',
      bass: 'Bas',
      occupancyMode: 'Tryb kabiny',
      allSeats: 'Wszystkie fotele',
      driverFocus: 'Kierowca',
      balanceFade: 'Balans i Fader',
      front: 'Przód',
      rear: 'Tył',
      left: 'Lewa',
      right: 'Prawa',
      center: 'Środek',
      directTune: 'Wpisz częstotl.',
      savePreset: 'Zapisz',
      tapPresetToSave: 'Dotknij przycisku P1–P6',
      tapToOverwrite: 'Dotknij, aby nadpisać',
      seek: 'Szukaj',
      tuneMinus: 'Strój −',
      tunePlus: 'Strój +',
      enableNotifBanner: 'Włącz dostęp do powiadomień, aby wyświetlać Spotify / YouTube Music na żywo.',
      playlistQueue: 'Kolejka odtwarzania',
      openAppQueue: 'Otwórz w aplikacji',
      openSource: 'Otwórz',
      nowPlayingSource: 'Teraz gra',
      waitingForAnyApp: 'Włącz muzykę lub film w dowolnej aplikacji, a pojawi się tutaj.',
      queueUnavailable: 'Ta aplikacja nie udostępnia kolejki przez Android MediaSession.',
      recentTracks: 'Ostatnio grane',
      waitingForApp: 'Włącz coś w {app}, aby zobaczyć odtwarzacz.',
      chooseMusic: 'Wybierz muzykę',
      showWhatPlays: 'Pokazuj, co gra w Spotify',
      enterFrequency: 'Zatwierdź częstotliwość',
      fmStereo: 'FM Stereo · RDS',
      amClear: 'AM Długie / Średnie',
      audioSuffix: 'Audio',
      netRadioSource: 'Radio Net',
      netRadioTitle: 'Radio internetowe · Polska',
      netRadioStationsBtn: 'Stacje',
      netRadioBackToTuner: 'Powrót do radia',
      netRadioLive: 'Na żywo',
      netRadioConnecting: 'Łączenie…',
      netRadioPaused: 'Wstrzymano',
      showStationLogo: 'Pokaż logo stacji',
      showSongCover: 'Pokaż okładkę utworu',
      searchingCover: 'Szukam okładki…',
      noCover: 'Brak okładki',
      netRadioError: 'Brak połączenia ze stacją',
      netRadioRetry: 'Ponów',
      netRadioSearchPlaceholder: 'Szukaj stacji lub gatunku...',
      netRadioCatAll: 'Wszystkie',
      netRadioCatPop: 'Pop / Hity',
      netRadioCatRock: 'Rock',
      netRadioCatTalk: 'Info / Kultura',
      netRadioCatChill: 'Dance / Chill',
      netRadioPrevStation: 'Poprzednia',
      netRadioNextStation: 'Następna',
      netRadioNoResults: 'Brak stacji pasujących do wyszukiwania',
      netRadioNowPlaying: 'Teraz gra',
      netRadioUpNext: 'Następnie',
      netRadioStreamBtn: 'Strumień',
      netRadioStreamModalTitle: 'Wybierz jakość strumienia',
      netRadioStreamAuto: 'Automatycznie (najlepszy)',
      netRadioStreamAutoDesc: 'Zawsze wybiera najwyższą dostępną jakość',
      netRadioTabCatalog: 'Katalog PL',
      netRadioTabOnline: 'Szukaj online',
      netRadioTabCustom: 'Dodaj URL',
      netRadioOnlinePlaceholder: 'Wpisz nazwę stacji, kraj lub gatunek (np. Jazz, BBC, Rock)...',
      netRadioOnlineSearchBtn: 'Szukaj',
      netRadioOnlineSearching: 'Szukanie w Radio Browser...',
      netRadioOnlineEmpty: 'Brak stacji HTTPS dla tego zapytania',
      netRadioOnlineHint: 'Wyszukuj spośród tysięcy stacji z całego świata (Radio Browser)',
      netRadioAddToList: 'Dodaj',
      netRadioAdded: 'Dodano',
      netRadioRemoveCustom: 'Usuń własną stację',
      netRadioCustomName: 'Nazwa stacji',
      netRadioCustomUrl: 'Adres strumienia (HTTPS)',
      netRadioCustomLogo: 'Link do logo (opcjonalnie)',
      netRadioCustomGenre: 'Gatunek / opis (opcjonalnie)',
      netRadioCustomSave: 'Zapisz i uruchom stację',
      netRadioCustomUrlError: 'Podaj nazwę oraz poprawny adres strumienia (https://...)',
      netRadioCustomBadge: 'Własna',
      dspShortBtn: 'DSP / EQ',
      dspOpenTitle: 'Fabryczny DSP / Equalizer radia',
      dspOpenBtn: 'Otwórz DSP / EQ',
      dspOpenDesc: 'Szybkie uruchomienie wbudowanego procesora dźwięku i korektora radia (subwoofer, opóźnienia, EQ).',
      dspDetectedPkg: 'Wykryty pakiet',
      dspFallbackNotice: 'Brak natywnej aplikacji DSP (podgląd) — otwarto korektor barwy.',
    },
    headlights: {
      on: 'Światła włączone',
    },
    carWarnings: {
      hood: 'Otwarta maska',
      door: 'Niedomknięte drzwi',
      trunk: 'Otwarty bagażnik',
      charging: 'Akumulator się nie ładuje',
      battery: 'Słaby akumulator',
      headlights: 'Włącz światła',
    },
    doors: {
      open: 'Otwarte drzwi',
      frontLeft: 'Lewe przednie',
      frontRight: 'Prawe przednie',
      rearLeft: 'Lewe tylne',
      rearRight: 'Prawe tylne',
      trunk: 'Bagażnik',
      hood: 'Maska',
    },
    climate: {
      driverZone: 'Strefa kierowcy',
      passengerZone: 'Strefa pasażera',
      heat: 'Grzanie',
      cool: 'Chłodz.',
      power: 'Zasilanie',
      windshield: 'Na szybę',
      panelVents: 'Na twarz',
      floorVents: 'Na nogi',
      recirculate: 'Obieg zamk.',
      maxDefrost: 'Max odszr.',
      heatedWheel: 'Kierownica',
      fan: 'Nawiew',
      viewOnly: 'Tylko podgląd danych z auta. Klimatyzacją steruj z panelu samochodu.',
      noCarData: 'Brak danych z auta. Klimatyzacją steruj z panelu samochodu.',
    },
    phone: {
      keypad: 'Klawiatura',
      recents: 'Ostatnie',
      contacts: 'Kontakty',
      favorites: 'Ulubione',
      devices: 'Urządzenia',
      onHold: 'Wstrzymane',
      mute: 'Wycisz',
      muted: 'Wyciszone',
      hold: 'Wstrzymaj',
      resume: 'Wznów',
      privacy: 'Prywatne',
      autoSpeakerTitle: 'Auto-głośnik w rozmowach BT',
      autoSpeakerShort: 'Auto głośnik',
      autoSpeakerDesc:
        'Po odebraniu połączenia automatycznie przełącza głos i mikrofon z radia BT na głośnik / telefon (gdy mikrofon w aucie jest słaby).',
      switchToPhoneNow: 'Przełącz BT → Telefon',
      switchedToPhone: 'Wysłano przełączenie',
      handset: 'Telefon',
      openPhoneApp: 'Otwórz aplikację telefonu',
      endCall: 'Zakończ',
      enterNumber: 'Wpisz numer',
      call: 'Zadzwoń',
      quickDialFavorites: 'Szybkie wybieranie',
      recentCalls: 'Ostatnie połączenia',
      btPhoneApp: 'Aplikacja BT Tel.',
      allowCallLogBanner: 'Zezwól na dostęp do rejestru połączeń, aby wczytać ostatnie rozmowy Bluetooth.',
      noRecentCalls: 'Brak ostatnich połączeń w rejestrze Androida',
      noRecentCallsHint: 'Upewnij się, że w ustawieniach Bluetooth telefonu włączono udostępnianie kontaktów i historii połączeń, lub otwórz wbudowaną aplikację BT Telefon.',
      openHeadUnitBtPhone: 'Otwórz aplikację BT Telefon',
      pairedBtPhones: 'Sparowane telefony Bluetooth',
      btSettings: 'Ustaw. BT',
      allowBtBanner: 'Zezwól na uprawnienie Urządzenia w pobliżu, aby wyświetlić sparowane telefony.',
      noPairedBt: 'Nie znaleziono sparowanych urządzeń Bluetooth',
      noPairedBtHint: 'Sparuj telefon w ustawieniach Bluetooth radia lub w aplikacji BT Telefon, aby synchronizować kontakty i rozmowy.',
      openBtSettings: 'Otwórz ustawienia Bluetooth',
      connectedPhoneMedia: 'Połączono · Telefon i Multimedia',
      pairedStandby: 'Sparowano · Gotowy',
      favoriteContacts: 'Ulubione kontakty',
      phonebook: 'Książka telefoniczna',
      filterContacts: 'Szukaj kontaktów...',
      allowContactsBanner: 'Zezwól na dostęp do Kontaktów, aby wyświetlić książkę telefoniczną Bluetooth.',
      noFavoritesYet: 'Brak ulubionych kontaktów',
      noMatchingContacts: 'Brak pasujących kontaktów',
      noContactsFound: 'Brak kontaktów w pamięci Androida',
      noFavoritesHint: 'Dotknij gwiazdki przy dowolnym kontakcie, aby przypiąć go do szybkiego wybierania.',
      noContactsHint: 'Włącz udostępnianie kontaktów przez Bluetooth w telefonie lub zsynchronizuj konto Google na radiu.',
      incomingCall: 'Połączenie przychodzące',
      unknownNumber: 'Numer nieznany',
      answer: 'Odbierz',
      reject: 'Odrzuć',
      hideCall: 'Ukryj',
    },
    share: {
      title: 'Odbieranie z telefonu',
      addPhone: 'Dodaj telefon',
      waitsForPhone: 'Czekam na nowy telefon (3 minuty). Wybierz na nim Udostępnij → Sync Launcher',
      code: 'Wymagaj kodu od nowych telefonów',
      codeOn: 'Nowy telefon potwierdzasz kodem na obu ekranach',
      codeOff: 'Każdy telefon z tą aplikacją może wysłać link od razu',
      qrTitle: 'Telefon bez aplikacji',
      qrDesc: 'Pasażer skanuje kod QR i wkleja link na stronie',
      qrShow: 'Pokaż kod QR',
      qrHint: 'Zeskanuj aparatem. Telefon musi być w tej samej sieci Wi-Fi co radio',
      qrNoNetwork: 'Radio nie jest w żadnej sieci Wi-Fi. Połącz je z hotspotem telefonu albo włącz hotspot w radiu',
      forgetPhones: 'Zapomnij telefony',
      pairTitle: 'Połączyć z telefonem',
      pairHint: 'Połącz tylko wtedy, gdy telefon pokazuje ten sam kod',
      pairAccept: 'Połącz',
      pairReject: 'Odrzuć',
      from: 'Z telefonu',
      open: 'Otwórz',
      dismiss: 'Zamknij',
      waitForStop: 'Otworzysz na postoju',
      noApp: 'Brak aplikacji, która to otworzy',
      states: {
        off: 'Linki z telefonu: Udostępnij → Sync Launcher',
        ready: 'Gotowe. Na telefonie wybierz Udostępnij → Sync Launcher',
        'needs-permission': 'Potrzebna zgoda na urządzenia w pobliżu. Wyłącz i włącz jeszcze raz',
        'needs-location': 'Włącz lokalizację w ustawieniach Androida',
        'no-google': 'To radio nie ma Usług Google Play, a bez nich to nie działa',
        error: 'Nie udało się włączyć. Szczegóły są w Diagnostyce',
      },
    },
    system: {
      defaultTitle: 'Domyślny launcher',
      defaultOn: 'Tak, przycisk Home otwiera Sync Launcher',
      defaultOff: 'Nie, przycisk Home otwiera inny ekran główny',
      defaultSet: 'Ustaw jako domyślny',
      defaultChange: 'Zmień',
      updateTitle: 'Aktualizacja launchera',
      installedVersion: 'Zainstalowana wersja',
      upToDate: 'Masz najnowszą wersję',
      checkFailed: 'Nie udało się sprawdzić. Brak internetu?',
      checking: 'Sprawdzam…',
      checkNow: 'Sprawdź teraz',
      available: 'Dostępna wersja',
      install: 'Pobierz i zainstaluj',
      later: 'Później',
      downloading: 'Pobieranie',
      installing: 'Potwierdź instalację w oknie Androida',
      needsPermission: 'Zezwól launcherowi na instalowanie aplikacji, wróć tutaj i naciśnij jeszcze raz',
      notNewer: 'Ta wersja jest starsza niż zainstalowana',
      updateFailed: 'Aktualizacja się nie udała. Szczegóły są w dzienniku błędów.',
      browserOnly: 'Aktualizacje działają tylko w aplikacji na radiu',
      errorLogTitle: 'Dziennik błędów',
      errorLogEmpty: 'Brak zapisanych błędów',
      copy: 'Kopiuj',
      share: 'Udostępnij',
      clear: 'Wyczyść',
      refresh: 'Odśwież',
    },
    nav: {
      showAppWindow: 'Pokaż okienko',
      showBothWindows: 'Pokaż oba okienka',
      swapSides: 'Zamień stronami',
      closeAppWindow: 'Zamknij aplikację',
      wideWindow: 'Okno na całą szerokość',
      halfWindow: 'Okno na pół ekranu',
      fullScreen: 'Cały ekran',
      openingApp: 'Otwieranie…',
      fullMap: 'Cała mapa',
      searchPlaceholder: 'Szukaj adresu, miasta lub miejsca...',
      searchingPlaces: 'Szukam w Google Places...',
      noCoordinatesErr: 'Wybrane miejsce nie posiada współrzędnych na mapie.',
      placeDetailErr: 'Nie udało się wczytać szczegółów miejsca. Spróbuj ponownie.',
      searchUnavailable: 'Wyszukiwanie jest chwilowo niedostępne.',
      typeDestinationHint: 'Wpisz cel podróży, aby wyznaczyć trasę tutaj lub przekazać ją do Waze / Google Maps.',
      recentPlaces: 'Ostatnie cele',
      foldRoute: 'Zwiń szczegóły trasy',
      unfoldRoute: 'Pokaż szczegóły trasy',
      activeRouteFallback: 'Aktywna trasa Google Maps',
      calculatingRoute: 'Wyznaczanie trasy...',
      voiceOn: 'Włącz głos nawigacji',
      voiceOff: 'Wycisz głos nawigacji',
      voiceReady: 'Głos włączony',
      routeReady: 'Trasa gotowa',
      arrived: 'Jesteś u celu',
      noVoice: 'Brak polskiego głosu',
      noVoiceAction: 'Ustaw',
      end: 'Zakończ',
      demoTitle: 'Demo · Tunel Katowicki',
      demoStages: {
        approach: 'Dojazd do tunelu',
        tunnel: 'W tunelu – ekran ciemny',
        silent: 'Brak sygnału GPS',
        exit: 'GPS wrócił – ekran jasny',
      },
      openInWaze: 'Otwórz w Waze',
      searchDestination: 'Szukaj celu podróży...',
      eta: 'Przyjazd',
      view2dNorth: 'Północ',
      view2dHead: 'Jazda',
      homePlace: 'Dom',
      workPlace: 'Praca',
      setHome: 'Ustaw Dom',
      setWork: 'Ustaw Praca',
      saveAsHome: 'Zapisz jako Dom',
      saveAsWork: 'Zapisz jako Praca',
      savedAsHome: 'Dom zapisany',
      savedAsWork: 'Praca zapisana',
      useCurrentGps: 'Zapisz bieżący GPS',
      tripDistance: 'Trasa',
      tripTime: 'Czas',
      tripAvg: 'Śr.',
      resetTrip: 'Resetuj licznik trasy',
      liveGps: 'GPS na żywo',
      speedLimit: 'Ograniczenie prędkości',
    },
    apps: {
      categories: {
        All: 'Wszystkie',
        Navigation: 'Nawigacja',
        Media: 'Media',
        Vehicle: 'Pojazd',
        System: 'System',
      },
      editApps: 'Edytuj',
      sortByName: 'Ułóż alfabetycznie',
      dragToSort: 'Przytrzymaj ikonę i przesuń ją w nowe miejsce. Na ekranie głównym kolejność jest taka sama.',
      openAs: { full: 'Otwieraj na pełnym ekranie', wide: 'Otwieraj w oknie na całą szerokość', half: 'Otwieraj na pół ekranu' },
      addApp: 'Dodaj',
      noAppsInCategory: 'Brak aplikacji w tej kategorii',
      weatherTool: 'Radar pogodowy',
      fuelTool: 'Kalkulator paliwa',
      qrTool: 'Kod QR',
      addFromList: 'Dodaj z listy aplikacji',
      pinned: 'Przypięta',
      addInstalledTitle: 'Dodaj zainstalowane aplikacje',
      addAppsTitle: 'Dodaj aplikacje do menu',
      pickerSubtitle: 'Dotknij dowolnej aplikacji poniżej, aby dodać ją lub usunąć z menu',
      searchApps: 'Szukaj aplikacji...',
      noMatchingApps: 'Nie znaleziono pasujących aplikacji',
      added: 'Dodano',
      add: 'Dodaj',
    },
    settings: {
      title: 'Ustawienia',
      tiles: {
        display: 'Wyświetlacz',
        appearance: 'Motyw Sync',
        clock: 'Język, Zegar i Jednostki',
        audio: 'Dźwięk i Dotyk',
        connectivity: 'Bluetooth i Wi-Fi',
        vehicle: 'Radio i Pojazd',
        diagnostics: 'Diagnostyka CAN/BT',
        system: 'Ustawienia systemowe',
      },
      themeModes: {
        day: 'Dzień',
        night: 'Noc',
        auto: 'Auto',
        sun: 'Płynny',
      },
      skins: {
        sync34: { label: 'Sync Klasyczny', desc: 'Domyślny styl i czarny OLED w nocy' },
        'sync34-my20': { label: 'Sync MY20 (Gradienty)', desc: 'Gradienty tła i niebieski dolny pasek' },
        'sync34-my20-oled': { label: 'Sync MY20 (OLED Noc)', desc: 'Styl MY20 w dzień, pure black OLED nocą' },
        'sync34-my20-navy-oled': { label: 'Sync MY20 (Granat + OLED)', desc: 'Ciemnogranatowy pasek w dzień + czarny OLED w nocy' },
        'sync34-my20-black': { label: 'Sync MY20 (Czarny OLED)', desc: 'Głęboka czerń OLED bez granatowych gradientów' },
        'sync34-my20-black-navy': { label: 'Sync MY20 (Czarny + Granat)', desc: 'Czarny ekran OLED + granatowy pasek i niebieskie poświaty' },
        'sync34-my20-sync4': { label: 'Sync 4 (Niebieski)', desc: 'W nocy niebieskie tło, czarny dolny pasek z nazwami nad ikonami' },
        performance: { label: 'ST Performance', desc: 'Karbon i sportowa czerwień' },
        lincoln: { label: 'Lincoln Brąz', desc: 'Ciepłe espresso i miedź' },
      },
      speedCompLevels: {
        off: 'Wył.',
        low: 'Niski',
        medium: 'Średni',
        high: 'Wysoki',
      },
      displayMode: 'Tryb wyświetlania',
      displayModeDesc: 'Auto włącza tryb nocny o zachodzie słońca, a dzienny o wschodzie. Płynny dodatkowo powoli ściemnia ekran według słońca i chmur',
      tunnelDim: 'Ściemniaj w tunelach',
      tunnelDimDesc: 'Według mapy, także pod Android Auto i innymi aplikacjami',
      darkAndroid: 'Ciemny i jasny także w innych aplikacjach',
      darkAndroidDesc: 'Android i Android Auto przełączają się razem z launcherem',
      darkAndroidRefused: 'To urządzenie nie pozwala launcherowi na zmianę trybu Androida',
      tunnelDemo: 'Demo',
      dayMap: 'Dzienna mapa',
      dayMaps: { classic: 'Kolorowa', light: 'Jasna' },
      nightMap: 'Nocna mapa',
      mapLookDesc: 'Obrót i 3D: jasna, czarna i granatowa, z internetem',
      nightMaps: { dimmed: 'Przyciemniona', black: 'Czarna', navy: 'Granatowa' },
      carArrow: 'Strzałka nawigacji',
      carArrowDesc: 'Na mapie jasnej, czarnej i granatowej',
      carArrows: { flat: 'Google', sharp: 'Garmin', classic: 'Klasyczna' },
      uiScaleTitle: 'Skala interfejsu',
      uiScaleDesc: 'Powiększa tekst, ikony i przyciski dla wygody na ekranie w aucie',
      uiScaleAuto: 'Auto',
      uiScaleActive: 'Aktywna',
      barHeightTitle: 'Wysokość pasków',
      barHeightDesc: 'Górny pasek i dolne menu. Niższe zostawiają więcej miejsca na mapę',
      barHeights: { low: 'Niskie', medium: 'Średnie', sync: 'Jak w Sync 3.4' },
      appTilesTitle: 'Ikony aplikacji',
      appTilesDesc: 'Bez ramek mieści się więcej ikon. Obok otwartego okna ramek nie ma nigdy.',
      appTiles: {
        homeFrames: 'Ramki na ekranie głównym',
        homeNames: 'Podpisy na ekranie głównym',
        menuFrames: 'Ramki w Aplikacjach',
        menuNames: 'Podpisy w Aplikacjach',
      },
      hideTopBar: 'Chowaj górny pasek przy otwartym oknie',
      hideTopBarDesc: 'Okno aplikacji jest wyższe, a przycisk Home przechodzi do dolnego menu',
      brightText: 'Jaśniejsze teksty w nocy',
      brightTextDesc: 'Jak w Android Auto; w dzień nic się nie zmienia',
      projectionKind: 'Przycisk telefonu',
      projectionKindDesc: 'Nazwa i ikona przycisku, który otwiera ZLink lub podobną aplikację',
      uiFont: 'Czcionka',
      uiFontDesc: 'Google Sans jest taka jak w Android Auto',
      topBarFont: 'Czcionka górnego paska',
      topBarFontDesc: 'Zegar, temperatury i ikony stanu',
      fontSync: 'Domyślna',
      backlightBrightness: 'Jasność podświetlenia',
      framePreviewTitle: 'Podgląd ramki 7" (1024×600)',
      framePreviewDesc: 'Pokazuj dokładną ramkę 1024×600 w przeglądarce (APK na Androidzie zawsze działa na pełnym ekranie)',
      frameBox: 'Ramka 1024×600',
      fullScreen: 'Pełny ekran',
      calmScreen: 'Ekran Spokojny',
      calmScreenDesc: 'Minimalistyczny czarny zegar do jazdy nocą',
      activateCalmScreen: 'Włącz Ekran Spokojny',
      oemColorSkin: 'Kolorystyka OEM',
      appIcon: 'Ikona aplikacji',
      appIconDesc: 'Po zmianie skrót na pulpicie może zniknąć. Dodasz go z listy aplikacji',
      appIcons: { sync: 'Sync', ford: 'Ford' },
      bootLogo: 'Logo startowe radia',
      language: 'Język interfejsu',
      languageDesc: 'Zmień język całego launchera, pogody i ustawień',
      clockFormat: 'Format zegara',
      clockFormatDesc: 'Synchronizowany automatycznie z zegarem GPS radia',
      hour24: '24-godzinny',
      hour12: '12-godzinny',
      measurementUnits: 'Jednostki miary',
      measurementUnitsDesc: 'Dotyczy prędkości, dystansu, pogody, opadów i klimatyzacji',
      imperialLabel: 'Imperialne (mph / °F)',
      metricLabel: 'Metryczne (km/h / °C)',
      touchTone: 'Dźwięk dotyku',
      touchToneDesc: 'Delikatny sygnał Sync przy naciskaniu przycisków',
      speedCompVolume: 'Głośność zależna od prędkości',
      speedCompVolumeDesc: 'Automatycznie podnosi głośność podczas szybszej jazdy',
      volumeControlUi: 'Wskaźnik regulacji głośności',
      volumeControlUiDesc: 'Wybierz wbudowane pokrętło Sync lub systemowy pasek głośności Androida',
      volumeInternalKnob: 'Wewnętrzne pokrętło Sync',
      volumeInternalKnobDesc: 'Okrągły wskaźnik głośności w launcherze (ukrywa pasek systemowy)',
      volumeSystemBar: 'Systemowy pasek głośności',
      volumeSystemBarDesc: 'Wyświetla natywny pasek głośności systemu Android',
      volumeOverApps: 'Głośność nad innymi aplikacjami',
      volumeOverAppsDesc: 'Mały pasek w rogu, także nad Waze i Yanosikiem. Wymaga zgody Androida',
      liveNowPlaying: 'Odtwarzane na żywo (Spotify / YouTube Music)',
      liveNowPlayingGranted: 'Dostęp do powiadomień aktywny — wyświetla okładki i sterowanie',
      liveNowPlayingPrompt: 'Zezwól na dostęp do powiadomień, aby wyświetlać muzykę i okładki na żywo',
      enableAccess: 'Włącz dostęp',
      openAudioTone: 'Otwórz korektor barwy i balansu',
      audioSourcesTitle: 'Źródła muzyki i radia',
      audioSourcesDesc: 'Włącz lub ukryj źródła widoczne w zakładce Audio',
      audioSourcesMinHint: 'Co najmniej jedno źródło musi pozostać aktywne',
      audioSourcesShort: 'źródeł',
      autoResumeRadioTitle: 'Wznawiaj radio po zapłonie',
      autoResumeRadioDesc: 'Radio internetowe wraca na ostatnią stację, jeśli grało przed wyłączeniem auta',
      dockTabsTitle: 'Zakładki dolnego paska',
      dockTabsDesc: 'Ukryj nieużywane zakładki (np. Klimatyzację), aby powiększyć pozostałe przyciski',
      dockTabsLockedHint: 'Ustawienia zawsze pozostają widoczne',
      homeHidePhoneTitle: 'Ekran główny: tylko Audio i Aplikacje',
      homeHidePhoneDesc: 'Ukrywa sekcję telefonu po prawej stronie i powiększa kafelek Audio (aktywne połączenia nadal się pokażą)',
      inVehicleWifi: 'Wi-Fi w pojeździe',
      connectedTo: 'Połączono z',
      disconnected: 'Rozłączono',
      wifiOn: 'Wi-Fi Wł.',
      wifiOff: 'Wi-Fi Wył.',
      bluetoothDevices: 'Urządzenia Bluetooth',
      native1TapCalling: 'Szybkie dzwonienie 1 dotknięciem',
      callPhoneGranted: 'Uprawnienie CALL_PHONE aktywne (natychmiastowe połączenie)',
      callPhonePrompt: 'Obecnie otwiera ekran potwierdzenia — przyznaj uprawnienie Telefon dla 1 dotknięcia',
      callPhoneWebDesc: 'Przekazuje wybrane numery bezpośrednio do dialera Android',
      allow1TapCall: 'Zezwól na 1-tap',
      headUnitSimSignal: 'Sygnał SIM 4G / 5G w radiu',
      simBars: 'kresek',
      noSimDetected: 'Nie wykryto aktywnej karty SIM w radiu',
      grantPhoneState: 'Przyznaj uprawnienie Stan telefonu, aby odczytywać zasięg SIM',
      canBusTitle: 'CAN-Bus i przyciski z kierownicy',
      canVolUp: 'Ctrl / Alt + Góra: Głośniej',
      canVolDown: 'Ctrl / Alt + Dół: Ciszej',
      canTapClock: 'Dotknij zegara: Ekran Spokojny',
      canProtocol: 'Protokół CAN: Ford MS-CAN Sync',
      diagTitle: 'Diagnostyka CAN-Bus i Bluetooth',
      diagTileSubtitle: 'CAN-Bus, BT i Logi',
      systemTileSubtitle: 'Android',
      diagDesc: 'Skan pakietów radia (QF/FYT/CAN/BT) i przechwytywanie zdarzeń na żywo do wklejenia',
      diagOpenBtn: 'Otwórz diagnostykę',
      diagScanBtn: 'Skanuj radio',
      diagScanning: 'Skanuję radio…',
      diagSnifferStart: 'Start nasłuchu',
      diagSnifferStop: 'Stop nasłuchu',
      diagCopyAll: 'Kopiuj całość',
      diagShareAll: 'Udostępnij całość',
      diagCarAppShare: 'Udostępnij kod aplikacji auta',
      diagCarAppPreparing: 'Przygotowuję plik…',
      diagCarAppFailed: 'Nie udało się, spróbuj ponownie',
      screenshotTitle: 'Pływający przycisk zrzutów ekranu',
      screenshotDesc: 'Zapisuje obraz launchera. Można go przesuwać, na zrzutach go nie widać',
      screenshotTake: 'Zrób zrzut ekranu',
      screenshotShare: 'Udostępnij zrzuty',
      screenshotClear: 'Usuń zrzuty',
      diagCopied: 'Skopiowano!',
      diagCustomActionPlaceholder: 'Własna akcja Intent (np. com.qf.canbus.air)',
      diagAddAction: 'Dodaj',
      diagLiveEventsTitle: 'Przechwycone zdarzenia na żywo',
      diagSystemScanTitle: 'Raport systemu (Bluetooth, pakiety CAN, getprop, Settings)',
      diagNoEventsYet: 'Brak zdarzeń — włącz nasłuch i przekręć pokrętło klimatyzacji albo połącz telefon.',
      diagHint: 'Kliknij „Skanuj radio”, opcjonalnie włącz nasłuch i pokręć temperaturą klimatyzacji, a potem kliknij „Kopiuj całość” lub „Udostępnij całość”.',
      diagBrowserNotice: 'Podgląd w przeglądarce — pełny skaner CAN-Bus i Bluetooth działa w aplikacji APK na radiu.',
      diagPinDock: 'Przypnij do paska',
      diagUnpinDock: 'Odepnij z paska',
      masterReset: 'Reset fabryczny launchera',
      masterResetDesc: 'Przywróć domyślne stacje, motyw, klimatyzację i skróty Androida',
      confirmReset: 'Potwierdź reset',
      resetDefaults: 'Przywróć domyślne',
      vehicleSubtitle: 'SIM, SWC i Reset',
      speedCompShort: 'Głośn. prędk.',
      beepShort: 'Dźwięk',
      autoTwilightPrefix: 'Auto (GPS)',
      adaptiveTempLine: 'Adaptacyjny kolor wykresu temperatury',
      adaptiveTempLineDesc: 'Błękitny na mrozie (≤ 0°C), motyw Sync w umiarkowanej pogodzie, ciepły w upale (≥ 25°C)',
      savedPlacesTitle: 'Zapisane cele (Dom / Praca)',
      recentPlacesDesc: 'Do 10 miejsc. Te z własną nazwą znikają jako ostatnie',
      recentPlacesEmpty: 'Tu pojawią się miejsca, do których wyznaczysz trasę',
      recentPlacesClear: 'Wyczyść',
      recentPlacesConfirm: 'Na pewno?',
      recentPlacesRename: 'Zmień nazwę',
      recentPlacesRemove: 'Usuń',
      notSet: 'Nie ustawiono',
      clear: 'Wyczyść',
      brightnessMode: 'Sterowanie podświetleniem',
      brightnessModeDesc: 'Automatyczne ściemnianie po zmroku (GPS) lub ręczny suwak',
      brightnessSunDesc: 'Tryb Płynny: między tymi poziomami, zależnie od słońca i zachmurzenia',
      brightnessControllerTitle: 'Źródło sterowania jasnością',
      brightnessControllerDesc: 'Wybierz, czy aplikacja nadpisuje jasność ekranu (override), czy steruje nią system Android',
      brightnessControllerApp: 'Aplikacja (Override)',
      brightnessControllerAppDesc: 'Launcher nadpisuje i utrzymuje własny poziom jasności ekranu',
      brightnessControllerSystem: 'System Android',
      brightnessControllerSystemDesc: 'System steruje jasnością, a suwaki w aplikacji nadal mogą ją zmieniać',
      brightnessAuto: 'Auto (GPS)',
      brightnessManual: 'Ręczny',
      dayBrightness: 'Jasność w dzień',
      nightBrightness: 'Jasność po zmroku',
      currentBrightness: 'Aktualna jasność',
      activeNow: 'Aktywna',
      systemBrightnessTitle: 'Globalna jasność Androida',
      systemBrightnessGranted: 'Aktywna — jasność utrzymuje się też w Waze, Mapach i Yanosiku',
      systemBrightnessPrompt: 'Zezwól na modyfikację ustawień, aby 0% w nocy działało także w nawigacji',
      showClimateTemps: 'Temperatury klimatyzacji na pasku',
      showClimateTempsDesc: 'Pokazuj temperatury stref kierowcy i pasażera na górnym pasku (wyłącz, jeśli brak odczytu z CAN-Bus)',
      showClimateTab: 'Pokaż klimatyzację',
      showClimateTabDesc: 'Zakładka Klimatyzacja na dolnym pasku. Pokazuje dane z auta, nie steruje klimatyzacją',
      climatePopup: 'Okienko klimatyzacji',
      climatePopupDesc: 'Pokazuje się na chwilę, gdy zmienisz coś na panelu klimatyzacji',
      doorsPopup: 'Okienko otwartych drzwi',
      doorsPopupDesc: 'Widać je, dopóki drzwi są otwarte. Dotknij, żeby je schować',
      doorQuiet: 'Cisza po otwarciu drzwi',
      doorQuietDesc: 'Pauzuje muzykę i wycisza dźwięk. Dźwięk wraca po zamknięciu drzwi',
      doorQuietResume: 'Muzyka wraca po zamknięciu drzwi',
      doorQuietResumeDesc: 'Tylko ta, którą zatrzymały drzwi, do 5 minut po otwarciu',
      coverOnRight: 'Okładka po prawej stronie',
      coverOnRightDesc: 'Na ekranie Audio i na ekranie głównym, także logo stacji',
      warningSound: 'Sygnał ostrzeżeń',
      warningSoundDesc: 'Krótki dzwonek przy światłach, drzwiach i akumulatorze',
      headlightsLamp: 'Lampka świateł na pasku',
      headlightsLampDesc: 'Ikona na górnym pasku, gdy światła są włączone',
      headlightsReminder: 'Przypomnienie o światłach',
      headlightsReminderDesc: 'Gdy jedziesz bez włączonych świateł. Tylko w autach, które podają ich stan',
      headlightsReminderSpeed: 'Przypominaj powyżej (km/h)',
      carWarnings: 'Ostrzeżenia auta',
      carWarningsDesc: 'Słaby lub nieładowany akumulator oraz drzwi otwarte podczas jazdy',
      carPopupsOverApps: 'Okienka z auta nad innymi aplikacjami',
      carPopupsOverAppsDesc: 'Klimatyzacja, drzwi i ostrzeżenia także nad Waze i Android Auto. Wymaga zgody Androida',
      speedLimitMode: 'Znak ograniczenia prędkości',
      speedLimitModeDesc: 'Wyświetlaj limit z OpenStreetMap na górnym pasku, na kafelkach lub całkowicie wyłącz',
      speedLimitOff: 'Wyłączony',
      speedLimitWidgets: 'Na kafelkach',
      speedLimitTopBar: 'Górny pasek',
      signAtNight: 'Znak w ciemnym motywie',
      signAtNightDesc: 'W jasnym motywie zawsze biały',
      signLooks: { white: 'Biały', dimmed: 'Przygaszony', grey: 'Szary', dark: 'Ciemny' },
      overspeedTitle: 'Ostrzeżenie o prędkości',
      overspeedDesc: 'O ile km/h ponad limit licznik ma zmienić kolor. Dźwięk działa, gdy launcher jest na ekranie',
      overspeedSound: 'Dźwięk',
      callOverlayTitle: 'Połączenia nad innymi aplikacjami',
      callOverlayDesc: 'Przyciski „Odbierz” i „Odrzuć” także nad Waze i Yanosikiem. Wymaga zgody Androida na wyświetlanie nad innymi aplikacjami',
      iconStyleTitle: 'Styl ikon paska nawigacji',
      iconStyleDesc: 'Przełączaj między domyślnymi ikonami a zestawem wzorowanym na Ford Sync OEM',
      iconStyleModern: 'Domyślne',
      iconStyleModernDesc: 'Cienkie ikony nowoczesne',
      iconStyleSync34: 'Sync',
      iconStyleSync34Desc: 'Wariant z wiatrakiem i 4 kafelkami',
      iconStyleSync34My20: 'Sync MY20',
      iconStyleSync34My20Desc: 'Termometr, nawigacja w kółku, 2 koła zębate',
      iconStyleCar: 'Jak w aucie',
      iconStyleCarDesc: 'Wypełnione, jak na ekranie prawdziwego Synca',
      dockSlideTitle: 'Animacja podświetlenia dolnego paska',
      dockSlideDesc: 'Płynne przesuwanie podświetlenia między zakładkami jak w Sync',
      dockSlideSpeedTitle: 'Szybkość animacji paska',
      dockSlideSpeedDesc: 'Dostosuj czas przesuwania podświetlenia między zakładkami (domyślnie 280 ms)',
      dockSlideSpeedFast: 'Szybka',
      dockSlideSpeedDefault: 'Domyślna',
      dockSlideSpeedSlower: 'Wolniejsza',
      dockSlideSpeedSlow: 'Bardzo wolna',
      mapProviderTitle: 'Dostawca map w nawigacji',
      mapProviderDesc: 'Wybierz OpenStreetMap (bez limitów i klucza API) lub Google Maps',
      mapProviderOsm: 'OpenStreetMap',
      mapProviderOsmDesc: 'Darmowe mapy OSM, wyszukiwanie Nominatim i trasy OSRM',
      mapProviderGoogle: 'Google Maps',
      mapProviderGoogleDesc: 'Mapy Google, Places i Routes API',
      switchToOsm: 'Przełącz na OpenStreetMap',
      autoStartTitle: 'Autostart po zapłonie / wybudzeniu',
      autoStartDesc: 'Automatycznie uruchamia wybrane aplikacje po włączeniu zapłonu lub wybudzeniu radia ze snu, a następnie wraca do Sync Launcher.',
      autoStartAppsLabel: 'Aplikacje uruchamiane automatycznie (maks. 6)',
      autoStartSelectedCount: 'wybrano',
      autoStartEmptyHint: 'Wybierz co najmniej jedną aplikację (np. Yanosik, Spotify, Waze) lub włącz wznawianie muzyki.',
      autoStartReturnTitle: 'Powróć automatycznie do Sync Launcher',
      autoStartReturnDesc: 'Po uruchomieniu wybranych aplikacji w tle przywraca ekran główny Sync Launcher.',
      autoStartDelayLabel: 'Opóźnienie powrotu',
      autoStartResumeMediaTitle: 'Wznów odtwarzanie muzyki (Play)',
      autoStartResumeMediaDesc: 'Wysyła sygnał Play do ostatniego odtwarzacza po uruchomieniu radia.',
      autoStartTestBtn: 'Testuj autostart teraz',
      autoStartTestSent: 'Uruchamianie sekwencji...',
      autoStartSearchPlaceholder: 'Szukaj aplikacji na radiu...',
      autoStartMoreApps: 'Pokaż wszystkie aplikacje',
      autoStartHideMoreApps: 'Zwiń listę',
    },
    modals: {
      titles: {
        obd2: 'Torque OBD2 · Wskaźniki pojazdu',
        equalizer: 'Korektor DSP 10-pasmowy',
        weather: 'Radar pogodowy i opady',
        dashcam: 'Wideorejestrator DVR',
        zlink: 'CarLink · Projekcja bezprzewodowa',
        calculator: 'Kalkulator paliwa i trasy',
      },
      obd: {
        engineSpeed: 'Obroty silnika',
        turboBoost: 'Doładowanie Turbo',
        coolantTemp: 'Temp. płynu chłodz.',
        batteryVoltage: 'Napięcie akumulatora',
        oilPressure: 'Ciśnienie oleju',
        instantEconomy: 'Chwilowe spalanie',
        throttleSim: 'Symulacja pedału gazu',
      },
      eqPresets: {
        Flat: 'Płaski',
        Rock: 'Rock',
        Vocal: 'Wokal',
        'Bass Boost': 'Podbicie basu',
        Acoustic: 'Akustyczny',
      },
      weather: {
        searchCityPlaceholder: 'Zmień miasto pogody (Open-Meteo)...',
        searchingCities: 'Szukam miast...',
        useGps: 'Użyj GPS',
        humidity: 'Wilgotność',
        refreshError: 'Nie udało się odświeżyć Open-Meteo',
        rainAndTemp8h: 'Opady i temperatura (kolejne 8 godzin)',
        rainLegend: 'Opady',
        tempLegend: 'Temperatura',
      },
      dashcam: {
        stopRecording: 'Zatrzymaj nagrywanie',
        startRecording: 'Rozpocznij nagrywanie w pętli',
        lockClip: 'Zablokuj nagranie zdarzenia',
        quality: 'Jakość',
        sdStorage: 'Karta SD: 74 GB wolne ze 128 GB · Czujnik G: Średni',
      },
      zlink: {
        title: 'Bezprzewodowa projekcja telefonu',
        pairedDesc: 'sparowany przez Bluetooth i Wi-Fi Direct 5 GHz.',
        unpairedDesc: 'Połącz telefon w zakładce Telefon → Urządzenia, aby włączyć projekcję bezprzewodową.',
        androidAuto: 'Android Auto Bezprzewodowe',
        carPlay: 'Apple CarPlay Bezprzewodowe',
        launchNav: 'Uruchom nawigację',
        mediaControls: 'Sterowanie mediami',
      },
      calc: {
        distance: 'Dystans',
        mpg: 'Spalanie',
        fuelPrice: 'Cena paliwa',
        estFuel: 'Szacowane paliwo',
        estCost: 'Szacowany koszt trasy',
      },
    },
  },
  en: {
    dock: {
      home: 'Home',
      audio: 'Audio',
      climate: 'Climate',
      phone: 'Phone',
      nav: 'Navigation',
      projection: 'Android Auto',
      carplay: 'CarPlay',
      apps: 'Apps',
      settings: 'Settings',
      diagnostics: 'Diagnostics',
    },
    common: {
      off: 'OFF',
      on: 'ON',
      enabled: 'Enabled',
      disabled: 'Disabled',
      done: 'Done',
      back: 'Back',
      cancel: 'Cancel',
      close: 'Close',
      refresh: 'Refresh',
      sync: 'Sync',
      retry: 'Retry',
      loading: 'Loading',
      allowAccess: 'Allow Access',
      enable: 'Enable',
      extTemp: 'Ext',
      feelsTemp: 'Feels',
      tapClockCalm: 'Tap clock for Calm Screen',
      wifiDisconnected: 'Wi-Fi Disconnected',
      signal: 'Signal',
      signalOfRadio: 'Signal of the head unit’s SIM',
      signalOfPhone: 'Phone signal',
      signalUnknown: 'not told by the phone',
      battery: 'Battery',
      connected: 'Connected',
      paired: 'Paired',
      connect: 'Connect',
      disconnect: 'Disconnect',
      currentGps: 'Current GPS',
      frostWarning: 'Caution: Possible Ice (≤ 3°C)',
      iceWarning: 'Caution: Freezing / Black Ice (≤ 0°C)',
      sunrise: 'Sunrise',
      sunset: 'Sunset',
      reset: 'Reset',
    },
    overlays: {
      muted: 'Muted',
      audio: 'Audio',
      mute: 'Mute',
      unmute: 'Unmute',
      tapToWake: 'Tap anywhere to wake display',
    },
    home: {
      appsInWindow: 'Open apps in a window',
      favoriteApps: 'Favourite apps',
      inWindow: 'In a window',
      moreApps: 'More',
      windowNotSupported: 'The head unit opened the app full screen',
      windowNotSupportedHint:
        'Not every app allows a window. Forcing activities to be resizable in developer options and restarting the head unit helps.',
      developerOptions: 'Developer options',
      navi: 'Navi',
      weather: 'Weather',
      openMap: 'Open Map',
      maps: 'Maps',
      sources: 'Sources',
      keypad: 'Keypad',
      noPhoneConnected: 'No Phone Connected',
      activeCall: 'Active Call',
      endCall: 'End Call',
      openPhoneSync: 'Open Phone & Sync Contacts',
      androidApps: 'Android Apps',
      allApps: 'All Apps',
      fmRadio: 'FM Radio',
      amRadio: 'AM Radio',
      btAudio: 'Bluetooth Audio',
      usbMedia: 'USB Media',
      liveSuffix: 'Live',
      weatherOffline: 'Weather Offline',
      weatherSaved: 'Saved weather from',
      allowContacts: 'Allow access to contacts',
      openMeteoLive: 'Open-Meteo Live',
      feelsLike: 'Feels',
      rh: 'RH',
      fiveDayCity: '5-Day & City',
      rainNow: 'Rain Now',
      wind: 'Wind',
      visibility: 'Visibility',
      rainAndTemp: 'Rain & Temp',
      hourly: 'Hourly',
      upcoming2h: 'Upcoming 2-Hour Outlook',
      rainWord: 'rain',
      homePlace: 'Home',
      workPlace: 'Work',
      trip: 'Trip',
      collapseContacts: 'Collapse contacts',
      expandContacts: 'Expand contacts',
    },
    audio: {
      sound: 'Sound',
      soundSettings: 'Sound Settings',
      treble: 'Treble',
      midrange: 'Midrange',
      bass: 'Bass',
      occupancyMode: 'Occupancy Mode',
      allSeats: 'All Seats',
      driverFocus: 'Driver Focus',
      balanceFade: 'Balance & Fade',
      front: 'Front',
      rear: 'Rear',
      left: 'Left',
      right: 'Right',
      center: 'Center',
      directTune: 'Direct Tune',
      savePreset: 'Save',
      tapPresetToSave: 'Tap Preset to Save',
      tapToOverwrite: 'Tap to overwrite',
      seek: 'Seek',
      tuneMinus: 'Tune −',
      tunePlus: 'Tune +',
      enableNotifBanner: 'Enable Notification Access to display live Spotify / YouTube Music Now Playing.',
      playlistQueue: 'Playlist Queue',
      openAppQueue: 'Open in app',
      openSource: 'Open',
      nowPlayingSource: 'Now playing',
      waitingForAnyApp: 'Play music or a video in any app and it will show up here.',
      queueUnavailable: 'This app does not expose its Up Next queue via Android MediaSession.',
      recentTracks: 'Recently played',
      waitingForApp: 'Play something in {app} to see the player.',
      chooseMusic: 'Choose music',
      showWhatPlays: 'Show what Spotify plays',
      enterFrequency: 'Enter Frequency',
      fmStereo: 'FM Stereo · HD1',
      amClear: 'AM Clear Channel',
      audioSuffix: 'Audio',
      netRadioSource: 'Net Radio',
      netRadioTitle: 'Internet Radio · Poland',
      netRadioStationsBtn: 'Stations',
      netRadioBackToTuner: 'Back to Tuner',
      netRadioLive: 'Live',
      netRadioConnecting: 'Connecting…',
      netRadioPaused: 'Paused',
      showStationLogo: 'Show the station logo',
      showSongCover: 'Show the song cover',
      searchingCover: 'Looking for the cover…',
      noCover: 'No cover',
      netRadioError: 'Stream unavailable',
      netRadioRetry: 'Retry',
      netRadioSearchPlaceholder: 'Search station or genre...',
      netRadioCatAll: 'All',
      netRadioCatPop: 'Pop / Hits',
      netRadioCatRock: 'Rock',
      netRadioCatTalk: 'News / Talk',
      netRadioCatChill: 'Dance / Chill',
      netRadioPrevStation: 'Previous',
      netRadioNextStation: 'Next',
      netRadioNoResults: 'No matching stations found',
      netRadioNowPlaying: 'Now Playing',
      netRadioUpNext: 'Up Next',
      netRadioStreamBtn: 'Stream',
      netRadioStreamModalTitle: 'Select Stream Quality',
      netRadioStreamAuto: 'Auto (Best Available)',
      netRadioStreamAutoDesc: 'Always picks the highest quality stream',
      netRadioTabCatalog: 'PL Catalog',
      netRadioTabOnline: 'Online Search',
      netRadioTabCustom: 'Add URL',
      netRadioOnlinePlaceholder: 'Search station name, country, or genre (e.g. Jazz, BBC, Rock)...',
      netRadioOnlineSearchBtn: 'Search',
      netRadioOnlineSearching: 'Searching Radio Browser...',
      netRadioOnlineEmpty: 'No HTTPS stations found for this query',
      netRadioOnlineHint: 'Search thousands of global radio stations via Radio Browser',
      netRadioAddToList: 'Add',
      netRadioAdded: 'Added',
      netRadioRemoveCustom: 'Remove custom station',
      netRadioCustomName: 'Station name',
      netRadioCustomUrl: 'Stream URL (HTTPS)',
      netRadioCustomLogo: 'Logo URL (optional)',
      netRadioCustomGenre: 'Genre / description (optional)',
      netRadioCustomSave: 'Save & Play Station',
      netRadioCustomUrlError: 'Enter a station name and a valid https:// stream URL',
      netRadioCustomBadge: 'Custom',
      dspShortBtn: 'DSP / EQ',
      dspOpenTitle: 'Head-Unit Native DSP / Equalizer',
      dspOpenBtn: 'Open DSP / EQ',
      dspOpenDesc: 'One-tap shortcut to your head unit’s built-in hardware DSP & equalizer (subwoofer, time alignment, EQ).',
      dspDetectedPkg: 'Detected package',
      dspFallbackNotice: 'Native DSP app unavailable in preview — opened tone controls.',
    },
    headlights: {
      on: 'Headlights on',
    },
    carWarnings: {
      hood: 'Hood open',
      door: 'Door open',
      trunk: 'Trunk open',
      charging: 'Battery is not charging',
      battery: 'Weak battery',
      headlights: 'Turn on the headlights',
    },
    doors: {
      open: 'Door open',
      frontLeft: 'Front left',
      frontRight: 'Front right',
      rearLeft: 'Rear left',
      rearRight: 'Rear right',
      trunk: 'Trunk',
      hood: 'Hood',
    },
    climate: {
      driverZone: 'Driver Zone',
      passengerZone: 'Passenger Zone',
      heat: 'Heat',
      cool: 'Cool',
      power: 'Power',
      windshield: 'Windshield',
      panelVents: 'Panel Vents',
      floorVents: 'Floor Vents',
      recirculate: 'Recirculate',
      maxDefrost: 'Max Defrost',
      heatedWheel: 'Heated Wheel',
      fan: 'Fan',
      viewOnly: 'Read-only data from the car. Use the car panel to control climate.',
      noCarData: 'No data from the car. Use the car panel to control climate.',
    },
    phone: {
      keypad: 'Keypad',
      recents: 'Recents',
      contacts: 'Contacts',
      favorites: 'Favorites',
      devices: 'Devices',
      onHold: 'On Hold',
      mute: 'Mute',
      muted: 'Muted',
      hold: 'Hold',
      resume: 'Resume',
      privacy: 'Privacy',
      autoSpeakerTitle: 'Auto Phone Speaker on BT Call',
      autoSpeakerShort: 'Auto Speaker',
      autoSpeakerDesc:
        'Automatically switches call audio & mic from the car Bluetooth mic to phone speaker as soon as a call is answered.',
      switchToPhoneNow: 'Switch BT → Phone',
      switchedToPhone: 'Switch sent',
      handset: 'Handset',
      openPhoneApp: 'Open Phone App',
      endCall: 'End Call',
      enterNumber: 'Enter Number',
      call: 'Call',
      quickDialFavorites: 'Quick Dial Favorites',
      recentCalls: 'Recent Calls',
      btPhoneApp: 'BT Phone App',
      allowCallLogBanner: 'Allow Call Log access to load your Bluetooth recent calls.',
      noRecentCalls: 'No recent calls found in Android Call Log',
      noRecentCallsHint: "Make sure Phone Book & Call History sharing is enabled on your phone's Bluetooth settings, or open your head unit's built-in BT Phone app.",
      openHeadUnitBtPhone: 'Open Head-Unit BT Phone',
      pairedBtPhones: 'Paired Bluetooth Phones',
      btSettings: 'BT Settings',
      allowBtBanner: 'Allow Nearby Devices permission to list paired Bluetooth phones.',
      noPairedBt: 'No paired Bluetooth devices found',
      noPairedBtHint: "Pair your phone in Android Bluetooth Settings or your head unit's BT Phone app to sync contacts and calls.",
      openBtSettings: 'Open Bluetooth Settings',
      connectedPhoneMedia: 'Connected · Phone & Media Audio',
      pairedStandby: 'Paired · Stand-by',
      favoriteContacts: 'Favorite Contacts',
      phonebook: 'Phonebook',
      filterContacts: 'Filter contacts...',
      allowContactsBanner: 'Allow Contacts access to show your synced Bluetooth phonebook.',
      noFavoritesYet: 'No favorite contacts yet',
      noMatchingContacts: 'No matching contacts',
      noContactsFound: 'No contacts found in Android Phonebook',
      noFavoritesHint: 'Tap the star icon on any contact to pin them for one-tap quick dial.',
      noContactsHint: 'Enable Contact Sharing on your phone over Bluetooth or sync a Google account on this head unit.',
      incomingCall: 'Incoming call',
      unknownNumber: 'Unknown number',
      answer: 'Answer',
      reject: 'Decline',
      hideCall: 'Hide',
    },
    share: {
      title: 'Receive from phone',
      addPhone: 'Add phone',
      waitsForPhone: 'Waiting for a new phone (3 minutes). On it choose Share → Sync Launcher',
      code: 'Ask new phones for a code',
      codeOn: 'You confirm a new phone with a code on both screens',
      codeOff: 'Any phone with this app can send a link at once',
      qrTitle: 'Phone without the app',
      qrDesc: 'A passenger scans a QR code and pastes a link on the page',
      qrShow: 'Show QR code',
      qrHint: 'Scan with the camera. The phone must be in the same Wi-Fi network as the radio',
      qrNoNetwork: 'The radio is in no Wi-Fi network. Connect it to a phone hotspot or turn on the hotspot in the radio',
      forgetPhones: 'Forget phones',
      pairTitle: 'Connect to phone',
      pairHint: 'Connect only if the phone shows the same code',
      pairAccept: 'Connect',
      pairReject: 'Reject',
      from: 'From',
      open: 'Open',
      dismiss: 'Dismiss',
      waitForStop: 'You can open it once you stop',
      noApp: 'No app can open this',
      states: {
        off: 'Links from a phone: Share → Sync Launcher',
        ready: 'Ready. On the phone choose Share → Sync Launcher',
        'needs-permission': 'Needs permission for nearby devices. Turn it off and on again',
        'needs-location': 'Turn on location in Android settings',
        'no-google': 'This radio has no Google Play services, which this needs',
        error: 'Could not start. See Diagnostics for details',
      },
    },
    system: {
      defaultTitle: 'Default launcher',
      defaultOn: 'Yes, the Home button opens Sync Launcher',
      defaultOff: 'No, the Home button opens another home screen',
      defaultSet: 'Set as default',
      defaultChange: 'Change',
      updateTitle: 'Launcher update',
      installedVersion: 'Installed version',
      upToDate: 'You have the latest version',
      checkFailed: 'Check failed. No internet?',
      checking: 'Checking…',
      checkNow: 'Check now',
      available: 'Version available',
      install: 'Download & install',
      later: 'Later',
      downloading: 'Downloading',
      installing: 'Confirm the installation in the Android window',
      needsPermission: 'Allow the launcher to install apps, come back and tap again',
      notNewer: 'This version is older than the installed one',
      updateFailed: 'The update failed. See the error log for details.',
      browserOnly: 'Updates only work in the app on the head unit',
      errorLogTitle: 'Error log',
      errorLogEmpty: 'No errors recorded',
      copy: 'Copy',
      share: 'Share',
      clear: 'Clear',
      refresh: 'Refresh',
    },
    nav: {
      showAppWindow: 'Show window',
      showBothWindows: 'Show both windows',
      swapSides: 'Swap sides',
      closeAppWindow: 'Close the app',
      wideWindow: 'Window over the whole width',
      halfWindow: 'Window in one half',
      fullScreen: 'Full screen',
      openingApp: 'Opening…',
      fullMap: 'Full map',
      searchPlaceholder: 'Search address, city, or place...',
      searchingPlaces: 'Searching Google Places...',
      noCoordinatesErr: 'Selected place does not have map coordinates.',
      placeDetailErr: 'Unable to load place details. Please try again.',
      searchUnavailable: 'Search unavailable right now.',
      typeDestinationHint: 'Type a destination to route inside Google Maps or hand off to Waze / Google Maps app.',
      recentPlaces: 'Recent destinations',
      foldRoute: 'Hide route details',
      unfoldRoute: 'Show route details',
      activeRouteFallback: 'Active Google Maps Route',
      calculatingRoute: 'Calculating driving route...',
      voiceOn: 'Turn navigation voice on',
      voiceOff: 'Mute navigation voice',
      voiceReady: 'Voice on',
      routeReady: 'Route ready',
      arrived: 'You have arrived',
      noVoice: 'No English voice',
      noVoiceAction: 'Set up',
      end: 'End',
      demoTitle: 'Demo · Katowice tunnel',
      demoStages: {
        approach: 'Approaching the tunnel',
        tunnel: 'In the tunnel – dark screen',
        silent: 'No GPS signal',
        exit: 'GPS is back – light screen',
      },
      openInWaze: 'Open in Waze',
      searchDestination: 'Search destination...',
      eta: 'ETA',
      view2dNorth: 'North',
      view2dHead: 'Drive',
      homePlace: 'Home',
      workPlace: 'Work',
      setHome: 'Set Home',
      setWork: 'Set Work',
      saveAsHome: 'Save as Home',
      saveAsWork: 'Save as Work',
      savedAsHome: 'Home Saved',
      savedAsWork: 'Work Saved',
      useCurrentGps: 'Save Current GPS',
      tripDistance: 'Trip',
      tripTime: 'Time',
      tripAvg: 'Avg',
      resetTrip: 'Reset Trip Computer',
      liveGps: 'Live GPS',
      speedLimit: 'Speed limit',
    },
    apps: {
      categories: {
        All: 'All',
        Navigation: 'Navigation',
        Media: 'Media',
        Vehicle: 'Vehicle',
        System: 'System',
      },
      editApps: 'Edit Apps',
      sortByName: 'Sort by name',
      dragToSort: 'Hold an icon and drag it to a new place. Home uses the same order.',
      openAs: { full: 'Open full screen', wide: 'Open in a window over the whole width', half: 'Open in one half' },
      addApp: 'Add App',
      noAppsInCategory: 'No apps in this category yet',
      weatherTool: 'Weather radar',
      fuelTool: 'Fuel calculator',
      qrTool: 'QR code',
      addFromList: 'Add from App List',
      pinned: 'Pinned',
      addInstalledTitle: 'Add Installed Head-Unit Apps',
      addAppsTitle: 'Add Apps to Menu',
      pickerSubtitle: 'Tap any app below to add or remove it from your Apps menu',
      searchApps: 'Search apps...',
      noMatchingApps: 'No matching apps found',
      added: 'Added',
      add: 'Add',
    },
    settings: {
      title: 'Settings',
      tiles: {
        display: 'Display',
        appearance: 'Sync Theme',
        clock: 'Language, Clock & Units',
        audio: 'Sound & Touch',
        connectivity: 'Bluetooth & Wi-Fi',
        vehicle: 'Head Unit & Vehicle',
        diagnostics: 'CAN/BT Diagnostics',
        system: 'System Settings',
      },
      themeModes: {
        day: 'Day',
        night: 'Night',
        auto: 'Auto',
        sun: 'Smooth',
      },
      skins: {
        sync34: { label: 'Sync Classic', desc: 'Default flat theme & pure OLED night' },
        'sync34-my20': { label: 'Sync MY20 (Gradients)', desc: 'MY20 gradients & cobalt blue dock bar' },
        'sync34-my20-oled': { label: 'Sync MY20 (OLED Night)', desc: 'MY20 style by day, pure OLED black at night' },
        'sync34-my20-navy-oled': { label: 'Sync MY20 (Dark Navy + OLED)', desc: 'Dark navy day dock with white active tab + OLED night' },
        'sync34-my20-black': { label: 'Sync MY20 (Pure Black)', desc: 'Pitch-black OLED dark mode with zero navy gradients' },
        'sync34-my20-black-navy': { label: 'Sync MY20 (Black + Navy)', desc: 'Pitch-black OLED screen with navy dock & blue glows' },
        'sync34-my20-sync4': { label: 'Sync 4 (Blue)', desc: 'Blue background at night, black dock with names above the icons' },
        performance: { label: 'ST Performance', desc: 'Carbon Slate & Track Red' },
        lincoln: { label: 'Lincoln Bronze', desc: 'Warm Espresso & Copper' },
      },
      speedCompLevels: {
        off: 'Off',
        low: 'Low',
        medium: 'Medium',
        high: 'High',
      },
      displayMode: 'Display Mode',
      displayModeDesc: 'Auto turns night colours on at sunset and off at sunrise. Smooth also dims the screen slowly by the sun and the clouds',
      tunnelDim: 'Dim in tunnels',
      tunnelDimDesc: 'Based on the map, also under Android Auto and other apps',
      darkAndroid: 'Dark and light in other apps too',
      darkAndroidDesc: 'Android and Android Auto change together with the launcher',
      darkAndroidRefused: 'This device does not let the launcher change the Android mode',
      tunnelDemo: 'Demo',
      dayMap: 'Day map',
      dayMaps: { classic: 'Colourful', light: 'Light' },
      nightMap: 'Night map',
      mapLookDesc: 'Turning and 3D: light, black and navy, with internet',
      nightMaps: { dimmed: 'Dimmed', black: 'Black', navy: 'Navy' },
      carArrow: 'Navigation arrow',
      carArrowDesc: 'On the light, black and navy map',
      carArrows: { flat: 'Google', sharp: 'Garmin', classic: 'Classic' },
      uiScaleTitle: 'Interface Scale',
      uiScaleDesc: 'Scales text, icons, and buttons for easier reading on car head units',
      uiScaleAuto: 'Auto',
      uiScaleActive: 'Active',
      barHeightTitle: 'Bar height',
      barHeightDesc: 'The top bar and the bottom menu. Lower ones leave more room for the map',
      barHeights: { low: 'Low', medium: 'Medium', sync: 'Like Sync 3.4' },
      appTilesTitle: 'App icons',
      appTilesDesc: 'More icons fit without frames. Beside an open window there are never any.',
      appTiles: {
        homeFrames: 'Frames on Home',
        homeNames: 'Names on Home',
        menuFrames: 'Frames in Apps',
        menuNames: 'Names in Apps',
      },
      hideTopBar: 'Hide the top bar while a window is open',
      hideTopBarDesc: 'The app window is taller, and the Home button moves to the bottom menu',
      brightText: 'Brighter texts at night',
      brightTextDesc: 'As in Android Auto; nothing changes by day',
      projectionKind: 'Phone button',
      projectionKindDesc: 'Name and icon of the button that opens ZLink or a similar app',
      uiFont: 'Font',
      uiFontDesc: 'Google Sans is the one of Android Auto',
      topBarFont: 'Top bar font',
      topBarFontDesc: 'The clock, temperatures and status icons',
      fontSync: 'Default',
      backlightBrightness: 'Backlight Brightness',
      framePreviewTitle: '7" Head Unit Frame Preview (1024×600)',
      framePreviewDesc: 'Show exact 1024×600 head-unit preview in browser (Android APK always runs full screen)',
      frameBox: '1024×600 Box',
      fullScreen: 'Full Screen',
      calmScreen: 'Calm Screen',
      calmScreenDesc: 'Minimal dark night-driving clock overlay',
      activateCalmScreen: 'Activate Calm Screen',
      oemColorSkin: 'OEM Color Skin',
      appIcon: 'App icon',
      appIconDesc: 'The shortcut on the home screen may disappear. Add it again from the list of apps',
      appIcons: { sync: 'Sync', ford: 'Ford' },
      bootLogo: 'Head Unit Boot Splash Logo',
      language: 'Interface Language',
      languageDesc: 'Switch language across all screens, weather, and settings',
      clockFormat: 'Clock Format',
      clockFormatDesc: 'Synced automatically with Android Head Unit GPS clock',
      hour24: '24-Hour',
      hour12: '12-Hour',
      measurementUnits: 'Measurement Units',
      measurementUnitsDesc: 'Applies to Navigation speed, distance, weather, and Climate',
      imperialLabel: 'Imperial (mph / °F)',
      metricLabel: 'Metric (km/h / °C)',
      touchTone: 'Touchscreen Feedback Tone',
      touchToneDesc: 'Subtle Sync chime when tapping buttons',
      speedCompVolume: 'Speed Compensated Volume',
      speedCompVolumeDesc: 'Automatically raises audio level at highway speed',
      volumeControlUi: 'Volume Control Overlay',
      volumeControlUiDesc: 'Choose between the built-in Sync volume knob or the Android system bar',
      volumeInternalKnob: 'Internal Volume Knob',
      volumeInternalKnobDesc: 'Built-in Sync rotary volume dial (hides Android system bar)',
      volumeSystemBar: 'System Volume Bar',
      volumeSystemBarDesc: 'Let the native Android system volume bar appear',
      volumeOverApps: 'Volume over other apps',
      volumeOverAppsDesc: 'A small bar in the corner, on top of Waze too. Needs Android’s permission',
      liveNowPlaying: 'Live Now Playing (Spotify / YouTube Music)',
      liveNowPlayingGranted: 'Notification Access granted — showing live track info & controls',
      liveNowPlayingPrompt: 'Allow Notification Access so Sync Launcher can show live music artwork & controls',
      enableAccess: 'Enable Access',
      openAudioTone: 'Open Audio Tone & Balance',
      audioSourcesTitle: 'Audio & Music Sources',
      audioSourcesDesc: 'Enable or hide sources shown in the Audio tab',
      audioSourcesMinHint: 'At least one audio source must stay enabled',
      audioSourcesShort: 'sources',
      autoResumeRadioTitle: 'Resume radio after ignition',
      autoResumeRadioDesc: 'Internet radio returns to the last station if it was playing when the car was switched off',
      dockTabsTitle: 'Bottom Dock Tabs',
      dockTabsDesc: 'Hide unused tabs (such as Climate) to make remaining buttons wider',
      dockTabsLockedHint: 'Settings always remains visible',
      homeHidePhoneTitle: 'Home Screen: Audio & Apps Only',
      homeHidePhoneDesc: 'Hides the Phone panel on the right to maximize the Audio tile (active calls still appear)',
      inVehicleWifi: 'In-Vehicle Wi-Fi Hotspot',
      connectedTo: 'Connected to',
      disconnected: 'Disconnected',
      wifiOn: 'Wi-Fi On',
      wifiOff: 'Wi-Fi Off',
      bluetoothDevices: 'Bluetooth Devices',
      native1TapCalling: 'Native Android 1-Tap Calling',
      callPhoneGranted: 'Direct CALL_PHONE permission active (1-tap instant call)',
      callPhonePrompt: 'Currently opens dialer confirmation — grant Phone permission for 1-tap calling',
      callPhoneWebDesc: 'Send dialed numbers directly to Android phone dialer',
      allow1TapCall: 'Allow 1-Tap Call',
      headUnitSimSignal: 'Head-Unit SIM 4G / 5G Signal',
      simBars: 'bars',
      noSimDetected: 'No active SIM card detected in head unit',
      grantPhoneState: 'Grant Phone State permission to read head-unit SIM signal',
      canBusTitle: 'CAN-Bus & Steering Wheel Key Bindings',
      canVolUp: 'Ctrl / Alt + Up: Volume Up',
      canVolDown: 'Ctrl / Alt + Down: Volume Down',
      canTapClock: 'Tap Top Clock: Calm Screen',
      canProtocol: 'CAN Protocol: Ford MS-CAN Sync',
      diagTitle: 'CAN-Bus & Bluetooth Diagnostics',
      diagTileSubtitle: 'CAN-Bus, BT & Logs',
      systemTileSubtitle: 'Android',
      diagDesc: 'Scan head-unit packages (QF/FYT/CAN/BT) and capture live events to copy & share',
      diagOpenBtn: 'Open Diagnostics',
      diagScanBtn: 'Scan Head Unit',
      diagScanning: 'Scanning…',
      diagSnifferStart: 'Start Sniffer',
      diagSnifferStop: 'Stop Sniffer',
      diagCopyAll: 'Copy All',
      diagShareAll: 'Share All',
      diagCarAppShare: "Share the car app's code",
      diagCarAppPreparing: 'Preparing the file…',
      diagCarAppFailed: 'It did not work, try again',
      screenshotTitle: 'Floating screenshot button',
      screenshotDesc: 'Saves a picture of the launcher. Drag it anywhere, it is not in the pictures',
      screenshotTake: 'Take a screenshot',
      screenshotShare: 'Share screenshots',
      screenshotClear: 'Delete screenshots',
      diagCopied: 'Copied!',
      diagCustomActionPlaceholder: 'Custom Intent action (e.g. com.qf.canbus.air)',
      diagAddAction: 'Add',
      diagLiveEventsTitle: 'Captured Live Events',
      diagSystemScanTitle: 'System Scan (Bluetooth, CAN Packages, getprop, Settings)',
      diagNoEventsYet: 'No events yet — start the sniffer and turn the climate dial or connect your phone.',
      diagHint: 'Tap "Scan Head Unit", optionally enable live sniffer and turn the A/C dial, then tap "Copy All" or "Share All".',
      diagBrowserNotice: 'Browser preview mode — full CAN-Bus & Bluetooth scanning runs inside the Android APK on your head unit.',
      diagPinDock: 'Pin to Dock',
      diagUnpinDock: 'Unpin from Dock',
      masterReset: 'Master Reset Launcher',
      masterResetDesc: 'Restore default presets, theme, climate, and Android shortcuts',
      confirmReset: 'Confirm Reset',
      resetDefaults: 'Reset Defaults',
      vehicleSubtitle: 'SIM, SWC & Reset',
      speedCompShort: 'Speed Comp',
      beepShort: 'Beep',
      autoTwilightPrefix: 'Auto (GPS)',
      adaptiveTempLine: 'Adaptive Temp Chart Line',
      adaptiveTempLineDesc: 'Ice blue at freezing (≤ 0°C), Sync ink in mild weather, warm heat coral at ≥ 25°C',
      savedPlacesTitle: 'Saved Quick Places (Home / Work)',
      recentPlacesDesc: 'Up to 10 places. Those you renamed go last',
      recentPlacesEmpty: 'Places you navigate to will appear here',
      recentPlacesClear: 'Clear',
      recentPlacesConfirm: 'Are you sure?',
      recentPlacesRename: 'Rename',
      recentPlacesRemove: 'Remove',
      notSet: 'Not set',
      clear: 'Clear',
      brightnessMode: 'Backlight Control',
      brightnessModeDesc: 'Auto-dim after sunset (GPS) or manual brightness slider',
      brightnessSunDesc: 'Smooth mode: between these levels, by the sun and the clouds',
      brightnessControllerTitle: 'Brightness Priority',
      brightnessControllerDesc: 'Choose whether the app overrides display brightness or lets Android control it',
      brightnessControllerApp: 'App (Override)',
      brightnessControllerAppDesc: 'Launcher overrides and holds its own screen brightness level',
      brightnessControllerSystem: 'Android System',
      brightnessControllerSystemDesc: 'System manages brightness while app sliders can still adjust it',
      brightnessAuto: 'Auto (GPS)',
      brightnessManual: 'Manual',
      dayBrightness: 'Daytime Brightness',
      nightBrightness: 'After-Dark Brightness',
      currentBrightness: 'Current Brightness',
      activeNow: 'Active',
      systemBrightnessTitle: 'Global Android Brightness',
      systemBrightnessGranted: 'Active — brightness persists in Waze, Maps & Yanosik too',
      systemBrightnessPrompt: 'Allow system settings write so 0% night brightness stays active in nav apps',
      showClimateTemps: 'Climate Temps in Top Bar',
      showClimateTempsDesc: 'Show driver & passenger climate temperatures in the top status bar (hide if CAN-Bus HVAC is not connected)',
      showClimateTab: 'Show Climate',
      showClimateTabDesc: 'Climate tab in the bottom dock. Shows data from the car, does not control the climate',
      climatePopup: 'Climate window',
      climatePopupDesc: 'Appears for a moment when you change something on the climate panel',
      doorsPopup: 'Open doors window',
      doorsPopupDesc: 'Visible for as long as a door is open. Tap to hide it',
      doorQuiet: 'Quiet when a door opens',
      doorQuietDesc: 'Pauses the music and mutes the sound. The sound comes back when the door is closed',
      doorQuietResume: 'Music comes back when the door is closed',
      doorQuietResumeDesc: 'Only what the door has paused, up to 5 minutes after it was opened',
      coverOnRight: 'Cover on the right',
      coverOnRightDesc: 'On the Audio and Home screens, station logos too',
      warningSound: 'Warning chime',
      warningSoundDesc: 'A short chime for headlights, doors and battery',
      headlightsLamp: 'Headlights lamp in the bar',
      headlightsLampDesc: 'An icon in the top bar while the headlights are on',
      headlightsReminder: 'Headlights reminder',
      headlightsReminderDesc: 'When you drive without the headlights. Only in cars that report them',
      headlightsReminderSpeed: 'Remind above (km/h)',
      carWarnings: 'Car warnings',
      carWarningsDesc: 'A weak or not charged battery, and doors open while driving',
      carPopupsOverApps: 'Car windows over other apps',
      carPopupsOverAppsDesc: 'Climate, doors and warnings on top of Waze and Android Auto too. Needs Android’s permission',
      speedLimitMode: 'Speed Limit Sign',
      speedLimitModeDesc: 'Show live OpenStreetMap speed limit in the top bar, on widgets, or turn it off',
      speedLimitOff: 'Off',
      speedLimitWidgets: 'On Widgets',
      speedLimitTopBar: 'Top Bar',
      signAtNight: 'Sign in the dark theme',
      signAtNightDesc: 'Always white in the light theme',
      signLooks: { white: 'White', dimmed: 'Dimmed', grey: 'Grey', dark: 'Dark' },
      overspeedTitle: 'Speed warning',
      overspeedDesc: 'How many km/h over the limit turn the readout red. The sound works while the launcher is on screen',
      overspeedSound: 'Sound',
      callOverlayTitle: 'Calls over other apps',
      callOverlayDesc: 'Answer and Reject buttons on top of Waze too. Needs Android’s permission to display over other apps',
      iconStyleTitle: 'Navigation Icon Set',
      iconStyleDesc: 'Switch between default icons and authentic Ford Sync OEM-styled icons',
      iconStyleModern: 'Default',
      iconStyleModernDesc: 'Clean modern outline icons',
      iconStyleSync34: 'Sync',
      iconStyleSync34Desc: 'Blower fan & 4-tile variant',
      iconStyleSync34My20: 'Sync MY20',
      iconStyleSync34My20Desc: 'Thermometer, circled nav, 3×2 apps & dual gears',
      iconStyleCar: 'As in the car',
      iconStyleCarDesc: 'Solid, as on the screen of the real Sync',
      dockSlideTitle: 'Sliding Bottom Bar Highlight',
      dockSlideDesc: 'Smoothly glide the active highlight bar across tabs like Sync',
      dockSlideSpeedTitle: 'Bar Animation Speed',
      dockSlideSpeedDesc: 'Adjust how fast the active tab highlight glides across the dock (280 ms default)',
      dockSlideSpeedFast: 'Fast',
      dockSlideSpeedDefault: 'Default',
      dockSlideSpeedSlower: 'Slower',
      dockSlideSpeedSlow: 'Very Slow',
      mapProviderTitle: 'Navigation Map Provider',
      mapProviderDesc: 'Choose OpenStreetMap (no API key or daily quota) or Google Maps',
      mapProviderOsm: 'OpenStreetMap',
      mapProviderOsmDesc: 'Free OSM tiles, Nominatim search & OSRM driving routes',
      mapProviderGoogle: 'Google Maps',
      mapProviderGoogleDesc: 'Google Maps JS, Places & Routes API',
      switchToOsm: 'Switch to OpenStreetMap',
      autoStartTitle: 'Ignition / Wake Auto-Start',
      autoStartDesc: 'Automatically launches selected apps on boot or wake from sleep, then returns to Sync Launcher.',
      autoStartAppsLabel: 'Apps to launch automatically (max 6)',
      autoStartSelectedCount: 'selected',
      autoStartEmptyHint: 'Pick at least one app (e.g. Yanosik, Spotify, Waze) or enable media resume.',
      autoStartReturnTitle: 'Auto-return to Sync Launcher',
      autoStartReturnDesc: 'Brings the Sync Launcher home screen back to the foreground after launching apps.',
      autoStartDelayLabel: 'Return delay',
      autoStartResumeMediaTitle: 'Auto-resume media playback (Play)',
      autoStartResumeMediaDesc: 'Sends a Play command to your last media player after wake.',
      autoStartTestBtn: 'Test auto-start now',
      autoStartTestSent: 'Running sequence...',
      autoStartSearchPlaceholder: 'Filter installed apps...',
      autoStartMoreApps: 'Show all installed apps',
      autoStartHideMoreApps: 'Show fewer',
    },
    modals: {
      titles: {
        obd2: 'Torque OBD2 · Vehicle Gauges',
        equalizer: 'DSP 10-Band Equalizer',
        weather: 'Automotive Weather Radar',
        dashcam: 'DVR Front Dashcam',
        zlink: 'CarLink · Wireless Projection',
        calculator: 'Fuel & Trip Cost Calculator',
      },
      obd: {
        engineSpeed: 'Engine Speed',
        turboBoost: 'Turbo Boost',
        coolantTemp: 'Coolant Temp',
        batteryVoltage: 'Battery Voltage',
        oilPressure: 'Oil Pressure',
        instantEconomy: 'Instant Economy',
        throttleSim: 'Throttle Pedal Simulation',
      },
      eqPresets: {
        Flat: 'Flat',
        Rock: 'Rock',
        Vocal: 'Vocal',
        'Bass Boost': 'Bass Boost',
        Acoustic: 'Acoustic',
      },
      weather: {
        searchCityPlaceholder: 'Change weather city (Open-Meteo)...',
        searchingCities: 'Searching cities...',
        useGps: 'Use GPS',
        humidity: 'Humidity',
        refreshError: 'Could not refresh Open-Meteo',
        rainAndTemp8h: 'Rain & Temperature (Next 8 Hours)',
        rainLegend: 'Rain',
        tempLegend: 'Temperature',
      },
      dashcam: {
        stopRecording: 'Stop Recording',
        startRecording: 'Start Loop Recording',
        lockClip: 'Lock Incident Clip',
        quality: 'Quality',
        sdStorage: 'SD Storage: 74 GB free of 128 GB · G-Sensor Medium',
      },
      zlink: {
        title: 'Wireless Phone Projection',
        pairedDesc: 'paired via Bluetooth & 5 GHz Wi-Fi Direct.',
        unpairedDesc: 'Connect a phone in Phone → Devices to enable wireless projection.',
        androidAuto: 'Android Auto Wireless',
        carPlay: 'Apple CarPlay Wireless',
        launchNav: 'Launch Projected Navigation',
        mediaControls: 'Media Controls',
      },
      calc: {
        distance: 'Distance',
        mpg: 'Vehicle MPG',
        fuelPrice: 'Fuel Price',
        estFuel: 'Estimated Fuel Needed',
        estCost: 'Estimated Trip Cost',
      },
    },
  },
};
