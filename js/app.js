(function (calc, store, doula, carePlan, soundMod, babyNotesMod, weightMod, birthPlanMod, blossomMod, prenatalTools, bpTrackerMod, safetyMod, postpartumMod, vaultMod, babyNamesDirMod, onboardingMod, referralMod) {
  'use strict';

  const RING_RADIUS = 56;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
  const KICK_TARGET = 10;
  const FREE_KICK_HISTORY_LIMIT = 3;
  const CELEBRATION_STORAGE_KEY = 'bellyhaven_celebrated_tier_v1';
  const THEME_STORAGE_KEY = 'bellyhaven_theme_v1';
  const REGION_LANG_STORAGE_KEY = 'bellyhaven_region_lang_v1';
  const WEEK_ARCHIVE_PAYWALL_MSG =
    'Unlock all 40 weeks of Baby Letters & future milestone previews with Blossom PRO.';
  const KICK_HISTORY_PAYWALL_MSG =
    'Unlock Unlimited Kick History ✨ across all 40 weeks with BellyHaven Blossom PRO.';

  const triggerHaptic = (pattern = 15) => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch (_) {
        // Ignore haptic API restrictions
      }
    }
  };

  let state = store.loadState();
  let careContacts = carePlan ? carePlan.loadCareContacts() : {
    doctorName: '',
    clinicName: '',
    doctorPhone: '',
    partnerName: '',
    partnerPhone: ''
  };
  let hospitalBagItems = carePlan ? carePlan.loadHospitalBag() : [];
  let birthPlan = birthPlanMod
    ? birthPlanMod.loadBirthPlan()
    : { selected: [], specialNotes: '', updatedAtMs: 0 };
  let wellnessState = prenatalTools
    ? prenatalTools.loadWellnessState()
    : { waterGoal: 8, customVitamins: [], days: {} };
  let scansState = prenatalTools ? prenatalTools.loadScansState() : {};
  let activeScanFilter = 'all';
  const expandedScanEditors = new Set();
  let ppState = postpartumMod
    ? postpartumMod.loadPostpartumState()
    : { enabled: false, birthDateIso: '', babyName: '', activeFeed: null, feeds: [], diapers: [], checkins: [] };
  let babyNamesList = vaultMod ? vaultMod.loadBabyNames() : [];
  let vaultPhotosCache = [];
  let activeVitalsTab = 'weight';
  let activeSafetyCategory = 'all';
  let activeNameFilter = 'all';
  let activeNameView = 'explore';
  let activeNameLetter = 'A';
  let selectedPpMood = '';
  let enteredPinBuffer = '';
  let onboardingStep = 1;
  let onboardingDraft = onboardingMod ? onboardingMod.loadOnboardingPrefs() : null;
  let referralState = referralMod
    ? referralMod.loadReferralState(undefined, store.loadUserName ? store.loadUserName() : '')
    : null;
  const PHOTO_VAULT_PAYWALL_MSG =
    'Unlock unlimited private Bump & Ultrasound Vault storage with BellyHaven Blossom PRO.';
  const BABY_NAMES_PAYWALL_MSG =
    'Unlock all 26 A–Z curated Baby Name letters (Girl, Boy & Neutral) with BellyHaven Blossom PRO.';
  const soundEngine = soundMod ? soundMod.createSoundEngine() : null;
  const speechReader = babyNotesMod ? babyNotesMod.createSpeechReader() : null;
  let confettiAnimationId = null;
  let activeNoteWeek = null;
  let gyroTiltController = null;
  let fiveOneOneRecheckTimerId = null;
  let selectedBlossomPlanId = 'onetime';
  let pendingBlossomAction = null;
  let freePreviewPrintGranted = false;
  let activeDateMode = state.profile.inputMode || 'lmp';
  let activeKickMode = 'session';
  let previewMilestoneWeek = null;
  let lastRenderedMilestoneWeek = null;
  const preloadedMilestoneUrls = new Set();
  let selectedMood = '';
  let selectedSymptoms = new Set();
  let selectedIntensity = '';
  let lastFiveOneOneClusterStartMs = null;
  let lastGeneratedDoctorQuestions = '';
  let isDoulaBusy = false;
  let deferredInstallPrompt = null;
  let timerIntervalId = null;
  let toastTimeoutId = null;
  let dateHighlightTimerId = null;

  const dom = {};

  function $(id) {
    return document.getElementById(id);
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function showToast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    clearTimeout(toastTimeoutId);
    toastTimeoutId = setTimeout(() => {
      dom.toast.hidden = true;
    }, 2800);
  }

  function cacheDom() {
    dom.headerStageBadge = $('header-stage-badge');
    dom.themeToggleBtn = $('theme-toggle-btn');
    dom.openSettingsBtn = $('open-settings-btn');

    // PWA Install Banner
    dom.installBanner = $('install-banner');
    dom.installAppBtn = $('install-app-btn');
    dom.dismissInstallBtn = $('dismiss-install-btn');

    dom.navButtons = Array.from(document.querySelectorAll('.nav-btn'));
    dom.tabPanels = {
      progress: $('tab-progress'),
      kicks: $('tab-kicks'),
      contractions: $('tab-contractions'),
      journal: $('tab-journal'),
      doula: $('tab-doula')
    };

    // Progress Dashboard, Milestones & Setup
    dom.progressGreetingBanner = $('progress-greeting-banner');
    dom.progressGreetingHeading = $('progress-greeting-heading');
    dom.progressGreetingSub = $('progress-greeting-sub');
    dom.liveWatchFlag = $('live-watch-flag');
    dom.liveWatchTime = $('live-watch-time');
    dom.liveWatchDate = $('live-watch-date');
    dom.liveWatchZone = $('live-watch-zone');
    dom.progressDashboardCard = $('progress-dashboard-card');
    dom.trimesterBadge = $('trimester-badge');
    dom.heroStagePill = $('hero-stage-pill');
    dom.progressRingFill = $('progress-ring-fill');
    dom.heroWeekTitle = $('hero-week-title');
    dom.heroPercentLabel = $('hero-percent-label');
    dom.heroSummaryLine = $('hero-summary-line');
    dom.heroCountdownLine = $('hero-countdown-line');

    dom.milestoneCard = $('milestone-card');
    dom.milestoneIllustration = $('milestone-illustration');
    dom.milestoneImage = $('milestone-image');
    dom.milestoneName = $('milestone-name');
    dom.milestonePrevWeek = $('milestone-prev-week');
    dom.milestoneWeekLabel = $('milestone-week-label');
    dom.milestoneNextWeek = $('milestone-next-week');
    dom.milestoneResetWeek = $('milestone-reset-week');
    dom.milestoneLength = $('milestone-length');
    dom.milestoneWeight = $('milestone-weight');
    dom.milestoneTip = $('milestone-tip');

    // A Note from Baby
    dom.babyNoteCard = $('baby-note-card');
    dom.babyNoteWeekPill = $('baby-note-week-pill');
    dom.browseAllWeeksBtn = $('browse-all-weeks-btn');
    dom.browseWeeksLockBadge = $('browse-weeks-lock-badge');
    dom.babyNoteWeekDrawer = $('baby-note-week-drawer');
    dom.babyNoteDrawerHint = $('baby-note-drawer-hint');
    dom.babyNoteCurrentWeekBtn = $('baby-note-current-week-btn');
    dom.babyNoteWeekPills = $('baby-note-week-pills');
    dom.babyNoteListenBtn = $('baby-note-listen-btn');
    dom.babyNoteListenLabel = $('baby-note-listen-label');
    dom.babyNoteTitle = $('baby-note-title');
    dom.babyNoteMessage = $('baby-note-message');
    dom.babyNoteSignoff = $('baby-note-signoff');

    dom.progressResults = $('progress-results');
    dom.eddVal = $('edd-val');
    dom.weeksVal = $('weeks-val');
    dom.trimesterVal = $('trimester-val');
    dom.lmpVal = $('lmp-val');

    dom.dateSetupCard = $('date-setup-card');
    dom.setupUserName = $('setup-user-name');
    dom.dateModeButtons = Array.from(document.querySelectorAll('[data-date-mode]'));
    dom.dateSetupForm = $('date-setup-form');
    dom.dateInputLabel = $('date-input-label');
    dom.primaryDateInput = $('primary-date-input');
    dom.cycleLengthInput = $('cycleLength');
    dom.dateError = $('date-error');
    dom.clearDateBtn = $('clear-date-btn');

    // Kicks
    dom.kickModeButtons = Array.from(document.querySelectorAll('[data-kick-mode]'));
    dom.kickSessionView = $('kick-session-view');
    dom.kickQuickView = $('kick-quick-view');
    dom.kickSessionTimer = $('kick-session-timer');
    dom.kickSessionCount = $('kick-session-count');
    dom.kickProgressFill = $('kick-progress-fill');
    dom.kickSessionTapBtn = $('kick-session-tap-btn');
    dom.kickUndoBtn = $('kick-undo-btn');
    dom.kickFinishBtn = $('kick-finish-btn');
    dom.kickDiscardBtn = $('kick-discard-btn');
    dom.kickTapLog = $('kick-tap-log');
    dom.quickKickCount = $('quick-kick-count');
    dom.quickKickAdd = $('quick-kick-add');
    dom.quickKickReset = $('quick-kick-reset');
    dom.clearKickHistoryBtn = $('clear-kick-history-btn');
    dom.kickSessionsList = $('kick-sessions-list');

    // Contractions & 5-1-1 Banner
    dom.contraction511Banner = $('contraction-511-banner');
    dom.contraction511Metrics = $('contraction-511-metrics');
    dom.callDoctorBtn = $('call-doctor-btn');
    dom.dismiss511Btn = $('dismiss-511-btn');
    dom.emergencyPhoneInline = $('emergency-phone-inline');
    dom.inlineDoctorPhone = $('inline-doctor-phone');
    dom.saveInlinePhoneBtn = $('save-inline-phone-btn');
    dom.contraction511DismissedPill = $('contraction-511-dismissed-pill');
    dom.reshow511Btn = $('reshow-511-btn');
    dom.contractionAnalyzerBar = $('contraction-analyzer-bar');
    dom.contractionAnalyzerText = $('contraction-analyzer-text');

    dom.contractionStatus = $('contraction-status');
    dom.contractionTimer = $('contraction-timer');
    dom.contractionIntensityGroup = $('contraction-intensity-group');
    dom.contractionToggleBtn = $('contraction-toggle-btn');
    dom.contrLastHourCount = $('contr-last-hour-count');
    dom.contrAvgDuration = $('contr-avg-duration');
    dom.contrAvgInterval = $('contr-avg-interval');
    dom.clearContractionsBtn = $('clear-contractions-btn');
    dom.contractionsList = $('contractions-list');

    // Journal, Report & Appointments
    dom.journalForm = $('journal-form');
    dom.journalDate = $('journal-date');
    dom.journalWeight = $('journal-weight');
    dom.journalBp = $('journal-bp');
    dom.journalMoodGroup = $('journal-mood-group');
    dom.journalSymptomsGroup = $('journal-symptoms-group');
    dom.journalNote = $('journal-note');
    dom.journalEntriesList = $('journal-entries-list');

    // Maternal Weight Tracker
    dom.weightTrackerCard = $('weight-tracker-card');
    dom.weightUnitGroup = $('weight-unit-group');
    dom.preWeightLabel = $('pre-weight-label');
    dom.heightLabel = $('height-label');
    dom.prePregnancyWeight = $('pre-pregnancy-weight');
    dom.maternalHeight = $('maternal-height');
    dom.bmiResultPill = $('bmi-result-pill');
    dom.acogRangeSummary = $('acog-range-summary');
    dom.weightChartContainer = $('weight-chart-container');
    dom.weightTrajectoryNote = $('weight-trajectory-note');
    dom.generateDoctorQuestionsBtn = $('generate-doctor-questions-btn');
    dom.aiDoctorQuestionsCard = $('ai-doctor-questions-card');
    dom.doctorQuestionsSource = $('doctor-questions-source');
    dom.aiDoctorQuestionsBody = $('ai-doctor-questions-body');
    dom.copyDoctorQuestionsBtn = $('copy-doctor-questions-btn');
    dom.openQuestionsInDoulaBtn = $('open-questions-in-doula-btn');
    dom.exportReportBtn = $('export-report-btn');
    dom.doctorReport = $('doctor-report');
    dom.dailyWellnessCard = $('daily-wellness-card');
    dom.dailyWellnessStreak = $('daily-wellness-streak');
    dom.dailyWellnessSummary = $('daily-wellness-summary');
    dom.hydrationCountLabel = $('hydration-count-label');
    dom.waterProgressFill = $('water-progress-fill');
    dom.waterDropletsGrid = $('water-droplets-grid');
    dom.waterMinusBtn = $('water-minus-btn');
    dom.waterPlusBtn = $('water-plus-btn');
    dom.vitaminsGrid = $('vitamins-grid');
    dom.customVitaminForm = $('custom-vitamin-form');
    dom.customVitaminInput = $('custom-vitamin-input');
    dom.progressNextScanText = $('progress-next-scan-text');
    dom.openScansTimelineBtn = $('open-scans-timeline-btn');
    dom.prenatalScansCard = $('prenatal-scans-card');
    dom.scansProgressPill = $('scans-progress-pill');
    dom.scansFilterGroup = $('scans-filter-group');
    dom.prenatalScansList = $('prenatal-scans-list');
    dom.exportAllAppointmentsIcsBtn = $('export-all-appointments-ics-btn');
    dom.appointmentForm = $('appointment-form');
    dom.apptTitle = $('appt-title');
    dom.apptDate = $('appt-date');
    dom.apptTime = $('appt-time');
    dom.apptNotes = $('appt-notes');
    dom.appointmentsList = $('appointments-list');

    // Postpartum Shell & Trackers
    dom.postpartumShell = $('postpartum-shell');
    dom.enterPostpartumBtn = $('enter-postpartum-btn');
    dom.exitPostpartumBtn = $('exit-postpartum-btn');
    dom.postpartumHeroTitle = $('postpartum-hero-title');
    dom.postpartumBabyName = $('postpartum-baby-name');
    dom.postpartumBirthDate = $('postpartum-birth-date');
    dom.postpartumAgePill = $('postpartum-age-pill');
    dom.postpartumGuideTitle = $('postpartum-guide-title');
    dom.postpartumGuideTip = $('postpartum-guide-tip');
    dom.postpartumTodayPill = $('postpartum-today-pill');
    dom.ppFeedTimerDisplay = $('pp-feed-timer-display');
    dom.ppFeedLeftBtn = $('pp-feed-left-btn');
    dom.ppFeedRightBtn = $('pp-feed-right-btn');
    dom.ppFeedStopBtn = $('pp-feed-stop-btn');
    dom.ppBottleForm = $('pp-bottle-form');
    dom.ppBottleMlInput = $('pp-bottle-ml-input');
    dom.ppDiaperSummary = $('pp-diaper-summary');
    dom.ppDiaperWetBtn = $('pp-diaper-wet-btn');
    dom.ppDiaperDirtyBtn = $('pp-diaper-dirty-btn');
    dom.ppDiaperBothBtn = $('pp-diaper-both-btn');
    dom.ppRecoveryMoodGroup = $('pp-recovery-mood-group');
    dom.ppCheckinForm = $('pp-checkin-form');
    dom.ppRecoveryNote = $('pp-recovery-note');
    dom.ppRecentLog = $('pp-recent-log');

    // Blood Pressure Chart & Vitals Tab Toggle
    dom.vitalsChartToggle = $('vitals-chart-toggle');
    dom.vitalsCardHeading = $('vitals-card-heading');
    dom.weightChartPanel = $('weight-chart-panel');
    dom.bpChartPanel = $('bp-chart-panel');
    dom.bpStatusPill = $('bp-status-pill');
    dom.bpPeakSummary = $('bp-peak-summary');
    dom.bpAlertBanner = $('bp-alert-banner');
    dom.bpAlertText = $('bp-alert-text');
    dom.bpCallDoctorBtn = $('bp-call-doctor-btn');
    dom.bpChartContainer = $('bp-chart-container');
    dom.bpTrajectoryNote = $('bp-trajectory-note');
    dom.bpReadingsList = $('bp-readings-list');

    // Toolkit Launchers & Modals (Safety Guide, Bump Vault, Baby Names, Privacy PIN)
    dom.openSafetyGuideBtn = $('open-safety-guide-btn');
    dom.qpSafetyGuide = $('qp-safety-guide');
    dom.safetyGuideModal = $('safety-guide-modal');
    dom.closeSafetyGuideBtn = $('close-safety-guide-btn');
    dom.safetySearchInput = $('safety-search-input');
    dom.safetyFilterGroup = $('safety-filter-group');
    dom.safetyResultsList = $('safety-results-list');

    dom.openPhotoVaultBtn = $('open-photo-vault-btn');
    dom.photoVaultTileCount = $('photo-vault-tile-count');
    dom.photoVaultModal = $('photo-vault-modal');
    dom.closePhotoVaultBtn = $('close-photo-vault-btn');
    dom.photoVaultLimitNote = $('photo-vault-limit-note');
    dom.vaultPhotoWeek = $('vault-photo-week');
    dom.vaultPhotoTag = $('vault-photo-tag');
    dom.vaultPhotoCaption = $('vault-photo-caption');
    dom.vaultPhotoInput = $('vault-photo-input');
    dom.vaultCameraInput = $('vault-camera-input');
    dom.photoVaultGrid = $('photo-vault-grid');

    dom.openBabyNamesBtn = $('open-baby-names-btn');
    dom.babyNamesTileCount = $('baby-names-tile-count');
    dom.babyNamesModal = $('baby-names-modal');
    dom.closeBabyNamesBtn = $('close-baby-names-btn');
    dom.babyNamesViewTabs = $('baby-names-view-tabs');
    dom.babyNamesTabExplore = $('baby-names-tab-explore');
    dom.babyNamesTabShortlist = $('baby-names-tab-shortlist');
    dom.babyNamesSavedBadge = $('baby-names-saved-badge');
    dom.babyNamesFilterGroup = $('baby-names-filter-group');
    dom.babyNamesExplorePanel = $('baby-names-explore-panel');
    dom.babyNamesSearchInput = $('baby-names-search-input');
    dom.babyNamesCustomJumpBtn = $('baby-names-custom-jump-btn');
    dom.babyNamesAlphaBar = $('baby-names-alpha-bar');
    dom.babyNamesExploreStatus = $('baby-names-explore-status');
    dom.babyNamesDirectoryList = $('baby-names-directory-list');
    dom.babyNamesShortlistPanel = $('baby-names-shortlist-panel');
    dom.babyNamesForm = $('baby-names-form');
    dom.babyNameInput = $('baby-name-input');
    dom.babyNameCategory = $('baby-name-category');
    dom.babyNameMeaning = $('baby-name-meaning');
    dom.shareBabyNamesBtn = $('share-baby-names-btn');
    dom.babyNamesList = $('baby-names-list');

    dom.pinStatusPill = $('pin-status-pill');
    dom.settingsPinInput = $('settings-pin-input');
    dom.savePinBtn = $('save-pin-btn');
    dom.lockAppNowBtn = $('lock-app-now-btn');
    dom.removePinBtn = $('remove-pin-btn');
    dom.pinLockOverlay = $('pin-lock-overlay');
    dom.pinLockError = $('pin-lock-error');
    dom.pinDotsDisplay = $('pin-dots-display');
    dom.pinKeypad = $('pin-keypad');

    // AI Doula Companion
    dom.doulaModeBadge = $('doula-mode-badge');
    dom.doulaClearBtn = $('doula-clear-btn');
    dom.doulaContextStrip = $('doula-context-strip');
    dom.doulaMessages = $('doula-messages');
    dom.doulaLoading = $('doula-loading');
    dom.doulaQuickPrompts = $('doula-quick-prompts');
    dom.qpBabySize = $('qp-baby-size');
    dom.qpFoodSafety = $('qp-food-safety');
    dom.qpSleepPos = $('qp-sleep-pos');
    dom.qpObQuestions = $('qp-ob-questions');
    dom.doulaForm = $('doula-form');
    dom.doulaInput = $('doula-input');
    dom.doulaSendBtn = $('doula-send-btn');

    // Settings Modal
    dom.settingsModal = $('settings-modal');
    dom.closeSettingsBtn = $('close-settings-btn');
    dom.settingsThemeGroup = $('settings-theme-group');
    dom.settingsThemeBadge = $('settings-theme-badge');
    dom.settingsLangGroup = $('settings-lang-group');
    dom.settingsLangBadge = $('settings-lang-badge');
    dom.settingsUserName = $('settings-user-name');
    dom.saveUserNameBtn = $('save-user-name-btn');
    dom.settingsDoctorPhone = $('settings-doctor-phone');
    dom.saveDoctorPhoneBtn = $('save-doctor-phone-btn');
    dom.openOnboardingBtn = $('open-onboarding-btn');
    dom.onboardingModal = $('onboarding-modal');
    dom.obBackBtn = $('ob-back-btn');
    dom.obStepBadge = $('ob-step-badge');
    dom.obSkipBtn = $('ob-skip-btn');
    dom.obProgressFill = $('ob-progress-fill');
    dom.obPrivacyCheckbox = $('ob-privacy-checkbox');
    dom.obNameInput = $('ob-name-input');
    dom.obStep3Heading = $('ob-step-3-heading');
    dom.obPregDateFields = $('ob-preg-date-fields');
    dom.obDateLabel = $('ob-date-label');
    dom.obDateInput = $('ob-date-input');
    dom.obPpDateFields = $('ob-pp-date-fields');
    dom.obBabyNameInput = $('ob-baby-name-input');
    dom.obBirthDateInput = $('ob-birth-date-input');
    dom.obDatePreviewPill = $('ob-date-preview-pill');
    dom.obGoalsGroup = $('ob-goals-group');
    dom.obNextBtn = $('ob-next-btn');

    dom.exportJsonBtn = $('export-json-btn');
    dom.importJsonInput = $('import-json-input');
    dom.exportCsvBtn = $('export-csv-btn');
    dom.resetAllBtn = $('reset-all-btn');
    dom.resetConfirmBox = $('reset-confirm-box');
    dom.confirmResetYes = $('confirm-reset-yes');
    dom.confirmResetNo = $('confirm-reset-no');

    dom.toast = $('toast');

    // Emergency & Care Plan
    dom.openCarePlanBtn = $('open-care-plan-btn');
    dom.dashboardBagPill = $('dashboard-bag-pill');
    dom.dashboardReadinessPill = $('dashboard-readiness-pill');
    dom.dashboardReadinessFill = $('dashboard-readiness-fill');
    dom.dashboardCareSummary = $('dashboard-care-summary');
    dom.dashboardOpenCarePlanBtn = $('dashboard-open-care-plan-btn');
    dom.dashboardCallDoctorLink = $('dashboard-call-doctor-link');
    dom.dashboardRedFlagsBtn = $('dashboard-red-flags-btn');

    dom.carePlanModal = $('care-plan-modal');
    dom.closeCarePlanBtn = $('close-care-plan-btn');
    dom.careJumpNav = $('care-jump-nav');
    dom.careJumpButtons = Array.from(document.querySelectorAll('[data-care-jump]'));
    dom.careSheetBody = $('care-sheet-body');

    dom.careContactsStatus = $('care-contacts-status');
    dom.careDoctorName = $('care-doctor-name');
    dom.careClinicName = $('care-clinic-name');
    dom.careDoctorPhone = $('care-doctor-phone');
    dom.carePartnerName = $('care-partner-name');
    dom.carePartnerPhone = $('care-partner-phone');
    dom.careCallDoctorLink = $('care-call-doctor-link');
    dom.careCallEmergencyLink = $('care-call-emergency-link');

    dom.hospitalBagProgressPill = $('hospital-bag-progress-pill');
    dom.hospitalBagProgressFill = $('hospital-bag-progress-fill');
    dom.hospitalBagCustomForm = $('hospital-bag-custom-form');
    dom.bagCustomItemInput = $('bag-custom-item-input');
    dom.bagCustomCategory = $('bag-custom-category');
    dom.hospitalBagGroups = $('hospital-bag-groups');

    dom.guideCallCareTeamLink = $('guide-call-care-team-link');
    dom.progressExportReportBtn = $('progress-export-report-btn');
    dom.careExportReportBtn = $('care-export-report-btn');

    // Luxury Edition: Sound Machine, Doctor Report Preview, Partner Share & Celebration
    dom.dashboardSoundStatus = $('dashboard-sound-status');
    dom.openSoundMachineBtn = $('open-sound-machine-btn');
    dom.timerOpenSoundBtn = $('timer-open-sound-btn');
    dom.openPartnerShareBtn = $('open-partner-share-btn');
    dom.soundActiveBar = $('sound-active-bar');
    dom.soundActiveLabel = $('sound-active-label');
    dom.soundBarOpenBtn = $('sound-bar-open-btn');
    dom.soundBarPauseBtn = $('sound-bar-pause-btn');

    dom.soundMachineModal = $('sound-machine-modal');
    dom.closeSoundModalBtn = $('close-sound-modal-btn');
    dom.soundModeGroup = $('sound-mode-group');
    dom.breathPacerStage = $('breath-pacer-stage');
    dom.breathPacerOrb = $('breath-pacer-orb');
    dom.breathCountdownNum = $('breath-countdown-num');
    dom.breathPhaseLabel = $('breath-phase-label');
    dom.soundPlayToggleBtn = $('sound-play-toggle-btn');
    dom.soundVolumeSlider = $('sound-volume-slider');
    dom.soundVolumeVal = $('sound-volume-val');
    dom.soundTimerGroup = $('sound-timer-group');
    dom.soundTimerDisplay = $('sound-timer-display');

    dom.reportPreviewModal = $('report-preview-modal');
    dom.closeReportPreviewBtn = $('close-report-preview-btn');
    dom.reportPreviewBody = $('report-preview-body');
    dom.printDoctorReportBtn = $('print-doctor-report-btn');
    dom.dismissReportPreviewBtn = $('dismiss-report-preview-btn');

    dom.partnerShareModal = $('partner-share-modal');
    dom.closePartnerShareBtn = $('close-partner-share-btn');
    dom.partnerUpdateText = $('partner-update-text');
    dom.partnerDownloadCardBtn = $('partner-download-card-btn');
    dom.partnerNativeShareBtn = $('partner-native-share-btn');
    dom.openKeepsakeBookBtn = $('open-keepsake-book-btn');
    dom.partnerSmsLink = $('partner-sms-link');
    dom.partnerWhatsappLink = $('partner-whatsapp-link');
    dom.partnerMessengerBtn = $('partner-messenger-btn');
    dom.partnerInstagramBtn = $('partner-instagram-btn');
    dom.partnerEmailLink = $('partner-email-link');
    dom.partnerCopyBtn = $('partner-copy-btn');
    dom.partnerRefreshDraftBtn = $('partner-refresh-draft-btn');

    dom.celebrationModal = $('celebration-modal');
    dom.confettiCanvas = $('confetti-canvas');
    dom.celebrationBadge = $('celebration-badge');
    dom.celebrationTitle = $('celebration-title');
    dom.celebrationSubtitle = $('celebration-subtitle');
    dom.celebrationShareBtn = $('celebration-share-btn');
    dom.closeCelebrationBtn = $('close-celebration-btn');

    // Interactive Birth Plan Builder
    dom.dashboardBirthPlanPill = $('dashboard-birth-plan-pill');
    dom.dashboardBirthPlanSummary = $('dashboard-birth-plan-summary');
    dom.dashboardOpenBirthPlanBtn = $('dashboard-open-birth-plan-btn');
    dom.dashboardExportBirthPlanBtn = $('dashboard-export-birth-plan-btn');
    dom.careBirthPlanPill = $('care-birth-plan-pill');
    dom.careBirthPlanSummary = $('care-birth-plan-summary');
    dom.careOpenBirthPlanBtn = $('care-open-birth-plan-btn');
    dom.careExportBirthPlanBtn = $('care-export-birth-plan-btn');
    dom.birthPlanModal = $('birth-plan-modal');
    dom.closeBirthPlanBtn = $('close-birth-plan-btn');
    dom.birthPlanCountPill = $('birth-plan-count-pill');
    dom.birthPlanCategories = $('birth-plan-categories');
    dom.birthPlanNotes = $('birth-plan-notes');
    dom.birthPlanSaveStatus = $('birth-plan-save-status');
    dom.exportBirthPlanPdfBtn = $('export-birth-plan-pdf-btn');
    dom.resetBirthPlanBtn = $('reset-birth-plan-btn');

    // BellyHaven Blossom Paywall & Settings Status
    dom.settingsBlossomCard = $('settings-blossom-card');
    dom.settingsBlossomBadge = $('settings-blossom-badge');
    dom.settingsBlossomDesc = $('settings-blossom-desc');
    dom.settingsUpgradeBlossomBtn = $('settings-upgrade-blossom-btn');
    dom.blossomPaywallModal = $('blossom-paywall-modal');
    dom.closeBlossomBtn = $('close-blossom-btn');
    dom.blossomTriggerNote = $('blossom-trigger-note');
    dom.blossomPlanSelector = $('blossom-plan-selector');
    dom.blossomPlanMonthly = $('blossom-plan-monthly');
    dom.blossomPlanOnetime = $('blossom-plan-onetime');
    dom.blossomOnetimeBadge = $('blossom-onetime-badge');
    dom.blossomOnetimeStrike = $('blossom-onetime-strike');
    dom.blossomOnetimePrice = $('blossom-onetime-price');
    dom.blossomOnetimeTerm = $('blossom-onetime-term');
    dom.blossomOnetimeDaily = $('blossom-onetime-daily');
    dom.blossomOnetimeDesc = $('blossom-onetime-desc');
    dom.blossomReferralBarQuote = $('blossom-referral-bar-quote');
    dom.blossomReferralBarText = $('blossom-referral-bar-text');
    dom.blossomOpenReferralBtn = $('blossom-open-referral-btn');
    dom.blossomCheckoutSummary = $('blossom-checkout-summary');
    dom.paypalStatusNote = $('paypal-status-note');
    dom.paypalButtonContainer = $('paypal-button-container');
    dom.blossomMaybeLaterBtn = $('blossom-maybe-later-btn');

    // Share App & Refer Friends Modal
    dom.openReferralBtn = $('open-referral-btn');
    dom.settingsReferBtn = $('settings-refer-btn');
    dom.referralModal = $('referral-modal');
    dom.closeReferralBtn = $('close-referral-btn');
    dom.refHeroQuote = $('ref-hero-quote');
    dom.refInboundBadge = $('ref-inbound-badge');
    dom.refMyCodeVal = $('ref-my-code-val');
    dom.refShareUrlInput = $('ref-share-url-input');
    dom.refCopyLinkBtn = $('ref-copy-link-btn');
    dom.refNativeShareBtn = $('ref-native-share-btn');
    dom.refSmsLink = $('ref-sms-link');
    dom.refWhatsappLink = $('ref-whatsapp-link');
    dom.refMessengerBtn = $('ref-messenger-btn');
    dom.refInstagramBtn = $('ref-instagram-btn');
    dom.refEmailLink = $('ref-email-link');
    dom.refCopyMsgBtn = $('ref-copy-msg-btn');
    dom.refTierBuddy = $('ref-tier-buddy');
    dom.refTierBuddyBadge = $('ref-tier-buddy-badge');
    dom.refTierOne = $('ref-tier-one');
    dom.refTierOneBadge = $('ref-tier-one-badge');
    dom.refTierThree = $('ref-tier-three');
    dom.refTierThreeBadge = $('ref-tier-three-badge');
    dom.refUseOfferBtn = $('ref-use-offer-btn');
  }

  function persist() {
    store.saveState(state);
  }

  function getCurrentStats() {
    if (!state.profile.dateStr) return null;
    return calc.calculatePregnancyStats({
      mode: state.profile.inputMode,
      dateStr: state.profile.dateStr,
      cycleLength: state.profile.cycleLength
    });
  }

  /* ---------------- MILESTONE VISUALS & FALLBACKS ---------------- */

  function getMilestoneSvgDataUri(iconKey) {
    const shapes = {
      seed: '<circle cx="32" cy="34" r="7" fill="#b5838d"/><circle cx="30" cy="32" r="2" fill="#f7dcde"/><path d="M32 23c0-5 5-9 10-8-1 5-5 8-10 8z" fill="#7fa98f"/>',
      berry: '<circle cx="26" cy="34" r="7" fill="#d97282"/><circle cx="38" cy="34" r="7" fill="#e5989b"/><circle cx="32" cy="26" r="7" fill="#c95d6c"/><circle cx="32" cy="40" r="7" fill="#c95d6c"/><path d="M26 20c4 3 8 3 12 0-4-4-8-4-12 0z" fill="#7fa98f"/>',
      plum: '<ellipse cx="32" cy="34" rx="14" ry="16" fill="#9c6b86"/><ellipse cx="27" cy="29" rx="3" ry="6" fill="#be8fa8" opacity="0.6"/><path d="M32 18c2-4 7-6 10-4-2 4-6 5-10 4z" fill="#7fa98f"/>',
      citrus: '<circle cx="32" cy="34" r="16" fill="#f3c677"/><circle cx="32" cy="34" r="12" fill="#f9dc9c"/><path d="M32 18c3-4 8-4 10-1-3 3-7 3-10 1z" fill="#7fa98f"/>',
      apple: '<path d="M32 22c-8-4-17 3-15 15 2 10 8 15 15 13 7 2 13-3 15-13 2-12-7-19-15-15z" fill="#e07a7d"/><path d="M32 21c0-5 4-9 9-8-1 5-4 8-9 8z" fill="#7fa98f"/>',
      avocado: '<path d="M32 14c-8 0-15 13-15 24 0 8 7 14 15 14s15-6 15-14c0-11-7-24-15-24z" fill="#7fa98f"/><path d="M32 18c-6 0-11 10-11 20 0 6 5 10 11 10s11-4 11-10c0-10-5-20-11-20z" fill="#dce8b6"/><circle cx="32" cy="39" r="6.5" fill="#9d6b53"/>',
      banana: '<path d="M18 40c8 10 26 8 31-10 1-4-2-7-4-4-4 12-16 14-24 8-3-2-5 3-3 6z" fill="#f2cf66"/><path d="M46 21l3-4" stroke="#8a6d3b" stroke-width="3" stroke-linecap="round"/>',
      corn: '<ellipse cx="32" cy="33" rx="9" ry="18" fill="#f3cf63"/><path d="M23 30c-5 6-4 16 4 21-1-8 1-14 5-20-3-2-6-2-9-1z" fill="#7fa98f"/><path d="M41 30c5 6 4 16-4 21 1-8-1-14-5-20 3-2 6-2 9-1z" fill="#6b967b"/><line x1="27" y1="24" x2="37" y2="24" stroke="#d9aa38" stroke-width="1.5"/><line x1="26" y1="30" x2="38" y2="30" stroke="#d9aa38" stroke-width="1.5"/><line x1="27" y1="36" x2="37" y2="36" stroke="#d9aa38" stroke-width="1.5"/>',
      squash: '<path d="M32 18c-6 0-9 5-8 12-4 3-7 8-6 14 1 6 7 9 14 9s13-3 14-9c1-6-2-11-6-14 1-7-2-12-8-12z" fill="#e6a66b"/><path d="M32 18v-5" stroke="#7c8c62" stroke-width="3" stroke-linecap="round"/>',
      melon: '<circle cx="32" cy="33" r="17" fill="#c9dcac"/><path d="M22 20c5 9 5 18 0 26M32 16v34M42 20c-5 9-5 18 0 26" fill="none" stroke="#9db87b" stroke-width="2"/>',
      eggplant: '<path d="M34 18c-6 0-9 8-12 16-3 7 1 16 10 17 9 1 14-6 12-16-2-9-4-17-10-17z" fill="#7b5882"/><path d="M27 20c3-4 11-4 13 1-4 2-9 2-13-1z" fill="#7fa98f"/><path d="M33 17v-5" stroke="#6b967b" stroke-width="3" stroke-linecap="round"/>',
      pineapple: '<path d="M24 22l4-10 4 7 4-7 4 10z" fill="#6b967b"/><ellipse cx="32" cy="37" rx="13" ry="15" fill="#e8ba55"/><path d="M23 31l18 12M23 43l18-12" stroke="#c99332" stroke-width="1.6"/>',
      papaya: '<ellipse cx="32" cy="34" rx="13" ry="17" fill="#f09c67"/><ellipse cx="32" cy="34" rx="8" ry="12" fill="#f7c496"/><circle cx="32" cy="31" r="1.7" fill="#4a4e69"/><circle cx="30" cy="35" r="1.7" fill="#4a4e69"/><circle cx="34" cy="36" r="1.7" fill="#4a4e69"/><circle cx="32" cy="39" r="1.7" fill="#4a4e69"/>',
      watermelon: '<circle cx="32" cy="33" r="18" fill="#6d9c7a"/><path d="M16 33a16 16 0 0 0 32 0z" fill="#e57a84"/><circle cx="27" cy="38" r="1.4" fill="#4a4e69"/><circle cx="32" cy="40" r="1.4" fill="#4a4e69"/><circle cx="37" cy="38" r="1.4" fill="#4a4e69"/>'
    };

    const inner = shapes[iconKey] || shapes.berry;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${inner}</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function preloadMilestoneImage(week) {
    if (week < 4 || week > 42) return;
    const url = calc.getMilestone(week).imageUrl;
    if (!url || preloadedMilestoneUrls.has(url)) return;
    preloadedMilestoneUrls.add(url);
    const img = new Image();
    img.src = url;
  }

  /* ---------------- TAB NAVIGATION ---------------- */

  function switchTab(tabKey) {
    if (!dom.tabPanels[tabKey]) return;

    if (tabKey !== 'progress' && speechReader && speechReader.isSpeaking()) {
      speechReader.stop();
      setBabyNoteListenState(false);
    }

    dom.navButtons.forEach((btn) => {
      const isSelected = btn.dataset.tab === tabKey;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });

    Object.entries(dom.tabPanels).forEach(([key, panel]) => {
      panel.hidden = key !== tabKey;
    });
  }

  /* ---------------- PROGRESS & MILESTONES ---------------- */

  function updateDateModeUI(mode) {
    activeDateMode = mode === 'edd' ? 'edd' : 'lmp';

    dom.dateModeButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.dateMode === activeDateMode);
    });

    const today = new Date();
    if (activeDateMode === 'edd') {
      dom.dateInputLabel.textContent = 'Estimated Due Date (EDD)';
      dom.primaryDateInput.min = calc.formatLocalDateISO(calc.addCalendarDays(today, -28));
      dom.primaryDateInput.max = calc.formatLocalDateISO(calc.addCalendarDays(today, 290));
    } else {
      dom.dateInputLabel.textContent = 'Last Menstrual Period (LMP)';
      dom.primaryDateInput.min = calc.formatLocalDateISO(calc.addCalendarDays(today, -calc.MAX_VALID_GESTATION_DAYS));
      dom.primaryDateInput.max = calc.formatLocalDateISO(today);
    }

    const stats = getCurrentStats();
    if (stats && stats.valid) {
      dom.primaryDateInput.value = activeDateMode === 'edd' ? stats.eddIso : stats.lmpIso;
    }
    dom.dateError.hidden = true;
  }

  function formatCountdown(stats) {
    if (stats.isDueToday) return 'Due today!';
    if (stats.isPastDue) {
      const over = Math.abs(stats.daysRemaining);
      return `${over} day${over === 1 ? '' : 's'} past EDD`;
    }
    return `${stats.daysRemaining} day${stats.daysRemaining === 1 ? '' : 's'} remaining`;
  }

  function isBlossomPro() {
    try {
      if (typeof localStorage !== 'undefined') {
        const proFlag = localStorage.getItem('bellyhaven_pro');
        if (proFlag === 'true') return true;
        if (proFlag === 'false') return false;
      }
    } catch (_) {
      // Ignore restricted storage access
    }
    return Boolean(blossomMod && blossomMod.isBlossomUnlocked());
  }

  function getCurrentMilestoneWeek(stats) {
    const raw = stats && Number.isFinite(stats.weeks) ? stats.weeks : 4;
    return Math.max(4, Math.min(42, raw));
  }

  function getCurrentBabyNoteWeek(stats) {
    const raw = stats && Number.isFinite(stats.weeks) ? stats.weeks : 4;
    return Math.max(4, Math.min(40, raw));
  }

  function renderMilestoneCard(currentWeek) {
    const pro = isBlossomPro();
    const clampedCurrent = Math.max(0, Math.min(42, currentWeek));
    const currentMin4 = Math.max(4, clampedCurrent);
    if (!pro && previewMilestoneWeek !== null && previewMilestoneWeek !== currentMin4) {
      previewMilestoneWeek = null;
    }
    const shownWeek = previewMilestoneWeek !== null ? previewMilestoneWeek : clampedCurrent;
    const milestone = calc.getMilestone(shownWeek);
    const hasWeekChanged =
      lastRenderedMilestoneWeek !== null && lastRenderedMilestoneWeek !== shownWeek;

    if (hasWeekChanged && dom.milestoneCard) {
      const directionShift = shownWeek > lastRenderedMilestoneWeek ? '8px' : '-8px';
      dom.milestoneCard.style.setProperty('--milestone-shift', directionShift);
      dom.milestoneCard.classList.remove('is-transitioning');
      void dom.milestoneCard.offsetWidth;
      dom.milestoneCard.classList.add('is-transitioning');
    }

    dom.milestoneWeekLabel.textContent = `Week ${shownWeek}`;
    dom.milestoneName.textContent = milestone.name;
    dom.milestoneLength.textContent = milestone.length;
    dom.milestoneWeight.textContent = milestone.weight;
    dom.milestoneTip.textContent = milestone.tip;

    if (dom.milestoneImage) {
      const nextSrc = milestone.imageUrl || getMilestoneSvgDataUri(milestone.icon);
      dom.milestoneImage.dataset.fallbackIcon = milestone.icon || 'berry';
      delete dom.milestoneImage.dataset.fallbackApplied;
      if (dom.milestoneImage.getAttribute('src') !== nextSrc) {
        dom.milestoneImage.src = nextSrc;
      }
      dom.milestoneImage.alt = `Week ${shownWeek}: ${milestone.name} baby size illustration`;
    }

    lastRenderedMilestoneWeek = shownWeek;
    if (pro) {
      preloadMilestoneImage(shownWeek - 1);
      preloadMilestoneImage(shownWeek + 1);
    }

    const stepperEl = dom.milestonePrevWeek ? dom.milestonePrevWeek.closest('.week-stepper') : null;
    if (stepperEl) {
      stepperEl.classList.toggle('is-pro-locked', !pro);
    }
    dom.milestonePrevWeek.disabled = shownWeek <= 4;
    dom.milestoneNextWeek.disabled = shownWeek >= 42;
    dom.milestonePrevWeek.setAttribute(
      'aria-label',
      pro ? 'Previous week' : 'Previous week (Unlock with Blossom PRO)'
    );
    dom.milestoneNextWeek.setAttribute(
      'aria-label',
      pro ? 'Next week' : 'Next week (Unlock with Blossom PRO)'
    );
    dom.milestoneResetWeek.hidden =
      !pro || previewMilestoneWeek === null || previewMilestoneWeek === currentMin4;

    renderBabyNoteCard(shownWeek);
  }

  function getCycleInputOrDefault() {
    const parsed = parseInt(dom.cycleLengthInput.value, 10);
    return (!isNaN(parsed) && parsed >= 20 && parsed <= 45) ? parsed : 28;
  }

  function getSavedUserName() {
    if (store && typeof store.loadUserName === 'function') {
      return store.loadUserName();
    }
    try {
      return String(localStorage.getItem('bellyhaven_user_name') || '').trim().slice(0, 40);
    } catch (_) {
      return '';
    }
  }

  function saveUserNamePreference(rawName) {
    if (store && typeof store.saveUserName === 'function') {
      return store.saveUserName(rawName);
    }
    const clean = String(rawName || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    try {
      if (clean) {
        localStorage.setItem('bellyhaven_user_name', clean);
      } else {
        localStorage.removeItem('bellyhaven_user_name');
      }
    } catch (_) {}
    return clean;
  }

  function getTimeBasedGreeting(name, now = new Date()) {
    const clean = (store && typeof store.sanitizeUserName === 'function')
      ? store.sanitizeUserName(name)
      : String(name || '').trim().slice(0, 40);
    if (!clean) {
      return 'Hello, Mama 💕';
    }
    const hour = (now instanceof Date ? now : new Date()).getHours();
    if (hour >= 5 && hour < 12) {
      return `Good morning, ${clean} 🌸`;
    }
    if (hour >= 12 && hour < 17) {
      return `Good afternoon, ${clean} ✨`;
    }
    return `Good evening, ${clean} 💕`;
  }

  function syncUserNameInputs(name = getSavedUserName()) {
    if (dom.setupUserName && dom.setupUserName.value !== name) {
      dom.setupUserName.value = name;
    }
    if (dom.settingsUserName && dom.settingsUserName.value !== name) {
      dom.settingsUserName.value = name;
    }
  }

  function renderGreetingBanner() {
    if (!dom.progressGreetingHeading) return;
    const name = getSavedUserName();
    dom.progressGreetingHeading.textContent = getTimeBasedGreeting(name);
  }

  function renderProgress() {
    const normalizedCycle = calc.normalizeCycleLength(state.profile.cycleLength || 28);
    state.profile.cycleLength = normalizedCycle;
    dom.cycleLengthInput.value = normalizedCycle;
    renderGreetingBanner();
    syncUserNameInputs();

    if (ppState && ppState.enabled) {
      dom.progressDashboardCard.hidden = true;
      dom.milestoneCard.hidden = true;
      if (dom.babyNoteCard) dom.babyNoteCard.hidden = true;
      dom.progressResults.hidden = true;
      if (dom.dateSetupCard) dom.dateSetupCard.hidden = true;
      if (dom.postpartumShell) dom.postpartumShell.hidden = false;
      if (speechReader && speechReader.isSpeaking()) {
        speechReader.stop();
        setBabyNoteListenState('idle');
      }
      const ppAge = postpartumMod
        ? postpartumMod.computePostpartumAge(ppState.birthDateIso)
        : { valid: false, ageLabel: 'Postpartum' };
      dom.headerStageBadge.textContent = ppAge.valid ? ppAge.ageLabel : 'Postpartum';
      renderPostpartumMode();
      renderWeightTracker();
      renderBpTracker();
      renderDailyWellness();
      renderPrenatalScans();
      return;
    }

    if (dom.postpartumShell) dom.postpartumShell.hidden = true;
    if (dom.dateSetupCard) dom.dateSetupCard.hidden = false;

    const stats = getCurrentStats();

    if (!stats || !stats.valid) {
      dom.progressDashboardCard.hidden = true;
      dom.milestoneCard.hidden = true;
      if (dom.babyNoteCard) dom.babyNoteCard.hidden = true;
      if (speechReader && speechReader.isSpeaking()) {
        speechReader.stop();
        setBabyNoteListenState(false);
      }
      dom.progressResults.hidden = true;
      lastRenderedMilestoneWeek = null;
      dom.headerStageBadge.textContent = 'Set date';
      if (state.profile.dateStr) {
        dom.primaryDateInput.value = state.profile.dateStr;
      }
      renderWeightTracker();
      renderDailyWellness();
      renderPrenatalScans();
      return;
    }

    dom.primaryDateInput.value = activeDateMode === 'edd' ? stats.eddIso : stats.lmpIso;
    dom.headerStageBadge.textContent = stats.stageLabel;

    // Dashboard Hero Card (displayed above details)
    dom.trimesterBadge.textContent = stats.trimester.label;
    dom.heroStagePill.textContent = stats.stageLabel;
    dom.heroWeekTitle.textContent = `Week ${stats.weeks}`;
    dom.heroPercentLabel.textContent = `${stats.progressPercent}% of 40w`;
    dom.heroSummaryLine.textContent = `Week ${stats.weeks} (${stats.progressPercent}%)`;
    dom.heroCountdownLine.textContent = formatCountdown(stats);

    const offset = RING_CIRCUMFERENCE * (1 - stats.progressPercentExact / 100);
    dom.progressRingFill.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    dom.progressRingFill.style.strokeDashoffset = String(offset);

    // Gestational Details Card
    dom.eddVal.textContent = stats.eddFormatted;
    dom.weeksVal.textContent = stats.stageLabel;
    dom.trimesterVal.textContent = stats.trimester.label;
    dom.lmpVal.textContent = calc.formatReadableDate(stats.lmp);

    dom.progressDashboardCard.hidden = false;
    dom.milestoneCard.hidden = false;
    if (dom.babyNoteCard) dom.babyNoteCard.hidden = false;
    dom.progressResults.hidden = false;
    renderMilestoneCard(stats.weeks);
    renderWeightTracker();
    renderDailyWellness();
    renderPrenatalScans();
  }

  function handleDateSubmit(event) {
    event.preventDefault();
    const dateStr = dom.primaryDateInput.value;
    const cycleLength = getCycleInputOrDefault();
    dom.cycleLengthInput.value = cycleLength;

    const stats = calc.calculatePregnancyStats({
      mode: activeDateMode,
      dateStr,
      cycleLength
    });

    if (!stats.valid) {
      dom.dateError.textContent = stats.error;
      dom.dateError.hidden = false;
      return;
    }

    dom.dateError.hidden = true;
    state.profile.inputMode = activeDateMode;
    state.profile.dateStr = dateStr;
    state.profile.cycleLength = cycleLength;
    if (dom.setupUserName) {
      saveUserNamePreference(dom.setupUserName.value);
      syncUserNameInputs();
    }
    if (onboardingMod) {
      onboardingMod.markOnboardingDone(true);
      if (dom.onboardingModal) dom.onboardingModal.hidden = true;
    }
    previewMilestoneWeek = null;
    lastRenderedMilestoneWeek = null;
    persist();
    renderProgress();
    renderDoulaContextAndPrompts();
    showToast('Progress updated');
    checkMilestoneCelebration(stats);
  }

  function handleClearDate() {
    state.profile.dateStr = '';
    state.profile.cycleLength = 28;
    saveUserNamePreference('');
    syncUserNameInputs('');
    dom.primaryDateInput.value = '';
    dom.cycleLengthInput.value = 28;
    dom.dateError.hidden = true;
    if (dom.babyNoteWeekDrawer) {
      dom.babyNoteWeekDrawer.hidden = true;
    }
    if (dom.browseAllWeeksBtn) {
      dom.browseAllWeeksBtn.setAttribute('aria-expanded', 'false');
    }
    previewMilestoneWeek = null;
    lastRenderedMilestoneWeek = null;
    persist();
    renderProgress();
    renderDoulaContextAndPrompts();
    showToast('Date cleared');
  }

  /* ---------------- KICK COUNTER ---------------- */

  function switchKickMode(mode) {
    activeKickMode = mode === 'quick' ? 'quick' : 'session';
    dom.kickModeButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.kickMode === activeKickMode);
    });
    dom.kickSessionView.hidden = activeKickMode !== 'session';
    dom.kickQuickView.hidden = activeKickMode !== 'quick';
  }

  function renderKickSession() {
    const active = state.kicks.activeSession;
    const count = active ? active.tapTimestampsMs.length : 0;
    const elapsedSec = active ? Math.max(0, Math.floor((Date.now() - active.startedAtMs) / 1000)) : 0;

    dom.kickSessionTimer.textContent = calc.formatDurationSeconds(elapsedSec);
    dom.kickSessionCount.textContent = `${count} / ${KICK_TARGET}`;
    dom.kickProgressFill.style.width = `${Math.min(100, (count / KICK_TARGET) * 100)}%`;

    dom.kickUndoBtn.disabled = count === 0;
    dom.kickFinishBtn.disabled = count === 0;
    dom.kickDiscardBtn.disabled = !active;

    dom.kickTapLog.innerHTML = '';
    if (active && active.tapTimestampsMs.length > 0) {
      const recentTaps = active.tapTimestampsMs.slice(-8).reverse();
      recentTaps.forEach((ts, idx) => {
        const number = active.tapTimestampsMs.length - idx;
        const timeStr = new Date(ts).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        dom.kickTapLog.appendChild(createEl('span', 'tap-chip', `#${number} · ${timeStr}`));
      });
    }
  }

  function renderQuickKicks() {
    dom.quickKickCount.textContent = String(state.kicks.quickCount);
  }

  function createKickHistoryItem(sess, options = {}) {
    const locked = Boolean(options.locked);
    const item = createEl('div', locked ? 'history-item is-locked-history' : 'history-item');
    const main = createEl('div', 'history-item-main');
    const title = createEl(
      'div',
      'history-item-title',
      `${sess.count} movement${sess.count === 1 ? '' : 's'} in ${calc.formatDurationWords(sess.durationSec)}`
    );
    const metaText = new Date(sess.startedAtMs).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    main.appendChild(title);
    main.appendChild(createEl('div', 'history-item-meta', metaText));
    item.appendChild(main);

    if (!locked) {
      const delBtn = createEl('button', 'delete-item-btn', '×');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Delete kick session');
      delBtn.addEventListener('click', () => {
        state.kicks.sessions = state.kicks.sessions.filter((s) => s.id !== sess.id);
        persist();
        renderKickHistory();
      });
      item.appendChild(delBtn);
    }

    return item;
  }

  function renderKickHistory() {
    const list = dom.kickSessionsList;
    list.innerHTML = '';
    const sessions = state.kicks.sessions;
    dom.clearKickHistoryBtn.hidden = sessions.length === 0;

    if (sessions.length === 0) {
      list.appendChild(createEl('div', 'empty-state', 'No saved kick sessions yet.'));
      return;
    }

    const pro = isBlossomPro();
    if (pro || sessions.length <= FREE_KICK_HISTORY_LIMIT) {
      sessions.forEach((sess) => {
        list.appendChild(createKickHistoryItem(sess, { locked: false }));
      });
      return;
    }

    const recentSessions = sessions.slice(0, FREE_KICK_HISTORY_LIMIT);
    const lockedSessions = sessions.slice(FREE_KICK_HISTORY_LIMIT);

    recentSessions.forEach((sess) => {
      list.appendChild(createKickHistoryItem(sess, { locked: false }));
    });

    const lockedWrap = createEl('div', 'kick-history-locked-wrap');
    const blurredItems = createEl('div', 'kick-history-locked-items');
    blurredItems.setAttribute('aria-hidden', 'true');
    lockedSessions.forEach((sess) => {
      blurredItems.appendChild(createKickHistoryItem(sess, { locked: true }));
    });

    const overlay = createEl('div', 'kick-history-lock-overlay');
    const lockNote = createEl(
      'p',
      'kick-history-lock-note',
      `🔒 ${lockedSessions.length} earlier session${lockedSessions.length === 1 ? '' : 's'} blurred on Free tier`
    );
    const unlockBtn = createEl('button', 'btn blossom-cta-btn kick-unlock-btn', 'Unlock Unlimited Kick History ✨');
    unlockBtn.type = 'button';
    unlockBtn.id = 'unlock-kick-history-btn';
    unlockBtn.addEventListener('click', () => {
      openBlossomPaywall(KICK_HISTORY_PAYWALL_MSG);
    });

    overlay.appendChild(lockNote);
    overlay.appendChild(unlockBtn);
    if (referralMod) {
      overlay.appendChild(createEl('p', 'pro-discount-hint', referralMod.getShortDiscountHint(referralState)));
    }
    lockedWrap.appendChild(blurredItems);
    lockedWrap.appendChild(overlay);
    list.appendChild(lockedWrap);
  }

  function handleKickSessionTap() {
    const now = Date.now();
    if (!state.kicks.activeSession) {
      state.kicks.activeSession = {
        id: store.createId('kick_sess'),
        startedAtMs: now,
        tapTimestampsMs: []
      };
    }
    state.kicks.activeSession.tapTimestampsMs.push(now);
    triggerHaptic(15);
    persist();
    ensureLiveTicker();
    renderKickSession();

    if (state.kicks.activeSession.tapTimestampsMs.length === KICK_TARGET) {
      showToast('10 movements reached!');
    }
  }

  function handleKickUndo() {
    if (!state.kicks.activeSession || state.kicks.activeSession.tapTimestampsMs.length === 0) return;
    state.kicks.activeSession.tapTimestampsMs.pop();
    if (state.kicks.activeSession.tapTimestampsMs.length === 0) {
      state.kicks.activeSession = null;
    }
    persist();
    ensureLiveTicker();
    renderKickSession();
  }

  function handleKickFinish() {
    const active = state.kicks.activeSession;
    if (!active || active.tapTimestampsMs.length === 0) return;
    if (state.kicks.sessions.length >= FREE_KICK_HISTORY_LIMIT && !isBlossomPro()) {
      openBlossomPaywall(KICK_HISTORY_PAYWALL_MSG, () => handleKickFinish());
      return;
    }
    const endedAtMs = Date.now();
    const durationSec = Math.max(1, Math.round((endedAtMs - active.startedAtMs) / 1000));
    state.kicks.sessions.unshift({
      id: active.id,
      startedAtMs: active.startedAtMs,
      endedAtMs,
      count: active.tapTimestampsMs.length,
      durationSec
    });
    state.kicks.sessions = state.kicks.sessions.slice(0, 100);
    state.kicks.activeSession = null;
    persist();
    ensureLiveTicker();
    renderKickSession();
    renderKickHistory();
    showToast('Kick session saved');
  }

  function handleKickDiscard() {
    state.kicks.activeSession = null;
    persist();
    ensureLiveTicker();
    renderKickSession();
  }

  /* ---------------- CONTRACTION TIMER & 5-1-1 ENGINE ---------------- */

  function renderContractionTimer() {
    const activeStart = state.contractions.activeStartMs;
    const isRecording = Number.isFinite(activeStart);

    if (isRecording) {
      const elapsedSec = Math.max(0, Math.floor((Date.now() - activeStart) / 1000));
      dom.contractionTimer.textContent = calc.formatDurationSeconds(elapsedSec);
      dom.contractionStatus.textContent = 'Timing contraction...';
      dom.contractionStatus.classList.add('is-active');
      dom.contractionToggleBtn.textContent = 'Stop Contraction';
      dom.contractionToggleBtn.classList.add('is-recording');
    } else {
      dom.contractionTimer.textContent = '00:00';
      dom.contractionStatus.textContent = 'Ready to time';
      dom.contractionStatus.classList.remove('is-active');
      dom.contractionToggleBtn.textContent = 'Start Contraction';
      dom.contractionToggleBtn.classList.remove('is-recording');
    }
  }

  function renderFiveOneOneAlert(stats) {
    const info = stats.fiveOneOne || {};
    if (dom.contractionAnalyzerBar && dom.contractionAnalyzerText) {
      dom.contractionAnalyzerBar.dataset.phase = info.analyzerPhase || 'idle';
      dom.contractionAnalyzerText.textContent =
        info.analyzerText || 'Log contractions to monitor for an active 5-1-1 pattern.';
    }

    const match = Boolean(info.isMatch);
    if (!match) {
      lastFiveOneOneClusterStartMs = null;
      dom.contraction511Banner.hidden = true;
      dom.contraction511DismissedPill.hidden = true;
      dom.emergencyPhoneInline.hidden = true;
      if (dom.contraction511Metrics) dom.contraction511Metrics.textContent = '';
      return;
    }

    lastFiveOneOneClusterStartMs = info.clusterStartMs;
    if (dom.contraction511Metrics) {
      const durWord = info.avgDurationSec !== null ? calc.formatDurationWords(info.avgDurationSec) : '-';
      const intWord = info.avgIntervalSec !== null ? calc.formatDurationWords(info.avgIntervalSec) : '-';
      dom.contraction511Metrics.textContent = `${info.count} contractions over ${info.spanMinutes}m · Avg ${durWord} every ${intWord}`;
    }

    const isDismissed =
      state.contractions.dismissedAlertClusterMs !== null &&
      state.contractions.dismissedAlertClusterMs === lastFiveOneOneClusterStartMs;

    dom.contraction511Banner.hidden = isDismissed;
    dom.contraction511DismissedPill.hidden = !isDismissed;
  }

  function renderContractionHistory() {
    const stats = calc.computeContractionStats(state.contractions.history);

    dom.contrLastHourCount.textContent = String(stats.lastHourCount);
    dom.contrAvgDuration.textContent =
      stats.avgDurationSec !== null ? calc.formatDurationWords(stats.avgDurationSec) : '-';
    dom.contrAvgInterval.textContent =
      stats.avgIntervalSec !== null ? calc.formatDurationWords(stats.avgIntervalSec) : '-';

    renderFiveOneOneAlert(stats);

    const list = dom.contractionsList;
    list.innerHTML = '';
    dom.clearContractionsBtn.hidden = stats.entries.length === 0;

    if (stats.entries.length === 0) {
      list.appendChild(createEl('div', 'empty-state', 'No contractions recorded yet.'));
      return;
    }

    stats.entries.forEach((entry) => {
      const item = createEl('div', 'history-item');
      const main = createEl('div', 'history-item-main');

      const durationLabel = `Duration: ${calc.formatDurationWords(entry.durationSec)}`;
      const intervalLabel =
        entry.intervalSec !== null
          ? `Interval: ${calc.formatDurationWords(entry.intervalSec)}`
          : 'Start of cluster';

      main.appendChild(createEl('div', 'history-item-title', `${durationLabel} · ${intervalLabel}`));

      const startTimeStr = new Date(entry.startMs).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      main.appendChild(createEl('div', 'history-item-meta', `Started ${startTimeStr}`));

      if (entry.intensity) {
        const tagRow = createEl('div', 'tag-row');
        tagRow.appendChild(createEl('span', 'mini-tag', `${entry.intensity} intensity`));
        main.appendChild(tagRow);
      }

      const delBtn = createEl('button', 'delete-item-btn', '×');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Delete contraction');
      delBtn.addEventListener('click', () => {
        state.contractions.history = state.contractions.history.filter((c) => c.id !== entry.id);
        persist();
        renderContractionHistory();
      });

      item.appendChild(main);
      item.appendChild(delBtn);
      list.appendChild(item);
    });
  }

  function handleContractionToggle() {
    const now = Date.now();
    triggerHaptic(15);
    if (Number.isFinite(state.contractions.activeStartMs)) {
      const startMs = state.contractions.activeStartMs;
      state.contractions.history.push({
        id: store.createId('contr'),
        startMs,
        endMs: Math.max(startMs + 1000, now),
        intensity: selectedIntensity
      });
      state.contractions.history = state.contractions.history.slice(-200);
      state.contractions.activeStartMs = null;

      selectedIntensity = '';
      dom.contractionIntensityGroup
        .querySelectorAll('.choice-chip')
        .forEach((chip) => chip.classList.remove('is-selected'));

      showToast('Contraction logged');
    } else {
      state.contractions.activeStartMs = now;
    }
    persist();
    ensureLiveTicker();
    renderContractionTimer();
    renderContractionHistory();
  }

  function triggerDoctorCall(phoneNumber) {
    const dialable = String(phoneNumber || '').replace(/[^+\d*#]/g, '');
    if (!dialable) return false;
    window.location.href = `tel:${dialable}`;
    return true;
  }

  /* ---------------- JOURNAL, APPOINTMENTS & PDF DOCTOR REPORT ---------------- */

  function renderJournalEntries() {
    const list = dom.journalEntriesList;
    list.innerHTML = '';
    const entries = state.journal.entries;

    if (entries.length === 0) {
      list.appendChild(createEl('div', 'empty-state', 'No check-ins yet. Log how you feel above.'));
      return;
    }

    entries.forEach((entry) => {
      const item = createEl('div', 'history-item');
      const main = createEl('div', 'history-item-main');

      const parsed = calc.parseLocalDate(entry.dateStr);
      const dateLabel = parsed ? calc.formatReadableDate(parsed) : entry.dateStr;
      const timeLabel = entry.createdAtMs > 0 ? formatCountryWatchTime(new Date(entry.createdAtMs), false) : '';
      const titleParts = [timeLabel ? `${dateLabel} · ${timeLabel}` : dateLabel];
      if (entry.mood) titleParts.push(`· ${entry.mood}`);
      if (entry.weight) titleParts.push(`· ${entry.weight}`);
      if (entry.bp) titleParts.push(`· BP ${entry.bp}`);

      main.appendChild(createEl('div', 'history-item-title', titleParts.join(' ')));

      if (entry.symptoms.length > 0) {
        const tagRow = createEl('div', 'tag-row');
        entry.symptoms.forEach((sym) => {
          tagRow.appendChild(createEl('span', 'mini-tag', sym));
        });
        main.appendChild(tagRow);
      }

      if (entry.note) {
        main.appendChild(createEl('div', 'history-item-note', entry.note));
      }

      const delBtn = createEl('button', 'delete-item-btn', '×');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Delete check-in');
      delBtn.addEventListener('click', () => {
        state.journal.entries = state.journal.entries.filter((e) => e.id !== entry.id);
        persist();
        renderJournalEntries();
        renderWeightTracker();
        renderBpTracker();
      });

      item.appendChild(main);
      item.appendChild(delBtn);
      list.appendChild(item);
    });
  }

  /* ---------------- HYDRATION, PRENATAL SCANS & CALENDAR (.ICS) ---------------- */

  function downloadCalendarIcs(events, filename, calName) {
    if (!prenatalTools || typeof prenatalTools.buildIcsCalendar !== 'function') return false;
    const icsContent = prenatalTools.buildIcsCalendar(events, { calName });
    if (!icsContent) return false;
    downloadFile(filename || 'bellyhaven-reminder.ics', icsContent, 'text/calendar;charset=utf-8');
    return true;
  }

  function renderDailyWellness() {
    if (!prenatalTools || !dom.dailyWellnessCard) return;
    const day = prenatalTools.getWellnessDay(wellnessState);
    const streak = prenatalTools.computeWellnessStreak(wellnessState);

    if (dom.dailyWellnessSummary) {
      dom.dailyWellnessSummary.textContent = `${day.glasses}💧 · ${day.takenCount}/${day.totalCount}`;
    }
    if (dom.dailyWellnessStreak) {
      dom.dailyWellnessStreak.hidden = streak <= 0;
      dom.dailyWellnessStreak.textContent = `${streak}d streak`;
    }
    if (dom.hydrationCountLabel) {
      dom.hydrationCountLabel.textContent = day.goalMet
        ? `${day.glasses} / ${day.waterGoal} glasses (${day.litersLabel}) ✨`
        : `${day.glasses} / ${day.waterGoal} glasses (${day.litersLabel})`;
    }
    if (dom.waterProgressFill) {
      const pct = Math.min(100, Math.round((day.glasses / day.waterGoal) * 100));
      dom.waterProgressFill.style.width = `${pct}%`;
    }
    if (dom.waterMinusBtn) {
      dom.waterMinusBtn.disabled = day.glasses <= 0;
    }
    if (dom.waterDropletsGrid) {
      dom.waterDropletsGrid.innerHTML = '';
      for (let g = 1; g <= day.waterGoal; g += 1) {
        const dropBtn = document.createElement('button');
        dropBtn.type = 'button';
        const filled = g <= day.glasses;
        dropBtn.className = filled ? 'water-droplet-btn is-filled' : 'water-droplet-btn';
        dropBtn.textContent = '💧';
        dropBtn.setAttribute('aria-pressed', filled ? 'true' : 'false');
        dropBtn.setAttribute('aria-label', `Set water intake to ${g} glasses`);
        dropBtn.addEventListener('click', () => {
          triggerHaptic(12);
          const nextCount = day.glasses === g ? g - 1 : g;
          wellnessState = prenatalTools.saveWellnessState(
            prenatalTools.setWaterGlasses(wellnessState, nextCount)
          );
          renderDailyWellness();
        });
        dom.waterDropletsGrid.appendChild(dropBtn);
      }
    }
    if (dom.vitaminsGrid) {
      dom.vitaminsGrid.innerHTML = '';
      day.items.forEach((item) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = item.taken ? 'choice-chip vitamin-chip is-selected' : 'choice-chip vitamin-chip';
        chip.setAttribute('aria-pressed', item.taken ? 'true' : 'false');
        chip.appendChild(document.createTextNode(`${item.taken ? '✓ ' : ''}${item.label}`));

        if (item.isCustom) {
          const rm = document.createElement('span');
          rm.className = 'vitamin-remove-btn';
          rm.textContent = '×';
          rm.setAttribute('role', 'button');
          rm.setAttribute('aria-label', `Remove ${item.label}`);
          rm.addEventListener('click', (ev) => {
            ev.stopPropagation();
            wellnessState = prenatalTools.saveWellnessState(
              prenatalTools.removeCustomVitamin(wellnessState, item.id)
            );
            renderDailyWellness();
          });
          chip.appendChild(rm);
        }

        chip.addEventListener('click', () => {
          triggerHaptic(12);
          wellnessState = prenatalTools.saveWellnessState(
            prenatalTools.toggleVitaminTaken(wellnessState, item.id)
          );
          renderDailyWellness();
        });
        dom.vitaminsGrid.appendChild(chip);
      });
    }

    if (dom.progressNextScanText) {
      const stats = getCurrentStats();
      const timeline = prenatalTools.buildPrenatalScansTimeline(scansState, stats);
      const nextDue =
        timeline.find((s) => s.status === 'due') ||
        timeline.find((s) => s.status === 'upcoming') ||
        timeline.find((s) => !s.completed);
      if (nextDue) {
        const dateHint = nextDue.estimatedDateLabel ? ` · ${nextDue.estimatedDateLabel}` : '';
        dom.progressNextScanText.textContent = `${nextDue.status === 'due' ? 'Due Now: ' : 'Next: '}${nextDue.title} (${nextDue.windowLabel}${dateHint})`;
      } else {
        dom.progressNextScanText.textContent = 'All 8 prenatal scans & vaccines completed ✨';
      }
    }
  }

  function renderPrenatalScans() {
    if (!prenatalTools || !dom.prenatalScansList) return;
    const stats = getCurrentStats();
    const items = prenatalTools.buildPrenatalScansTimeline(scansState, stats);
    const doneCount = items.filter((i) => i.completed).length;

    if (dom.scansProgressPill) {
      dom.scansProgressPill.textContent = `${doneCount} of ${items.length} done`;
    }

    const filtered = items.filter((item) => {
      if (activeScanFilter === 'due') return item.status === 'due' || item.status === 'past';
      if (activeScanFilter === 'pending') return !item.completed;
      if (activeScanFilter === 'done') return item.completed;
      return true;
    });

    dom.prenatalScansList.innerHTML = '';
    if (filtered.length === 0) {
      dom.prenatalScansList.appendChild(
        createEl('div', 'empty-state', 'No prenatal scans or vaccines match this filter.')
      );
      return;
    }

    filtered.forEach((item) => {
      const card = createEl(
        'div',
        `scan-item${item.completed ? ' is-done' : item.status === 'due' ? ' is-due' : item.status === 'past' ? ' is-past' : ''}`
      );

      const topRow = createEl('div', 'scan-item-top');
      const checkRow = createEl('label', 'scan-check-row');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = item.completed;
      checkbox.setAttribute('aria-label', `Mark ${item.title} completed`);
      checkbox.addEventListener('change', () => {
        const prev = scansState[item.id] || { dateStr: '', notes: '' };
        scansState[item.id] = {
          completed: checkbox.checked,
          dateStr: prev.dateStr || (checkbox.checked ? calc.formatLocalDateISO(new Date()) : ''),
          notes: prev.notes || ''
        };
        scansState = prenatalTools.saveScansState(scansState);
        renderPrenatalScans();
        renderDailyWellness();
      });

      const titleWrap = createEl('div', 'scan-title-wrap');
      titleWrap.appendChild(createEl('div', 'scan-title', item.title));
      const windowText = item.estimatedDateLabel
        ? `${item.windowLabel} · Est. ${item.estimatedDateLabel}`
        : `${item.windowLabel} · Trimester ${item.trimester}`;
      titleWrap.appendChild(createEl('div', 'scan-window-line', windowText));

      checkRow.appendChild(checkbox);
      checkRow.appendChild(titleWrap);
      topRow.appendChild(checkRow);
      topRow.appendChild(createEl('span', 'scan-status-pill', item.statusLabel));
      card.appendChild(topRow);

      card.appendChild(createEl('p', 'scan-summary-text', item.summary));

      if (item.notes && !expandedScanEditors.has(item.id)) {
        card.appendChild(createEl('div', 'history-item-note', `Note: ${item.notes}`));
      }

      const actionsRow = createEl('div', 'scan-actions-row');
      const editBtn = createEl(
        'button',
        'chip-btn',
        expandedScanEditors.has(item.id) ? 'Hide Details' : (item.dateStr || item.notes ? 'Edit Date / Notes' : '+ Add Date / Notes')
      );
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => {
        if (expandedScanEditors.has(item.id)) {
          expandedScanEditors.delete(item.id);
        } else {
          expandedScanEditors.add(item.id);
        }
        renderPrenatalScans();
      });

      const icsBtn = createEl('button', 'ics-export-btn', '📅 .ics');
      icsBtn.type = 'button';
      icsBtn.setAttribute('aria-label', `Export ${item.title} calendar reminder`);
      icsBtn.addEventListener('click', () => {
        const exportDate = item.dateStr || item.targetDateIso;
        if (!exportDate) {
          expandedScanEditors.add(item.id);
          renderPrenatalScans();
          showToast('Set your LMP/Due Date on Progress or pick a scan date first');
          return;
        }
        const ok = downloadCalendarIcs(
          [
            {
              id: `scan_${item.id}_${exportDate}`,
              title: `BellyHaven: ${item.title}`,
              dateStr: exportDate,
              description: `${item.summary}${item.notes ? `\nNotes: ${item.notes}` : ''}`,
              location: (careContacts && careContacts.clinicName) || ''
            }
          ],
          `bellyhaven-${item.id}-${exportDate}.ics`,
          'BellyHaven Prenatal Scans'
        );
        if (ok) showToast('Calendar reminder (.ics) downloaded');
      });

      actionsRow.appendChild(editBtn);
      actionsRow.appendChild(icsBtn);
      card.appendChild(actionsRow);

      if (expandedScanEditors.has(item.id)) {
        const editor = createEl('div', 'scan-meta-editor');
        const dateInput = document.createElement('input');
        dateInput.type = 'date';
        dateInput.value = item.dateStr || item.targetDateIso || '';
        dateInput.setAttribute('aria-label', `${item.title} scheduled or completed date`);
        dateInput.addEventListener('change', () => {
          const prev = scansState[item.id] || { completed: false, notes: '' };
          scansState[item.id] = {
            completed: prev.completed,
            dateStr: dateInput.value,
            notes: prev.notes || ''
          };
          scansState = prenatalTools.saveScansState(scansState);
          renderPrenatalScans();
        });

        const notesInput = document.createElement('input');
        notesInput.type = 'text';
        notesInput.maxLength = 300;
        notesInput.value = item.notes || '';
        notesInput.placeholder = 'Optional scan date notes or results...';
        notesInput.setAttribute('aria-label', `${item.title} notes`);
        notesInput.addEventListener('input', () => {
          const prev = scansState[item.id] || { completed: false, dateStr: '' };
          scansState[item.id] = {
            completed: prev.completed,
            dateStr: prev.dateStr || dateInput.value || '',
            notes: notesInput.value.trim()
          };
          scansState = prenatalTools.saveScansState(scansState);
        });

        editor.appendChild(dateInput);
        editor.appendChild(notesInput);
        card.appendChild(editor);
      }

      dom.prenatalScansList.appendChild(card);
    });
  }

  function renderAppointments() {
    const list = dom.appointmentsList;
    list.innerHTML = '';
    const appts = state.journal.appointments;
    const datedCount = appts.filter((a) => Boolean(a.dateStr && calc.parseLocalDate(a.dateStr))).length;
    if (dom.exportAllAppointmentsIcsBtn) {
      dom.exportAllAppointmentsIcsBtn.hidden = datedCount === 0;
    }

    if (appts.length === 0) {
      list.appendChild(createEl('div', 'empty-state', 'No upcoming appointments added.'));
      return;
    }

    appts.forEach((appt) => {
      const item = createEl('div', `history-item${appt.completed ? ' is-completed' : ''}`);
      const left = createEl('div', 'appt-row history-item-main');

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'appt-checkbox';
      checkbox.checked = Boolean(appt.completed);
      checkbox.setAttribute('aria-label', `Mark ${appt.title} completed`);
      checkbox.addEventListener('change', () => {
        appt.completed = checkbox.checked;
        persist();
        renderAppointments();
      });

      const content = createEl('div', 'history-item-main');
      content.appendChild(createEl('div', 'history-item-title', appt.title));

      const dateParts = [];
      if (appt.dateStr) {
        const parsed = calc.parseLocalDate(appt.dateStr);
        dateParts.push(parsed ? calc.formatReadableDate(parsed) : appt.dateStr);
      }
      if (appt.timeStr) dateParts.push(appt.timeStr);
      if (dateParts.length > 0) {
        content.appendChild(createEl('div', 'history-item-meta', dateParts.join(' · ')));
      }
      if (appt.notes) {
        content.appendChild(createEl('div', 'history-item-note', appt.notes));
      }

      left.appendChild(checkbox);
      left.appendChild(content);

      const actionsCol = createEl('div', 'appt-actions-col');

      const icsBtn = createEl('button', 'ics-export-btn', '📅 .ics');
      icsBtn.type = 'button';
      icsBtn.setAttribute('aria-label', `Export ${appt.title} to calendar`);
      icsBtn.addEventListener('click', () => {
        if (!appt.dateStr || !calc.parseLocalDate(appt.dateStr)) {
          showToast('Add a date to this appointment to export a calendar reminder');
          return;
        }
        const ok = downloadCalendarIcs(
          [
            {
              id: appt.id,
              title: `BellyHaven: ${appt.title}`,
              dateStr: appt.dateStr,
              timeStr: appt.timeStr,
              description: appt.notes || 'Prenatal visit tracked in BellyHaven.',
              location: (careContacts && careContacts.clinicName) || ''
            }
          ],
          `bellyhaven-appointment-${appt.dateStr}.ics`,
          'BellyHaven Appointments'
        );
        if (ok) showToast('Calendar event (.ics) downloaded');
      });

      const delBtn = createEl('button', 'delete-item-btn', '×');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Delete appointment');
      delBtn.addEventListener('click', () => {
        state.journal.appointments = state.journal.appointments.filter((a) => a.id !== appt.id);
        persist();
        renderAppointments();
      });

      actionsCol.appendChild(icsBtn);
      actionsCol.appendChild(delBtn);
      item.appendChild(left);
      item.appendChild(actionsCol);
      list.appendChild(item);
    });
  }

  function buildClinicalReportFragment() {
    const frag = document.createDocumentFragment();
    const stats = getCurrentStats();
    const kickSummary = calc.computeKickSummary(state.kicks.sessions);
    const recentKickRate = calc.computeRecentKickRatePerHour(state.kicks.sessions, 7);
    const contrStats = calc.computeContractionStats(state.contractions.history);
    const generatedAt = new Date().toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Header
    const header = createEl('div', 'report-header');
    const titleWrap = createEl('div');
    titleWrap.appendChild(createEl('h1', 'report-title', 'BellyHaven Clinical Prenatal Summary'));
    const headerSub = stats && stats.valid
      ? `Gestational Age: ${stats.stageLabel} · EDD: ${stats.eddFormatted}`
      : 'Patient-recorded gestational, vitals, kick, and contraction log';
    titleWrap.appendChild(createEl('p', 'report-subtitle', headerSub));
    header.appendChild(titleWrap);
    header.appendChild(createEl('p', 'report-subtitle', `Generated: ${generatedAt}`));
    frag.appendChild(header);

    // Patient Gestational Summary Grid
    const metaGrid = createEl('div', 'report-meta-grid');
    const addMetaBox = (label, value) => {
      const box = createEl('div', 'report-meta-box');
      box.appendChild(createEl('span', 'report-meta-label', label));
      box.appendChild(createEl('strong', 'report-meta-val', value));
      metaGrid.appendChild(box);
    };

    if (stats && stats.valid) {
      addMetaBox('Gestational Age', `${stats.stageLabel} (${stats.trimester.label})`);
      addMetaBox('Estimated Due Date', stats.eddFormatted);
      addMetaBox('Calculated LMP', `${calc.formatReadableDate(stats.lmp)} (${stats.cycleLength}d cycle)`);
    } else {
      addMetaBox('Gestational Age', 'Not configured');
      addMetaBox('Estimated Due Date', 'Not configured');
      addMetaBox('Report Date', generatedAt);
    }
    frag.appendChild(metaGrid);

    // Care Team & Emergency Contacts Summary
    const contactsSec = createEl('div', 'report-section');
    contactsSec.appendChild(createEl('h2', null, 'Emergency & Care Plan Contacts'));
    const contactsList = createEl('ul', 'report-summary-list');
    const docLabel = [
      careContacts.doctorName || 'OB-GYN / Midwife not set',
      careContacts.clinicName,
      careContacts.doctorPhone || state.profile.emergencyPhone || 'No phone saved'
    ].filter(Boolean).join(' · ');
    contactsList.appendChild(createEl('li', null, `Primary Provider: ${docLabel}`));
    const partnerLabel = [
      careContacts.partnerName || 'Emergency contact not set',
      careContacts.partnerPhone || 'No phone saved'
    ].filter(Boolean).join(' · ');
    contactsList.appendChild(createEl('li', null, `Emergency / Partner: ${partnerLabel}`));
    contactsSec.appendChild(contactsList);
    frag.appendChild(contactsSec);

    // Recent Contraction & Kick Summary
    const activitySec = createEl('div', 'report-section');
    activitySec.appendChild(createEl('h2', null, 'Recent Kick Sessions & Contraction History'));

    const summaryGrid = createEl('div', 'report-summary-grid');

    // Kick card
    const kickCard = createEl('div', 'report-summary-card');
    kickCard.appendChild(createEl('h3', null, 'Recent Kick Sessions (Last 7)'));
    const kickList = createEl('ul', 'report-summary-list');
    kickList.appendChild(
      createEl(
        'li',
        null,
        `Avg Rate (Last ${recentKickRate.sessionCount || 7}): ${
          recentKickRate.avgKicksPerHour !== null
            ? `${recentKickRate.avgKicksPerHour} kicks/hr (${recentKickRate.sessionCount} session${recentKickRate.sessionCount === 1 ? '' : 's'})`
            : 'No sessions logged yet'
        }`
      )
    );
    kickList.appendChild(createEl('li', null, `Total Saved Sessions: ${kickSummary.totalSessions}`));
    kickList.appendChild(
      createEl(
        'li',
        null,
        `Average Session Duration: ${
          kickSummary.avgDurationSec !== null ? calc.formatDurationWords(kickSummary.avgDurationSec) : '-'
        }`
      )
    );
    kickList.appendChild(
      createEl('li', null, `Movements Logged Today: ${calc.computeTodaysKickCount(state.kicks)}`)
    );
    kickCard.appendChild(kickList);
    summaryGrid.appendChild(kickCard);

    // Contraction card
    const contrCard = createEl('div', 'report-summary-card');
    contrCard.appendChild(createEl('h3', null, 'Contraction History & Pattern'));
    const contrList = createEl('ul', 'report-summary-list');
    contrList.appendChild(createEl('li', null, `Total Recorded: ${contrStats.entries.length} (Last Hr: ${contrStats.lastHourCount})`));
    contrList.appendChild(
      createEl(
        'li',
        null,
        `Avg Duration / Frequency: ${
          contrStats.overallAvgDurationSec !== null ? calc.formatDurationWords(contrStats.overallAvgDurationSec) : '-'
        } / ${
          contrStats.overallAvgIntervalSec !== null ? calc.formatDurationWords(contrStats.overallAvgIntervalSec) : '-'
        }`
      )
    );
    const intensityParts = ['Mild', 'Moderate', 'Strong']
      .filter((lvl) => contrStats.intensityCounts[lvl] > 0)
      .map((lvl) => `${lvl}: ${contrStats.intensityCounts[lvl]}`);
    contrList.appendChild(
      createEl(
        'li',
        null,
        `Recorded Intensity: ${intensityParts.length > 0 ? intensityParts.join(', ') : 'Not recorded'}`
      )
    );
    contrList.appendChild(
      createEl(
        'li',
        null,
        `5-1-1 Rule Status: ${contrStats.isFiveOneOnePattern ? 'Matches 5-1-1 Threshold' : 'Not currently matched'}`
      )
    );
    if (contrStats.entries.length > 0) {
      const latestLogs = contrStats.entries.slice(0, 4).map((c) => {
        const t = new Date(c.startMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const d = calc.formatDurationWords(c.durationSec);
        const iv = c.intervalSec !== null ? `q ${calc.formatDurationWords(c.intervalSec)}` : 'initial';
        return `${t} (${d}, ${iv})`;
      });
      contrList.appendChild(createEl('li', null, `Latest Log: ${latestLogs.join('; ')}`));
    }
    contrCard.appendChild(contrList);
    summaryGrid.appendChild(contrCard);

    activitySec.appendChild(summaryGrid);
    frag.appendChild(activitySec);

    // Maternal Vitals Log & Recent Journal Symptoms Table
    const journalSec = createEl('div', 'report-section');
    journalSec.appendChild(createEl('h2', null, 'Maternal Vitals Log & Symptoms'));

    const recentWeights = state.journal.entries.filter((e) => e.weight).map((e) => e.weight);
    const recentBps = state.journal.entries.filter((e) => e.bp).map((e) => e.bp);
    const vitalsTrend = createEl(
      'p',
      'report-subtitle',
      `Latest Weight: ${recentWeights[0] || 'Not logged'}${recentWeights.length > 1 ? ` (Earliest recorded: ${recentWeights[recentWeights.length - 1]})` : ''} · Latest BP: ${recentBps[0] || 'Not logged'}`
    );
    vitalsTrend.style.marginBottom = '8px';
    journalSec.appendChild(vitalsTrend);

    const table = createEl('table', 'report-table');
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['Date', 'Weight', 'Blood Pressure', 'Mood', 'Logged Symptoms & Notes'].forEach((col) => {
      headRow.appendChild(createEl('th', null, col));
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    const recentEntries = state.journal.entries.slice(0, 20);
    if (recentEntries.length === 0) {
      const emptyRow = document.createElement('tr');
      const cell = createEl('td', null, 'No daily vitals or check-ins recorded yet.');
      cell.colSpan = 5;
      emptyRow.appendChild(cell);
      tbody.appendChild(emptyRow);
    } else {
      recentEntries.forEach((entry) => {
        const tr = document.createElement('tr');
        tr.appendChild(createEl('td', null, entry.dateStr || '-'));
        tr.appendChild(createEl('td', null, entry.weight || '-'));
        tr.appendChild(createEl('td', null, entry.bp || '-'));
        tr.appendChild(createEl('td', null, entry.mood || '-'));
        const details = [
          entry.symptoms.length > 0 ? entry.symptoms.join(', ') : '',
          entry.note || ''
        ].filter(Boolean).join(' — ');
        tr.appendChild(createEl('td', null, details || '-'));
        tbody.appendChild(tr);
      });
    }
    table.appendChild(tbody);
    journalSec.appendChild(table);
    frag.appendChild(journalSec);

    if (prenatalTools) {
      const scansSec = createEl('div', 'report-section');
      scansSec.appendChild(createEl('h2', null, 'Prenatal Scans, Vaccines & Daily Hydration'));
      const scanList = createEl('ul', 'report-summary-list');
      const todayWellness = prenatalTools.getWellnessDay(wellnessState);
      const takenNames = todayWellness.items.filter((i) => i.taken).map((i) => i.label);
      scanList.appendChild(
        createEl(
          'li',
          null,
          `Today's Hydration & Vitamins (${todayWellness.dateKey}): ${todayWellness.glasses}/${todayWellness.waterGoal} glasses (${todayWellness.litersLabel}) · Vitamins: ${takenNames.length > 0 ? takenNames.join(', ') : 'None checked today'}`
        )
      );

      const scanItems = prenatalTools.buildPrenatalScansTimeline(scansState, stats);
      const completedScans = scanItems.filter((s) => s.completed || s.notes);
      if (completedScans.length === 0) {
        scanList.appendChild(createEl('li', null, 'Prenatal Scans & Vaccines: No scans marked completed yet.'));
      } else {
        completedScans.forEach((s) => {
          const line = `${s.title} (${s.windowLabel}): ${s.completed ? 'Completed' : s.statusLabel}${s.dateStr ? ` on ${s.dateStr}` : ''}${s.notes ? ` — ${s.notes}` : ''}`;
          scanList.appendChild(createEl('li', null, line));
        });
      }
      scansSec.appendChild(scanList);
      frag.appendChild(scansSec);
    }

    // Footer disclaimer
    frag.appendChild(
      createEl(
        'p',
        'report-footer',
        `Generated ${generatedAt} via BellyHaven Private Companion. Informational only — this report does not constitute medical diagnosis or replace clinical evaluation.`
      )
    );

    return frag;
  }

  function renderDoctorReport() {
    if (dom.doctorReport) {
      dom.doctorReport.innerHTML = '';
      dom.doctorReport.appendChild(buildClinicalReportFragment());
    }
    if (dom.reportPreviewBody) {
      dom.reportPreviewBody.innerHTML = '';
      dom.reportPreviewBody.appendChild(buildClinicalReportFragment());
    }
  }

  function openReportPreviewModal() {
    renderDoctorReport();
    if (dom.carePlanModal && !dom.carePlanModal.hidden) {
      closeCarePlanModal();
    }
    if (dom.reportPreviewModal) {
      dom.reportPreviewModal.hidden = false;
    } else {
      window.print();
    }
  }

  function closeReportPreviewModal() {
    if (dom.reportPreviewModal) {
      dom.reportPreviewModal.hidden = true;
    }
    freePreviewPrintGranted = false;
  }

  function handleExportPdfReport() {
    if (blossomMod && !blossomMod.isBlossomUnlocked()) {
      openBlossomPaywall(
        'Unlock BellyHaven Blossom ✨ to export and print your Clinical Doctor Summary PDF.',
        () => openReportPreviewModal()
      );
      return;
    }
    openReportPreviewModal();
  }

  function handleJournalSubmit(event) {
    event.preventDefault();
    const dateStr = dom.journalDate.value || calc.formatLocalDateISO(new Date());
    const weight = dom.journalWeight.value.trim();
    const bp = dom.journalBp ? dom.journalBp.value.trim() : '';
    const note = dom.journalNote.value.trim();

    if (!selectedMood && selectedSymptoms.size === 0 && !weight && !bp && !note) {
      showToast('Select a mood, symptom, vitals, or add a note first');
      return;
    }

    state.journal.entries.unshift({
      id: store.createId('entry'),
      dateStr,
      mood: selectedMood,
      symptoms: Array.from(selectedSymptoms),
      weight,
      bp,
      note,
      createdAtMs: Date.now()
    });
    state.journal.entries = state.journal.entries.slice(0, 365);
    persist();

    selectedMood = '';
    selectedSymptoms.clear();
    dom.journalMoodGroup.querySelectorAll('.choice-chip').forEach((c) => c.classList.remove('is-selected'));
    dom.journalSymptomsGroup.querySelectorAll('.choice-chip').forEach((c) => c.classList.remove('is-selected'));
    dom.journalWeight.value = '';
    if (dom.journalBp) dom.journalBp.value = '';
    dom.journalNote.value = '';

    renderJournalEntries();
    renderWeightTracker();
    renderBpTracker();
    renderDoulaContextAndPrompts();
    if (bpTrackerMod && bp) {
      const parsedBp = bpTrackerMod.parseBpReading(bp);
      if (parsedBp) {
        const cls = bpTrackerMod.classifyBpReading(parsedBp.systolic, parsedBp.diastolic);
        if (cls.level === 'high' || cls.level === 'severe') {
          switchVitalsChartTab('bp');
          showToast('Elevated BP logged (≥140/90) — review warning & contact OB-GYN');
          return;
        }
      }
    }
    showToast('Check-in saved');
  }

  function handleAppointmentSubmit(event) {
    event.preventDefault();
    const title = dom.apptTitle.value.trim();
    if (!title) return;

    state.journal.appointments.push({
      id: store.createId('appt'),
      dateStr: dom.apptDate.value,
      timeStr: dom.apptTime.value,
      title,
      notes: dom.apptNotes.value.trim(),
      completed: false
    });
    state.journal.appointments.sort((a, b) => (a.dateStr || '9999').localeCompare(b.dateStr || '9999'));
    persist();

    dom.appointmentForm.reset();
    renderAppointments();
    showToast('Appointment added');
  }

  /* ---------------- AI DOULA COMPANION ---------------- */

  function appendInlineFormattedText(parentEl, text) {
    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parentEl.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = token.slice(2, -2);
        parentEl.appendChild(strong);
      } else {
        const em = document.createElement('em');
        em.textContent = token.slice(1, -1);
        parentEl.appendChild(em);
      }
      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parentEl.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  function renderFormattedText(container, rawText) {
    container.innerHTML = '';
    const lines = String(rawText || '').split(/\r?\n/);
    let currentList = null;

    lines.forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line) {
        currentList = null;
        return;
      }

      const bulletMatch = /^(?:[-*•]|\d+\.)\s+(.*)$/.exec(line);
      if (bulletMatch) {
        if (!currentList) {
          currentList = document.createElement('ul');
          container.appendChild(currentList);
        }
        const li = document.createElement('li');
        appendInlineFormattedText(li, bulletMatch[1]);
        currentList.appendChild(li);
      } else {
        currentList = null;
        const p = document.createElement('p');
        appendInlineFormattedText(p, line);
        container.appendChild(p);
      }
    });
  }

  function getActiveAiModeLabel() {
    const { provider, apiKey, endpoint } = state.ai;
    if (provider === 'gemini' && apiKey) return 'Gemini Connected';
    if (provider === 'groq' && apiKey) return 'Groq Connected';
    if (provider === 'serverless' && endpoint) return 'Cloud Endpoint';
    return 'Offline Guide';
  }

  function renderDoulaContextAndPrompts() {
    if (!dom.doulaContextStrip) return;
    const stats = getCurrentStats();
    const ctx = doula.buildContextData(state, stats);

    dom.doulaModeBadge.textContent = getActiveAiModeLabel();

    if (ctx.hasProfile) {
      const symText =
        ctx.recentSymptomsList.length > 0
          ? ` · 14d symptoms: ${ctx.recentSymptomsList.slice(0, 3).join(', ')}`
          : ' · No symptoms logged (14d)';
      dom.doulaContextStrip.textContent = `Active context: Week ${ctx.weeks}+${ctx.days} (${ctx.trimesterLabel})${symText}`;

      dom.qpBabySize.textContent = `🥑 Is my baby's size normal for Week ${ctx.weeks}?`;
      dom.qpSleepPos.textContent = '💤 Best sleep positions';
    } else {
      dom.doulaContextStrip.textContent =
        'Tip: Save your LMP or Due Date on the Progress tab so answers adapt to your exact week.';
      dom.qpBabySize.textContent = "🥑 Is my baby's size normal for my week?";
      dom.qpSleepPos.textContent = '💤 Best sleep positions';
    }
  }

  function buildDoulaMessageBubble(msg) {
    const isUser = msg.role === 'user';
    const bubbleClass = isUser
      ? 'chat-bubble chat-bubble-user'
      : `chat-bubble chat-bubble-assistant${msg.isRedFlag ? ' chat-bubble-urgent' : ''}`;
    const bubble = createEl('div', bubbleClass);

    const body = createEl('div', 'chat-body');
    if (isUser) {
      body.appendChild(createEl('p', null, msg.text));
    } else {
      renderFormattedText(body, msg.text);
    }
    bubble.appendChild(body);

    if (!isUser && msg.isRedFlag) {
      const urgentActions = createEl('div', 'chat-urgent-actions');
      const callBtn = createEl('button', 'btn btn-danger btn-sm', 'Call Doctor / Emergency Contact');
      callBtn.type = 'button';
      callBtn.addEventListener('click', () => {
        if (!triggerDoctorCall(state.profile.emergencyPhone)) {
          openSettingsModal();
          dom.settingsDoctorPhone.focus();
          showToast('Add your OB-GYN or emergency number here');
        }
      });
      urgentActions.appendChild(callBtn);
      bubble.appendChild(urgentActions);
    }

    const meta = createEl('div', 'chat-meta');
    const timeLabel = new Date(msg.createdAtMs || Date.now()).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
    meta.appendChild(createEl('span', null, msg.sourceLabel ? `${msg.sourceLabel} · ${timeLabel}` : timeLabel));
    bubble.appendChild(meta);

    return bubble;
  }

  function renderDoulaChat() {
    if (!dom.doulaMessages) return;
    renderDoulaContextAndPrompts();

    const list = dom.doulaMessages;
    list.innerHTML = '';

    const history = state.ai.chatHistory;
    dom.doulaClearBtn.hidden = history.length === 0;

    if (history.length === 0) {
      const greeting = `Hi mama, I'm Haven — your 24/7 maternity companion. I'm here to support you with evidence-based nutrition tips, comfort suggestions, and visit prep for your current trimester. How are you feeling today?\n\n${doula.DISCLAIMER}`;

      list.appendChild(
        buildDoulaMessageBubble({
          role: 'assistant',
          text: greeting,
          createdAtMs: Date.now(),
          isRedFlag: false,
          sourceLabel: getActiveAiModeLabel()
        })
      );
      return;
    }

    history.forEach((msg) => {
      list.appendChild(buildDoulaMessageBubble(msg));
    });

    list.scrollTop = list.scrollHeight;
  }

  function setDoulaBusy(busy) {
    isDoulaBusy = busy;
    dom.doulaLoading.hidden = !busy;
    dom.doulaSendBtn.disabled = busy;
    dom.doulaInput.disabled = busy;
    dom.doulaQuickPrompts.querySelectorAll('.quick-prompt-chip').forEach((chip) => {
      chip.disabled = busy;
    });
    if (dom.generateDoctorQuestionsBtn) {
      dom.generateDoctorQuestionsBtn.disabled = busy;
    }
    if (busy && dom.doulaMessages) {
      dom.doulaMessages.scrollTop = dom.doulaMessages.scrollHeight;
    }
  }

  async function sendDoulaMessage(rawMessage, options = {}) {
    const userText = String(rawMessage || '').trim();
    if (!userText || isDoulaBusy) return null;

    if (blossomMod && !options.skipPaywall) {
      const todayIso = calc.formatLocalDateISO(new Date());
      const aiGate = blossomMod.consumeAiQueryGate(todayIso);
      if (!aiGate.allowed) {
        openBlossomPaywall(
          `You've used today's ${aiGate.limit} free Haven AI conversations — unlock BellyHaven Blossom ✨ for unlimited 24/7 guidance.`,
          () => sendDoulaMessage(userText, { ...options, skipPaywall: true })
        );
        return null;
      }
    }

    const stats = getCurrentStats();
    const contextData = doula.buildContextData(state, stats);
    const priorHistory = state.ai.chatHistory.slice(-10);

    state.ai.chatHistory.push({
      id: store.createId('msg'),
      role: 'user',
      text: userText,
      createdAtMs: Date.now(),
      isRedFlag: false,
      sourceLabel: ''
    });
    state.ai.chatHistory = state.ai.chatHistory.slice(-60);
    persist();
    renderDoulaChat();
    setDoulaBusy(true);

    try {
      const reply = await doula.fetchAIResponse(userText, contextData, {
        aiConfig: state.ai,
        history: priorHistory,
        intent: options.intent || 'chat'
      });

      state.ai.chatHistory.push({
        id: store.createId('msg'),
        role: 'assistant',
        text: reply.text,
        createdAtMs: Date.now(),
        isRedFlag: Boolean(reply.isRedFlag),
        sourceLabel: reply.sourceLabel || getActiveAiModeLabel()
      });
      state.ai.chatHistory = state.ai.chatHistory.slice(-60);
      persist();
      return reply;
    } finally {
      setDoulaBusy(false);
      renderDoulaChat();
    }
  }

  function getQuickPromptQuestion(promptType) {
    const ctx = doula.buildContextData(state, getCurrentStats());
    if (promptType === 'baby-size') {
      return ctx.hasProfile
        ? `Is my baby's current size normal for Week ${ctx.weeks}?`
        : "Is my baby's current size normal for my week?";
    }
    if (promptType === 'food-safety') {
      return 'Can I safely eat this? (Food Safety Checker)';
    }
    if (promptType === 'sleep-pos') {
      return ctx.hasProfile
        ? `What are the best sleep positions for Trimester ${ctx.trimesterNumber}?`
        : 'What are the best sleep positions during pregnancy?';
    }
    if (promptType === 'ob-questions') {
      return doula.buildDoctorQuestionsPrompt(ctx);
    }
    return '';
  }

  async function handleGenerateDoctorQuestions() {
    if (isDoulaBusy) return;
    const ctx = doula.buildContextData(state, getCurrentStats());
    const prompt = doula.buildDoctorQuestionsPrompt(ctx);
    const originalLabel = dom.generateDoctorQuestionsBtn.textContent;
    dom.generateDoctorQuestionsBtn.textContent = 'Generating Questions...';

    const reply = await sendDoulaMessage(prompt, { intent: 'doctor-questions' });
    dom.generateDoctorQuestionsBtn.textContent = originalLabel;

    if (reply && reply.text) {
      lastGeneratedDoctorQuestions = reply.text;
      dom.doctorQuestionsSource.textContent = reply.sourceLabel || getActiveAiModeLabel();
      renderFormattedText(dom.aiDoctorQuestionsBody, reply.text);
      dom.aiDoctorQuestionsCard.hidden = false;
      showToast('Doctor questions generated');
    }
  }

  /* ---------------- EMERGENCY & CARE PLAN ---------------- */

  function initCarePlanSync() {
    if (!carePlan) return;
    if (!careContacts.doctorPhone && state.profile.emergencyPhone) {
      careContacts.doctorPhone = state.profile.emergencyPhone;
      careContacts = carePlan.saveCareContacts(careContacts);
    } else if (careContacts.doctorPhone && state.profile.emergencyPhone !== careContacts.doctorPhone) {
      state.profile.emergencyPhone = careContacts.doctorPhone;
      persist();
    }
  }

  function updateCallLinkElement(linkEl, phoneNumber) {
    if (!linkEl || !carePlan) return;
    const telHref = carePlan.buildTelHref(phoneNumber);
    if (telHref) {
      linkEl.setAttribute('href', telHref);
      linkEl.removeAttribute('aria-disabled');
      linkEl.classList.remove('care-btn-soft-disabled');
    } else {
      linkEl.removeAttribute('href');
      linkEl.setAttribute('aria-disabled', 'true');
      linkEl.classList.add('care-btn-soft-disabled');
    }
  }

  function renderDashboardCareSummary() {
    if (!dom.dashboardCareSummary) return;
    const summaryParts = [
      careContacts.doctorName,
      careContacts.clinicName,
      careContacts.doctorPhone || state.profile.emergencyPhone
    ].filter(Boolean);

    dom.dashboardCareSummary.textContent =
      summaryParts.length > 0
        ? `Care Team: ${summaryParts.join(' · ')}`
        : 'Save your OB-GYN contacts, hospital bag checklist, and clinical warning signs offline.';
  }

  function renderCareContacts(forceFieldSync) {
    if (!carePlan || !dom.careDoctorPhone) return;

    const fieldPairs = [
      [dom.careDoctorName, careContacts.doctorName],
      [dom.careClinicName, careContacts.clinicName],
      [dom.careDoctorPhone, careContacts.doctorPhone],
      [dom.carePartnerName, careContacts.partnerName],
      [dom.carePartnerPhone, careContacts.partnerPhone]
    ];

    fieldPairs.forEach(([inputEl, value]) => {
      if (!inputEl) return;
      if (forceFieldSync || document.activeElement !== inputEl) {
        inputEl.value = value || '';
      }
    });

    const effectiveDoctorPhone = careContacts.doctorPhone || state.profile.emergencyPhone;
    const effectiveCareTeamPhone = effectiveDoctorPhone || careContacts.partnerPhone;

    updateCallLinkElement(dom.careCallDoctorLink, effectiveDoctorPhone);
    updateCallLinkElement(dom.dashboardCallDoctorLink, effectiveDoctorPhone);
    updateCallLinkElement(dom.careCallEmergencyLink, careContacts.partnerPhone);
    updateCallLinkElement(dom.guideCallCareTeamLink, effectiveCareTeamPhone);

    renderDashboardCareSummary();
  }

  function handleCareContactInput() {
    if (!carePlan) return;
    careContacts = carePlan.saveCareContacts({
      doctorName: dom.careDoctorName.value,
      clinicName: dom.careClinicName.value,
      doctorPhone: dom.careDoctorPhone.value,
      partnerName: dom.carePartnerName.value,
      partnerPhone: dom.carePartnerPhone.value
    });

    if (state.profile.emergencyPhone !== careContacts.doctorPhone) {
      state.profile.emergencyPhone = careContacts.doctorPhone;
      persist();
    }

    if (dom.careContactsStatus) {
      dom.careContactsStatus.textContent = 'Saved offline';
    }
    renderCareContacts(false);
  }

  function renderHospitalBag() {
    if (!carePlan || !dom.hospitalBagGroups) return;

    const progress = carePlan.getHospitalBagProgress(hospitalBagItems);
    if (dom.hospitalBagProgressPill) {
      dom.hospitalBagProgressPill.textContent = progress.label;
    }
    if (dom.dashboardBagPill) {
      dom.dashboardBagPill.textContent = progress.label;
    }
    if (dom.hospitalBagProgressFill) {
      dom.hospitalBagProgressFill.style.width = `${progress.percent}%`;
    }
    renderHospitalReadiness();

    const container = dom.hospitalBagGroups;
    container.innerHTML = '';

    carePlan.BAG_CATEGORIES.forEach((cat) => {
      const catItems = hospitalBagItems.filter((item) => item.category === cat.id);
      if (catItems.length === 0) return;

      const group = createEl('div', 'bag-group');
      const header = createEl('div', 'bag-group-header');
      header.appendChild(createEl('h4', 'bag-group-title', cat.label));
      const catPacked = catItems.filter((item) => item.checked).length;
      header.appendChild(createEl('span', 'bag-group-count', `${catPacked}/${catItems.length}`));
      group.appendChild(header);

      const ul = createEl('ul', 'bag-checklist');
      catItems.forEach((item) => {
        const li = createEl('li', `bag-item${item.checked ? ' is-checked' : ''}`);
        const label = createEl('label', 'bag-item-label');

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'bag-checkbox';
        checkbox.checked = Boolean(item.checked);
        checkbox.addEventListener('change', () => {
          triggerHaptic(15);
          hospitalBagItems = carePlan.saveHospitalBag(
            carePlan.toggleHospitalBagItem(hospitalBagItems, item.id)
          );
          renderHospitalBag();
        });

        const textSpan = createEl('span', 'bag-item-text', item.label);
        if (item.isCustom) {
          textSpan.appendChild(createEl('span', 'bag-custom-tag', 'Custom'));
        }

        label.appendChild(checkbox);
        label.appendChild(textSpan);
        li.appendChild(label);

        if (item.isCustom) {
          const delBtn = createEl('button', 'delete-item-btn', '×');
          delBtn.type = 'button';
          delBtn.setAttribute('aria-label', `Remove ${item.label}`);
          delBtn.addEventListener('click', () => {
            hospitalBagItems = carePlan.saveHospitalBag(
              carePlan.removeCustomHospitalBagItem(hospitalBagItems, item.id)
            );
            renderHospitalBag();
            showToast('Custom item removed');
          });
          li.appendChild(delBtn);
        }

        ul.appendChild(li);
      });

      group.appendChild(ul);
      container.appendChild(group);
    });
  }

  function renderCarePlanAll(forceFieldSync) {
    renderCareContacts(Boolean(forceFieldSync));
    renderHospitalBag();
  }

  function setCareJumpActive(sectionId) {
    if (!dom.careJumpButtons) return;
    dom.careJumpButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.careJump === sectionId);
    });
  }

  function scrollToCareSection(sectionId) {
    const target = $(sectionId);
    if (!target) return;
    setCareJumpActive(sectionId);
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openCarePlanModal(initialSectionId) {
    if (!dom.carePlanModal) return;
    renderCarePlanAll(true);
    dom.carePlanModal.hidden = false;
    const targetId = initialSectionId || 'care-contacts-card';
    setCareJumpActive(targetId);
    if (initialSectionId) {
      requestAnimationFrame(() => scrollToCareSection(initialSectionId));
    } else if (dom.careSheetBody) {
      dom.careSheetBody.scrollTop = 0;
    }
  }

  function closeCarePlanModal() {
    if (!dom.carePlanModal) return;
    dom.carePlanModal.hidden = true;
  }

  function handleTelLinkClick(event, focusInputEl, sectionId, missingMsg) {
    const href = event.currentTarget.getAttribute('href') || '';
    if (href.startsWith('tel:')) return;
    event.preventDefault();
    if (dom.carePlanModal && dom.carePlanModal.hidden) {
      openCarePlanModal(sectionId || 'care-contacts-card');
    } else if (sectionId) {
      scrollToCareSection(sectionId);
    }
    if (focusInputEl) {
      setTimeout(() => focusInputEl.focus(), 60);
    }
    showToast(missingMsg);
  }

  /* ---------------- LUXURY EDITION: CELEBRATION, SOUND & PARTNER SHARE ---------------- */

  function getMilestoneCelebrationTier(weeks) {
    if (!Number.isFinite(weeks)) return null;
    if (weeks >= 40) {
      return {
        tier: 40,
        badge: 'Week 40 · Due Week',
        title: 'Congratulations Mama, welcome to Due Week!',
        subtitle:
          'You made it to full term! Keep your Care Team numbers handy, rest deeply, and trust every instinct.'
      };
    }
    if (weeks >= 28) {
      return {
        tier: 28,
        badge: 'Week 28+ · 3rd Trimester',
        title: 'Congratulations Mama, welcome to Trimester 3!',
        subtitle:
          'You are in the home stretch. Baby is growing strong—remember to count kicks daily and stay hydrated.'
      };
    }
    if (weeks >= 13) {
      return {
        tier: 13,
        badge: 'Week 13+ · 2nd Trimester',
        title: 'Congratulations Mama, welcome to Trimester 2!',
        subtitle:
          'Welcome to the golden trimester! Baby is busy forming tiny movements and unique fingerprints.'
      };
    }
    return null;
  }

  function stopPastelConfetti() {
    if (confettiAnimationId !== null) {
      cancelAnimationFrame(confettiAnimationId);
      confettiAnimationId = null;
    }
    if (dom.confettiCanvas) {
      const ctx = dom.confettiCanvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, dom.confettiCanvas.width, dom.confettiCanvas.height);
      }
    }
  }

  function startPastelConfetti() {
    const canvas = dom.confettiCanvas;
    if (!canvas) return;
    stopPastelConfetti();

    if (
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const palette = isDark
      ? ['#E27A96', '#E7C27D', '#F2B8C6', '#8FC9AE', '#CFC0EE', '#FFF0F5']
      : ['#E8B4B8', '#C95A78', '#D9AE68', '#B8D8BA', '#E9D5EC', '#F9E6E8'];

    const particles = Array.from({ length: 65 }, () => ({
      x: Math.random() * width,
      y: -20 - Math.random() * (height * 0.35),
      w: 7 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      vx: (Math.random() - 0.5) * 3.2,
      vy: 2.1 + Math.random() * 3.0,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: 0.95
    }));

    const startTime = performance.now();
    const durationMs = 3600;

    function frame(now) {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      const fadeRatio = elapsed > durationMs - 900 ? Math.max(0, (durationMs - elapsed) / 900) : 1;

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.035;
        p.rot += p.vRot;
        ctx.save();
        ctx.globalAlpha = p.alpha * fadeRatio;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      if (elapsed < durationMs) {
        confettiAnimationId = requestAnimationFrame(frame);
      } else {
        stopPastelConfetti();
      }
    }

    confettiAnimationId = requestAnimationFrame(frame);
  }

  function closeCelebrationModal() {
    stopPastelConfetti();
    if (dom.celebrationModal) {
      dom.celebrationModal.hidden = true;
    }
  }

  function checkMilestoneCelebration(stats) {
    if (!stats || !stats.valid || !dom.celebrationModal) return;
    const tierInfo = getMilestoneCelebrationTier(stats.weeks);
    if (!tierInfo) return;

    let celebratedTier = 0;
    try {
      celebratedTier = Number.parseInt(localStorage.getItem(CELEBRATION_STORAGE_KEY), 10) || 0;
    } catch (_) {
      celebratedTier = 0;
    }

    if (tierInfo.tier <= celebratedTier) return;

    try {
      localStorage.setItem(CELEBRATION_STORAGE_KEY, String(tierInfo.tier));
    } catch (_) {
      // Ignore storage error
    }

    dom.celebrationBadge.textContent = tierInfo.badge;
    dom.celebrationTitle.textContent = tierInfo.title;
    dom.celebrationSubtitle.textContent = `${tierInfo.subtitle} Baby is now about the size of a ${stats.milestone.name}!`;
    dom.celebrationModal.hidden = false;
    startPastelConfetti();
  }

  function renderSoundMachineUi(snap) {
    if (!snap || !soundMod) return;

    if (dom.soundModeGroup) {
      dom.soundModeGroup.querySelectorAll('[data-sound-mode]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.soundMode === snap.mode);
      });
    }

    if (dom.breathPacerStage) {
      const showPacer = snap.mode === 'breathing';
      dom.breathPacerStage.hidden = !showPacer;
      if (showPacer && dom.breathPacerOrb) {
        dom.breathPacerOrb.dataset.phase = snap.breathPhase.phase;
        dom.breathPhaseLabel.textContent = snap.breathPhase.label;
        dom.breathCountdownNum.textContent =
          snap.breathPhase.remainingSec > 0 ? String(snap.breathPhase.remainingSec) : '4';
      }
    }

    if (dom.soundPlayToggleBtn) {
      dom.soundPlayToggleBtn.textContent = snap.isPlaying ? 'Pause Soundscape' : 'Play Soundscape';
    }

    if (dom.soundVolumeSlider && dom.soundVolumeVal) {
      const pct = Math.round(snap.volume * 100);
      dom.soundVolumeSlider.value = String(pct);
      dom.soundVolumeVal.textContent = `${pct}%`;
    }

    if (dom.soundTimerGroup) {
      dom.soundTimerGroup.querySelectorAll('[data-sleep-min]').forEach((btn) => {
        const mins = Number.parseInt(btn.dataset.sleepMin, 10) || 0;
        btn.classList.toggle('is-selected', mins === snap.sleepTimerMinutes);
      });
    }

    if (dom.soundTimerDisplay) {
      const showTimer = snap.isPlaying && snap.remainingTimerSec > 0;
      dom.soundTimerDisplay.hidden = !showTimer;
      if (showTimer) {
        dom.soundTimerDisplay.textContent = soundMod.formatTimerRemaining(snap.remainingTimerSec);
      }
    }

    if (dom.dashboardSoundStatus) {
      dom.dashboardSoundStatus.textContent = snap.isPlaying ? `Playing · ${snap.modeMeta.label}` : 'Offline Audio';
    }

    if (dom.soundActiveBar && dom.soundActiveLabel) {
      dom.soundActiveBar.hidden = !snap.isPlaying;
      if (snap.isPlaying) {
        const timerSuffix =
          snap.remainingTimerSec > 0 ? ` (${soundMod.formatTimerRemaining(snap.remainingTimerSec)})` : '';
        dom.soundActiveLabel.textContent = `${snap.modeMeta.label}${timerSuffix}`;
      }
    }
  }

  function openSoundMachineModal() {
    if (!dom.soundMachineModal) return;
    if (soundEngine) {
      renderSoundMachineUi(soundEngine.getSnapshot());
    }
    dom.soundMachineModal.hidden = false;
  }

  function closeSoundMachineModal() {
    if (dom.soundMachineModal) {
      dom.soundMachineModal.hidden = true;
    }
  }

  function buildPartnerUpdateMessage() {
    const stats = getCurrentStats();
    const week = stats && stats.valid ? stats.weeks : 0;
    const milestone = stats && stats.valid ? stats.milestone : calc.getMilestone(4);
    const kicksToday = calc.computeTodaysKickCount(state.kicks);
    const latestEntry = state.journal.entries[0];
    const momMood =
      latestEntry && (latestEntry.mood || latestEntry.note)
        ? latestEntry.mood || latestEntry.note.slice(0, 60)
        : 'Doing well!';

    const now = new Date();
    const dateStamp = now.toLocaleDateString(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
    const timeStamp = now
      .toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
      .replace(/\b(am|pm)\b/gi, (m) => m.toUpperCase());

    let savedName = '';
    try {
      savedName = localStorage.getItem('bellyhaven_user_name') || '';
    } catch (_) {}
    const rawName = (dom.userNameInput && dom.userNameInput.value ? dom.userNameInput.value.trim() : '')
      || savedName.trim();
    const displayName = rawName || 'Mom';

    return [
      `🍼 ${displayName}'s BellyHaven Update (Week ${week} - ${milestone.name})!`,
      `📅 ${dateStamp} · ${timeStamp}`,
      `✨ Baby is roughly ${milestone.length} long and moving active!`,
      `🩺 Kicks counted today: ${kicksToday}.`,
      `💕 ${displayName}'s mood: ${momMood}.`,
      'Reminder for dad: Keep mom hydrated and bring snacks! 🥑'
    ].join('\n');
  }

  function updatePartnerShareLinks(message) {
    const encoded = encodeURIComponent(message || '');
    if (dom.partnerWhatsappLink) {
      dom.partnerWhatsappLink.href = `https://api.whatsapp.com/send?text=${encoded}`;
    }
    if (dom.partnerSmsLink) {
      dom.partnerSmsLink.href = `sms:?&body=${encoded}`;
    }
    if (dom.partnerEmailLink) {
      dom.partnerEmailLink.href = `mailto:?subject=${encodeURIComponent('BellyHaven Pregnancy Update')}&body=${encoded}`;
    }
  }

  function openPartnerShareModal() {
    if (!dom.partnerShareModal) return;
    const msg = buildPartnerUpdateMessage();
    if (dom.partnerUpdateText) {
      dom.partnerUpdateText.value = msg;
    }
    updatePartnerShareLinks(msg);
    dom.partnerShareModal.hidden = false;
  }

  function closePartnerShareModal() {
    if (dom.partnerShareModal) {
      dom.partnerShareModal.hidden = true;
    }
  }

  async function copyTextWithFallback(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Fallback below
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const copied = document.execCommand('copy');
      ta.remove();
      return copied;
    } catch (_) {
      return false;
    }
  }

  async function handlePartnerSocialCopyShare(targetUrl, appLabel) {
    const message = dom.partnerUpdateText ? dom.partnerUpdateText.value : '';
    const copied = await copyTextWithFallback(message);
    showToast(
      copied
        ? `Message copied! Paste & send in ${appLabel}`
        : `Opening ${appLabel} — copy message above first`
    );
    if (typeof window !== 'undefined' && typeof window.open === 'function') {
      try {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      } catch (_) {
        // Ignore popup restrictions
      }
    }
  }

  async function handlePartnerNativeShare() {
    const message = dom.partnerUpdateText ? dom.partnerUpdateText.value.trim() : buildPartnerUpdateMessage();
    if (!message) return;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'BellyHaven Baby Update',
          text: message
        });
        showToast('Update shared!');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    const copied = await copyTextWithFallback(message);
    if (copied) {
      showToast('Share unavailable — message copied! Tap WhatsApp or paste anywhere.');
    } else {
      showToast('Use WhatsApp or copy the message above');
    }
  }

  /* ---------------- BOUTIQUE FEATURES: BABY NOTE, WEIGHT CHART, GYRO TILT ---------------- */

  function setBabyNoteListenState(nextState) {
    if (!dom.babyNoteListenBtn) return;
    let normalized = 'idle';
    if (typeof nextState === 'string') {
      if (nextState === 'loading' || nextState === 'playing' || nextState === 'paused' || nextState === 'idle') {
        normalized = nextState;
      }
    } else if (nextState) {
      normalized = 'playing';
    }

    const isLoading = normalized === 'loading';
    const isPlaying = normalized === 'playing';
    const isPaused = normalized === 'paused';

    dom.babyNoteListenBtn.classList.toggle('is-loading', isLoading);
    dom.babyNoteListenBtn.classList.toggle('is-playing', isPlaying);
    dom.babyNoteListenBtn.classList.toggle('is-speaking', isPlaying);
    dom.babyNoteListenBtn.classList.toggle('is-paused', isPaused);
    dom.babyNoteListenBtn.setAttribute('aria-pressed', String(isLoading || isPlaying));
    dom.babyNoteListenBtn.setAttribute('aria-busy', String(isLoading));

    let labelText = 'Listen';
    let ariaLabel = 'Listen to A Note from Baby';
    if (isLoading) {
      labelText = 'Tuning voice...';
      ariaLabel = 'Tuning neural voice, tap to cancel';
    } else if (isPlaying) {
      labelText = 'Playing...';
      ariaLabel = 'Playing A Note from Baby, tap to pause';
    } else if (isPaused) {
      labelText = 'Resume';
      ariaLabel = 'Paused A Note from Baby, tap to resume';
    }

    dom.babyNoteListenBtn.setAttribute('aria-label', ariaLabel);
    if (dom.babyNoteListenLabel) {
      dom.babyNoteListenLabel.textContent = labelText;
    }
  }

  function renderBabyNoteWeekDrawer(stats, shownNoteWeek) {
    if (!dom.browseAllWeeksBtn || !dom.babyNoteWeekPills) return;
    const pro = isBlossomPro();
    const currentNoteWeek = getCurrentBabyNoteWeek(stats);
    const activeDisplayWeek = Math.max(4, Math.min(40, shownNoteWeek || currentNoteWeek));

    dom.browseAllWeeksBtn.classList.toggle('is-unlocked', pro);
    if (dom.browseWeeksLockBadge) {
      dom.browseWeeksLockBadge.textContent = pro ? 'PRO ✨' : 'PRO 🔒';
    }
    if (dom.babyNoteDrawerHint) {
      const hintLine = referralMod ? ` · ${referralMod.getShortDiscountHint(referralState)}` : '';
      dom.babyNoteDrawerHint.textContent = pro
        ? 'Tap any week (4–40) to read & listen to Baby’s weekly letter.'
        : `Week ${currentNoteWeek} is free. Tap any locked week to unlock all 40 weeks${hintLine}`;
    }
    if (dom.babyNoteCurrentWeekBtn) {
      dom.babyNoteCurrentWeekBtn.hidden = !pro || activeDisplayWeek === currentNoteWeek;
    }

    dom.babyNoteWeekPills.innerHTML = '';
    for (let w = 4; w <= 40; w += 1) {
      const isCurrent = w === currentNoteWeek;
      const isSelected = w === activeDisplayWeek;
      const isLocked = !pro && !isCurrent;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.archiveWeek = String(w);
      btn.className = 'week-archive-pill';
      if (isCurrent) btn.classList.add('is-current');
      if (isSelected) btn.classList.add('is-selected');
      if (isLocked) btn.classList.add('is-locked');
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      btn.setAttribute(
        'aria-label',
        isCurrent
          ? `Week ${w} (Current week, Free)`
          : isLocked
            ? `Week ${w} (Blossom PRO)`
            : `Week ${w}`
      );
      btn.appendChild(document.createTextNode(`W${w}`));
      if (isLocked) {
        const lockSpan = createEl('span', 'week-archive-lock-icon', '🔒');
        lockSpan.setAttribute('aria-hidden', 'true');
        btn.appendChild(lockSpan);
      }
      dom.babyNoteWeekPills.appendChild(btn);
    }
  }

  function selectArchiveWeek(targetWeek) {
    const stats = getCurrentStats();
    if (!stats || !stats.valid) return;
    const currentNoteWeek = getCurrentBabyNoteWeek(stats);
    const cleanWeek = Math.max(4, Math.min(40, Math.floor(Number(targetWeek) || currentNoteWeek)));
    if (!isBlossomPro() && cleanWeek !== currentNoteWeek) {
      openBlossomPaywall(WEEK_ARCHIVE_PAYWALL_MSG, () => {
        previewMilestoneWeek = cleanWeek;
        renderMilestoneCard(stats.weeks);
      });
      return;
    }
    const currentMilestoneWeek = getCurrentMilestoneWeek(stats);
    previewMilestoneWeek = cleanWeek === currentMilestoneWeek ? null : cleanWeek;
    renderMilestoneCard(stats.weeks);
  }

  function renderBabyNoteCard(week) {
    if (!dom.babyNoteCard || !babyNotesMod) return;
    const stats = getCurrentStats();
    const pro = isBlossomPro();
    const currentNoteWeek = getCurrentBabyNoteWeek(stats);
    const requestedWeek = !pro && stats && stats.valid ? currentNoteWeek : week;
    const note = babyNotesMod.getBabyNote(requestedWeek, getSavedUserName());
    if (activeNoteWeek !== null && activeNoteWeek !== note.week && speechReader && speechReader.isSpeaking()) {
      speechReader.stop();
      setBabyNoteListenState('idle');
    }
    activeNoteWeek = note.week;

    if (dom.babyNoteWeekPill) dom.babyNoteWeekPill.textContent = `Week ${note.week}`;
    if (dom.babyNoteTitle) dom.babyNoteTitle.textContent = note.title;
    if (dom.babyNoteMessage) dom.babyNoteMessage.textContent = note.message;
    if (dom.babyNoteSignoff) dom.babyNoteSignoff.textContent = note.signOff;

    renderBabyNoteWeekDrawer(stats, note.week);
  }

  function handleBabyNoteListenClick() {
    if (!speechReader || !babyNotesMod) return;

    const stats = getCurrentStats();
    const currentNoteWeek = getCurrentBabyNoteWeek(stats);
    const week = activeNoteWeek || currentNoteWeek;
    if (!isBlossomPro() && stats && stats.valid && week !== currentNoteWeek) {
      openBlossomPaywall(WEEK_ARCHIVE_PAYWALL_MSG, () => {
        handleBabyNoteListenClick();
      });
      return;
    }

    const currentState = typeof speechReader.getState === 'function'
      ? speechReader.getState()
      : (speechReader.isSpeaking() ? 'playing' : 'idle');

    if (currentState === 'loading') {
      speechReader.stop();
      setBabyNoteListenState('idle');
      return;
    }

    if (currentState === 'playing') {
      if (typeof speechReader.pause === 'function' && speechReader.pause()) {
        setBabyNoteListenState('paused');
      } else {
        speechReader.stop();
        setBabyNoteListenState('idle');
      }
      return;
    }

    if (currentState === 'paused') {
      if (typeof speechReader.resume === 'function' && speechReader.resume()) {
        setBabyNoteListenState('playing');
        return;
      }
      speechReader.stop();
    }

    const note = babyNotesMod.getBabyNote(week, getSavedUserName());
    const started = speechReader.speak(note, {
      onLoading: () => setBabyNoteListenState('loading'),
      onStart: () => setBabyNoteListenState('playing'),
      onPause: () => setBabyNoteListenState('paused'),
      onResume: () => setBabyNoteListenState('playing'),
      onEnd: () => setBabyNoteListenState('idle'),
      onError: () => {
        setBabyNoteListenState('idle');
        showToast('Audio playback unavailable in this browser');
      },
      onUnsupported: () => {
        setBabyNoteListenState('idle');
        showToast('Speech synthesis is not supported in this browser');
      }
    });

    if (!started) {
      setBabyNoteListenState('idle');
    }
  }

  function syncWeightInputsFromState() {
    if (!weightMod || !dom.prePregnancyWeight || !dom.maternalHeight) return;
    const wt = state.weightTracker || { unit: 'kg', preWeightKg: null, heightCm: null };
    const unit = wt.unit === 'lbs' ? 'lbs' : 'kg';

    if (dom.weightUnitGroup) {
      dom.weightUnitGroup.querySelectorAll('[data-weight-unit]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.weightUnit === unit);
      });
    }

    if (dom.preWeightLabel) {
      dom.preWeightLabel.textContent = `Pre-Pregnancy Weight (${unit})`;
    }
    if (dom.heightLabel) {
      dom.heightLabel.textContent = unit === 'lbs' ? 'Height (in)' : 'Height (cm)';
    }

    dom.prePregnancyWeight.placeholder = unit === 'lbs' ? 'e.g. 132' : 'e.g. 60';
    dom.maternalHeight.placeholder = unit === 'lbs' ? 'e.g. 65' : 'e.g. 165';

    if (document.activeElement !== dom.prePregnancyWeight) {
      dom.prePregnancyWeight.value =
        Number.isFinite(wt.preWeightKg) && wt.preWeightKg > 0
          ? String(unit === 'lbs' ? Math.round(weightMod.kgToLbs(wt.preWeightKg) * 10) / 10 : wt.preWeightKg)
          : '';
    }
    if (document.activeElement !== dom.maternalHeight) {
      dom.maternalHeight.value =
        Number.isFinite(wt.heightCm) && wt.heightCm > 0
          ? String(unit === 'lbs' ? Math.round(weightMod.cmToIn(wt.heightCm) * 10) / 10 : wt.heightCm)
          : '';
    }
  }

  function renderWeightTracker() {
    if (!weightMod || !dom.weightChartContainer) return;
    const wt = state.weightTracker || { unit: 'kg', preWeightKg: null, heightCm: null };
    const unit = wt.unit === 'lbs' ? 'lbs' : 'kg';
    const stats = getCurrentStats();

    const model = weightMod.computeWeightChartModel({
      unit,
      preWeightKg: wt.preWeightKg,
      heightCm: wt.heightCm,
      currentWeek: stats && stats.valid ? stats.gestationDays / 7 : null,
      journalEntries: state.journal.entries,
      lmpDate: stats && stats.valid ? stats.lmp : null,
      calc
    });

    if (dom.bmiResultPill && dom.acogRangeSummary) {
      if (model.bmiInfo) {
        const minDisp = weightMod.toDisplayWeight(model.guide.totalMinKg, unit);
        const maxDisp = weightMod.toDisplayWeight(model.guide.totalMaxKg, unit);
        dom.bmiResultPill.textContent = `BMI ${model.bmiInfo.bmi} · ${model.bmiInfo.categoryLabel}`;
        dom.acogRangeSummary.textContent = `ACOG 40w gain goal: +${minDisp} to +${maxDisp} ${unit}`;
      } else {
        dom.bmiResultPill.textContent = 'BMI: Enter baseline';
        dom.acogRangeSummary.textContent = 'Healthy 40-week gain band updates automatically';
      }
    }

    weightMod.renderWeightChartSvg(dom.weightChartContainer, model);

    if (dom.weightTrajectoryNote) {
      const noLmpHint =
        (!stats || !stats.valid) && model.bmiInfo
          ? ' Save your LMP or Due Date on Progress to map check-ins by week.'
          : '';
      dom.weightTrajectoryNote.textContent = `${model.statusNote}${noLmpHint}`;
    }
  }

  function handleWeightTrackerInput() {
    if (!weightMod || !dom.prePregnancyWeight || !dom.maternalHeight) return;
    const wt = state.weightTracker || (state.weightTracker = { unit: 'kg', preWeightKg: null, heightCm: null });
    const unit = wt.unit === 'lbs' ? 'lbs' : 'kg';

    const rawW = Number.parseFloat(dom.prePregnancyWeight.value);
    const rawH = Number.parseFloat(dom.maternalHeight.value);

    const wKg = Number.isFinite(rawW) && rawW > 0 ? (unit === 'lbs' ? weightMod.lbsToKg(rawW) : rawW) : null;
    const hCm = Number.isFinite(rawH) && rawH > 0 ? (unit === 'lbs' ? weightMod.inToCm(rawH) : rawH) : null;

    wt.preWeightKg = wKg !== null && wKg >= 25 && wKg <= 260 ? Math.round(wKg * 100) / 100 : null;
    wt.heightCm = hCm !== null && hCm >= 90 && hCm <= 250 ? Math.round(hCm * 100) / 100 : null;

    persist();
    renderWeightTracker();
  }

  function handleWeightUnitToggle(nextUnit) {
    if (!weightMod) return;
    const targetUnit = nextUnit === 'lbs' ? 'lbs' : 'kg';
    const wt = state.weightTracker || (state.weightTracker = { unit: 'kg', preWeightKg: null, heightCm: null });
    if (wt.unit === targetUnit) return;
    wt.unit = targetUnit;
    persist();
    if (dom.prePregnancyWeight && document.activeElement === dom.prePregnancyWeight) {
      dom.prePregnancyWeight.blur();
    }
    if (dom.maternalHeight && document.activeElement === dom.maternalHeight) {
      dom.maternalHeight.blur();
    }
    syncWeightInputsFromState();
    renderWeightTracker();
  }

  function initGyroscopicMilestoneTilt() {
    const card = dom.milestoneCard;
    if (!card || gyroTiltController) return null;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return null;

    const MAX_TILT_DEG = 6;
    const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

    let baseBeta = null;
    let baseGamma = null;
    let targetTiltX = 0;
    let targetTiltY = 0;
    let currentTiltX = 0;
    let currentTiltY = 0;
    let targetGlareX = 50;
    let targetGlareY = 32;
    let currentGlareX = 50;
    let currentGlareY = 32;
    let rafId = null;
    let lastGyroMs = 0;
    let orientationAttached = false;

    function applyFrame() {
      currentTiltX += (targetTiltX - currentTiltX) * 0.18;
      currentTiltY += (targetTiltY - currentTiltY) * 0.18;
      currentGlareX += (targetGlareX - currentGlareX) * 0.18;
      currentGlareY += (targetGlareY - currentGlareY) * 0.18;

      card.style.setProperty('--tilt-x', `${currentTiltX.toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${currentTiltY.toFixed(2)}deg`);
      card.style.setProperty('--glare-x', `${currentGlareX.toFixed(1)}%`);
      card.style.setProperty('--glare-y', `${currentGlareY.toFixed(1)}%`);

      const moving =
        Math.abs(targetTiltX - currentTiltX) > 0.03 ||
        Math.abs(targetTiltY - currentTiltY) > 0.03 ||
        Math.abs(targetGlareX - currentGlareX) > 0.2;

      if (moving) {
        rafId = requestAnimationFrame(applyFrame);
      } else {
        rafId = null;
      }
    }

    function scheduleFrame() {
      if (rafId === null) {
        rafId = requestAnimationFrame(applyFrame);
      }
    }

    function onDeviceOrientation(event) {
      if (card.hidden || !Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
      lastGyroMs = Date.now();

      if (baseBeta === null || baseGamma === null) {
        baseBeta = event.beta;
        baseGamma = event.gamma;
      }

      const deltaBeta = clamp(event.beta - baseBeta, -28, 28);
      const deltaGamma = clamp(event.gamma - baseGamma, -28, 28);

      targetTiltX = clamp((-deltaBeta / 28) * MAX_TILT_DEG, -MAX_TILT_DEG, MAX_TILT_DEG);
      targetTiltY = clamp((deltaGamma / 28) * MAX_TILT_DEG, -MAX_TILT_DEG, MAX_TILT_DEG);
      targetGlareX = clamp(50 + (targetTiltY / MAX_TILT_DEG) * 34, 10, 90);
      targetGlareY = clamp(36 - (targetTiltX / MAX_TILT_DEG) * 28, 10, 90);
      scheduleFrame();
    }

    function attachOrientationListener() {
      if (orientationAttached || !('DeviceOrientationEvent' in window)) return;
      window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
      orientationAttached = true;
    }

    if (
      typeof window.DeviceOrientationEvent !== 'undefined' &&
      typeof window.DeviceOrientationEvent.requestPermission === 'function'
    ) {
      const requestIosGyro = (evt) => {
        if (evt.target && evt.target.closest('button')) return;
        window.DeviceOrientationEvent.requestPermission()
          .then((res) => {
            if (res === 'granted') attachOrientationListener();
          })
          .catch(() => {});
      };
      card.addEventListener('click', requestIosGyro, { once: true, passive: true });
    } else {
      attachOrientationListener();
    }

    // Subtle pointer tilt & specular highlight on desktop mouse devices
    card.addEventListener(
      'pointermove',
      (evt) => {
        if (evt.pointerType === 'touch' || Date.now() - lastGyroMs < 1500) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const normX = clamp((evt.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5) * 2;
        const normY = clamp((evt.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5) * 2;
        targetTiltX = clamp(-normY * (MAX_TILT_DEG * 0.75), -MAX_TILT_DEG, MAX_TILT_DEG);
        targetTiltY = clamp(normX * (MAX_TILT_DEG * 0.75), -MAX_TILT_DEG, MAX_TILT_DEG);
        targetGlareX = clamp((normX * 0.5 + 0.5) * 100, 10, 90);
        targetGlareY = clamp((normY * 0.5 + 0.5) * 100, 10, 90);
        scheduleFrame();
      },
      { passive: true }
    );

    card.addEventListener(
      'pointerleave',
      () => {
        if (Date.now() - lastGyroMs < 1500) return;
        targetTiltX = 0;
        targetTiltY = 0;
        targetGlareX = 50;
        targetGlareY = 32;
        scheduleFrame();
      },
      { passive: true }
    );

    gyroTiltController = {
      resetBaseline: () => {
        baseBeta = null;
        baseGamma = null;
      }
    };
    return gyroTiltController;
  }

  /* ---------------- SETTINGS / BACKUP / RESET ---------------- */

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function getThemePreference() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'auto') return saved;
    } catch (_) {
      // Ignore storage access errors
    }
    return 'auto';
  }

  function resolveThemeMode(pref) {
    if (pref === 'light' || pref === 'dark') return pref;
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  function applyThemePreference(pref, persistPref = false) {
    const validPref = pref === 'light' || pref === 'dark' ? pref : 'auto';
    if (persistPref) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, validPref);
      } catch (_) {
        // Ignore storage write errors
      }
    }
    const resolved = resolveThemeMode(validPref);
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.setAttribute('data-theme', resolved);
      document.documentElement.setAttribute('data-theme-pref', validPref);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', resolved === 'dark' ? '#0D0A11' : '#C95A78');
      }
    }
    if (dom.themeToggleBtn) {
      const nextIsDark = resolved !== 'dark';
      dom.themeToggleBtn.setAttribute('aria-pressed', String(resolved === 'dark'));
      dom.themeToggleBtn.setAttribute(
        'aria-label',
        nextIsDark ? 'Switch to Moonlight Dark Mode' : 'Switch to Royal Blossom Light Mode'
      );
      dom.themeToggleBtn.title = nextIsDark
        ? 'Moonlight Dark Mode'
        : 'Royal Blossom Light Mode';
    }
    if (dom.settingsThemeGroup) {
      dom.settingsThemeGroup.querySelectorAll('[data-theme-choice]').forEach((btn) => {
        btn.classList.toggle('is-selected', btn.dataset.themeChoice === validPref);
      });
    }
    if (dom.settingsThemeBadge) {
      dom.settingsThemeBadge.textContent =
        validPref === 'dark'
          ? 'Moonlight'
          : validPref === 'light'
            ? 'Blossom'
            : resolved === 'dark'
              ? 'Auto · Dark'
              : 'Auto · Light';
    }
  }

  const TZ_TO_COUNTRY = {
    'Asia/Kolkata': 'IN',
    'Asia/Calcutta': 'IN',
    'America/New_York': 'US',
    'America/Chicago': 'US',
    'America/Denver': 'US',
    'America/Los_Angeles': 'US',
    'America/Phoenix': 'US',
    'America/Anchorage': 'US',
    'Pacific/Honolulu': 'US',
    'Europe/London': 'GB',
    'America/Toronto': 'CA',
    'America/Vancouver': 'CA',
    'Australia/Sydney': 'AU',
    'Australia/Melbourne': 'AU',
    'Asia/Dubai': 'AE',
    'Asia/Singapore': 'SG',
    'Europe/Paris': 'FR',
    'Europe/Berlin': 'DE',
    'Asia/Tokyo': 'JP'
  };

  const COUNTRY_LANG_OPTIONS = [
    { id: 'auto', code: '', label: 'Auto (Device)', locale: undefined, timeZone: undefined },
    { id: 'en-US', code: 'US', label: 'English (US)', locale: 'en-US', timeZone: 'America/New_York' },
    { id: 'en-GB', code: 'GB', label: 'English (UK)', locale: 'en-GB', timeZone: 'Europe/London' },
    { id: 'en-IN', code: 'IN', label: 'India (EN)', locale: 'en-IN', timeZone: 'Asia/Kolkata' },
    { id: 'en-AU', code: 'AU', label: 'Australia', locale: 'en-AU', timeZone: 'Australia/Sydney' },
    { id: 'en-CA', code: 'CA', label: 'Canada', locale: 'en-CA', timeZone: 'America/Toronto' },
    { id: 'en-SG', code: 'SG', label: 'Singapore', locale: 'en-SG', timeZone: 'Asia/Singapore' },
    { id: 'en-AE', code: 'AE', label: 'UAE', locale: 'en-AE', timeZone: 'Asia/Dubai' },
    { id: 'de-DE', code: 'DE', label: 'Deutsch', locale: 'de-DE', timeZone: 'Europe/Berlin' },
    { id: 'fr-FR', code: 'FR', label: 'Français', locale: 'fr-FR', timeZone: 'Europe/Paris' },
    { id: 'it-IT', code: 'IT', label: 'Italiano', locale: 'it-IT', timeZone: 'Europe/Rome' },
    { id: 'es-ES', code: 'ES', label: 'Español', locale: 'es-ES', timeZone: 'Europe/Madrid' },
    { id: 'nl-NL', code: 'NL', label: 'Nederlands', locale: 'nl-NL', timeZone: 'Europe/Amsterdam' },
    { id: 'pt-PT', code: 'PT', label: 'Português', locale: 'pt-PT', timeZone: 'Europe/Lisbon' }
  ];

  const CORE_UI_I18N = {
    en: {
      nav: ['Progress', 'Kicks', 'Timer', 'Journal', 'Haven AI'],
      dateSetup: 'Date Setup',
      kicksTitle: 'Fetal Kick Counter',
      timerTitle: 'Contraction Timer',
      journalTitle: 'Daily Check-In',
      settingsTitle: 'Settings & Backup'
    },
    de: {
      nav: ['Verlauf', 'Tritte', 'Timer', 'Tagebuch', 'Haven AI'],
      dateSetup: 'Datum einrichten',
      kicksTitle: 'Kindsbewegungen',
      timerTitle: 'Wehen-Timer',
      journalTitle: 'Täglicher Check-In',
      settingsTitle: 'Einstellungen & Backup'
    },
    fr: {
      nav: ['Suivi', 'Coups', 'Chrono', 'Journal', 'Haven AI'],
      dateSetup: 'Configurer la date',
      kicksTitle: 'Compteur de coups',
      timerTitle: 'Minuteur contractions',
      journalTitle: 'Bilan du jour',
      settingsTitle: 'Paramètres & Sauvegarde'
    },
    it: {
      nav: ['Progresso', 'Calci', 'Timer', 'Diario', 'Haven AI'],
      dateSetup: 'Imposta data',
      kicksTitle: 'Contacalci',
      timerTitle: 'Timer contrazioni',
      journalTitle: 'Check-in giornaliero',
      settingsTitle: 'Impostazioni & Backup'
    },
    es: {
      nav: ['Progreso', 'Patadas', 'Temporizador', 'Diario', 'Haven AI'],
      dateSetup: 'Configurar fecha',
      kicksTitle: 'Contador de patadas',
      timerTitle: 'Contracciones',
      journalTitle: 'Registro diario',
      settingsTitle: 'Ajustes y Respaldo'
    },
    nl: {
      nav: ['Voortgang', 'Schopjes', 'Timer', 'Dagboek', 'Haven AI'],
      dateSetup: 'Datum instellen',
      kicksTitle: 'Schopjesteller',
      timerTitle: 'Weeëntimer',
      journalTitle: 'Dagelijkse check-in',
      settingsTitle: 'Instellingen & Back-up'
    },
    pt: {
      nav: ['Progresso', 'Chutes', 'Timer', 'Diário', 'Haven AI'],
      dateSetup: 'Definir data',
      kicksTitle: 'Contador de chutes',
      timerTitle: 'Contrações',
      journalTitle: 'Check-in diário',
      settingsTitle: 'Configurações & Backup'
    }
  };

  function getRegionLangPreference() {
    try {
      const saved = localStorage.getItem(REGION_LANG_STORAGE_KEY);
      if (saved && COUNTRY_LANG_OPTIONS.some((o) => o.id === saved)) return saved;
    } catch (_) {}
    return 'auto';
  }

  function getActiveRegionOption() {
    const pref = getRegionLangPreference();
    return COUNTRY_LANG_OPTIONS.find((o) => o.id === pref) || COUNTRY_LANG_OPTIONS[0];
  }

  function applyRegionLangUi(pref, persistPref = false) {
    const opt = COUNTRY_LANG_OPTIONS.find((o) => o.id === pref) || COUNTRY_LANG_OPTIONS[0];
    if (persistPref) {
      try {
        localStorage.setItem(REGION_LANG_STORAGE_KEY, opt.id);
      } catch (_) {}
    }
    const langKey = opt.id === 'auto' ? 'en' : opt.id.slice(0, 2);
    const dict = CORE_UI_I18N[langKey] || CORE_UI_I18N.en;
    const navLabels = document.querySelectorAll('.bottom-nav .nav-btn span');
    navLabels.forEach((span, idx) => {
      if (dict.nav[idx]) span.textContent = dict.nav[idx];
    });
    const setH2 = (sel, text) => {
      const el = document.querySelector(sel);
      if (el) el.textContent = text;
    };
    setH2('#date-setup-card h2', dict.dateSetup);
    setH2('#tab-kicks h2', dict.kicksTitle);
    setH2('#tab-contractions h2', dict.timerTitle);
    setH2('#tab-journal h2', dict.journalTitle);
    setH2('#settings-modal-title', dict.settingsTitle);

    if (dom.settingsLangBadge) {
      dom.settingsLangBadge.textContent = opt.id === 'auto' ? 'Auto' : opt.label;
    }
    if (dom.settingsLangGroup) {
      dom.settingsLangGroup.innerHTML = '';
      COUNTRY_LANG_OPTIONS.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `choice-chip lang-choice-chip${item.id === opt.id ? ' is-selected' : ''}`;
        btn.dataset.regionLang = item.id;
        btn.innerHTML = `${item.code ? getCountryFlagSvg(item.code) : '<span>🌍</span>'}<span>${item.label}</span>`;
        dom.settingsLangGroup.appendChild(btn);
      });
    }
    if (dom.liveWatchFlag) delete dom.liveWatchFlag.dataset.rendered;
    if (dom.liveWatchDate) delete dom.liveWatchDate.dataset.rendered;
    if (dom.progressGreetingSub) delete dom.progressGreetingSub.dataset.rendered;
    if (dom.liveWatchZone) dom.liveWatchZone.textContent = '';
    updateLiveWatch();
  }

  function detectUserCountryCode() {
    const opt = getActiveRegionOption();
    if (opt && opt.code) return opt.code;
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (TZ_TO_COUNTRY[tz]) return TZ_TO_COUNTRY[tz];
      const lang = typeof navigator !== 'undefined' ? (navigator.language || '') : '';
      const regionMatch = lang.match(/[-_]([A-Za-z]{2})\b/);
      if (regionMatch) return regionMatch[1].toUpperCase();
    } catch (_) {
      // Fallback
    }
    return '';
  }

  function getCountryFlagSvg(code) {
    switch (code) {
      case 'IN':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="5.33" fill="#FF9933"/><rect y="5.33" width="24" height="5.34" fill="#FFFFFF"/><rect y="10.67" width="24" height="5.33" fill="#138808"/><circle cx="12" cy="8" r="2" fill="none" stroke="#000080" stroke-width="0.9"/><circle cx="12" cy="8" r="0.5" fill="#000080"/></svg>';
      case 'US':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#B22234"/><path d="M0 2.4h24M0 5.3h24M0 8.2h24M0 11.1h24M0 14h24" stroke="#FFFFFF" stroke-width="1.25"/><rect width="10.5" height="8.6" fill="#3C3B6E"/><circle cx="2.5" cy="2.2" r="0.6" fill="#FFF"/><circle cx="5.2" cy="2.2" r="0.6" fill="#FFF"/><circle cx="7.9" cy="2.2" r="0.6" fill="#FFF"/><circle cx="3.8" cy="4.3" r="0.6" fill="#FFF"/><circle cx="6.6" cy="4.3" r="0.6" fill="#FFF"/><circle cx="2.5" cy="6.4" r="0.6" fill="#FFF"/><circle cx="5.2" cy="6.4" r="0.6" fill="#FFF"/><circle cx="7.9" cy="6.4" r="0.6" fill="#FFF"/></svg>';
      case 'GB':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#012169"/><path d="M0 0l24 16M24 0L0 16" stroke="#FFF" stroke-width="2.6"/><path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" stroke-width="1.2"/><path d="M12 0v16M0 8h24" stroke="#FFF" stroke-width="4.2"/><path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="2.4"/></svg>';
      case 'CA':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="6" height="16" fill="#D80621"/><rect x="6" width="12" height="16" fill="#FFFFFF"/><rect x="18" width="6" height="16" fill="#D80621"/><path d="M12 3.5l1 2.4 2.2-.5-.8 2 1.6 1.1-2 .6.3 1.9-2.3-.8-2.3.8.3-1.9-2-.6 1.6-1.1-.8-2 2.2.5z" fill="#D80621"/></svg>';
      case 'AU':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#012169"/><rect width="10" height="7" fill="#012169"/><path d="M5 0v7M0 3.5h10" stroke="#FFF" stroke-width="1.8"/><path d="M5 0v7M0 3.5h10" stroke="#E4002B" stroke-width="1"/><circle cx="17.5" cy="4" r="0.9" fill="#FFF"/><circle cx="20" cy="7.5" r="0.8" fill="#FFF"/><circle cx="16" cy="9.5" r="0.8" fill="#FFF"/><circle cx="18.2" cy="12.5" r="1" fill="#FFF"/><circle cx="5" cy="11.5" r="1.4" fill="#FFF"/></svg>';
      case 'AE':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect x="6" width="18" height="5.33" fill="#00732F"/><rect x="6" y="5.33" width="18" height="5.34" fill="#FFFFFF"/><rect x="6" y="10.67" width="18" height="5.33" fill="#000000"/><rect width="6" height="16" fill="#FF0000"/></svg>';
      case 'SG':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="8" fill="#EF3340"/><rect y="8" width="24" height="8" fill="#FFFFFF"/><circle cx="5.5" cy="4" r="2.3" fill="#FFF"/><circle cx="6.5" cy="4" r="1.9" fill="#EF3340"/></svg>';
      case 'FR':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="8" height="16" fill="#002395"/><rect x="8" width="8" height="16" fill="#FFFFFF"/><rect x="16" width="8" height="16" fill="#ED2939"/></svg>';
      case 'DE':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="5.33" fill="#000000"/><rect y="5.33" width="24" height="5.34" fill="#DD0000"/><rect y="10.67" width="24" height="5.33" fill="#FFCE00"/></svg>';
      case 'JP':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#FFFFFF"/><circle cx="12" cy="8" r="4.2" fill="#BC002D"/></svg>';
      case 'IT':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="8" height="16" fill="#009246"/><rect x="8" width="8" height="16" fill="#FFFFFF"/><rect x="16" width="8" height="16" fill="#CE2B37"/></svg>';
      case 'ES':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="4" fill="#AA151B"/><rect y="4" width="24" height="8" fill="#F1BF00"/><rect y="12" width="24" height="4" fill="#AA151B"/></svg>';
      case 'NL':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="5.33" fill="#AE1C28"/><rect y="5.33" width="24" height="5.34" fill="#FFFFFF"/><rect y="10.67" width="24" height="5.33" fill="#21468B"/></svg>';
      case 'PT':
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="9.6" height="16" fill="#006600"/><rect x="9.6" width="14.4" height="16" fill="#FF0000"/><circle cx="9.6" cy="8" r="2.6" fill="#FFCC00"/></svg>';
      default:
        return '<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#E9ECEF"/><circle cx="12" cy="8" r="5" fill="none" stroke="#4A6FA5" stroke-width="1.3"/><ellipse cx="12" cy="8" rx="2.4" ry="5" fill="none" stroke="#4A6FA5" stroke-width="1"/><line x1="7" y1="8" x2="17" y2="8" stroke="#4A6FA5" stroke-width="1"/></svg>';
    }
  }

  function formatCountryWatchTime(dateObj, includeSeconds = true) {
    const dt = dateObj instanceof Date ? dateObj : new Date();
    const opt = getActiveRegionOption();
    try {
      const opts = {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      };
      if (includeSeconds) opts.second = '2-digit';
      if (opt && opt.timeZone) opts.timeZone = opt.timeZone;
      return dt.toLocaleTimeString(opt && opt.locale ? opt.locale : undefined, opts).toUpperCase();
    } catch (_) {
      return dt.toTimeString().slice(0, includeSeconds ? 8 : 5);
    }
  }

  function getCountryWatchZoneLabel() {
    const opt = getActiveRegionOption();
    try {
      const fmtOpts = { timeZoneName: 'short' };
      if (opt && opt.timeZone) fmtOpts.timeZone = opt.timeZone;
      const parts = new Intl.DateTimeFormat(opt && opt.locale ? opt.locale : undefined, fmtOpts).formatToParts(new Date());
      const tzPart = parts.find((p) => p.type === 'timeZoneName');
      if (tzPart && tzPart.value) return tzPart.value;
      const resolved = Intl.DateTimeFormat().resolvedOptions();
      return resolved && resolved.timeZone ? resolved.timeZone.split('/').pop().replace(/_/g, ' ') : '';
    } catch (_) {
      return '';
    }
  }

  function getCountryHour(dateObj, timeZone) {
    try {
      const opts = { hour: 'numeric', hour12: false };
      if (timeZone) opts.timeZone = timeZone;
      const h = parseInt(new Intl.DateTimeFormat('en-US', opts).format(dateObj), 10);
      if (Number.isFinite(h)) return h % 24;
    } catch (_) {}
    return dateObj.getHours();
  }

  function getGreetingBannerQuote(code, hour) {
    if (hour >= 5 && hour < 12) {
      return code === 'IN'
        ? '“A gentle new morning — wishing you and baby a peaceful, blessed day ahead.”'
        : '“A gentle new morning — one quiet breath, one day closer to holding your little universe.”';
    }
    if (hour >= 12 && hour < 17) {
      return '“Pause for a sip of water, mama — you are growing a miracle in every quiet hour.”';
    }
    if (hour >= 17 && hour < 21) {
      return '“Soften your shoulders tonight — today you carried love in ways words can’t measure.”';
    }
    return '“In the quiet stillness of the night, two heartbeats rest together — you are doing wonderfully.”';
  }

  function updateLiveWatch() {
    const now = new Date();
    const opt = getActiveRegionOption();
    const code = detectUserCountryCode();
    if (dom.liveWatchFlag && !dom.liveWatchFlag.dataset.rendered) {
      dom.liveWatchFlag.innerHTML = `${getCountryFlagSvg(code)}${code ? `<span>${code}</span>` : ''}`;
      dom.liveWatchFlag.dataset.rendered = '1';
    }
    if (dom.liveWatchTime) {
      dom.liveWatchTime.textContent = formatCountryWatchTime(now, true);
    }
    if (dom.liveWatchDate && !dom.liveWatchDate.dataset.rendered) {
      try {
        const dOpts = { weekday: 'short', day: 'numeric', month: 'short' };
        if (opt && opt.timeZone) dOpts.timeZone = opt.timeZone;
        dom.liveWatchDate.textContent = `· ${now.toLocaleDateString(opt && opt.locale ? opt.locale : undefined, dOpts)}`;
      } catch (_) {
        dom.liveWatchDate.textContent = '';
      }
      dom.liveWatchDate.dataset.rendered = '1';
    }
    if (dom.liveWatchZone && !dom.liveWatchZone.textContent) {
      dom.liveWatchZone.textContent = getCountryWatchZoneLabel();
    }
    if (dom.progressGreetingSub && !dom.progressGreetingSub.dataset.rendered) {
      const hr = getCountryHour(now, opt && opt.timeZone);
      dom.progressGreetingSub.textContent = getGreetingBannerQuote(code, hr);
      dom.progressGreetingSub.dataset.rendered = '1';
    }
  }

  function initTheme() {
    applyThemePreference(getThemePreference(), false);
    if (typeof window !== 'undefined' && window.matchMedia) {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => {
        if (getThemePreference() === 'auto') {
          applyThemePreference('auto', false);
        }
      };
      if (typeof media.addEventListener === 'function') {
        media.addEventListener('change', onChange);
      } else if (typeof media.addListener === 'function') {
        media.addListener(onChange);
      }
    }
  }

  function openSettingsModal() {
    dom.resetConfirmBox.hidden = true;
    if (dom.settingsUserName) dom.settingsUserName.value = getSavedUserName();
    dom.settingsDoctorPhone.value = state.profile.emergencyPhone || '';
    applyThemePreference(getThemePreference(), false);
    applyRegionLangUi(getRegionLangPreference(), false);
    renderBlossomUi();
    dom.settingsModal.hidden = false;
  }

  /* ---------------- INTERACTIVE BIRTH PLAN BUILDER ---------------- */

  function renderHospitalReadiness() {
    if (!carePlan || !carePlan.computeHospitalReadiness) return;
    const bpCount = birthPlanMod ? birthPlanMod.countSelectedPreferences(birthPlan) : 0;
    const info = carePlan.computeHospitalReadiness(careContacts, hospitalBagItems, bpCount);
    if (dom.dashboardReadinessPill) {
      dom.dashboardReadinessPill.textContent = `${info.score}% · ${info.label}`;
    }
    if (dom.dashboardReadinessFill) {
      dom.dashboardReadinessFill.style.width = `${info.score}%`;
    }
  }

  function downloadRoyalPartnerCardPng() {
    const canvas = document.createElement('canvas');
    const w = 900;
    const h = 1125;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stats = getCurrentStats();
    const userName = getSavedUserName() || 'Mama';
    const weekNum = stats && stats.valid ? stats.weeks : 20;
    const milestone = calc.getMilestone(weekNum);
    const kicksToday = calc.computeTodaysKickCount ? calc.computeTodaysKickCount(state.kicks.sessions) : 0;
    const latestEntry = state.journal.entries && state.journal.entries[0];
    const moodText = latestEntry && latestEntry.mood ? latestEntry.mood : 'Calm & Steady';

    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#16111D');
    bgGrad.addColorStop(0.55, '#22172A');
    bgGrad.addColorStop(1, '#140F1C');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#E5BF78';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, w - 72, h - 72);
    ctx.strokeStyle = 'rgba(226, 122, 150, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, 52, w - 104, h - 104);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#E5BF78';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('👑  BELLYHAVEN MILESTONE  ✨', w / 2, 130);

    ctx.fillStyle = '#F4AFC2';
    ctx.font = 'bold 68px Georgia, serif';
    ctx.fillText(stats && stats.valid ? `Week ${weekNum} (${stats.trimester.label})` : 'Our Little Miracle', w / 2, 240);

    ctx.fillStyle = '#FFF6F9';
    ctx.font = '32px sans-serif';
    ctx.fillText(`Baby is the size of a ${milestone.name}`, w / 2, 320);

    ctx.fillStyle = '#B6A7BD';
    ctx.font = '24px sans-serif';
    ctx.fillText(`${milestone.length}  ·  ${milestone.weight}`, w / 2, 370);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(110, 440, w - 220, 210);
    ctx.strokeStyle = 'rgba(229, 191, 120, 0.35)';
    ctx.strokeRect(110, 440, w - 220, 210);

    ctx.fillStyle = '#E5BF78';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`${userName}'s Check-In Today`, w / 2, 505);
    ctx.fillStyle = '#FFF6F9';
    ctx.font = '28px sans-serif';
    ctx.fillText(`💕 Mood: ${moodText}   ·   👣 Kicks Today: ${kicksToday}`, w / 2, 575);

    ctx.fillStyle = '#F4AFC2';
    ctx.font = 'italic 30px Georgia, serif';
    ctx.fillText('“How You Can Support Me This Week:”', w / 2, 760);
    ctx.fillStyle = '#EFE4EA';
    ctx.font = '26px sans-serif';
    ctx.fillText('Bring a warm glass of water, offer a gentle', w / 2, 825);
    ctx.fillText('shoulder rub, and celebrate this quiet milestone.', w / 2, 868);

    ctx.fillStyle = '#E5BF78';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('✨ Tracked privately with BellyHaven 💌', w / 2, 975);
    ctx.fillStyle = '#EFE4EA';
    ctx.font = '20px sans-serif';
    ctx.fillText('Expecting? Try BellyHaven free for your calm journey', w / 2, 1012);
    ctx.fillStyle = '#F2D28B';
    ctx.font = 'bold 18px sans-serif';
    const footerUrl = 'https://kumaryash294-design.github.io/bellyhaven';
    ctx.fillText(footerUrl, w / 2, 1046);
    const urlW = ctx.measureText(footerUrl).width;
    ctx.fillRect((w - urlW) / 2, 1051, urlW, 1.5);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `bellyhaven-milestone-week-${weekNum}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('📸 Milestone Story Card saved! ✨');
  }

  function exportKeepsakeBook() {
    if (!dom.doctorReport) return;
    const stats = getCurrentStats();
    const userName = getSavedUserName() || 'Mama';
    const weekNum = stats && stats.valid ? stats.weeks : 20;
    const milestone = calc.getMilestone(weekNum);
    const savedNames = (babyNamesList || []).slice(0, 8);
    const photos = (vaultPhotosCache || []).slice(0, 6);
    const noteObj = babyNotesMod && babyNotesMod.getBabyNote ? babyNotesMod.getBabyNote(weekNum, userName) : null;

    dom.doctorReport.innerHTML = '';
    const wrap = createEl('div', 'birth-plan-print');
    const hdr = createEl('div', 'report-header');
    const left = createEl('div');
    left.appendChild(createEl('h1', 'report-title', `👑 ${userName}'s 9-Month Pregnancy Keepsake Book`));
    left.appendChild(createEl('p', 'report-subtitle', 'BellyHaven Royal Memory Edition · Private On-Device Keepsake'));
    hdr.appendChild(left);
    wrap.appendChild(hdr);

    const metaGrid = createEl('div', 'report-meta-grid');
    [
      ['Stage', stats && stats.valid ? `Week ${stats.weeks} (${stats.trimester.label})` : 'Expecting'],
      ['Due Date', stats && stats.valid ? stats.eddReadable : 'Set in Date Setup'],
      ['Baby Size', `${milestone.name} (${milestone.length})`]
    ].forEach(([lbl, val]) => {
      const box = createEl('div', 'report-meta-box');
      box.appendChild(createEl('span', 'report-meta-label', lbl));
      box.appendChild(createEl('strong', 'report-meta-val', val));
      metaGrid.appendChild(box);
    });
    wrap.appendChild(metaGrid);

    if (noteObj) {
      const sec = createEl('section', 'report-section');
      sec.appendChild(createEl('h2', '', `💌 A Note from Baby (Week ${weekNum})`));
      sec.appendChild(createEl('p', '', `"${noteObj.message}" — ${noteObj.signoff}`));
      wrap.appendChild(sec);
    }

    if (savedNames.length > 0) {
      const sec = createEl('section', 'report-section');
      sec.appendChild(createEl('h2', '', '✨ Shortlisted Baby Names'));
      const ul = createEl('ul', 'report-summary-list');
      savedNames.forEach((n) => {
        ul.appendChild(createEl('li', '', `${n.name}${n.meaning ? ` — ${n.meaning}` : ''}`));
      });
      sec.appendChild(ul);
      wrap.appendChild(sec);
    }

    if (photos.length > 0) {
      const sec = createEl('section', 'report-section');
      sec.appendChild(createEl('h2', '', '📸 Bump & Scan Memories'));
      const pGrid = createEl('div', 'bp-print-categories');
      photos.forEach((p) => {
        const card = createEl('div', 'bp-print-cat-card');
        if (p.dataUrl) {
          const img = document.createElement('img');
          img.src = p.dataUrl;
          img.alt = p.caption || 'Bump memory';
          img.style.maxWidth = '100%';
          img.style.maxHeight = '160px';
          img.style.objectFit = 'cover';
          img.style.borderRadius = '6px';
          card.appendChild(img);
        }
        card.appendChild(createEl('p', '', `Week ${p.week || '-'} · ${p.caption || 'Precious Moment'}`));
        pGrid.appendChild(card);
      });
      sec.appendChild(pGrid);
      wrap.appendChild(sec);
    }

    dom.doctorReport.appendChild(wrap);
    if (typeof window.print === 'function') {
      window.print();
    }
  }

  function renderBirthPlanSummary() {
    if (!birthPlanMod) return;
    const count = birthPlanMod.countSelectedPreferences(birthPlan);
    const label = `${count} selected`;
    if (dom.dashboardBirthPlanPill) dom.dashboardBirthPlanPill.textContent = label;
    if (dom.careBirthPlanPill) dom.careBirthPlanPill.textContent = label;
    if (dom.birthPlanCountPill) dom.birthPlanCountPill.textContent = label;

    const grouped = birthPlanMod.getGroupedSelections(birthPlan)
      .filter((g) => g.selectedOptions.length > 0)
      .map((g) => `${g.title} (${g.selectedOptions.length})`);
    const hasNotes = Boolean((birthPlan.specialNotes || '').trim());

    const summaryText =
      grouped.length > 0
        ? `Selected: ${grouped.join(' · ')}${hasNotes ? ' + Special Notes' : ''}`
        : hasNotes
          ? 'Custom labor notes saved — tap preferences to add checklist choices.'
          : 'Curate your labor atmosphere, pain comfort, delivery room, and newborn preferences — formatted into a clean 1-page hospital printout.';

    if (dom.dashboardBirthPlanSummary) dom.dashboardBirthPlanSummary.textContent = summaryText;
    if (dom.careBirthPlanSummary) dom.careBirthPlanSummary.textContent = summaryText;
  }

  function renderBirthPlanCategories() {
    if (!birthPlanMod || !dom.birthPlanCategories) return;
    const selectedSet = new Set(birthPlan.selected || []);
    dom.birthPlanCategories.innerHTML = '';

    birthPlanMod.BIRTH_PLAN_CATEGORIES.forEach((cat) => {
      const card = createEl('section', 'card care-subcard birth-plan-cat-block');
      card.appendChild(createEl('h3', null, cat.title));
      card.appendChild(createEl('p', 'birth-plan-cat-sub', cat.subtitle));

      const grid = createEl('div', 'birth-plan-chip-grid');
      cat.options.forEach((opt) => {
        const active = selectedSet.has(opt.id);
        const btn = createEl('button', `birth-plan-chip${active ? ' is-selected' : ''}`);
        btn.type = 'button';
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.dataset.birthPrefId = opt.id;

        btn.appendChild(createEl('span', 'birth-plan-chip-text', opt.label));
        btn.appendChild(createEl('span', 'birth-plan-chip-check', '✓'));

        btn.addEventListener('click', () => {
          triggerHaptic(15);
          birthPlan = birthPlanMod.saveBirthPlan(birthPlanMod.togglePreference(birthPlan, opt.id));
          if (dom.birthPlanSaveStatus) dom.birthPlanSaveStatus.textContent = 'Saved offline';
          renderBirthPlanCategories();
          renderBirthPlanSummary();
        });

        grid.appendChild(btn);
      });

      card.appendChild(grid);
      dom.birthPlanCategories.appendChild(card);
    });

    if (dom.birthPlanNotes && document.activeElement !== dom.birthPlanNotes) {
      dom.birthPlanNotes.value = birthPlan.specialNotes || '';
    }
  }

  function openBirthPlanModal() {
    if (!dom.birthPlanModal || !birthPlanMod) return;
    if (dom.carePlanModal && !dom.carePlanModal.hidden) {
      closeCarePlanModal();
    }
    birthPlan = birthPlanMod.loadBirthPlan();
    renderBirthPlanCategories();
    renderBirthPlanSummary();
    if (dom.birthPlanNotes) {
      dom.birthPlanNotes.value = birthPlan.specialNotes || '';
    }
    dom.birthPlanModal.hidden = false;
  }

  function closeBirthPlanModal() {
    if (dom.birthPlanModal) {
      dom.birthPlanModal.hidden = true;
    }
  }

  function renderBirthPlanPrintSheet() {
    if (!dom.doctorReport || !birthPlanMod) return;
    dom.doctorReport.innerHTML = '';
    const frag = birthPlanMod.buildBirthPlanPrintFragment({
      birthPlan,
      stats: getCurrentStats(),
      careContacts,
      emergencyPhone: state.profile.emergencyPhone
    });
    if (frag) {
      dom.doctorReport.appendChild(frag);
    }
  }

  function executeBirthPlanPrint() {
    if (!birthPlanMod) return;
    birthPlan = birthPlanMod.loadBirthPlan();
    renderBirthPlanPrintSheet();
    showToast('Prepared 1-page Birth Plan for Print / PDF');
    window.print();
  }

  function handleExportBirthPlanPdf() {
    if (!birthPlanMod) return;
    if (blossomMod && !blossomMod.isBlossomUnlocked()) {
      openBlossomPaywall(
        'Unlock BellyHaven Blossom ✨ to export and print your 1-Page Maternal Birth Plan PDF.',
        () => executeBirthPlanPrint()
      );
      return;
    }
    executeBirthPlanPrint();
  }

  /* ---------------- BELLYHAVEN BLOSSOM PAYWALL, REFERRALS & PAYPAL ---------------- */

  function getActiveFullPassOffer() {
    if (!referralMod) {
      return {
        tier: 'standard',
        amount: '19.99',
        dailyRate: '0.07',
        isFree: false,
        badge: 'Save 55% • Best Value',
        subline: 'Pay once. Keep forever. Covers all 40 weeks + postpartum care with zero auto-renewal.',
        quote: '“Every tiny heartbeat deserves a calm, private haven — share with friends to unlock special gifts.”'
      };
    }
    return referralMod.getEffectiveFullPassOffer(referralState);
  }

  function renderReferralUi() {
    if (!referralMod || !referralState) return;
    const userName = store.loadUserName ? store.loadUserName() : '';
    const href = typeof window !== 'undefined' && window.location ? window.location.href : '';
    const shareUrl = referralMod.buildShareUrl(referralState.myCode, href);
    const shareText = referralMod.buildReferralShareMessage(referralState, href, userName);
    const offer = getActiveFullPassOffer();

    if (dom.refMyCodeVal) dom.refMyCodeVal.textContent = referralState.myCode;
    if (dom.refShareUrlInput) dom.refShareUrlInput.value = shareUrl;
    if (dom.refSmsLink) dom.refSmsLink.href = `sms:?&body=${encodeURIComponent(shareText)}`;
    if (dom.refWhatsappLink) {
      dom.refWhatsappLink.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    }

    if (dom.refInboundBadge) {
      if (referralState.referredByCode) {
        dom.refInboundBadge.textContent = `🎁 Friend code ${referralState.referredByCode} applied — $5 Off ($14.99) unlocked!`;
        dom.refInboundBadge.hidden = false;
      } else {
        dom.refInboundBadge.hidden = true;
      }
    }

    if (dom.refTierBuddy) dom.refTierBuddy.classList.toggle('is-unlocked', referralState.buddyShareUnlocked);
    if (dom.refTierBuddyBadge) {
      dom.refTierBuddyBadge.textContent = referralState.buddyShareUnlocked ? 'Unlocked ✓' : 'Tap Share Above';
    }

    const onePaidUnlocked = referralState.paidReferrals >= 1 || Boolean(referralState.referredByCode);
    if (dom.refTierOne) dom.refTierOne.classList.toggle('is-unlocked', onePaidUnlocked);
    if (dom.refTierOneBadge) {
      dom.refTierOneBadge.textContent =
        referralState.paidReferrals >= 1
          ? 'Unlocked ✓'
          : referralState.referredByCode
            ? 'Invite $14.99 ✓'
            : '0 / 1 Paid';
    }

    const threePaidUnlocked = referralState.paidReferrals >= 3;
    if (dom.refTierThree) dom.refTierThree.classList.toggle('is-unlocked', threePaidUnlocked);
    if (dom.refTierThreeBadge) {
      dom.refTierThreeBadge.textContent = threePaidUnlocked
        ? 'FREE Unlocked ✓'
        : `${Math.min(3, referralState.paidReferrals)} / 3 Paid`;
    }

    if (dom.refUseOfferBtn) {
      if (isBlossomPro() || offer.isFree) {
        dom.refUseOfferBtn.textContent = 'Blossom PRO Active — Thank You 💕';
      } else {
        dom.refUseOfferBtn.textContent = `Unlock Full Journey Pass ($${offer.amount})`;
      }
    }
  }

  function openReferralModal() {
    if (!dom.referralModal || !referralMod) return;
    if (dom.settingsModal && !dom.settingsModal.hidden) closeSettingsModal();
    if (dom.blossomPaywallModal && !dom.blossomPaywallModal.hidden) closeBlossomPaywall({ keepPendingAction: true });
    renderReferralUi();
    dom.referralModal.hidden = false;
  }

  function closeReferralModal() {
    if (dom.referralModal) dom.referralModal.hidden = true;
  }

  function completeReferralShareReward() {
    if (!referralMod) return;
    const prevUnlocked = referralState && referralState.buddyShareUnlocked;
    const userName = store.loadUserName ? store.loadUserName() : '';
    referralState = referralMod.recordShareAction(undefined, userName);
    renderReferralUi();
    renderBlossomUi();
    renderKickHistory();
    renderBabyNames();
    renderBabyNoteCard(getCurrentStats(), true);
    renderPhotoVault();
    selectBlossomPlan(selectedBlossomPlanId);
    if (!prevUnlocked) {
      showToast('Thank you for sharing 💕 Buddy Share ($17.99 · $2 Off) unlocked!');
    }
  }

  function renderBlossomUi() {
    if (!blossomMod) return;
    const offer = getActiveFullPassOffer();
    if (offer.isFree && !isBlossomPro()) {
      blossomMod.recordPurchaseUnlock({ id: 'REFERRAL-3-PAID-FREE' }, 'onetime', {
        amount: '0.00',
        badge: offer.badge
      });
    }

    const unlocked = isBlossomPro();
    const receipt = blossomMod.getReceipt();

    if (dom.settingsBlossomCard) {
      dom.settingsBlossomCard.classList.toggle('is-unlocked', unlocked);
    }
    if (dom.settingsBlossomBadge) {
      dom.settingsBlossomBadge.textContent = unlocked ? 'Blossom Active ✨' : 'PRO';
    }
    if (dom.settingsBlossomDesc) {
      if (unlocked) {
        dom.settingsBlossomDesc.textContent = `Unlocked${receipt && receipt.planTitle ? ` (${receipt.planTitle})` : ''} — Unlimited Haven AI, PDF doctor reports & 1-page Birth Plan exports.`;
      } else {
        const rawHint = referralMod ? referralMod.getShortDiscountHint(referralState).replace(/^[✨🎁]\s*/, '') : '';
        dom.settingsBlossomDesc.textContent = 'Unlock unlimited Haven AI chat, PDF doctor reports & Birth Plan exports. ';
        if (rawHint) {
          const giftSvg = '<svg class="royal-gift-icon is-title" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="margin:0 4px 0 0;"><rect x="3" y="8" width="18" height="4" rx="1"></rect><path d="M12 8v13"></path><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"></path><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"></path></svg>';
          dom.settingsBlossomDesc.insertAdjacentHTML('beforeend', giftSvg);
          dom.settingsBlossomDesc.appendChild(document.createTextNode(rawHint));
        }
      }
    }
    if (dom.settingsUpgradeBlossomBtn) {
      dom.settingsUpgradeBlossomBtn.textContent = unlocked ? 'Blossom Unlocked ✨' : 'Upgrade to Blossom ✨';
      dom.settingsUpgradeBlossomBtn.disabled = unlocked;
    }

    if (dom.blossomOnetimeBadge) dom.blossomOnetimeBadge.textContent = offer.badge;
    if (dom.blossomOnetimeStrike) {
      dom.blossomOnetimeStrike.textContent = offer.tier === 'standard' ? '$44.91' : '$19.99';
    }
    if (dom.blossomOnetimePrice) {
      dom.blossomOnetimePrice.textContent = offer.isFree ? 'FREE' : `$${offer.amount}`;
    }
    if (dom.blossomOnetimeTerm) {
      dom.blossomOnetimeTerm.textContent = offer.isFree ? '3 Paid Friends Gift' : 'One-Time Forever';
    }
    if (dom.blossomOnetimeDaily) {
      dom.blossomOnetimeDaily.textContent = offer.isFree
        ? 'Unlocked FREE Forever 🎉'
        : `~$${offer.dailyRate} / day • 40w + Postpartum`;
    }
    if (dom.blossomOnetimeDesc) dom.blossomOnetimeDesc.textContent = offer.subline;
    if (dom.blossomReferralBarQuote) dom.blossomReferralBarQuote.textContent = offer.quote;
    if (dom.blossomReferralBarText) {
      dom.blossomReferralBarText.innerHTML = '';
      if (offer.tier === 'standard') {
        dom.blossomReferralBarText.textContent = 'Share app = $17.99 • 1 Paid Friend = $14.99 • 3 Paid = FREE';
      } else {
        dom.blossomReferralBarText.textContent = `${offer.headline} · 3 Paid Friends = FREE`;
      }
    }
    renderReferralUi();
  }

  function selectBlossomPlan(planId) {
    selectedBlossomPlanId = planId === 'monthly' ? 'monthly' : 'onetime';
    const isMonthly = selectedBlossomPlanId === 'monthly';

    if (dom.blossomPlanMonthly) {
      dom.blossomPlanMonthly.classList.toggle('is-selected', isMonthly);
      dom.blossomPlanMonthly.setAttribute('aria-checked', isMonthly ? 'true' : 'false');
    }
    if (dom.blossomPlanOnetime) {
      dom.blossomPlanOnetime.classList.toggle('is-selected', !isMonthly);
      dom.blossomPlanOnetime.setAttribute('aria-checked', !isMonthly ? 'true' : 'false');
    }

    if (blossomMod && dom.blossomCheckoutSummary) {
      const offer = getActiveFullPassOffer();
      const plan = blossomMod.getPlan(selectedBlossomPlanId, isMonthly ? {} : { amount: offer.amount, badge: offer.badge });
      dom.blossomCheckoutSummary.innerHTML = '';
      dom.blossomCheckoutSummary.appendChild(document.createTextNode('Selected: '));
      dom.blossomCheckoutSummary.appendChild(createEl('strong', null, plan.title));
      dom.blossomCheckoutSummary.appendChild(
        document.createTextNode(
          isMonthly
            ? ` — $${plan.amount} ${plan.currency} (No Auto-Debit · ~$${plan.dailyRate}/day)`
            : ` — $${plan.amount} ${plan.currency} One-Time (~$${plan.dailyRate}/day)`
        )
      );

      if (
        typeof window !== 'undefined' &&
        window.paypal &&
        dom.paypalStatusNote &&
        !dom.paypalStatusNote.classList.contains('is-error')
      ) {
        dom.paypalStatusNote.textContent = `PayPal, Venmo, Apple/Google Pay & Card · $${plan.amount} ${plan.currency}`;
      }
    }
  }

  function handleBlossomPurchaseSuccess(receipt) {
    triggerHaptic([18, 40, 24]);
    closeBlossomPaywall({ keepPendingAction: true });
    renderBlossomUi();
    renderProgress();
    renderKickHistory();
    renderBabyNames();
    startPastelConfetti();
    showToast(
      `Welcome to BellyHaven Blossom ✨ (${receipt && receipt.planTitle ? receipt.planTitle : 'Unlocked'})`
    );

    const actionToResume = pendingBlossomAction;
    pendingBlossomAction = null;
    if (typeof actionToResume === 'function') {
      setTimeout(() => actionToResume(), 180);
    }
  }

  function openBlossomPaywall(triggerReasonText, onUnlockAction) {
    if (!dom.blossomPaywallModal || !blossomMod) return;
    if (isBlossomPro()) {
      renderBlossomUi();
      renderProgress();
      renderKickHistory();
      if (typeof onUnlockAction === 'function') onUnlockAction();
      return;
    }

    pendingBlossomAction = typeof onUnlockAction === 'function' ? onUnlockAction : null;
    if (dom.blossomTriggerNote) {
      if (triggerReasonText) {
        dom.blossomTriggerNote.textContent = triggerReasonText;
        dom.blossomTriggerNote.hidden = false;
      } else {
        dom.blossomTriggerNote.hidden = true;
        dom.blossomTriggerNote.textContent = '';
      }
    }

    if (dom.settingsModal && !dom.settingsModal.hidden) {
      closeSettingsModal();
    }

    selectBlossomPlan('onetime');
    renderBlossomUi();
    dom.blossomPaywallModal.hidden = false;

    blossomMod.renderPayPalButtons({
      container: dom.paypalButtonContainer,
      statusEl: dom.paypalStatusNote,
      getSelectedPlanId: () => selectedBlossomPlanId,
      getPlanOptions: () => {
        const offer = getActiveFullPassOffer();
        return selectedBlossomPlanId === 'monthly' ? {} : { amount: offer.amount, badge: offer.badge };
      },
      onSuccess: (receipt) => handleBlossomPurchaseSuccess(receipt),
      onError: () => {
        showToast('Checkout could not be completed — please verify your connection.');
      }
    });
  }

  function closeBlossomPaywall(options = {}) {
    if (!dom.blossomPaywallModal) return;
    dom.blossomPaywallModal.hidden = true;
    if (!options.keepPendingAction) {
      pendingBlossomAction = null;
    }
  }

  function closeSettingsModal() {
    dom.settingsModal.hidden = true;
    dom.resetConfirmBox.hidden = true;
  }

  /* ---------------- PWA INSTALL PROMPT & SERVICE WORKER ---------------- */

  function isStandaloneMode() {
    return (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true
    );
  }

  function setupPwaInstall() {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      if (!isStandaloneMode() && dom.installBanner) {
        dom.installBanner.hidden = false;
      }
    });

    dom.installAppBtn.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try {
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          showToast('Installing app...');
        }
      } catch (_) {
        // Ignore prompt cancellation errors
      }
      deferredInstallPrompt = null;
      dom.installBanner.hidden = true;
    });

    dom.dismissInstallBtn.addEventListener('click', () => {
      dom.installBanner.hidden = true;
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      dom.installBanner.hidden = true;
      showToast('BellyHaven installed');
    });
  }

  function registerServiceWorkerIfSupported() {
    if (
      'serviceWorker' in navigator &&
      (location.protocol === 'https:' ||
        location.hostname === 'localhost' ||
        location.hostname === '127.0.0.1')
    ) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloading) return;
        reloading = true;
        window.location.reload();
      });
      navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          if (reg && typeof reg.update === 'function') {
            reg.update().catch(() => {});
          }
        })
        .catch(() => {
          // Offline SW optional; ignore registration failure
        });
    }
  }

  /* ---------------- LIVE TICKER ---------------- */

  function ensureLiveTicker() {
    const needsTick =
      Boolean(state.kicks.activeSession) ||
      Number.isFinite(state.contractions.activeStartMs) ||
      Boolean(ppState && ppState.activeFeed);

    if (needsTick && timerIntervalId === null) {
      timerIntervalId = setInterval(() => {
        if (state.kicks.activeSession) renderKickSession();
        if (Number.isFinite(state.contractions.activeStartMs)) renderContractionTimer();
        if (ppState && ppState.activeFeed) renderPostpartumFeedTimer();
      }, 1000);
    } else if (!needsTick && timerIntervalId !== null) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
    }

    const hasContractionLogs = state.contractions.history.length > 0;
    if (hasContractionLogs && fiveOneOneRecheckTimerId === null) {
      fiveOneOneRecheckTimerId = setInterval(() => {
        if (state.contractions.history.length > 0) {
          renderContractionHistory();
        }
      }, 15000);
    } else if (!hasContractionLogs && fiveOneOneRecheckTimerId !== null) {
      clearInterval(fiveOneOneRecheckTimerId);
      fiveOneOneRecheckTimerId = null;
    }
  }

  /* ---------------- BLOOD PRESSURE, POSTPARTUM, VAULT, NAMES & PIN ---------------- */

  function switchVitalsChartTab(tabName) {
    activeVitalsTab = tabName === 'bp' ? 'bp' : 'weight';
    const isBp = activeVitalsTab === 'bp';
    if (dom.vitalsChartToggle) {
      dom.vitalsChartToggle.querySelectorAll('[data-vitals-tab]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.vitalsTab === activeVitalsTab);
      });
    }
    if (dom.weightChartPanel) dom.weightChartPanel.hidden = isBp;
    if (dom.bpChartPanel) dom.bpChartPanel.hidden = !isBp;
    if (dom.weightUnitGroup) dom.weightUnitGroup.hidden = isBp;
    if (dom.vitalsCardHeading) {
      dom.vitalsCardHeading.textContent = isBp ? 'Blood Pressure Trend' : 'Maternal Weight Tracker';
    }
    if (isBp) {
      renderBpTracker();
    } else {
      renderWeightTracker();
    }
  }

  function renderBpTracker() {
    if (!bpTrackerMod || !dom.bpChartContainer) return;
    const model = bpTrackerMod.buildBpChartModel({
      journalEntries: state.journal.entries
    });
    bpTrackerMod.renderBpChartSvg(dom.bpChartContainer, model);

    if (dom.bpStatusPill) {
      if (model.latest) {
        dom.bpStatusPill.textContent = `Latest: ${model.latest.systolic}/${model.latest.diastolic}`;
      } else {
        dom.bpStatusPill.textContent = 'BP: Log in Check-In';
      }
    }
    if (dom.bpPeakSummary) {
      dom.bpPeakSummary.textContent = model.peakSystolic !== null
        ? `Peak logged: ${model.peakSystolic}/${model.peakDiastolic} mmHg`
        : 'Best / Normal < 120/80 mmHg · Alert ≥ 140/90';
    }
    if (dom.bpAlertBanner && dom.bpAlertText) {
      dom.bpAlertBanner.hidden = !model.hasHighAlert;
      if (model.hasHighAlert && model.latest) {
        dom.bpAlertText.textContent = `BP ${model.latest.systolic}/${model.latest.diastolic}: ${model.latest.classification.advice}`;
      }
    }
    if (dom.bpTrajectoryNote) {
      dom.bpTrajectoryNote.textContent = model.latest
        ? `${model.latest.classification.label} — ${model.latest.classification.advice}`
        : 'Normal & best BP is below 120/80 mmHg (exact 120/80 not required, calmly between 90/60 and 120/80 is healthy).';
    }
    if (dom.bpReadingsList) {
      dom.bpReadingsList.innerHTML = '';
      if (model.points && model.points.length > 0) {
        model.points.slice().reverse().slice(0, 6).forEach((pt) => {
          const lvl = pt.classification.level;
          const levelClass = lvl === 'high' || lvl === 'severe'
            ? 'is-high'
            : lvl === 'borderline'
              ? 'is-watch'
              : lvl === 'mild'
                ? 'is-mild'
                : lvl === 'low'
                  ? 'is-low'
                  : 'is-normal';
          const card = createEl('div', `bp-reading-card ${levelClass}`);
          const top = createEl('div', 'bp-reading-top');
          const parsedDate = pt.dateStr ? calc.parseLocalDate(pt.dateStr) : null;
          const dateText = parsedDate ? calc.formatReadableDate(parsedDate) : (pt.dateStr || 'Recent');
          const timeText = pt.createdAtMs > 0 ? formatCountryWatchTime(new Date(pt.createdAtMs), false) : '';
          const dateTimeText = timeText ? `${dateText} · ${timeText}` : dateText;
          top.appendChild(
            createEl('div', 'bp-reading-main', `${pt.systolic}/${pt.diastolic} mmHg · ${dateTimeText}`)
          );
          top.appendChild(createEl('span', 'bp-reading-badge', pt.classification.shortBadge || 'Normal'));
          card.appendChild(top);

          let changeNote = 'First reading';
          if (pt.deltaSys !== null && pt.deltaDia !== null) {
            const fmtDelta = (n) => (n > 0 ? `+${n}` : `${n}`);
            changeNote = `Change vs previous: ${fmtDelta(pt.deltaSys)} top / ${fmtDelta(pt.deltaDia)} bottom`;
          }
          card.appendChild(
            createEl(
              'div',
              'bp-reading-split',
              `Upper (Top): ${pt.systolic} · Lower (Bottom): ${pt.diastolic} · ${changeNote}`
            )
          );
          card.appendChild(createEl('p', 'bp-reading-meaning', pt.classification.advice));
          dom.bpReadingsList.appendChild(card);
        });
      }
    }
  }

  function renderPostpartumFeedTimer() {
    if (!dom.ppFeedTimerDisplay || !postpartumMod) return;
    const active = ppState && ppState.activeFeed;
    const elapsedSec = active ? Math.max(0, Math.floor((Date.now() - active.startedAtMs) / 1000)) : 0;
    dom.ppFeedTimerDisplay.textContent = calc.formatDurationSeconds(elapsedSec);
    if (dom.ppFeedLeftBtn) {
      dom.ppFeedLeftBtn.classList.toggle('is-active', Boolean(active && active.side === 'left'));
    }
    if (dom.ppFeedRightBtn) {
      dom.ppFeedRightBtn.classList.toggle('is-active', Boolean(active && active.side === 'right'));
    }
    if (dom.ppFeedStopBtn) {
      dom.ppFeedStopBtn.disabled = !active;
    }
  }

  function renderPostpartumMode() {
    if (!postpartumMod || !dom.postpartumShell) return;
    const ageInfo = postpartumMod.computePostpartumAge(ppState.birthDateIso);
    const feedStats = postpartumMod.computeTodayFeedStats(ppState.feeds);
    const diaperStats = postpartumMod.computeTodayDiaperStats(ppState.diapers);

    if (dom.postpartumHeroTitle) {
      dom.postpartumHeroTitle.textContent = ppState.babyName
        ? `Welcome, ${ppState.babyName} 🌸`
        : 'Baby Is Here 🌸';
    }
    if (dom.postpartumBabyName && document.activeElement !== dom.postpartumBabyName) {
      dom.postpartumBabyName.value = ppState.babyName || '';
    }
    if (dom.postpartumBirthDate && document.activeElement !== dom.postpartumBirthDate) {
      dom.postpartumBirthDate.value = ppState.birthDateIso || '';
    }
    if (dom.postpartumAgePill) {
      dom.postpartumAgePill.textContent = ageInfo.ageLabel;
    }
    if (dom.postpartumGuideTitle) {
      dom.postpartumGuideTitle.textContent = ageInfo.guide.title;
    }
    if (dom.postpartumGuideTip) {
      dom.postpartumGuideTip.textContent = ageInfo.guide.tip;
    }
    if (dom.postpartumTodayPill) {
      dom.postpartumTodayPill.textContent = `${feedStats.todayCount} feed${feedStats.todayCount === 1 ? '' : 's'} · ${diaperStats.totalToday} diaper${diaperStats.totalToday === 1 ? '' : 's'}`;
    }
    if (dom.ppDiaperSummary) {
      dom.ppDiaperSummary.textContent = `${diaperStats.wetToday} Wet · ${diaperStats.dirtyToday} Dirty`;
    }

    renderPostpartumFeedTimer();

    if (dom.ppRecentLog) {
      dom.ppRecentLog.innerHTML = '';
      const combined = [];
      ppState.feeds.slice(0, 5).forEach((f) => {
        combined.push({
          kind: 'feed',
          id: f.id,
          ts: f.timestampMs,
          title: f.type === 'bottle'
            ? `Bottle · ${f.amountMl} ml`
            : `Breastfeed (${f.side === 'right' ? 'Right' : 'Left'}) · ${calc.formatDurationWords(f.durationSec)}`
        });
      });
      ppState.diapers.slice(0, 5).forEach((d) => {
        const lbl = d.kind === 'both' ? 'Wet + Dirty Diaper' : (d.kind === 'dirty' ? 'Dirty Diaper' : 'Wet Diaper');
        combined.push({ kind: 'diaper', id: d.id, ts: d.timestampMs, title: lbl });
      });
      ppState.checkins.slice(0, 3).forEach((c) => {
        combined.push({
          kind: 'checkin',
          id: c.id,
          ts: c.createdAtMs,
          title: `Mom Recovery${c.mood ? ` · ${c.mood}` : ''}${c.note ? ` — ${c.note}` : ''}`
        });
      });

      combined.sort((a, b) => b.ts - a.ts);
      const top = combined.slice(0, 6);
      if (top.length === 0) {
        dom.ppRecentLog.appendChild(
          createEl('div', 'empty-state', 'No postpartum feeds, diapers, or recovery notes logged yet.')
        );
      } else {
        top.forEach((entry) => {
          const row = createEl('div', 'history-item');
          const main = createEl('div', 'history-item-main');
          main.appendChild(createEl('div', 'history-item-title', entry.title));
          main.appendChild(
            createEl(
              'div',
              'history-item-meta',
              new Date(entry.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            )
          );
          const del = createEl('button', 'delete-item-btn', '×');
          del.type = 'button';
          del.setAttribute('aria-label', 'Delete entry');
          del.addEventListener('click', () => {
            if (entry.kind === 'feed') {
              ppState.feeds = ppState.feeds.filter((x) => x.id !== entry.id);
            } else if (entry.kind === 'diaper') {
              ppState.diapers = ppState.diapers.filter((x) => x.id !== entry.id);
            } else {
              ppState.checkins = ppState.checkins.filter((x) => x.id !== entry.id);
            }
            ppState = postpartumMod.savePostpartumState(ppState);
            renderPostpartumMode();
          });
          row.appendChild(main);
          row.appendChild(del);
          dom.ppRecentLog.appendChild(row);
        });
      }
    }
  }

  function renderSafetyGuideResults() {
    if (!safetyMod || !dom.safetyResultsList) return;
    const query = dom.safetySearchInput ? dom.safetySearchInput.value : '';
    const matches = safetyMod.searchSafetyGuide(query, activeSafetyCategory);
    dom.safetyResultsList.innerHTML = '';

    if (matches.length === 0) {
      dom.safetyResultsList.appendChild(
        createEl('div', 'empty-state', 'No matching food, drink, or medication entries found.')
      );
      return;
    }

    matches.forEach((item) => {
      const box = createEl('div', 'safety-item');
      const top = createEl('div', 'safety-item-top');
      const titleText = item.emoji ? `${item.emoji} ${item.name}` : item.name;
      top.appendChild(createEl('div', 'safety-item-name', titleText));
      const badgeClass =
        item.status === 'safe'
          ? 'safety-badge safety-badge-safe'
          : item.status === 'limit'
            ? 'safety-badge safety-badge-limit'
            : 'safety-badge safety-badge-avoid';
      top.appendChild(createEl('span', badgeClass, item.status));
      box.appendChild(top);
      box.appendChild(createEl('p', 'safety-item-guidance', item.guidance));
      dom.safetyResultsList.appendChild(box);
    });
  }

  function openSafetyGuideModal() {
    if (!dom.safetyGuideModal) return;
    renderSafetyGuideResults();
    dom.safetyGuideModal.hidden = false;
    if (dom.safetySearchInput) {
      setTimeout(() => dom.safetySearchInput.focus(), 60);
    }
  }

  function closeSafetyGuideModal() {
    if (dom.safetyGuideModal) dom.safetyGuideModal.hidden = true;
  }

  function renderPhotoVault() {
    if (dom.photoVaultTileCount) {
      dom.photoVaultTileCount.textContent = vaultPhotosCache.length > 0
        ? `${vaultPhotosCache.length} saved privately`
        : 'Private local photos';
    }
    if (!dom.photoVaultGrid) return;
    const pro = isBlossomPro();
    if (dom.photoVaultLimitNote) {
      const vaultHint = referralMod ? ` · ${referralMod.getShortDiscountHint(referralState)}` : '';
      dom.photoVaultLimitNote.textContent = pro
        ? 'Blossom PRO active: unlimited private Bump & Ultrasound keepsakes on this device.'
        : `Stored strictly on this device (${vaultPhotosCache.length}/${vaultMod ? vaultMod.FREE_VAULT_PHOTO_LIMIT : 3} Free photos)${vaultHint}`;
    }

    dom.photoVaultGrid.innerHTML = '';
    if (vaultPhotosCache.length === 0) {
      dom.photoVaultGrid.appendChild(
        createEl('div', 'empty-state', 'No bump or scan photos yet. Tap Choose / Capture Photo above.')
      );
      return;
    }

    vaultPhotosCache.forEach((photo) => {
      const card = createEl('div', 'vault-photo-card');
      const img = document.createElement('img');
      img.className = 'vault-photo-img';
      img.src = photo.dataUrl;
      img.alt = `Week ${photo.week} ${photo.tag === 'ultrasound' ? 'ultrasound scan' : 'baby bump'} photo`;

      const body = createEl('div', 'vault-photo-body');
      const tagLabel = photo.tag === 'ultrasound' ? 'Ultrasound' : 'Bump';
      body.appendChild(createEl('strong', null, `Week ${photo.week} · ${tagLabel}`));
      if (photo.caption) {
        body.appendChild(createEl('span', 'history-item-meta', photo.caption));
      }

      const actions = createEl('div', 'vault-photo-actions');
      const stampBtn = createEl('button', 'ics-export-btn', 'Download Card');
      stampBtn.type = 'button';
      stampBtn.addEventListener('click', async () => {
        if (!vaultMod) return;
        try {
          const milestoneName = calc.getMilestone(photo.week).name;
          const blob = await vaultMod.exportStampedMilestoneCard(photo, milestoneName);
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `bellyhaven-week-${photo.week}-${photo.tag}.png`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast('Milestone photo card saved');
        } catch (_) {
          showToast('Unable to export photo card');
        }
      });

      const delBtn = createEl('button', 'delete-item-btn', '×');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Delete photo');
      delBtn.addEventListener('click', async () => {
        if (!vaultMod) return;
        await vaultMod.deleteVaultPhoto(photo.id);
        await refreshVaultPhotos();
      });

      actions.appendChild(stampBtn);
      actions.appendChild(delBtn);
      body.appendChild(actions);
      card.appendChild(img);
      card.appendChild(body);
      dom.photoVaultGrid.appendChild(card);
    });
  }

  async function refreshVaultPhotos() {
    if (!vaultMod) return;
    try {
      vaultPhotosCache = await vaultMod.listVaultPhotos();
    } catch (_) {
      vaultPhotosCache = [];
    }
    renderPhotoVault();
  }

  async function openPhotoVaultModal() {
    if (!dom.photoVaultModal) return;
    const stats = getCurrentStats();
    if (dom.vaultPhotoWeek && stats && stats.valid) {
      dom.vaultPhotoWeek.value = Math.max(4, Math.min(42, stats.weeks));
    }
    await refreshVaultPhotos();
    dom.photoVaultModal.hidden = false;
  }

  function closePhotoVaultModal() {
    if (dom.photoVaultModal) dom.photoVaultModal.hidden = true;
  }

  function buildBabyNamesProCard(title, bodyText) {
    const card = createEl('div', 'bname-pro-upsell');
    card.appendChild(createEl('h3', null, title));
    card.appendChild(createEl('p', null, bodyText));
    const btn = createEl('button', 'btn care-btn-rose', 'Unlock All A–Z Letters (Blossom PRO ✨)');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      openBlossomPaywall(BABY_NAMES_PAYWALL_MSG);
    });
    card.appendChild(btn);
    if (referralMod) {
      card.appendChild(createEl('p', 'pro-discount-hint', referralMod.getShortDiscountHint(referralState)));
    }
    return card;
  }

  function formatBabyNameCat(category) {
    if (category === 'girl') return '👧 Girl';
    if (category === 'boy') return '👦 Boy';
    return 'Neutral';
  }

  function buildDirectoryRow(entry, savedMap, isTeaser = false) {
    const row = createEl('div', `history-item bname-dir-item${isTeaser ? ' bname-teaser-row' : ''}`);
    const main = createEl('div', 'history-item-main');
    const head = createEl('div', 'bname-dir-head');
    head.appendChild(createEl('span', 'history-item-title', entry.name));

    const catPill = createEl('span', `bname-cat-pill is-${entry.category}`, formatBabyNameCat(entry.category));
    head.appendChild(catPill);
    if (entry.origin && !isTeaser) {
      head.appendChild(createEl('span', 'bname-origin-tag', entry.origin));
    }
    main.appendChild(head);
    main.appendChild(
      createEl(
        'div',
        'history-item-meta',
        isTeaser ? 'Meaning & 1-tap shortlist save included in Blossom PRO' : entry.meaning
      )
    );
    row.appendChild(main);

    if (isTeaser) {
      const lockBtn = createEl('button', 'bname-toggle-btn', '🔒 PRO');
      lockBtn.type = 'button';
      lockBtn.setAttribute('aria-label', `Unlock ${entry.name} with Blossom PRO`);
      lockBtn.addEventListener('click', () => {
        openBlossomPaywall(BABY_NAMES_PAYWALL_MSG);
      });
      row.appendChild(lockBtn);
      return row;
    }

    const isSaved = savedMap.has(entry.name.toLowerCase());
    const saveBtn = createEl('button', `bname-save-btn${isSaved ? ' is-saved' : ''}`, isSaved ? '✓ Saved' : '+ Save');
    saveBtn.type = 'button';
    saveBtn.setAttribute('aria-label', isSaved ? `Remove ${entry.name} from shortlist` : `Save ${entry.name} to shortlist`);
    saveBtn.addEventListener('click', () => {
      if (!vaultMod) return;
      const key = entry.name.toLowerCase();
      if (savedMap.has(key)) {
        babyNamesList = vaultMod.saveBabyNames(babyNamesList.filter((n) => n.name.toLowerCase() !== key));
        showToast(`${entry.name} removed from shortlist`);
      } else {
        const res = vaultMod.addBabyName(babyNamesList, {
          name: entry.name,
          category: entry.category,
          meaning: entry.origin ? `${entry.meaning} (${entry.origin})` : entry.meaning,
          favorite: true
        });
        if (res.added) {
          babyNamesList = vaultMod.saveBabyNames(res.list);
          showToast(`${entry.name} saved to shortlist ❤️`);
        }
      }
      renderBabyNames();
    });
    row.appendChild(saveBtn);
    return row;
  }

  function renderBabyNamesDirectory() {
    if (!babyNamesDirMod || !dom.babyNamesAlphaBar || !dom.babyNamesDirectoryList) return;
    const isPro = isBlossomPro();
    const query = dom.babyNamesSearchInput ? dom.babyNamesSearchInput.value.trim() : '';
    const dirCat =
      activeNameFilter === 'girl' || activeNameFilter === 'boy' || activeNameFilter === 'neutral'
        ? activeNameFilter
        : 'all';

    dom.babyNamesAlphaBar.innerHTML = '';
    babyNamesDirMod.ALL_LETTERS.forEach((letter) => {
      const unlocked = babyNamesDirMod.isLetterUnlocked(letter, isPro);
      const pill = createEl(
        'button',
        `bname-alpha-pill${!query && activeNameLetter === letter ? ' is-selected' : ''}${unlocked ? '' : ' is-locked'}`
      );
      pill.type = 'button';
      pill.dataset.nameLetter = letter;
      pill.appendChild(document.createTextNode(letter));
      if (!unlocked) {
        pill.appendChild(createEl('span', null, '🔒'));
      }
      pill.setAttribute(
        'aria-label',
        unlocked ? `Browse names starting with ${letter}` : `Letter ${letter} (Blossom PRO)`
      );
      dom.babyNamesAlphaBar.appendChild(pill);
    });

    const savedMap = new Map(babyNamesList.map((item) => [item.name.toLowerCase(), item]));
    dom.babyNamesDirectoryList.innerHTML = '';

    if (query) {
      const searchRes = babyNamesDirMod.searchDirectory(query, { category: dirCat, isPro });
      if (dom.babyNamesExploreStatus) {
        dom.babyNamesExploreStatus.textContent = isPro
          ? `Found ${searchRes.matches.length} matching name(s) across A–Z.`
          : `Showing ${searchRes.matches.length} match(es) in Free letters (A, K, M, R, S).`;
      }
      if (searchRes.matches.length === 0 && searchRes.lockedCount === 0) {
        dom.babyNamesDirectoryList.appendChild(
          createEl('div', 'empty-state', 'No matching names found. Try another keyword or tap "+ Custom" to add your own!')
        );
        return;
      }
      searchRes.matches.forEach((entry) => {
        dom.babyNamesDirectoryList.appendChild(buildDirectoryRow(entry, savedMap, false));
      });
      if (!isPro) {
        const upsellTitle = searchRes.lockedCount > 0
          ? `Want to search ${searchRes.lockedCount}+ more names?`
          : 'Want to search all US & European A–Z names?';
        const upsellBody = searchRes.lockedCount > 0
          ? `More matching names are waiting in letter(s): ${searchRes.lockedLetters.join(', ')} and extended A–Z packs. If you want to search more names, unlock Blossom PRO.`
          : 'Free lets you browse 15 names each in A, K, M, R, S. If you want to search more names across all 26 letters A–Z, unlock Blossom PRO.';
        dom.babyNamesDirectoryList.appendChild(buildBabyNamesProCard(upsellTitle, upsellBody));
      }
      return;
    }

    const res = babyNamesDirMod.getLetterEntries(activeNameLetter, { category: dirCat, isPro });
    if (res.unlocked) {
      if (dom.babyNamesExploreStatus) {
        dom.babyNamesExploreStatus.textContent = isPro
          ? `Letter ${res.letter} · ${res.names.length} US & European names ✨ (All A–Z unlocked)`
          : `Letter ${res.letter} (Free) · Showing ${res.names.length} of ${res.totalCount} names · Free letters: A, K, M, R, S`;
      }
      if (res.names.length === 0) {
        dom.babyNamesDirectoryList.appendChild(
          createEl('div', 'empty-state', `No ${dirCat} names listed under ${res.letter} yet. Switch filter to All or add a custom name.`)
        );
        return;
      }
      res.names.forEach((entry) => {
        dom.babyNamesDirectoryList.appendChild(buildDirectoryRow(entry, savedMap, false));
      });
      if (!isPro && res.extraLockedCount > 0) {
        dom.babyNamesDirectoryList.appendChild(
          buildBabyNamesProCard(
            `Want more "${res.letter}" names? Unlock Blossom PRO ✨`,
            `You're viewing ${res.names.length} free US & European "${res.letter}" names. If you want to search & save ${res.extraLockedCount}+ more "${res.letter}" names (and unlock all B–Z), upgrade to Blossom PRO.`
          )
        );
      }
      return;
    }

    if (dom.babyNamesExploreStatus) {
      dom.babyNamesExploreStatus.textContent = `Letter ${res.letter} includes ${res.totalCount} curated Girl & Boy names in Blossom PRO.`;
    }
    res.teasers.forEach((entry) => {
      dom.babyNamesDirectoryList.appendChild(buildDirectoryRow(entry, savedMap, true));
    });
    dom.babyNamesDirectoryList.appendChild(
      buildBabyNamesProCard(
        `Unlock Letter "${res.letter}" & All 26 A–Z Names`,
        `Free includes top letters A, K, M, R, S plus unlimited custom names. Upgrade to Blossom PRO to explore and save from all 26 A–Z Girl, Boy & Neutral collections.`
      )
    );
  }

  function renderBabyNamesShortlist() {
    if (!vaultMod || !dom.babyNamesList) return;
    const filtered = vaultMod.filterBabyNames(babyNamesList, activeNameFilter);
    dom.babyNamesList.innerHTML = '';

    if (filtered.length === 0) {
      dom.babyNamesList.appendChild(
        createEl('div', 'empty-state', 'No baby names saved in this filter yet. Pick names from Explore A–Z or add your own above!')
      );
      return;
    }

    filtered.forEach((item) => {
      const row = createEl('div', 'history-item');
      const main = createEl('div', 'history-item-main');
      main.appendChild(createEl('div', 'history-item-title', `${item.name} · ${formatBabyNameCat(item.category)}`));
      if (item.meaning) {
        main.appendChild(createEl('div', 'history-item-meta', item.meaning));
      }

      const actions = createEl('div', 'bname-actions-col');
      const favBtn = createEl('button', `bname-toggle-btn${item.favorite ? ' is-active' : ''}`, item.favorite ? '❤️' : '🤍');
      favBtn.type = 'button';
      favBtn.setAttribute('aria-label', `Favorite ${item.name}`);
      favBtn.addEventListener('click', () => {
        item.favorite = !item.favorite;
        babyNamesList = vaultMod.saveBabyNames(babyNamesList);
        renderBabyNames();
      });

      const partnerBtn = createEl('button', `bname-toggle-btn${item.partnerLoved ? ' is-active' : ''}`, item.partnerLoved ? '⭐ Partner' : '☆');
      partnerBtn.type = 'button';
      partnerBtn.setAttribute('aria-label', `Mark partner vote for ${item.name}`);
      partnerBtn.addEventListener('click', () => {
        item.partnerLoved = !item.partnerLoved;
        babyNamesList = vaultMod.saveBabyNames(babyNamesList);
        renderBabyNames();
      });

      const delBtn = createEl('button', 'delete-item-btn', '×');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', `Delete ${item.name}`);
      delBtn.addEventListener('click', () => {
        babyNamesList = vaultMod.saveBabyNames(babyNamesList.filter((n) => n.id !== item.id));
        renderBabyNames();
      });

      actions.appendChild(favBtn);
      actions.appendChild(partnerBtn);
      actions.appendChild(delBtn);
      row.appendChild(main);
      row.appendChild(actions);
      dom.babyNamesList.appendChild(row);
    });
  }

  function renderBabyNames() {
    if (!vaultMod) return;
    if (dom.babyNamesTileCount) {
      const favCount = babyNamesList.filter((n) => n.favorite).length;
      dom.babyNamesTileCount.textContent = babyNamesList.length > 0
        ? `${babyNamesList.length} saved (${favCount} ❤️)`
        : 'Explore A–Z & save';
    }
    if (dom.babyNamesSavedBadge) {
      dom.babyNamesSavedBadge.textContent = String(babyNamesList.length);
    }

    const isExplore = activeNameView === 'explore';
    if (dom.babyNamesExplorePanel) dom.babyNamesExplorePanel.hidden = !isExplore;
    if (dom.babyNamesShortlistPanel) dom.babyNamesShortlistPanel.hidden = isExplore;
    if (dom.babyNamesTabExplore) {
      dom.babyNamesTabExplore.classList.toggle('is-active', isExplore);
      dom.babyNamesTabExplore.setAttribute('aria-selected', isExplore ? 'true' : 'false');
    }
    if (dom.babyNamesTabShortlist) {
      dom.babyNamesTabShortlist.classList.toggle('is-active', !isExplore);
      dom.babyNamesTabShortlist.setAttribute('aria-selected', !isExplore ? 'true' : 'false');
    }

    renderBabyNamesDirectory();
    renderBabyNamesShortlist();
  }

  function openBabyNamesModal() {
    if (!dom.babyNamesModal) return;
    renderBabyNames();
    dom.babyNamesModal.hidden = false;
  }

  function closeBabyNamesModal() {
    if (dom.babyNamesModal) dom.babyNamesModal.hidden = true;
  }

  function renderPinDots() {
    if (!dom.pinDotsDisplay) return;
    const spans = dom.pinDotsDisplay.querySelectorAll('span');
    spans.forEach((sp, idx) => {
      sp.classList.toggle('is-filled', idx < enteredPinBuffer.length);
    });
  }

  function lockAppWithPin() {
    if (!dom.pinLockOverlay || !vaultMod || !vaultMod.hasPrivacyPin()) return;
    enteredPinBuffer = '';
    renderPinDots();
    if (dom.pinLockError) {
      dom.pinLockError.textContent = 'BellyHaven keeps your pregnancy notes private on this device.';
      dom.pinLockError.classList.remove('is-error');
    }
    dom.pinLockOverlay.hidden = false;
  }

  function renderPinSettingsUi() {
    if (!vaultMod) return;
    const enabled = vaultMod.hasPrivacyPin();
    if (dom.pinStatusPill) {
      dom.pinStatusPill.textContent = enabled ? 'Active 🔒' : 'Off';
    }
    if (dom.lockAppNowBtn) dom.lockAppNowBtn.hidden = !enabled;
    if (dom.removePinBtn) dom.removePinBtn.hidden = !enabled;
  }

  async function handlePinDigitInput(digit) {
    if (!vaultMod || enteredPinBuffer.length >= 4) return;
    enteredPinBuffer += digit;
    renderPinDots();
    if (enteredPinBuffer.length < 4) return;

    const ok = await vaultMod.verifyPrivacyPin(enteredPinBuffer);
    if (ok) {
      enteredPinBuffer = '';
      renderPinDots();
      if (dom.pinLockOverlay) dom.pinLockOverlay.hidden = true;
    } else {
      enteredPinBuffer = '';
      renderPinDots();
      triggerHaptic([30, 40, 30]);
      if (dom.pinLockError) {
        dom.pinLockError.textContent = 'Incorrect PIN — please try again.';
        dom.pinLockError.classList.add('is-error');
      }
    }
  }

  /* ---------------- 5-STEP PRIVACY-FIRST ONBOARDING QUIZ ---------------- */

  function dismissOnboardingModal(markDone = true) {
    if (markDone && onboardingMod) {
      onboardingMod.markOnboardingDone(true);
    }
    if (dom.onboardingModal) {
      dom.onboardingModal.hidden = true;
    }
  }

  function updateOnboardingDatePreview() {
    if (!dom.obDatePreviewPill || !onboardingDraft) return;
    if (onboardingDraft.stage === 'postpartum') {
      const bDate = dom.obBirthDateInput ? dom.obBirthDateInput.value : '';
      if (!bDate) {
        dom.obDatePreviewPill.textContent = '✨ Best estimate is welcome — share baby’s birthday anytime for tailored feeding & milestone tips.';
        return;
      }
      const ppAge = postpartumMod ? postpartumMod.computeBabyAge(bDate) : null;
      dom.obDatePreviewPill.textContent = ppAge && ppAge.valid
        ? `✨ Preview: Newborn Mode active · ${ppAge.label}`
        : '✨ Enter today or a past birth date to preview newborn age.';
      return;
    }

    const dVal = dom.obDateInput ? dom.obDateInput.value : '';
    if (!dVal) {
      dom.obDatePreviewPill.textContent = '✨ Best estimate is welcome — not sure of the exact day? Enter a close guess and update anytime in Date Setup.';
      return;
    }
    const stats = calc.calculatePregnancyStats({
      mode: onboardingDraft.dateMode || 'lmp',
      dateStr: dVal,
      cycleLength: state.profile.cycleLength || 28
    });
    if (!stats.valid) {
      dom.obDatePreviewPill.textContent = `✨ ${stats.error}`;
      return;
    }
    dom.obDatePreviewPill.textContent = `✨ Preview: ${stats.stageLabel} · Due ${calc.formatReadableDate(stats.edd)}`;
  }

  function renderOnboardingStep() {
    if (!onboardingMod || !dom.onboardingModal) return;
    if (!onboardingDraft) onboardingDraft = onboardingMod.loadOnboardingPrefs();

    const step = Math.max(1, Math.min(onboardingMod.TOTAL_STEPS, onboardingStep));
    onboardingStep = step;
    for (let i = 1; i <= onboardingMod.TOTAL_STEPS; i++) {
      const pane = document.getElementById(`ob-step-${i}`);
      if (pane) pane.hidden = i !== step;
    }

    const meta = onboardingMod.STEP_QUOTES[step - 1];
    if (dom.obStepBadge) {
      dom.obStepBadge.textContent = meta ? meta.badge : `Step ${step} of 5 🌸`;
    }
    if (dom.obProgressFill) {
      dom.obProgressFill.style.width = `${Math.round((step / onboardingMod.TOTAL_STEPS) * 100)}%`;
    }
    if (dom.obBackBtn) {
      dom.obBackBtn.hidden = step <= 1;
    }
    if (dom.obNextBtn) {
      dom.obNextBtn.textContent =
        step === 1
          ? 'Accept & Continue →'
          : step === onboardingMod.TOTAL_STEPS
            ? 'Save & Open My Calm Space ✨'
            : 'Continue →';
    }

    if (dom.obPrivacyCheckbox) {
      dom.obPrivacyCheckbox.checked = onboardingDraft.privacyAccepted !== false;
    }
    dom.onboardingModal.querySelectorAll('[data-ob-stage]').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.obStage === onboardingDraft.stage);
    });
    if (dom.obNameInput && dom.obNameInput.value !== (onboardingDraft.firstName || '')) {
      dom.obNameInput.value = onboardingDraft.firstName || '';
    }

    const isPp = onboardingDraft.stage === 'postpartum';
    if (dom.obStep3Heading) {
      dom.obStep3Heading.textContent = isPp ? 'When Did Your Little One Arrive?' : 'When Did Your Journey Begin?';
    }
    if (dom.obPregDateFields) dom.obPregDateFields.hidden = isPp;
    if (dom.obPpDateFields) dom.obPpDateFields.hidden = !isPp;
    dom.onboardingModal.querySelectorAll('[data-ob-date-mode]').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.obDateMode === onboardingDraft.dateMode);
    });
    if (dom.obDateLabel) {
      dom.obDateLabel.textContent =
        onboardingDraft.dateMode === 'edd' ? 'Estimated Due Date (EDD)' : 'First Day of Last Period';
    }
    if (dom.obDateInput && onboardingDraft.dateStr && !dom.obDateInput.value) {
      dom.obDateInput.value = onboardingDraft.dateStr;
    }
    if (dom.obBabyNameInput && onboardingDraft.babyName && !dom.obBabyNameInput.value) {
      dom.obBabyNameInput.value = onboardingDraft.babyName;
    }
    if (dom.obBirthDateInput && onboardingDraft.birthDateIso && !dom.obBirthDateInput.value) {
      dom.obBirthDateInput.value = onboardingDraft.birthDateIso;
    }

    dom.onboardingModal.querySelectorAll('[data-ob-journey]').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.obJourney === onboardingDraft.journeyType);
    });
    dom.onboardingModal.querySelectorAll('[data-ob-age]').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.obAge === onboardingDraft.ageGroup);
    });

    if (dom.obGoalsGroup) {
      dom.obGoalsGroup.innerHTML = '';
      onboardingMod.GOAL_OPTIONS.forEach((opt) => {
        const selected = (onboardingDraft.goals || []).includes(opt.id);
        const chip = createEl('button', `choice-chip${selected ? ' is-selected' : ''}`, opt.label);
        chip.type = 'button';
        chip.dataset.obGoal = opt.id;
        dom.obGoalsGroup.appendChild(chip);
      });
    }

    updateOnboardingDatePreview();
  }

  function openOnboardingModal(startStep = 1) {
    if (!onboardingMod || !dom.onboardingModal) return;
    onboardingDraft = onboardingMod.loadOnboardingPrefs();
    const savedName = store.loadUserName ? store.loadUserName() : '';
    if (savedName && !onboardingDraft.firstName) onboardingDraft.firstName = savedName;
    if (state.profile.dateStr) {
      onboardingDraft.dateMode = state.profile.inputMode || 'lmp';
      onboardingDraft.dateStr = state.profile.dateStr;
    }
    if (ppState && ppState.enabled) {
      onboardingDraft.stage = 'postpartum';
      if (ppState.babyName) onboardingDraft.babyName = ppState.babyName;
      if (ppState.birthDateIso) onboardingDraft.birthDateIso = ppState.birthDateIso;
    }
    if (dom.obNameInput) dom.obNameInput.value = onboardingDraft.firstName || '';
    if (dom.obDateInput) dom.obDateInput.value = onboardingDraft.dateStr || '';
    if (dom.obBabyNameInput) dom.obBabyNameInput.value = onboardingDraft.babyName || '';
    if (dom.obBirthDateInput) dom.obBirthDateInput.value = onboardingDraft.birthDateIso || '';

    onboardingStep = startStep;
    renderOnboardingStep();
    dom.onboardingModal.hidden = false;
  }

  function finishOnboardingQuiz() {
    if (!onboardingMod) return;
    onboardingDraft.privacyAccepted = dom.obPrivacyCheckbox ? dom.obPrivacyCheckbox.checked : true;
    onboardingDraft.firstName = dom.obNameInput ? dom.obNameInput.value.trim().slice(0, 40) : onboardingDraft.firstName;
    onboardingDraft.dateStr = dom.obDateInput ? dom.obDateInput.value : onboardingDraft.dateStr;
    onboardingDraft.babyName = dom.obBabyNameInput ? dom.obBabyNameInput.value.trim().slice(0, 40) : onboardingDraft.babyName;
    onboardingDraft.birthDateIso = dom.obBirthDateInput ? dom.obBirthDateInput.value : onboardingDraft.birthDateIso;

    const saved = onboardingMod.saveOnboardingPrefs(onboardingDraft);
    onboardingMod.markOnboardingDone(true);

    if (saved.firstName) {
      saveUserNamePreference(saved.firstName);
      syncUserNameInputs(saved.firstName);
    }

    if (saved.stage === 'postpartum' && postpartumMod) {
      ppState.enabled = true;
      ppState.babyName = saved.babyName || ppState.babyName;
      ppState.birthDateIso = saved.birthDateIso || ppState.birthDateIso || calc.formatLocalDateISO(new Date());
      ppState = postpartumMod.savePostpartumState(ppState);
    } else {
      if (ppState && ppState.enabled && postpartumMod) {
        ppState.enabled = false;
        ppState = postpartumMod.savePostpartumState(ppState);
      }
      if (saved.dateStr) {
        const stats = calc.calculatePregnancyStats({
          mode: saved.dateMode || 'lmp',
          dateStr: saved.dateStr,
          cycleLength: state.profile.cycleLength || 28
        });
        if (stats.valid) {
          activeDateMode = saved.dateMode || 'lmp';
          state.profile.inputMode = activeDateMode;
          state.profile.dateStr = saved.dateStr;
          dom.primaryDateInput.value = saved.dateStr;
          previewMilestoneWeek = null;
          lastRenderedMilestoneWeek = null;
          persist();
        }
      }
    }

    dismissOnboardingModal(true);
    renderAll();
    triggerHaptic([12, 28, 18]);
    startPastelConfetti();
    showToast(saved.firstName ? `Welcome to your calm space, ${saved.firstName} 🌸` : 'Your calm BellyHaven space is ready 🌸');
  }

  /* ---------------- WIRE EVENTS & INIT ---------------- */

  function renderAll() {
    updateDateModeUI(state.profile.inputMode);
    renderProgress();
    renderKickSession();
    renderQuickKicks();
    renderKickHistory();
    renderContractionTimer();
    renderContractionHistory();
    renderJournalEntries();
    syncWeightInputsFromState();
    renderWeightTracker();
    renderBpTracker();
    renderDailyWellness();
    renderPrenatalScans();
    renderAppointments();
    renderBabyNames();
    renderPinSettingsUi();
    renderDoulaChat();
    renderCarePlanAll(true);
    renderBirthPlanSummary();
    renderBlossomUi();
    ensureLiveTicker();
  }

  function focusDateSetupCard() {
    switchTab('progress');
    const card = dom.dateSetupCard || $('date-setup-card');
    if (card) {
      if (typeof card.scrollIntoView === 'function') {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      card.classList.remove('is-highlighted');
      void card.offsetWidth;
      card.classList.add('is-highlighted');
      if (dateHighlightTimerId) clearTimeout(dateHighlightTimerId);
      dateHighlightTimerId = setTimeout(() => {
        card.classList.remove('is-highlighted');
        dateHighlightTimerId = null;
      }, 1800);
    }
    if (dom.primaryDateInput) {
      try {
        dom.primaryDateInput.focus({ preventScroll: true });
      } catch (_) {
        dom.primaryDateInput.focus();
      }
    }
  }

  function bindEvents() {
    if (dom.headerStageBadge) {
      dom.headerStageBadge.addEventListener('click', focusDateSetupCard);
    }

    dom.navButtons.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Progress & Milestones
    dom.dateModeButtons.forEach((btn) => {
      btn.addEventListener('click', () => updateDateModeUI(btn.dataset.dateMode));
    });
    dom.dateSetupForm.addEventListener('submit', handleDateSubmit);
    dom.clearDateBtn.addEventListener('click', handleClearDate);
    dom.cycleLengthInput.addEventListener('blur', () => {
      dom.cycleLengthInput.value = getCycleInputOrDefault();
    });

    function stepMilestoneWeek(delta) {
      const stats = getCurrentStats();
      if (!stats || !stats.valid) return;
      const currentWeek = getCurrentMilestoneWeek(stats);
      const base = previewMilestoneWeek !== null ? previewMilestoneWeek : currentWeek;
      const next = Math.max(4, Math.min(42, base + delta));
      if (next === base) return;
      if (!isBlossomPro() && next !== currentWeek) {
        openBlossomPaywall(WEEK_ARCHIVE_PAYWALL_MSG, () => {
          previewMilestoneWeek = next;
          renderMilestoneCard(stats.weeks);
        });
        return;
      }
      previewMilestoneWeek = next === currentWeek ? null : next;
      renderMilestoneCard(stats.weeks);
    }

    dom.milestonePrevWeek.addEventListener('click', () => stepMilestoneWeek(-1));
    dom.milestoneNextWeek.addEventListener('click', () => stepMilestoneWeek(1));

    dom.milestoneResetWeek.addEventListener('click', () => {
      const stats = getCurrentStats();
      if (!stats || !stats.valid) return;
      previewMilestoneWeek = null;
      renderMilestoneCard(stats.weeks);
    });

    if (dom.browseAllWeeksBtn && dom.babyNoteWeekDrawer) {
      dom.browseAllWeeksBtn.addEventListener('click', () => {
        const nextHidden = !dom.babyNoteWeekDrawer.hidden;
        dom.babyNoteWeekDrawer.hidden = nextHidden;
        dom.browseAllWeeksBtn.setAttribute('aria-expanded', nextHidden ? 'false' : 'true');
      });
    }

    if (dom.babyNoteWeekPills) {
      dom.babyNoteWeekPills.addEventListener('click', (e) => {
        const pill = e.target.closest('[data-archive-week]');
        if (!pill) return;
        const targetWeek = parseInt(pill.dataset.archiveWeek, 10);
        if (Number.isFinite(targetWeek)) {
          selectArchiveWeek(targetWeek);
        }
      });
    }

    if (dom.babyNoteCurrentWeekBtn) {
      dom.babyNoteCurrentWeekBtn.addEventListener('click', () => {
        const stats = getCurrentStats();
        if (!stats || !stats.valid) return;
        previewMilestoneWeek = null;
        renderMilestoneCard(stats.weeks);
      });
    }

    // Daily Hydration & Prenatal Vitamins
    if (dom.waterMinusBtn && prenatalTools) {
      dom.waterMinusBtn.addEventListener('click', () => {
        const day = prenatalTools.getWellnessDay(wellnessState);
        if (day.glasses <= 0) return;
        triggerHaptic(12);
        wellnessState = prenatalTools.saveWellnessState(
          prenatalTools.setWaterGlasses(wellnessState, day.glasses - 1)
        );
        renderDailyWellness();
      });
    }

    if (dom.waterPlusBtn && prenatalTools) {
      dom.waterPlusBtn.addEventListener('click', () => {
        const day = prenatalTools.getWellnessDay(wellnessState);
        triggerHaptic(12);
        wellnessState = prenatalTools.saveWellnessState(
          prenatalTools.setWaterGlasses(wellnessState, day.glasses + 1)
        );
        renderDailyWellness();
        if (day.glasses + 1 === day.waterGoal) {
          showToast('Daily hydration goal reached ✨');
        }
      });
    }

    if (dom.customVitaminForm && prenatalTools) {
      dom.customVitaminForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = prenatalTools.addCustomVitamin(wellnessState, dom.customVitaminInput.value);
        if (!res.added) {
          showToast(
            res.reason === 'duplicate'
              ? 'That supplement is already in your list'
              : res.reason === 'limit'
                ? 'Maximum custom supplements reached'
                : 'Enter a vitamin or supplement name first'
          );
          return;
        }
        wellnessState = prenatalTools.saveWellnessState(res.state);
        dom.customVitaminInput.value = '';
        renderDailyWellness();
        showToast('Supplement added to daily checklist');
      });
    }

    if (dom.openScansTimelineBtn) {
      dom.openScansTimelineBtn.addEventListener('click', () => {
        switchTab('journal');
        if (dom.prenatalScansCard && typeof dom.prenatalScansCard.scrollIntoView === 'function') {
          dom.prenatalScansCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    if (dom.scansFilterGroup) {
      dom.scansFilterGroup.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-scan-filter]');
        if (!chip) return;
        activeScanFilter = chip.dataset.scanFilter || 'all';
        dom.scansFilterGroup.querySelectorAll('.choice-chip').forEach((btn) => {
          btn.classList.toggle('is-selected', btn.dataset.scanFilter === activeScanFilter);
        });
        renderPrenatalScans();
      });
    }

    if (dom.exportAllAppointmentsIcsBtn) {
      dom.exportAllAppointmentsIcsBtn.addEventListener('click', () => {
        const events = state.journal.appointments
          .filter((a) => Boolean(a.dateStr && calc.parseLocalDate(a.dateStr)))
          .map((a) => ({
            id: a.id,
            title: `BellyHaven: ${a.title}`,
            dateStr: a.dateStr,
            timeStr: a.timeStr,
            description: a.notes || 'Prenatal visit tracked in BellyHaven.',
            location: (careContacts && careContacts.clinicName) || ''
          }));
        if (events.length === 0) {
          showToast('Add a date to your appointments first');
          return;
        }
        const dateTag = calc.formatLocalDateISO(new Date());
        if (downloadCalendarIcs(events, `bellyhaven-appointments-${dateTag}.ics`, 'BellyHaven Appointments')) {
          showToast(`Exported ${events.length} appointment${events.length === 1 ? '' : 's'} (.ics)`);
        }
      });
    }

    if (dom.milestoneImage) {
      dom.milestoneImage.addEventListener('error', () => {
        if (dom.milestoneImage.dataset.fallbackApplied === '1') return;
        dom.milestoneImage.dataset.fallbackApplied = '1';
        dom.milestoneImage.src = getMilestoneSvgDataUri(dom.milestoneImage.dataset.fallbackIcon);
      });
    }

    // Kick Counter
    dom.kickModeButtons.forEach((btn) => {
      btn.addEventListener('click', () => switchKickMode(btn.dataset.kickMode));
    });
    dom.kickSessionTapBtn.addEventListener('click', handleKickSessionTap);
    dom.kickUndoBtn.addEventListener('click', handleKickUndo);
    dom.kickFinishBtn.addEventListener('click', handleKickFinish);
    dom.kickDiscardBtn.addEventListener('click', handleKickDiscard);

    dom.quickKickAdd.addEventListener('click', () => {
      triggerHaptic(15);
      state.kicks.quickCount += 1;
      persist();
      renderQuickKicks();
    });

    dom.quickKickReset.addEventListener('click', () => {
      state.kicks.quickCount = 0;
      persist();
      renderQuickKicks();
    });

    dom.clearKickHistoryBtn.addEventListener('click', () => {
      state.kicks.sessions = [];
      persist();
      renderKickHistory();
      showToast('Kick history cleared');
    });

    // Contraction Timer & 5-1-1 Alert
    dom.contractionIntensityGroup.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-intensity]');
      if (!chip) return;
      const val = chip.dataset.intensity;
      selectedIntensity = selectedIntensity === val ? '' : val;
      dom.contractionIntensityGroup.querySelectorAll('.choice-chip').forEach((btn) => {
        btn.classList.toggle('is-selected', btn.dataset.intensity === selectedIntensity);
      });
    });

    dom.contractionToggleBtn.addEventListener('click', handleContractionToggle);

    dom.clearContractionsBtn.addEventListener('click', () => {
      state.contractions.history = [];
      state.contractions.dismissedAlertClusterMs = null;
      persist();
      ensureLiveTicker();
      renderContractionHistory();
      showToast('Contraction log cleared');
    });

    dom.callDoctorBtn.addEventListener('click', () => {
      const carePhone =
        (careContacts && careContacts.doctorPhone) ||
        state.profile.emergencyPhone ||
        (careContacts && careContacts.partnerPhone) ||
        '';
      if (carePhone && triggerDoctorCall(carePhone)) {
        return;
      }
      dom.emergencyPhoneInline.hidden = false;
      dom.inlineDoctorPhone.focus();
    });

    dom.saveInlinePhoneBtn.addEventListener('click', () => {
      const phone = dom.inlineDoctorPhone.value.trim();
      if (!phone) {
        showToast('Enter a phone number first');
        return;
      }
      state.profile.emergencyPhone = phone.slice(0, 30);
      persist();
      if (carePlan) {
        careContacts.doctorPhone = state.profile.emergencyPhone;
        careContacts = carePlan.saveCareContacts(careContacts);
        renderCareContacts(true);
      }
      dom.emergencyPhoneInline.hidden = true;
      showToast('Emergency contact saved');
      triggerDoctorCall(state.profile.emergencyPhone);
    });

    dom.dismiss511Btn.addEventListener('click', () => {
      state.contractions.dismissedAlertClusterMs = lastFiveOneOneClusterStartMs;
      persist();
      renderContractionHistory();
    });

    dom.reshow511Btn.addEventListener('click', () => {
      state.contractions.dismissedAlertClusterMs = null;
      persist();
      renderContractionHistory();
    });

    // Journal, Report & Appointments
    dom.journalMoodGroup.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-mood]');
      if (!chip) return;
      const val = chip.dataset.mood;
      selectedMood = selectedMood === val ? '' : val;
      dom.journalMoodGroup.querySelectorAll('.choice-chip').forEach((btn) => {
        btn.classList.toggle('is-selected', btn.dataset.mood === selectedMood);
      });
    });

    dom.journalSymptomsGroup.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-symptom]');
      if (!chip) return;
      const val = chip.dataset.symptom;
      if (selectedSymptoms.has(val)) {
        selectedSymptoms.delete(val);
        chip.classList.remove('is-selected');
      } else {
        selectedSymptoms.add(val);
        chip.classList.add('is-selected');
      }
    });

    dom.journalForm.addEventListener('submit', handleJournalSubmit);
    if (dom.journalBp && bpTrackerMod) {
      dom.journalBp.addEventListener('input', (e) => {
        const inputType = e && typeof e.inputType === 'string' ? e.inputType : '';
        const isDeleting = inputType.startsWith('delete');
        const formatted = bpTrackerMod.formatBpInputValue(dom.journalBp.value, { isDeleting });
        if (dom.journalBp.value !== formatted) {
          dom.journalBp.value = formatted;
        }
      });
    }
    if (dom.babyNoteListenBtn) {
      dom.babyNoteListenBtn.addEventListener('click', handleBabyNoteListenClick);
    }
    if (dom.weightUnitGroup) {
      dom.weightUnitGroup.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-weight-unit]');
        if (!btn) return;
        handleWeightUnitToggle(btn.dataset.weightUnit);
      });
    }
    if (dom.prePregnancyWeight) {
      dom.prePregnancyWeight.addEventListener('input', handleWeightTrackerInput);
    }
    if (dom.maternalHeight) {
      dom.maternalHeight.addEventListener('input', handleWeightTrackerInput);
    }
    dom.generateDoctorQuestionsBtn.addEventListener('click', handleGenerateDoctorQuestions);
    dom.copyDoctorQuestionsBtn.addEventListener('click', async () => {
      if (!lastGeneratedDoctorQuestions) return;
      try {
        await navigator.clipboard.writeText(lastGeneratedDoctorQuestions);
        showToast('Questions copied');
      } catch (_) {
        showToast('Copy not permitted in this browser context');
      }
    });
    dom.openQuestionsInDoulaBtn.addEventListener('click', () => {
      switchTab('doula');
    });
    dom.exportReportBtn.addEventListener('click', handleExportPdfReport);
    dom.appointmentForm.addEventListener('submit', handleAppointmentSubmit);

    // AI Doula Companion
    dom.doulaForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = dom.doulaInput.value.trim();
      if (!text || isDoulaBusy) return;
      dom.doulaInput.value = '';
      await sendDoulaMessage(text);
    });

    dom.doulaQuickPrompts.addEventListener('click', async (e) => {
      const chip = e.target.closest('[data-prompt-type]');
      if (!chip || isDoulaBusy) return;
      const type = chip.dataset.promptType;
      const question = getQuickPromptQuestion(type);
      if (!question) return;
      await sendDoulaMessage(question, {
        intent: type === 'ob-questions' ? 'doctor-questions' : 'chat'
      });
    });

    dom.doulaClearBtn.addEventListener('click', () => {
      state.ai.chatHistory = [];
      persist();
      renderDoulaChat();
      showToast('Chat cleared');
    });

    // Settings & Theme Controls
    if (dom.themeToggleBtn) {
      dom.themeToggleBtn.addEventListener('click', () => {
        const currentResolved = document.documentElement.getAttribute('data-theme');
        const nextMode = currentResolved === 'dark' ? 'light' : 'dark';
        applyThemePreference(nextMode, true);
        showToast(nextMode === 'dark' ? '🌙 Moonlight Dark Mode active' : '☀️ Royal Blossom Light Mode active');
      });
    }
    if (dom.settingsThemeGroup) {
      dom.settingsThemeGroup.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-theme-choice]');
        if (!btn) return;
        const pref = btn.dataset.themeChoice;
        applyThemePreference(pref, true);
        const label = pref === 'dark' ? '🌙 Moonlight Dark' : pref === 'light' ? '☀️ Royal Blossom' : '✨ Auto Theme';
        showToast(`${label} selected`);
      });
    }
    if (dom.settingsLangGroup) {
      dom.settingsLangGroup.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-region-lang]');
        if (!btn) return;
        const pref = btn.dataset.regionLang;
        applyRegionLangUi(pref, true);
        const opt = COUNTRY_LANG_OPTIONS.find((o) => o.id === pref);
        if (pref === 'en-US' && state.weightTracker && state.weightTracker.unit !== 'lbs') {
          state.weightTracker.unit = 'lbs';
          persist();
          renderWeightPanel();
        } else if (pref !== 'auto' && pref !== 'en-US' && state.weightTracker && state.weightTracker.unit !== 'kg') {
          state.weightTracker.unit = 'kg';
          persist();
          renderWeightPanel();
        }
        showToast(`${opt ? opt.label : 'Auto'} active`);
      });
    }
    dom.openSettingsBtn.addEventListener('click', openSettingsModal);
    dom.closeSettingsBtn.addEventListener('click', closeSettingsModal);
    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) closeSettingsModal();
    });

    // Emergency & Care Plan Sheet
    if (dom.openCarePlanBtn) {
      dom.openCarePlanBtn.addEventListener('click', () => openCarePlanModal());
    }
    if (dom.dashboardOpenCarePlanBtn) {
      dom.dashboardOpenCarePlanBtn.addEventListener('click', () => openCarePlanModal());
    }
    if (dom.dashboardRedFlagsBtn) {
      dom.dashboardRedFlagsBtn.addEventListener('click', () => openCarePlanModal('red-flag-guide-card'));
    }
    if (dom.closeCarePlanBtn) {
      dom.closeCarePlanBtn.addEventListener('click', closeCarePlanModal);
    }
    if (dom.carePlanModal) {
      dom.carePlanModal.addEventListener('click', (e) => {
        if (e.target === dom.carePlanModal) closeCarePlanModal();
      });
    }
    if (dom.careJumpNav) {
      dom.careJumpNav.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-care-jump]');
        if (!btn) return;
        scrollToCareSection(btn.dataset.careJump);
      });
    }
    [
      dom.careDoctorName,
      dom.careClinicName,
      dom.careDoctorPhone,
      dom.carePartnerName,
      dom.carePartnerPhone
    ].forEach((inputEl) => {
      if (inputEl) {
        inputEl.addEventListener('input', handleCareContactInput);
      }
    });
    if (dom.dashboardCallDoctorLink) {
      dom.dashboardCallDoctorLink.addEventListener('click', (e) => {
        handleTelLinkClick(
          e,
          dom.careDoctorPhone,
          'care-contacts-card',
          'Add your OB-GYN or clinic phone number first'
        );
      });
    }
    if (dom.careCallDoctorLink) {
      dom.careCallDoctorLink.addEventListener('click', (e) => {
        handleTelLinkClick(
          e,
          dom.careDoctorPhone,
          'care-contacts-card',
          'Enter a direct OB-GYN or clinic phone number above'
        );
      });
    }
    if (dom.careCallEmergencyLink) {
      dom.careCallEmergencyLink.addEventListener('click', (e) => {
        handleTelLinkClick(
          e,
          dom.carePartnerPhone,
          'care-contacts-card',
          'Enter an emergency or partner phone number above'
        );
      });
    }
    if (dom.guideCallCareTeamLink) {
      dom.guideCallCareTeamLink.addEventListener('click', (e) => {
        handleTelLinkClick(
          e,
          dom.careDoctorPhone,
          'care-contacts-card',
          'Save a care team or emergency phone number to call directly'
        );
      });
    }
    if (dom.hospitalBagCustomForm) {
      dom.hospitalBagCustomForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!carePlan) return;
        const result = carePlan.addCustomHospitalBagItem(
          hospitalBagItems,
          dom.bagCustomItemInput.value,
          dom.bagCustomCategory ? dom.bagCustomCategory.value : 'mom'
        );
        if (!result.added) {
          showToast(result.error || 'Enter an item name first');
          return;
        }
        hospitalBagItems = carePlan.saveHospitalBag(result.items);
        dom.bagCustomItemInput.value = '';
        renderHospitalBag();
        showToast('Item added to hospital bag');
      });
    }

    if (dom.progressExportReportBtn) {
      dom.progressExportReportBtn.addEventListener('click', handleExportPdfReport);
    }
    if (dom.careExportReportBtn) {
      dom.careExportReportBtn.addEventListener('click', handleExportPdfReport);
    }
    if (dom.closeReportPreviewBtn) {
      dom.closeReportPreviewBtn.addEventListener('click', closeReportPreviewModal);
    }
    if (dom.dismissReportPreviewBtn) {
      dom.dismissReportPreviewBtn.addEventListener('click', closeReportPreviewModal);
    }
    if (dom.printDoctorReportBtn) {
      dom.printDoctorReportBtn.addEventListener('click', () => {
        if (blossomMod && !blossomMod.isBlossomUnlocked()) {
          handleExportPdfReport();
          return;
        }
        renderDoctorReport();
        window.print();
      });
    }
    if (dom.reportPreviewModal) {
      dom.reportPreviewModal.addEventListener('click', (e) => {
        if (e.target === dom.reportPreviewModal) closeReportPreviewModal();
      });
    }

    // Interactive Birth Plan Builder
    if (dom.dashboardOpenBirthPlanBtn) {
      dom.dashboardOpenBirthPlanBtn.addEventListener('click', openBirthPlanModal);
    }
    if (dom.careOpenBirthPlanBtn) {
      dom.careOpenBirthPlanBtn.addEventListener('click', openBirthPlanModal);
    }
    if (dom.dashboardExportBirthPlanBtn) {
      dom.dashboardExportBirthPlanBtn.addEventListener('click', handleExportBirthPlanPdf);
    }
    if (dom.careExportBirthPlanBtn) {
      dom.careExportBirthPlanBtn.addEventListener('click', handleExportBirthPlanPdf);
    }
    if (dom.exportBirthPlanPdfBtn) {
      dom.exportBirthPlanPdfBtn.addEventListener('click', handleExportBirthPlanPdf);
    }
    if (dom.closeBirthPlanBtn) {
      dom.closeBirthPlanBtn.addEventListener('click', closeBirthPlanModal);
    }
    if (dom.birthPlanModal) {
      dom.birthPlanModal.addEventListener('click', (e) => {
        if (e.target === dom.birthPlanModal) closeBirthPlanModal();
      });
    }
    if (dom.birthPlanNotes && birthPlanMod) {
      dom.birthPlanNotes.addEventListener('input', () => {
        birthPlan = birthPlanMod.saveBirthPlan({
          ...birthPlan,
          specialNotes: dom.birthPlanNotes.value
        });
        if (dom.birthPlanSaveStatus) dom.birthPlanSaveStatus.textContent = 'Saved offline';
        renderBirthPlanSummary();
      });
    }
    if (dom.resetBirthPlanBtn && birthPlanMod) {
      dom.resetBirthPlanBtn.addEventListener('click', () => {
        birthPlan = birthPlanMod.clearBirthPlanStorage();
        if (dom.birthPlanNotes) dom.birthPlanNotes.value = '';
        renderBirthPlanCategories();
        renderBirthPlanSummary();
        showToast('Birth plan preferences cleared');
      });
    }

    // BellyHaven Blossom Paywall
    if (dom.settingsUpgradeBlossomBtn) {
      dom.settingsUpgradeBlossomBtn.addEventListener('click', () => {
        openBlossomPaywall('');
      });
    }
    if (dom.closeBlossomBtn) {
      dom.closeBlossomBtn.addEventListener('click', () => closeBlossomPaywall());
    }
    if (dom.blossomMaybeLaterBtn) {
      dom.blossomMaybeLaterBtn.addEventListener('click', () => closeBlossomPaywall());
    }
    if (dom.blossomPaywallModal) {
      dom.blossomPaywallModal.addEventListener('click', (e) => {
        if (e.target === dom.blossomPaywallModal) closeBlossomPaywall();
      });
    }
    if (dom.blossomPlanSelector) {
      dom.blossomPlanSelector.addEventListener('click', (e) => {
        const card = e.target.closest('[data-blossom-plan]');
        if (!card) return;
        triggerHaptic(15);
        selectBlossomPlan(card.dataset.blossomPlan);
      });
    }

    // Haven Sound Machine
    if (dom.openSoundMachineBtn) {
      dom.openSoundMachineBtn.addEventListener('click', openSoundMachineModal);
    }
    if (dom.timerOpenSoundBtn) {
      dom.timerOpenSoundBtn.addEventListener('click', openSoundMachineModal);
    }
    if (dom.soundBarOpenBtn) {
      dom.soundBarOpenBtn.addEventListener('click', openSoundMachineModal);
    }
    if (dom.soundBarPauseBtn && soundEngine) {
      dom.soundBarPauseBtn.addEventListener('click', () => soundEngine.pause());
    }
    if (dom.closeSoundModalBtn) {
      dom.closeSoundModalBtn.addEventListener('click', closeSoundMachineModal);
    }
    if (dom.soundMachineModal) {
      dom.soundMachineModal.addEventListener('click', (e) => {
        if (e.target === dom.soundMachineModal) closeSoundMachineModal();
      });
    }
    if (dom.soundModeGroup && soundEngine) {
      dom.soundModeGroup.addEventListener('click', (e) => {
        const card = e.target.closest('[data-sound-mode]');
        if (!card) return;
        soundEngine.setMode(card.dataset.soundMode);
      });
    }
    if (dom.soundPlayToggleBtn && soundEngine) {
      dom.soundPlayToggleBtn.addEventListener('click', () => {
        soundEngine.toggle();
      });
    }
    if (dom.soundVolumeSlider && soundEngine) {
      dom.soundVolumeSlider.addEventListener('input', () => {
        soundEngine.setVolume((Number(dom.soundVolumeSlider.value) || 0) / 100);
      });
    }
    if (dom.soundTimerGroup && soundEngine) {
      dom.soundTimerGroup.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-sleep-min]');
        if (!chip) return;
        soundEngine.setSleepTimerMinutes(chip.dataset.sleepMin);
      });
    }

    // Partner Share
    if (dom.openPartnerShareBtn) {
      dom.openPartnerShareBtn.addEventListener('click', openPartnerShareModal);
    }
    if (dom.closePartnerShareBtn) {
      dom.closePartnerShareBtn.addEventListener('click', closePartnerShareModal);
    }
    if (dom.partnerShareModal) {
      dom.partnerShareModal.addEventListener('click', (e) => {
        if (e.target === dom.partnerShareModal) closePartnerShareModal();
      });
    }
    if (dom.partnerUpdateText) {
      dom.partnerUpdateText.addEventListener('input', () => {
        updatePartnerShareLinks(dom.partnerUpdateText.value);
      });
    }
    if (dom.partnerDownloadCardBtn) {
      dom.partnerDownloadCardBtn.addEventListener('click', downloadRoyalPartnerCardPng);
    }
    if (dom.partnerNativeShareBtn) {
      dom.partnerNativeShareBtn.addEventListener('click', handlePartnerNativeShare);
    }
    if (dom.openKeepsakeBookBtn) {
      dom.openKeepsakeBookBtn.addEventListener('click', () => {
        if (!isBlossomPro()) {
          openBlossomPaywall(
            'Unlock your printable 9-Month Pregnancy Keepsake Book ✨ with BellyHaven Blossom PRO.',
            () => exportKeepsakeBook()
          );
          return;
        }
        exportKeepsakeBook();
      });
    }
    if (dom.partnerSmsLink) {
      dom.partnerSmsLink.addEventListener('click', () => {
        const msg = dom.partnerUpdateText ? dom.partnerUpdateText.value : '';
        copyTextWithFallback(msg);
        showToast('Opening Text / iMessage (message also copied)');
      });
    }
    if (dom.partnerMessengerBtn) {
      dom.partnerMessengerBtn.addEventListener('click', () => {
        handlePartnerSocialCopyShare('https://www.messenger.com/', 'Messenger');
      });
    }
    if (dom.partnerInstagramBtn) {
      dom.partnerInstagramBtn.addEventListener('click', () => {
        handlePartnerSocialCopyShare('https://www.instagram.com/direct/inbox/', 'Instagram');
      });
    }
    if (dom.partnerCopyBtn) {
      dom.partnerCopyBtn.addEventListener('click', async () => {
        const msg = dom.partnerUpdateText ? dom.partnerUpdateText.value : '';
        const ok = await copyTextWithFallback(msg);
        showToast(ok ? 'Partner update copied!' : 'Select and copy the message above');
      });
    }
    if (dom.partnerRefreshDraftBtn) {
      dom.partnerRefreshDraftBtn.addEventListener('click', () => {
        const fresh = buildPartnerUpdateMessage();
        if (dom.partnerUpdateText) dom.partnerUpdateText.value = fresh;
        updatePartnerShareLinks(fresh);
        showToast('Draft refreshed with latest metrics');
      });
    }

    // Trimester Milestone Celebration Modal
    if (dom.closeCelebrationBtn) {
      dom.closeCelebrationBtn.addEventListener('click', closeCelebrationModal);
    }
    if (dom.celebrationShareBtn) {
      dom.celebrationShareBtn.addEventListener('click', () => {
        closeCelebrationModal();
        openPartnerShareModal();
      });
    }
    if (dom.celebrationModal) {
      dom.celebrationModal.addEventListener('click', (e) => {
        if (e.target === dom.celebrationModal) closeCelebrationModal();
      });
    }

    // Postpartum & Newborn Mode
    if (dom.enterPostpartumBtn && postpartumMod) {
      dom.enterPostpartumBtn.addEventListener('click', () => {
        dismissOnboardingModal(true);
        ppState.enabled = true;
        if (!ppState.birthDateIso) {
          ppState.birthDateIso = calc.formatLocalDateISO(new Date());
        }
        ppState = postpartumMod.savePostpartumState(ppState);
        renderProgress();
        showToast('Switched to Postpartum & Newborn mode 🌸');
      });
    }
    if (dom.exitPostpartumBtn && postpartumMod) {
      dom.exitPostpartumBtn.addEventListener('click', () => {
        ppState.enabled = false;
        ppState.activeFeed = null;
        ppState = postpartumMod.savePostpartumState(ppState);
        ensureLiveTicker();
        renderProgress();
        showToast('Switched back to Pregnancy view');
      });
    }
    if (dom.postpartumBabyName && postpartumMod) {
      dom.postpartumBabyName.addEventListener('input', () => {
        ppState.babyName = dom.postpartumBabyName.value;
        ppState = postpartumMod.savePostpartumState(ppState);
        renderPostpartumMode();
      });
    }
    if (dom.postpartumBirthDate && postpartumMod) {
      dom.postpartumBirthDate.addEventListener('change', () => {
        ppState.birthDateIso = dom.postpartumBirthDate.value;
        ppState = postpartumMod.savePostpartumState(ppState);
        renderProgress();
      });
    }
    function startPostpartumFeed(side) {
      if (!postpartumMod) return;
      triggerHaptic(14);
      ppState.activeFeed = { side, startedAtMs: Date.now() };
      ppState = postpartumMod.savePostpartumState(ppState);
      ensureLiveTicker();
      renderPostpartumFeedTimer();
    }
    if (dom.ppFeedLeftBtn) {
      dom.ppFeedLeftBtn.addEventListener('click', () => startPostpartumFeed('left'));
    }
    if (dom.ppFeedRightBtn) {
      dom.ppFeedRightBtn.addEventListener('click', () => startPostpartumFeed('right'));
    }
    if (dom.ppFeedStopBtn && postpartumMod) {
      dom.ppFeedStopBtn.addEventListener('click', () => {
        if (!ppState.activeFeed) return;
        const durationSec = Math.max(1, Math.round((Date.now() - ppState.activeFeed.startedAtMs) / 1000));
        ppState.feeds.unshift({
          id: store.createId('feed'),
          type: 'breast',
          side: ppState.activeFeed.side,
          durationSec,
          amountMl: 0,
          timestampMs: Date.now()
        });
        ppState.activeFeed = null;
        ppState = postpartumMod.savePostpartumState(ppState);
        ensureLiveTicker();
        renderPostpartumMode();
        showToast('Feed session saved');
      });
    }
    if (dom.ppBottleForm && postpartumMod) {
      dom.ppBottleForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const ml = parseInt(dom.ppBottleMlInput.value, 10);
        if (!Number.isFinite(ml) || ml <= 0) {
          showToast('Enter bottle amount in ml first');
          return;
        }
        ppState.feeds.unshift({
          id: store.createId('feed'),
          type: 'bottle',
          side: '',
          durationSec: 0,
          amountMl: ml,
          timestampMs: Date.now()
        });
        dom.ppBottleMlInput.value = '';
        ppState = postpartumMod.savePostpartumState(ppState);
        renderPostpartumMode();
        showToast('Bottle feed logged');
      });
    }
    function logDiaperChange(kind) {
      if (!postpartumMod) return;
      triggerHaptic(12);
      ppState.diapers.unshift({
        id: store.createId('diaper'),
        kind,
        timestampMs: Date.now()
      });
      ppState = postpartumMod.savePostpartumState(ppState);
      renderPostpartumMode();
      showToast('Diaper logged');
    }
    if (dom.ppDiaperWetBtn) dom.ppDiaperWetBtn.addEventListener('click', () => logDiaperChange('wet'));
    if (dom.ppDiaperDirtyBtn) dom.ppDiaperDirtyBtn.addEventListener('click', () => logDiaperChange('dirty'));
    if (dom.ppDiaperBothBtn) dom.ppDiaperBothBtn.addEventListener('click', () => logDiaperChange('both'));
    if (dom.ppRecoveryMoodGroup) {
      dom.ppRecoveryMoodGroup.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-pp-mood]');
        if (!chip) return;
        const m = chip.dataset.ppMood;
        selectedPpMood = selectedPpMood === m ? '' : m;
        dom.ppRecoveryMoodGroup.querySelectorAll('.choice-chip').forEach((btn) => {
          btn.classList.toggle('is-selected', btn.dataset.ppMood === selectedPpMood);
        });
      });
    }
    if (dom.ppCheckinForm && postpartumMod) {
      dom.ppCheckinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const note = dom.ppRecoveryNote ? dom.ppRecoveryNote.value.trim() : '';
        if (!selectedPpMood && !note) {
          showToast('Select a mood or add a recovery note first');
          return;
        }
        ppState.checkins.unshift({
          id: store.createId('ppchk'),
          dateStr: calc.formatLocalDateISO(new Date()),
          mood: selectedPpMood,
          note,
          createdAtMs: Date.now()
        });
        selectedPpMood = '';
        if (dom.ppRecoveryMoodGroup) {
          dom.ppRecoveryMoodGroup.querySelectorAll('.choice-chip').forEach((c) => c.classList.remove('is-selected'));
        }
        if (dom.ppRecoveryNote) dom.ppRecoveryNote.value = '';
        ppState = postpartumMod.savePostpartumState(ppState);
        renderPostpartumMode();
        showToast('Recovery check-in saved');
      });
    }

    // Vitals Chart Toggle (Weight Gain | Blood Pressure)
    if (dom.vitalsChartToggle) {
      dom.vitalsChartToggle.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-vitals-tab]');
        if (!btn) return;
        switchVitalsChartTab(btn.dataset.vitalsTab);
      });
    }
    if (dom.bpCallDoctorBtn) {
      dom.bpCallDoctorBtn.addEventListener('click', () => {
        const carePhone =
          (careContacts && careContacts.doctorPhone) ||
          state.profile.emergencyPhone ||
          (careContacts && careContacts.partnerPhone) ||
          '';
        if (carePhone && triggerDoctorCall(carePhone)) {
          return;
        }
        openCarePlanModal('care-contacts-card');
        showToast('Save your OB-GYN or Care Team phone number here');
      });
    }

    // Offline Safety Guide Modal
    if (dom.openSafetyGuideBtn) {
      dom.openSafetyGuideBtn.addEventListener('click', openSafetyGuideModal);
    }
    if (dom.qpSafetyGuide) {
      dom.qpSafetyGuide.addEventListener('click', openSafetyGuideModal);
    }
    if (dom.closeSafetyGuideBtn) {
      dom.closeSafetyGuideBtn.addEventListener('click', closeSafetyGuideModal);
    }
    if (dom.safetyGuideModal) {
      dom.safetyGuideModal.addEventListener('click', (e) => {
        if (e.target === dom.safetyGuideModal) closeSafetyGuideModal();
      });
    }
    if (dom.safetySearchInput) {
      dom.safetySearchInput.addEventListener('input', renderSafetyGuideResults);
    }
    if (dom.safetyFilterGroup) {
      dom.safetyFilterGroup.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-safety-cat]');
        if (!chip) return;
        activeSafetyCategory = chip.dataset.safetyCat || 'all';
        dom.safetyFilterGroup.querySelectorAll('.choice-chip').forEach((btn) => {
          btn.classList.toggle('is-selected', btn.dataset.safetyCat === activeSafetyCategory);
        });
        renderSafetyGuideResults();
      });
    }

    // Private Bump & Ultrasound Photo Vault Modal
    if (dom.openPhotoVaultBtn) {
      dom.openPhotoVaultBtn.addEventListener('click', openPhotoVaultModal);
    }
    if (dom.closePhotoVaultBtn) {
      dom.closePhotoVaultBtn.addEventListener('click', closePhotoVaultModal);
    }
    if (dom.photoVaultModal) {
      dom.photoVaultModal.addEventListener('click', (e) => {
        if (e.target === dom.photoVaultModal) closePhotoVaultModal();
      });
    }
    if ((dom.vaultPhotoInput || dom.vaultCameraInput || $('vault-capture-btn')) && vaultMod) {
      const saveVaultDataUrl = async (dataUrl) => {
        await refreshVaultPhotos();
        if (vaultPhotosCache.length >= vaultMod.FREE_VAULT_PHOTO_LIMIT && !isBlossomPro()) {
          openBlossomPaywall(PHOTO_VAULT_PAYWALL_MSG);
          return false;
        }
        const weekVal = dom.vaultPhotoWeek ? parseInt(dom.vaultPhotoWeek.value, 10) : 16;
        const tagVal = dom.vaultPhotoTag ? dom.vaultPhotoTag.value : 'bump';
        const capVal = dom.vaultPhotoCaption ? dom.vaultPhotoCaption.value : '';
        await vaultMod.saveVaultPhoto({
          dataUrl,
          week: Number.isFinite(weekVal) ? weekVal : 16,
          tag: tagVal,
          caption: capVal
        });
        if (dom.vaultPhotoCaption) dom.vaultPhotoCaption.value = '';
        await refreshVaultPhotos();
        showToast('Photo saved privately in device Vault');
        return true;
      };

      const handleVaultPhotoChange = async (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        try {
          const dataUrl = await vaultMod.resizeImageFileToDataUrl(file);
          await saveVaultDataUrl(dataUrl);
        } catch (_) {
          showToast('Could not process selected photo');
        }
      };
      if (dom.vaultPhotoInput) dom.vaultPhotoInput.addEventListener('change', handleVaultPhotoChange);
      if (dom.vaultCameraInput) dom.vaultCameraInput.addEventListener('change', handleVaultPhotoChange);

      const captureBtn = $('vault-capture-btn');
      const camOverlay = $('vault-camera-overlay');
      const camVideo = $('vault-camera-video');
      const camSnapBtn = $('vault-camera-snap-btn');
      const camCancelBtn = $('vault-camera-cancel-btn');
      let camStream = null;

      const stopCamStream = () => {
        if (camStream) {
          camStream.getTracks().forEach((t) => t.stop());
          camStream = null;
        }
        if (camVideo) camVideo.srcObject = null;
        if (camOverlay) camOverlay.hidden = true;
      };

      if (captureBtn) {
        captureBtn.addEventListener('click', async () => {
          const isMobileOrTablet = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
          if (isMobileOrTablet || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            if (dom.vaultCameraInput) dom.vaultCameraInput.click();
            return;
          }
          try {
            camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
            if (camVideo) camVideo.srcObject = camStream;
            if (camOverlay) camOverlay.hidden = false;
          } catch (_) {
            if (dom.vaultCameraInput) dom.vaultCameraInput.click();
          }
        });
      }
      if (camCancelBtn) camCancelBtn.addEventListener('click', stopCamStream);
      if (camSnapBtn && camVideo) {
        camSnapBtn.addEventListener('click', async () => {
          const w = camVideo.videoWidth || 640;
          const h = camVideo.videoHeight || 480;
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(camVideo, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
          stopCamStream();
          await saveVaultDataUrl(dataUrl);
        });
      }
    }

    // Baby Name Shortlist Modal
    if (dom.openBabyNamesBtn) {
      dom.openBabyNamesBtn.addEventListener('click', openBabyNamesModal);
    }
    if (dom.closeBabyNamesBtn) {
      dom.closeBabyNamesBtn.addEventListener('click', closeBabyNamesModal);
    }
    if (dom.babyNamesModal) {
      dom.babyNamesModal.addEventListener('click', (e) => {
        if (e.target === dom.babyNamesModal) closeBabyNamesModal();
      });
    }
    if (dom.babyNamesViewTabs) {
      dom.babyNamesViewTabs.addEventListener('click', (e) => {
        const tab = e.target.closest('[data-name-view]');
        if (!tab) return;
        activeNameView = tab.dataset.nameView === 'shortlist' ? 'shortlist' : 'explore';
        if (activeNameView === 'explore' && activeNameFilter === 'favorites') {
          activeNameFilter = 'all';
          if (dom.babyNamesFilterGroup) {
            dom.babyNamesFilterGroup.querySelectorAll('.choice-chip').forEach((btn) => {
              btn.classList.toggle('is-selected', btn.dataset.nameFilter === 'all');
            });
          }
        }
        renderBabyNames();
      });
    }
    if (dom.babyNamesAlphaBar) {
      dom.babyNamesAlphaBar.addEventListener('click', (e) => {
        const pill = e.target.closest('[data-name-letter]');
        if (!pill) return;
        activeNameLetter = pill.dataset.nameLetter || 'A';
        if (dom.babyNamesSearchInput) dom.babyNamesSearchInput.value = '';
        renderBabyNamesDirectory();
      });
    }
    if (dom.babyNamesSearchInput) {
      dom.babyNamesSearchInput.addEventListener('input', renderBabyNamesDirectory);
    }
    if (dom.babyNamesCustomJumpBtn) {
      dom.babyNamesCustomJumpBtn.addEventListener('click', () => {
        activeNameView = 'shortlist';
        renderBabyNames();
        if (dom.babyNameInput) dom.babyNameInput.focus();
      });
    }
    if (dom.babyNamesFilterGroup) {
      dom.babyNamesFilterGroup.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-name-filter]');
        if (!chip) return;
        activeNameFilter = chip.dataset.nameFilter || 'all';
        if (activeNameFilter === 'favorites') {
          activeNameView = 'shortlist';
        }
        dom.babyNamesFilterGroup.querySelectorAll('.choice-chip').forEach((btn) => {
          btn.classList.toggle('is-selected', btn.dataset.nameFilter === activeNameFilter);
        });
        renderBabyNames();
      });
    }
    if (dom.babyNamesForm && vaultMod) {
      dom.babyNamesForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = vaultMod.addBabyName(babyNamesList, {
          name: dom.babyNameInput ? dom.babyNameInput.value : '',
          category: dom.babyNameCategory ? dom.babyNameCategory.value : 'neutral',
          meaning: dom.babyNameMeaning ? dom.babyNameMeaning.value : ''
        });
        if (!res.added) {
          showToast(res.reason === 'duplicate' ? 'That name is already in your shortlist' : 'Enter a baby name first');
          return;
        }
        babyNamesList = vaultMod.saveBabyNames(res.list);
        if (dom.babyNameInput) dom.babyNameInput.value = '';
        if (dom.babyNameMeaning) dom.babyNameMeaning.value = '';
        activeNameView = 'shortlist';
        renderBabyNames();
        showToast(`${res.item.name} added to shortlist`);
      });
    }
    if (dom.shareBabyNamesBtn) {
      dom.shareBabyNamesBtn.addEventListener('click', async () => {
        const chosen = babyNamesList.filter((n) => n.favorite);
        const listToShare = chosen.length > 0 ? chosen : babyNamesList;
        if (listToShare.length === 0) {
          showToast('Add a few baby names first');
          return;
        }
        const text = `BellyHaven Baby Name Shortlist:\n${listToShare
          .map((n) => `• ${n.name}${n.meaning ? ` (${n.meaning})` : ''}`)
          .join('\n')}`;
        if (navigator.share) {
          try {
            await navigator.share({ title: 'Baby Name Shortlist', text });
            return;
          } catch (_) {
            // Fallback to clipboard
          }
        }
        const ok = await copyTextWithFallback(text);
        showToast(ok ? 'Shortlist copied to clipboard' : 'Shortlist ready');
      });
    }

    // 4-Digit Privacy Screen Lock (Settings + Keypad)
    if (dom.savePinBtn && vaultMod) {
      dom.savePinBtn.addEventListener('click', async () => {
        const pin = dom.settingsPinInput ? dom.settingsPinInput.value.trim() : '';
        const res = await vaultMod.setPrivacyPin(pin);
        if (!res.ok) {
          showToast(res.error);
          return;
        }
        if (dom.settingsPinInput) dom.settingsPinInput.value = '';
        renderPinSettingsUi();
        showToast('4-digit Privacy PIN enabled 🔒');
      });
    }
    if (dom.lockAppNowBtn) {
      dom.lockAppNowBtn.addEventListener('click', () => {
        closeSettingsModal();
        lockAppWithPin();
      });
    }
    if (dom.removePinBtn && vaultMod) {
      dom.removePinBtn.addEventListener('click', () => {
        vaultMod.clearPrivacyPin();
        renderPinSettingsUi();
        showToast('Privacy PIN disabled');
      });
    }
    if (dom.pinKeypad) {
      dom.pinKeypad.addEventListener('click', (e) => {
        const digitBtn = e.target.closest('[data-pin-digit]');
        if (digitBtn) {
          handlePinDigitInput(digitBtn.dataset.pinDigit);
          return;
        }
        const actionBtn = e.target.closest('[data-pin-action]');
        if (!actionBtn) return;
        if (actionBtn.dataset.pinAction === 'clear') {
          enteredPinBuffer = '';
        } else if (actionBtn.dataset.pinAction === 'back') {
          enteredPinBuffer = enteredPinBuffer.slice(0, -1);
        }
        renderPinDots();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (dom.blossomPaywallModal && !dom.blossomPaywallModal.hidden) {
          closeBlossomPaywall();
        } else if (dom.safetyGuideModal && !dom.safetyGuideModal.hidden) {
          closeSafetyGuideModal();
        } else if (dom.photoVaultModal && !dom.photoVaultModal.hidden) {
          closePhotoVaultModal();
        } else if (dom.babyNamesModal && !dom.babyNamesModal.hidden) {
          closeBabyNamesModal();
        } else if (dom.birthPlanModal && !dom.birthPlanModal.hidden) {
          closeBirthPlanModal();
        } else if (dom.celebrationModal && !dom.celebrationModal.hidden) {
          closeCelebrationModal();
        } else if (dom.partnerShareModal && !dom.partnerShareModal.hidden) {
          closePartnerShareModal();
        } else if (dom.reportPreviewModal && !dom.reportPreviewModal.hidden) {
          closeReportPreviewModal();
        } else if (dom.soundMachineModal && !dom.soundMachineModal.hidden) {
          closeSoundMachineModal();
        } else if (dom.carePlanModal && !dom.carePlanModal.hidden) {
          closeCarePlanModal();
        } else if (!dom.settingsModal.hidden) {
          closeSettingsModal();
        }
      }
    });

    function handleSaveSettingsName() {
      if (!dom.settingsUserName) return;
      const saved = saveUserNamePreference(dom.settingsUserName.value);
      syncUserNameInputs(saved);
      if (speechReader && speechReader.isSpeaking()) {
        speechReader.stop();
        setBabyNoteListenState('idle');
      }
      renderGreetingBanner();
      if (activeNoteWeek !== null) {
        renderBabyNoteCard(activeNoteWeek);
      }
      showToast(saved ? `Name updated to ${saved}` : 'Saved name cleared');
    }

    if (dom.saveUserNameBtn) {
      dom.saveUserNameBtn.addEventListener('click', handleSaveSettingsName);
    }
    if (dom.settingsUserName) {
      dom.settingsUserName.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSaveSettingsName();
        }
      });
    }

    dom.saveDoctorPhoneBtn.addEventListener('click', () => {
      state.profile.emergencyPhone = dom.settingsDoctorPhone.value.trim().slice(0, 30);
      persist();
      if (carePlan) {
        careContacts.doctorPhone = state.profile.emergencyPhone;
        careContacts = carePlan.saveCareContacts(careContacts);
        renderCareContacts(true);
      }
      showToast(state.profile.emergencyPhone ? 'Emergency contact saved' : 'Emergency contact cleared');
    });

    dom.exportJsonBtn.addEventListener('click', () => {
      const dateTag = calc.formatLocalDateISO(new Date());
      downloadFile(
        `bellyhaven-backup-${dateTag}.json`,
        store.exportBackupJson(state),
        'application/json'
      );
      showToast('JSON backup downloaded');
    });

    dom.importJsonInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const result = store.parseImportedBackup(String(reader.result || ''));
        if (!result.ok) {
          showToast(result.error);
          return;
        }
        state = result.state;
        if (state.ai && !state.ai.apiKey) {
          state.ai.provider = 'offline';
        }
        previewMilestoneWeek = null;
        lastRenderedMilestoneWeek = null;
        persist();
        renderAll();
        closeSettingsModal();
        showToast('Backup restored');
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    dom.exportCsvBtn.addEventListener('click', () => {
      const dateTag = calc.formatLocalDateISO(new Date());
      const csv = store.buildVisitSummaryCsv(state, getCurrentStats());
      downloadFile(
        `bellyhaven-visit-summary-${dateTag}.csv`,
        csv,
        'text/csv;charset=utf-8'
      );
      showToast('Visit summary CSV downloaded');
    });

    dom.resetAllBtn.addEventListener('click', () => {
      dom.resetConfirmBox.hidden = false;
    });
    dom.confirmResetNo.addEventListener('click', () => {
      dom.resetConfirmBox.hidden = true;
    });
    dom.confirmResetYes.addEventListener('click', () => {
      state = store.clearAllState();
      if (carePlan) {
        carePlan.clearCarePlanStorage();
        careContacts = carePlan.createDefaultContacts();
        hospitalBagItems = carePlan.createDefaultHospitalBag();
      }
      if (birthPlanMod) {
        birthPlan = birthPlanMod.clearBirthPlanStorage();
      }
      if (prenatalTools) {
        prenatalTools.clearPrenatalToolsStorage();
        wellnessState = prenatalTools.createDefaultWellnessState();
        scansState = prenatalTools.createDefaultScansState();
        expandedScanEditors.clear();
      }
      if (postpartumMod) {
        ppState = postpartumMod.clearPostpartumStorage();
      }
      if (vaultMod) {
        babyNamesList = vaultMod.clearBabyNamesStorage();
        vaultMod.clearPrivacyPin();
        vaultMod.clearVaultPhotos().then(() => {
          vaultPhotosCache = [];
          renderPhotoVault();
        });
      }
      if (onboardingMod) {
        onboardingMod.clearOnboardingStorage();
        onboardingDraft = onboardingMod.createDefaultPrefs();
      }
      if (referralMod) {
        referralMod.clearReferralStorage();
        referralState = referralMod.loadReferralState(undefined, '');
      }
      if (soundEngine) {
        soundEngine.pause();
      }
      if (speechReader) {
        speechReader.stop();
        setBabyNoteListenState(false);
      }
      try {
        localStorage.removeItem(CELEBRATION_STORAGE_KEY);
      } catch (_) {}
      previewMilestoneWeek = null;
      lastRenderedMilestoneWeek = null;
      selectedMood = '';
      selectedIntensity = '';
      selectedSymptoms.clear();
      dom.journalMoodGroup.querySelectorAll('.choice-chip').forEach((c) => c.classList.remove('is-selected'));
      dom.journalSymptomsGroup.querySelectorAll('.choice-chip').forEach((c) => c.classList.remove('is-selected'));
      dom.contractionIntensityGroup.querySelectorAll('.choice-chip').forEach((c) => c.classList.remove('is-selected'));
      dom.primaryDateInput.value = '';
      dom.cycleLengthInput.value = 28;
      syncUserNameInputs('');
      dom.aiDoctorQuestionsCard.hidden = true;
      lastGeneratedDoctorQuestions = '';
      renderAll();
      closeSettingsModal();
      showToast('All data cleared');
    });

    window.addEventListener('storage', (e) => {
      if (e && (e.key === 'bellyhaven_pro' || e.key === 'bellyhaven_blossom_unlocked' || e.key === null)) {
        renderBlossomUi();
        renderProgress();
        renderKickHistory();
        renderBabyNames();
      }
    });

    // 5-Step Privacy-First Onboarding Quiz
    if (dom.openOnboardingBtn) {
      dom.openOnboardingBtn.addEventListener('click', () => {
        closeSettingsModal();
        openOnboardingModal(1);
      });
    }
    if (dom.obSkipBtn) {
      dom.obSkipBtn.addEventListener('click', () => {
        dismissOnboardingModal(true);
        showToast('You can personalize anytime in Settings → Personal Setup Quiz');
      });
    }
    if (dom.obBackBtn) {
      dom.obBackBtn.addEventListener('click', () => {
        if (onboardingStep > 1) {
          onboardingStep--;
          renderOnboardingStep();
        }
      });
    }
    if (dom.obNextBtn && onboardingMod) {
      dom.obNextBtn.addEventListener('click', () => {
        if (onboardingStep === 1 && dom.obPrivacyCheckbox && !dom.obPrivacyCheckbox.checked) {
          showToast('Please confirm on-device privacy to continue');
          return;
        }
        if (onboardingStep === 2 && dom.obNameInput) {
          onboardingDraft.firstName = dom.obNameInput.value.trim().slice(0, 40);
        }
        if (onboardingStep === 3) {
          if (dom.obDateInput) onboardingDraft.dateStr = dom.obDateInput.value;
          if (dom.obBabyNameInput) onboardingDraft.babyName = dom.obBabyNameInput.value.trim().slice(0, 40);
          if (dom.obBirthDateInput) onboardingDraft.birthDateIso = dom.obBirthDateInput.value;
        }
        if (onboardingStep < onboardingMod.TOTAL_STEPS) {
          onboardingStep++;
          renderOnboardingStep();
        } else {
          finishOnboardingQuiz();
        }
      });
    }
    if (dom.onboardingModal && onboardingMod) {
      dom.onboardingModal.addEventListener('click', (e) => {
        const stageCard = e.target.closest('[data-ob-stage]');
        if (stageCard) {
          onboardingDraft.stage = stageCard.dataset.obStage === 'postpartum' ? 'postpartum' : 'pregnant';
          renderOnboardingStep();
          return;
        }
        const modeChip = e.target.closest('[data-ob-date-mode]');
        if (modeChip) {
          onboardingDraft.dateMode = modeChip.dataset.obDateMode === 'edd' ? 'edd' : 'lmp';
          renderOnboardingStep();
          return;
        }
        const journeyChip = e.target.closest('[data-ob-journey]');
        if (journeyChip) {
          onboardingDraft.journeyType = journeyChip.dataset.obJourney === 'experienced' ? 'experienced' : 'first';
          renderOnboardingStep();
          return;
        }
        const ageChip = e.target.closest('[data-ob-age]');
        if (ageChip) {
          onboardingDraft.ageGroup = ageChip.dataset.obAge || '26-34';
          renderOnboardingStep();
          return;
        }
        const goalChip = e.target.closest('[data-ob-goal]');
        if (goalChip) {
          const id = goalChip.dataset.obGoal;
          const set = new Set(onboardingDraft.goals || []);
          if (set.has(id)) {
            if (set.size > 1) set.delete(id);
          } else {
            set.add(id);
          }
          onboardingDraft.goals = Array.from(set);
          renderOnboardingStep();
        }
      });
    }
    if (dom.obDateInput) {
      dom.obDateInput.addEventListener('input', updateOnboardingDatePreview);
      dom.obDateInput.addEventListener('change', updateOnboardingDatePreview);
    }
    if (dom.obBirthDateInput) {
      dom.obBirthDateInput.addEventListener('input', updateOnboardingDatePreview);
      dom.obBirthDateInput.addEventListener('change', updateOnboardingDatePreview);
    }

    // Share App & Refer Friends Modal
    if (dom.openReferralBtn) {
      dom.openReferralBtn.addEventListener('click', openReferralModal);
    }
    if (dom.settingsReferBtn) {
      dom.settingsReferBtn.addEventListener('click', openReferralModal);
    }
    if (dom.blossomOpenReferralBtn) {
      dom.blossomOpenReferralBtn.addEventListener('click', openReferralModal);
    }
    if (dom.closeReferralBtn) {
      dom.closeReferralBtn.addEventListener('click', closeReferralModal);
    }
    if (dom.referralModal) {
      dom.referralModal.addEventListener('click', (e) => {
        if (e.target === dom.referralModal) closeReferralModal();
      });
    }
    if (dom.refCopyLinkBtn && referralMod) {
      dom.refCopyLinkBtn.addEventListener('click', async () => {
        const url = dom.refShareUrlInput ? dom.refShareUrlInput.value : '';
        completeReferralShareReward();
        await copyTextWithFallback(url);
      });
    }
    if (dom.refNativeShareBtn && referralMod) {
      dom.refNativeShareBtn.addEventListener('click', async () => {
        const userName = store.loadUserName ? store.loadUserName() : '';
        const href = typeof window !== 'undefined' && window.location ? window.location.href : '';
        const text = referralMod.buildReferralShareMessage(referralState, href, userName);
        const url = referralMod.buildShareUrl(referralState.myCode, href);
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          try {
            await navigator.share({ title: 'BellyHaven — Calm Pregnancy Companion', text, url });
            completeReferralShareReward();
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        await copyTextWithFallback(text);
        completeReferralShareReward();
      });
    }
    if (dom.refSmsLink && referralMod) {
      dom.refSmsLink.addEventListener('click', () => {
        const userName = store.loadUserName ? store.loadUserName() : '';
        const href = typeof window !== 'undefined' && window.location ? window.location.href : '';
        copyTextWithFallback(referralMod.buildReferralShareMessage(referralState, href, userName));
        completeReferralShareReward();
      });
    }
    if (dom.refWhatsappLink) {
      dom.refWhatsappLink.addEventListener('click', completeReferralShareReward);
    }
    if (dom.refMessengerBtn && referralMod) {
      dom.refMessengerBtn.addEventListener('click', async () => {
        const userName = store.loadUserName ? store.loadUserName() : '';
        const href = typeof window !== 'undefined' && window.location ? window.location.href : '';
        await copyTextWithFallback(referralMod.buildReferralShareMessage(referralState, href, userName));
        completeReferralShareReward();
        showToast('Copied invite! Paste in Messenger 💬');
      });
    }
    if (dom.refInstagramBtn && referralMod) {
      dom.refInstagramBtn.addEventListener('click', async () => {
        const userName = store.loadUserName ? store.loadUserName() : '';
        const href = typeof window !== 'undefined' && window.location ? window.location.href : '';
        await copyTextWithFallback(referralMod.buildReferralShareMessage(referralState, href, userName));
        completeReferralShareReward();
        showToast('Copied invite! Paste in Instagram DM ✨');
      });
    }
    if (dom.refEmailLink && referralMod) {
      dom.refEmailLink.addEventListener('click', () => {
        const userName = store.loadUserName ? store.loadUserName() : '';
        const href = typeof window !== 'undefined' && window.location ? window.location.href : '';
        const msg = referralMod.buildReferralShareMessage(referralState, href, userName);
        dom.refEmailLink.href = `mailto:?subject=${encodeURIComponent('A calm pregnancy gift for you ($5 Off BellyHaven)')}&body=${encodeURIComponent(msg)}`;
        completeReferralShareReward();
      });
    }
    if (dom.refCopyMsgBtn && referralMod) {
      dom.refCopyMsgBtn.addEventListener('click', async () => {
        const userName = store.loadUserName ? store.loadUserName() : '';
        const href = typeof window !== 'undefined' && window.location ? window.location.href : '';
        await copyTextWithFallback(referralMod.buildReferralShareMessage(referralState, href, userName));
        completeReferralShareReward();
        showToast('Invite message copied ✨');
      });
    }
    if (dom.refUseOfferBtn) {
      dom.refUseOfferBtn.addEventListener('click', () => {
        closeReferralModal();
        if (!isBlossomPro()) {
          openBlossomPaywall();
        } else {
          showToast('BellyHaven Blossom PRO is active ✨');
        }
      });
    }
  }

  function init() {
    cacheDom();
    initTheme();
    applyRegionLangUi(getRegionLangPreference(), false);
    setInterval(updateLiveWatch, 1000);
    if (state.ai && !state.ai.apiKey) {
      state.ai.provider = 'offline';
    }
    initCarePlanSync();
    if (soundEngine) {
      soundEngine.subscribe(renderSoundMachineUi);
      renderSoundMachineUi(soundEngine.getSnapshot());
    }
    try {
      if (localStorage.getItem('bellyhaven_cycle_length') === '21') {
        localStorage.removeItem('bellyhaven_cycle_length');
      }
      const savedCycle = parseInt(localStorage.getItem('bellyhaven_cycle_length'), 10);
      const initialCycle = (!isNaN(savedCycle) && savedCycle >= 20 && savedCycle <= 45)
        ? savedCycle
        : (state.profile.cycleLength || 28);
      state.profile.cycleLength = initialCycle;
      dom.cycleLengthInput.value = initialCycle;
    } catch (_) {
      dom.cycleLengthInput.value = 28;
    }
    const todayIso = calc.formatLocalDateISO(new Date());
    dom.journalDate.value = todayIso;
    dom.journalDate.max = todayIso;
    if (referralMod && typeof window !== 'undefined' && window.location) {
      const inboundRes = referralMod.applyInboundReferralFromSearch(
        window.location.search,
        undefined,
        store.loadUserName ? store.loadUserName() : ''
      );
      referralState = inboundRes.state;
      if (inboundRes.applied) {
        showToast(`🎁 Friend code ${inboundRes.code} applied — $5 Off ($14.99) unlocked!`);
      }
    }
    setupPwaInstall();
    bindEvents();
    initGyroscopicMilestoneTilt();
    renderAll();
    if (vaultMod) {
      refreshVaultPhotos();
      if (vaultMod.hasPrivacyPin()) {
        lockAppWithPin();
      }
    }
    if (
      onboardingMod &&
      onboardingMod.shouldAutoOpenOnboarding({
        profileDateStr: state.profile.dateStr,
        postpartumEnabled: ppState && ppState.enabled,
        pinEnabled: vaultMod && vaultMod.hasPrivacyPin()
      })
    ) {
      openOnboardingModal(1);
    }
    checkMilestoneCelebration(getCurrentStats());
    registerServiceWorkerIfSupported();
  }

  document.addEventListener('DOMContentLoaded', init);
})(
  window.PregnancyCalc,
  window.PregnancyStorage,
  window.PregnancyDoula,
  window.BellyHavenCarePlan,
  window.BellyHavenSoundMachine,
  window.BellyHavenBabyNotes,
  window.BellyHavenWeightTracker,
  window.BellyHavenBirthPlan,
  window.BellyHavenBlossom,
  window.BellyHavenPrenatalTools,
  window.BellyHavenBpTracker,
  window.BellyHavenSafetyGuide,
  window.BellyHavenPostpartum,
  window.BellyHavenVault,
  window.BellyHavenBabyNames,
  window.BellyHavenOnboarding,
  window.BellyHavenReferral
);
