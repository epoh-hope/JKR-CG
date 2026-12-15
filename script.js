(() => {
  'use strict';

  /* =====================================================================
     Constants & Configurations
     ===================================================================== */
  const TOTAL_MONTH_PAGES = 12;
  const DEFAULT_COVER_HERO_MONTH_INDEX = 4; // May (index 4)

  // =====================================================================
  // 意見回饋收件網址（請貼上 Google Apps Script 部署後的「網頁應用程式」網址）
  // 範例：'https://script.google.com/macros/s/AKfycb.../exec'
  // =====================================================================
  const FEEDBACK_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwwbrCsNZn-gEV6_h_nugA5UW2Lj7y3pIPh-cnurzovdiI4AaXQWWs3wWoZor4pzXrnRg/exec';
  const FEEDBACK_COOLDOWN_MS = 30000;

  const MONTH_NAMES_EN = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const WEEKDAYS_ZH_SUN = ['日', '一', '二', '三', '四', '五', '六'];
  const WEEKDAYS_ZH_MON = ['一', '二', '三', '四', '五', '六', '日'];

  const HOLIDAYS_2027 = {
    '1-1': '元旦',
    '2-4': '小年夜',
    '2-5': '除夕',
    '2-6': '春節',
    '2-7': '初二',
    '2-8': '初三',
    '2-9': '春節補假',
    '2-10': '春節補假',
    '2-28': '228紀念日',
    '3-1': '228補假',
    '3-8': '婦女節',
    '3-12': '植樹節',
    '4-4': '兒童節',
    '4-5': '清明節',
    '4-6': '兒童補假',
    '4-30': '勞動補假',
    '5-1': '勞動節',
    '5-9': '母親節',
    '6-9': '端午節',
    '8-8': '父親節·七夕',
    '8-16': '中元節',
    '9-15': '中秋節',
    '9-28': '教師節',
    '10-10': '國慶日',
    '10-11': '國慶補假',
    '10-25': '光復紀念日',
    '11-25': '感恩節',
    '12-22': '冬至',
    '12-24': '行憲補假',
    '12-25': '行憲紀念日',
    '12-31': '元旦補假'
  };

  const JKR_MEMORIALS_2027 = {
    '2-25': '官方紀念日',
    '5-11': 'Ling 🎂',
    '5-27': 'Orm 🎂'
  };

  const PRESET_PHOTOS = [
    'https://images.unsplash.com/photo-1517411032315-54ef2cb783bb?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1483921020237-2ff51e8e4b22?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1522383225653-ed111181a951?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1698614468949-3d54a5f1c57d?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=1200&q=85'
  ];

  const DEFAULT_QUOTES = [
    '不要執著於過去，未來還有許多美好的事物。',
    '在未來，還有很多美好的事物正等待著。',
    '不要害怕，繼續往前走吧。',
    '無論遇到什麼都要加油，不要放棄。',
    '想要跑贏這場比賽，我們就不能偷看旁邊的人。',
    '別忘了好好感謝自己，謝謝自己勇敢跨過了恐懼。',
    '生活必須繼續往前走，所以也要像這樣繼續堅強下去喔。',
    '有些人走進你的生命，然後成為了很重要的人。',
    '在幾乎精疲力竭的日子裡，我們依然是彼此的避風港。',
    '我們不應該把負面的事情留在心裡。',
    '希望大家都能非常愛自己、對自己溫柔一點。',
    '每一次的改變，都讓我們又向前成長了一步。'
  ];

  /* =====================================================================
     Multi-Language (i18n) Core Helpers (Backed by standalone i18n.js)
     ===================================================================== */
  const I18N = (typeof window !== 'undefined' && window.JKR_I18N) ? window.JKR_I18N : {};
  const LANG_STORAGE_KEY = 'JKR_LANG';

  function detectInitialLang() {
    const supported = Array.isArray(I18N.supportedLangs) ? I18N.supportedLangs : ['zh', 'en'];
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && supported.includes(saved)) return saved;
    } catch (e) {}
    const navLang = (typeof navigator !== 'undefined' && (navigator.language || (navigator.languages && navigator.languages[0]))) || 'zh';
    return /^zh/i.test(navLang) ? 'zh' : 'en';
  }

  let currentLang = detectInitialLang();
  const SUPPORTED_HOLIDAY_REGIONS = ['none', 'tw', 'th', 'my', 'sg'];
  let holidayRegionTouched = false;
  let currentSaveStatusKey = 'save_status_saved';

  function normalizeHolidayRegion(value, fallbackLang = currentLang) {
    if (typeof value === 'string' && SUPPORTED_HOLIDAY_REGIONS.includes(value)) {
      return value;
    }
    if (typeof value === 'boolean') {
      return value ? 'tw' : 'none';
    }
    return fallbackLang === 'zh' ? 'tw' : 'none';
  }

  function t(key, vars = null, lang = currentLang) {
    const dict = (I18N.strings && I18N.strings[lang]) || (I18N.strings && I18N.strings.zh) || {};
    const fallback = (I18N.strings && I18N.strings.zh) || {};
    let text = dict[key] !== undefined ? dict[key] : (fallback[key] !== undefined ? fallback[key] : key);
    if (vars && typeof text === 'string') {
      Object.keys(vars).forEach((k) => {
        text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
      });
    }
    return text;
  }

  function getWeekdays(weekStartSun = true, lang = currentLang) {
    const table = weekStartSun ? I18N.weekdaysSun : I18N.weekdaysMon;
    if (table && Array.isArray(table[lang])) return table[lang];
    return weekStartSun ? WEEKDAYS_ZH_SUN : WEEKDAYS_ZH_MON;
  }

  function getHolidaysMap(lang = currentLang, region = state.holidayRegion) {
    const resolvedRegion = normalizeHolidayRegion(region, lang);
    if (resolvedRegion === 'none') return {};
    const regionTable = I18N.holidaysByRegion2027 && I18N.holidaysByRegion2027[resolvedRegion];
    if (regionTable) {
      return regionTable[lang] || regionTable.en || regionTable.zh || {};
    }
    return resolvedRegion === 'tw' ? HOLIDAYS_2027 : {};
  }

  function getNonHolidayObservances(region = state.holidayRegion) {
    const resolvedRegion = normalizeHolidayRegion(region, currentLang);
    const table = I18N.nonHolidayObservances2027 && I18N.nonHolidayObservances2027[resolvedRegion];
    if (Array.isArray(table)) return table;
    return resolvedRegion === 'tw' ? ['3-8', '3-12', '5-9', '8-8', '8-16', '9-28', '11-25', '12-22'] : [];
  }

  function getJkrMemorialsMap(lang = currentLang) {
    return (I18N.jkrMemorials2027 && I18N.jkrMemorials2027[lang]) || JKR_MEMORIALS_2027;
  }

  function getDefaultQuotes(lang = currentLang) {
    return (I18N.defaultQuotes && Array.isArray(I18N.defaultQuotes[lang])) ? I18N.defaultQuotes[lang] : DEFAULT_QUOTES;
  }

  function getMonthShortName(monthNum, lang = currentLang) {
    const list = I18N.monthShort && I18N.monthShort[lang];
    if (Array.isArray(list) && list[monthNum - 1]) return list[monthNum - 1];
    return `${monthNum} 月`;
  }

  function formatMonthDay(monthNum, day, lang = currentLang) {
    return t('date_format_md', {
      month: monthNum,
      monthName: getMonthShortName(monthNum, lang),
      day
    }, lang);
  }

  function formatPageLabel(pageIndex, lang = currentLang) {
    if (pageIndex === 0) return t('page_label_cover', null, lang);
    return t('page_label_month', {
      month: pageIndex,
      monthName: getMonthShortName(pageIndex, lang)
    }, lang);
  }

  function getSizeName(size, lang = currentLang) {
    const map = I18N.sizeNames && I18N.sizeNames[lang];
    if (map && map[size]) return map[size];
    const fallback = { landscape: '橫式 (190×130mm)', portrait: '直式 (110×150mm)', postcard: '明信片 (100×148mm)' };
    return fallback[size] || size;
  }

  function getPrintSpecName(size, lang = currentLang) {
    const map = I18N.printSpecNames && I18N.printSpecNames[lang];
    if (map && map[size]) return map[size];
    return (PRINT_SPECS[size] && PRINT_SPECS[size].name) || size;
  }

  function setSaveStatus(statusKey, dotColor = null) {
    currentSaveStatusKey = statusKey;
    const dot = document.getElementById('saveStatusDot');
    const text = document.getElementById('saveStatusText');
    if (dot && dotColor) dot.style.background = dotColor;
    if (text) text.textContent = t(statusKey);
  }

  /* =====================================================================
     DOM Cache
     ===================================================================== */
  const DOM = {
    stage: document.getElementById('calendarStage'),
    coverEditFields: document.getElementById('coverEditFields'),
    monthEditFields: document.getElementById('monthEditFields'),
    vOffsetSlider: document.getElementById('vOffsetSlider'),
    vOffsetValue: document.getElementById('vOffsetValue'),
    hOffsetSlider: document.getElementById('hOffsetSlider'),
    hOffsetValue: document.getElementById('hOffsetValue'),
    photoZoomSlider: document.getElementById('photoZoomSlider'),
    photoZoomValue: document.getElementById('photoZoomValue'),
    monthlyQuoteInput: document.getElementById('monthlyQuoteInput'),
    coverTitleInput: document.getElementById('coverTitleInput'),
    coverSubtitleInput: document.getElementById('coverSubtitleInput'),
    coverFooterInput: document.getElementById('coverFooterInput'),
    coverHeroMonthSelect: document.getElementById('coverHeroMonthSelect'),
    currentSizeBadge: document.getElementById('currentSizeBadge'),
    previewViewport: document.getElementById('previewViewport'),
    zoomPercentBadge: document.getElementById('zoomPercentBadge'),
    pageIndicator: document.getElementById('pageIndicator'),
    prevPageBtn: document.getElementById('prevPageBtn'),
    nextPageBtn: document.getElementById('nextPageBtn'),
    toastMessage: document.getElementById('toastMessage'),
    toastText: document.getElementById('toastText'),
    newMemorialMonth: document.getElementById('newMemorialMonth'),
    newMemorialDay: document.getElementById('newMemorialDay'),
    newMemorialLabel: document.getElementById('newMemorialLabel'),
    newMemorialEmoji: document.getElementById('newMemorialEmoji'),
    customMemorialList: document.getElementById('customMemorialList'),
    activeStickerControls: document.getElementById('activeStickerControls'),
    stickerXSlider: document.getElementById('stickerXSlider'),
    stickerXValue: document.getElementById('stickerXValue'),
    stickerYSlider: document.getElementById('stickerYSlider'),
    stickerYValue: document.getElementById('stickerYValue'),
    stickerRotateSlider: document.getElementById('stickerRotateSlider'),
    stickerRotateValue: document.getElementById('stickerRotateValue'),
    stickerSizeSlider: document.getElementById('stickerSizeSlider'),
    stickerSizeValue: document.getElementById('stickerSizeValue'),
    stickerQuickBar: document.getElementById('stickerQuickBar'),
    stickerQuickReadout: document.getElementById('stickerQuickReadout')
  };

  /* =====================================================================
     State Model
     ===================================================================== */
  const state = {
    year: 2027,
    hasBleed: false,
    showJkrMemorials: true,
    holidayRegion: currentLang === 'zh' ? 'tw' : 'none',
    size: 'portrait', // 'landscape', 'portrait', 'postcard'
    fontFamily: "'Huninn', sans-serif",
    theme: 'minimal',
    customPrimaryColor: '#2563eb',
    customBgColor: '#ffffff',
    weekStart: 'sun',
    viewMode: 'single',
    zoomFactor: 1.0,
    currentPageIndex: 0, // 0 = Cover, 1~12 = Months 1~12
    layout: 'classic', // 'classic', 'split', 'full', 'polaroid'
    cover: {
      style: 'collage', // 'collage' | 'editorial'
      title: '2027 MEMORIES',
      subtitle: 'Jao Kwam Rak',
      footer: 'DESIGNED WITH HEART · 2027 CALENDAR COLLECTION',
      heroMonthIndex: DEFAULT_COVER_HERO_MONTH_INDEX
    },
    months: [],
    customMemorials: [],
    stickers: [],
    selectedStickerId: null
  };

  const initialDefaultQuotes = getDefaultQuotes(currentLang);
  for (let i = 0; i < TOTAL_MONTH_PAGES; i++) {
    state.months.push({
      month: i + 1,
      photo: PRESET_PHOTOS[i],
      quote: initialDefaultQuotes[i] || DEFAULT_QUOTES[i],
      objectPositionX: 50,
      objectPositionY: 50,
      photoZoom: 100,
      initialPositionX: 50,
      initialPositionY: 50,
      initialZoom: 100
    });
  }

  function releaseObjectUrl(url) {
    if (typeof url === 'string' && url.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(url);
      } catch (e) {}
    }
  }

  function stripYearForEditorial(text, year = 2027) {
    if (!text) return '';
    const y = String(year || 2027).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return String(text)
      .replace(new RegExp(`(^|[^0-9])${y}(?:\\s*年)?(?![0-9])`, 'g'), '$1 ')
      .replace(/\s*[·•|/]\s*[·•|/]\s*/g, ' · ')
      .replace(/^\s*[·•|/\-_]+\s*/, '')
      .replace(/\s*[·•|/\-_]+\s*$/, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function sanitizeImageUrl(url) {
    if (typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    // 嚴格限制僅允許安全點陣圖 Data URL、同源 Blob URL 與預設 Unsplash 圖片（拒絕 SVG 與任何注入字元）
    if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
      return trimmed;
    }
    if (/^blob:[A-Za-z0-9\-._~:/?#\[\]@!$&*+,;=%]+$/.test(trimmed)) {
      return trimmed;
    }
    if (/^https:\/\/images\.unsplash\.com\/[A-Za-z0-9\-._~:/?#\[\]@!$&*+,;=%]+$/.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  let toastHideTimer = null;

  function showToast(text) {
    DOM.toastText.textContent = text;
    DOM.toastMessage.classList.add('show');
    if (toastHideTimer) clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(() => {
      DOM.toastMessage.classList.remove('show');
      toastHideTimer = null;
    }, 3000);
  }

  function buildFontStack(fontFamily) {
    const base = fontFamily || "'Huninn', sans-serif";
    if (base.includes('Noto Sans Thai')) return base;
    const genericMatch = base.match(/,\s*(sans-serif|serif|cursive|monospace)\s*$/i);
    if (genericMatch) {
      return base.slice(0, genericMatch.index) + ", 'Noto Sans Thai', " + genericMatch[1];
    }
    return `${base}, 'Noto Sans Thai', sans-serif`;
  }

  async function preloadCalendarFonts(srcState = state) {
    if (!document.fonts || typeof document.fonts.load !== 'function') return;
    const fontStack = buildFontStack(srcState.fontFamily);
    const genericSet = new Set(['sans-serif', 'serif', 'cursive', 'monospace', '-apple-system', 'system-ui']);
    const families = fontStack
      .split(',')
      .map(f => f.trim().replace(/^['"]|['"]$/g, ''))
      .filter(f => f && !genericSet.has(f.toLowerCase()));

    // 收集月曆實際文字樣本（含封面、語錄、全年度台灣節假日、JKR 紀念日、自訂紀念日與英文月名），
    // 確保 Google Fonts 按 unicode-range 切分的所有 CJK（如粉圓／芫荽／霞鶩文楷）與泰文子集在 Canvas 繪製前全數載入
    const renderLang = srcState.lang || currentLang;
    const sampleParts = [
      '2027 JANUARY FEBRUARY MARCH APRIL MAY JUNE JULY AUGUST SEPTEMBER OCTOBER NOVEMBER DECEMBER',
      'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec ANNUAL CALENDAR NOTES',
      '一二三四五六日週月元旦春節紀念日',
      getWeekdays(true, renderLang).join(' ')
    ];
    const resolvedHolidayRegion = srcState.holidayRegion !== undefined
      ? normalizeHolidayRegion(srcState.holidayRegion, renderLang)
      : normalizeHolidayRegion(srcState.showTaiwanHolidays, renderLang);
    if (resolvedHolidayRegion !== 'none') {
      sampleParts.push(Object.values(getHolidaysMap(renderLang, resolvedHolidayRegion)).join(' '));
    }
    if (srcState.showJkrMemorials !== false) {
      sampleParts.push(Object.values(getJkrMemorialsMap(renderLang)).join(' '));
    }
    if (srcState.cover) {
      if (srcState.cover.title) sampleParts.push(srcState.cover.title);
      if (srcState.cover.subtitle) sampleParts.push(srcState.cover.subtitle);
      if (srcState.cover.footer) sampleParts.push(srcState.cover.footer);
    }
    if (Array.isArray(srcState.months)) {
      srcState.months.forEach(m => { if (m && m.quote) sampleParts.push(m.quote); });
    }
    if (Array.isArray(srcState.customMemorials)) {
      srcState.customMemorials.forEach(cm => { if (cm && cm.label) sampleParts.push(cm.label); });
    }
    const sampleText = sampleParts.join(' ');
    const hasThai = /[\u0E00-\u0E7F]/.test(sampleText);

    const loadPromises = [];
    families.forEach((fam) => {
      if (fam === 'Noto Sans Thai' && !hasThai) return;
      let weights = ['400', '500', '600', '700'];
      if (fam === 'Caveat') weights = ['600'];
      else if (fam === 'Playfair Display') weights = ['italic 400', '600'];
      else if (fam === 'Cormorant Garamond' || fam === 'Bodoni Moda') weights = ['400', '600', '700', 'italic 400'];
      else if (fam === 'Iansui' || fam === 'Huninn') weights = ['400'];
      else if (fam === 'LXGW WenKai TC') weights = ['300', '400', '700'];
      else if (fam === 'Zen Maru Gothic') weights = ['400', '700'];
      weights.forEach((w) => {
        loadPromises.push(document.fonts.load(`${w} 24px "${fam}"`, sampleText).catch(() => null));
      });
    });

    // 5 秒安全逾時（快取命中時 <10ms 即回傳），確保行動網路首次下載多組 CJK 子集也能完整套用至 PDF
    const timeoutPromise = new Promise(resolve => setTimeout(resolve, 5000));
    await Promise.race([
      Promise.allSettled(loadPromises).then(() => document.fonts.ready),
      timeoutPromise
    ]);
  }

  function hexToRgba(hex, alpha) {
    if (!hex || hex[0] !== '#') return `rgba(37, 99, 235, ${alpha})`;
    const r = parseInt(hex.slice(1, 3), 16) || 0;
    const g = parseInt(hex.slice(3, 5), 16) || 0;
    const b = parseInt(hex.slice(5, 7), 16) || 0;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function getContrastColor(hexColor) {
    if (!hexColor || hexColor[0] !== '#') return '#0f172a';
    const r = parseInt(hexColor.slice(1, 3), 16) || 0;
    const g = parseInt(hexColor.slice(3, 5), 16) || 0;
    const b = parseInt(hexColor.slice(5, 7), 16) || 0;
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? '#0f172a' : '#ffffff';
  }

  function getThemeColors(themeName = state.theme) {
    if (themeName === 'custom') {
      const primary = state.customPrimaryColor || document.getElementById('customPrimaryColor')?.value || '#2563eb';
      const bg = state.customBgColor || document.getElementById('customBgColor')?.value || '#ffffff';
      return {
        bg: bg,
        text: getContrastColor(bg),
        accent: primary,
        secondary: hexToRgba(primary, 0.08),
        border: hexToRgba(primary, 0.15),
        holiday: '#ef4444',
        paper: bg.toLowerCase() === '#ffffff' ? '#f2f1ed' : bg,
        tape: hexToRgba(primary, 0.34)
      };
    }
    const themes = {
      warm: { bg: '#fdfbf7', text: '#2d261e', accent: '#e76f51', secondary: '#fdf0ed', border: '#eedfc7', holiday: '#dc2626', paper: '#f4ebe0', tape: 'rgba(231, 159, 130, 0.58)' },
      minimal: { bg: '#ffffff', text: '#09090b', accent: '#18181b', secondary: '#f4f4f5', border: '#e4e4e7', holiday: '#e11d48', paper: '#f2f1ed', tape: 'rgba(212, 196, 172, 0.74)' },
      sage: { bg: '#f7faf8', text: '#1f3026', accent: '#2d6a4f', secondary: '#e8f1ec', border: '#d2e3d9', holiday: '#d94848', paper: '#e8f0eb', tape: 'rgba(141, 184, 160, 0.58)' },
      rose: { bg: '#fff9fa', text: '#37232a', accent: '#be185d', secondary: '#fdf2f4', border: '#fbcfe8', holiday: '#e11d48', paper: '#f9eaf0', tape: 'rgba(235, 168, 196, 0.62)' },
      navy: { bg: '#f4f8fa', text: '#0f2533', accent: '#0B486B', secondary: '#e1ecf0', border: '#cbdce3', holiday: '#ef4444', paper: '#e6eff4', tape: 'rgba(138, 183, 210, 0.58)' },
      purple: { bg: '#faf5ff', text: '#3b0764', accent: '#663399', secondary: '#f3e8ff', border: '#e9d5ff', holiday: '#ef4444', paper: '#efe6fa', tape: 'rgba(186, 152, 224, 0.60)' }
    };
    return themes[themeName] || themes.minimal;
  }

  /* =====================================================================
     Calendar Calculation Helpers
     ===================================================================== */
  function getMonthCalendarDays(
    year,
    monthZeroIndexed,
    weekStartSun = true,
    customMemorialsList = state.customMemorials,
    showJkrMemorials = state.showJkrMemorials,
    holidayRegion = state.holidayRegion,
    lang = currentLang
  ) {
    const firstDayDate = new Date(year, monthZeroIndexed, 1);
    const totalDays = new Date(year, monthZeroIndexed + 1, 0).getDate();
    const resolvedRegion = normalizeHolidayRegion(holidayRegion, lang);
    const holidaysMap = getHolidaysMap(lang, resolvedRegion);
    const nonHolidayKeys = getNonHolidayObservances(resolvedRegion);
    const jkrMap = getJkrMemorialsMap(lang);
    
    let startDayOfWeek = firstDayDate.getDay();
    if (!weekStartSun) {
      startDayOfWeek = (startDayOfWeek === 0) ? 6 : startDayOfWeek - 1;
    }

    const prevMonthDaysCount = new Date(year, monthZeroIndexed, 0).getDate();
    const cells = [];

    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const dayNum = prevMonthDaysCount - i;
      cells.push({
        day: dayNum,
        currentMonth: false,
        isSunday: false,
        isSaturday: false,
        holiday: null
      });
    }

    for (let d = 1; d <= totalDays; d++) {
      const dateObj = new Date(year, monthZeroIndexed, d);
      const dayOfWeek = dateObj.getDay();
      const isSun = (dayOfWeek === 0);
      const isSat = (dayOfWeek === 6);
      const holidayKey = `${monthZeroIndexed + 1}-${d}`;
      let holidayName = (resolvedRegion !== 'none') ? (holidaysMap[holidayKey] || null) : null;

      let isNationalHoliday = false;
      let isPersonalMemorial = false;

      if (holidayName) {
        if (nonHolidayKeys.includes(holidayKey)) {
          isPersonalMemorial = true;
        } else {
          isNationalHoliday = true;
        }
      }

      if (showJkrMemorials !== false) {
        const jkrName = jkrMap[holidayKey] || null;
        if (jkrName) {
          isPersonalMemorial = true;
          holidayName = holidayName ? `${holidayName}·${jkrName}` : jkrName;
        }
        if (d === 7) {
          isPersonalMemorial = true;
          holidayName = holidayName ? `${holidayName}·⭐` : '⭐';
        }
      }

      const customMatch = (customMemorialsList || []).find(m => m.month === (monthZeroIndexed + 1) && m.day === d);
      if (customMatch) {
        isPersonalMemorial = true;
        let userLabel = '';
        if (customMatch.label && customMatch.emoji) {
          userLabel = `${customMatch.label} ${customMatch.emoji}`;
        } else if (customMatch.label) {
          userLabel = customMatch.label;
        } else if (customMatch.emoji) {
          userLabel = customMatch.emoji;
        }
        if (userLabel) {
          holidayName = holidayName ? `${holidayName}·${userLabel}` : userLabel;
        }
      }

      cells.push({
        day: d,
        currentMonth: true,
        isSunday: isSun,
        isSaturday: isSat,
        holiday: holidayName,
        isNationalHoliday: isNationalHoliday,
        isPersonalMemorial: isPersonalMemorial
      });
    }

    const totalSlots = cells.length > 35 ? 42 : 35;
    const nextMonthSlots = totalSlots - cells.length;
    for (let d = 1; d <= nextMonthSlots; d++) {
      cells.push({
        day: d,
        currentMonth: false,
        isSunday: false,
        isSaturday: false,
        holiday: null
      });
    }

    return cells;
  }

  /* =====================================================================
     DOM Render Templates (Interactive Preview)
     ===================================================================== */
  function renderCoverSheet(options = {}) {
    const isPure = options.isPure || false;
    const heroIdx = state.cover.heroMonthIndex !== undefined ? state.cover.heroMonthIndex : DEFAULT_COVER_HERO_MONTH_INDEX;
    const heroMonth = state.months[heroIdx];
    const coverStyle = (state.cover && state.cover.style === 'editorial') ? 'editorial' : 'collage';
    const hasSelectedOnCover = !isPure && state.selectedStickerId !== null &&
      state.stickers.some(s => s.month === 0 && String(s.id) === String(state.selectedStickerId));

    if (coverStyle === 'editorial') {
      const yearStr = String(state.year || 2027);
      const editorialTitle = stripYearForEditorial(state.cover.title, yearStr);
      const editorialSubtitle = stripYearForEditorial(state.cover.subtitle, yearStr);

      return `
        <div class="cal-sheet cover-sheet cover-style-editorial ${(!isPure && state.hasBleed) ? 'has-bleed' : ''} ${hasSelectedOnCover ? 'has-selected-sticker' : ''}" id="${isPure ? 'pure-sheet-cover' : 'sheet-cover'}" data-cover-style="editorial" data-binding="${state.size}" data-page-index="0">
          <div class="cover-editorial-photo" style="position: absolute; top: 0; right: 0; bottom: 0; left: 0; width: 100%; height: 100%; background-image: url('${sanitizeImageUrl(heroMonth.photo)}'); background-size: cover; background-position: ${heroMonth.objectPositionX}% ${heroMonth.objectPositionY}%; transform: scale(${(heroMonth.photoZoom || 100) / 100}); transform-origin: ${heroMonth.objectPositionX}% ${heroMonth.objectPositionY}%;"></div>
          <div class="cover-editorial-scrim"></div>
          <div class="cover-editorial-bottom">
            <div class="cover-editorial-year">${escapeHtml(yearStr)}</div>
            <h1 class="cover-editorial-title"${editorialTitle ? '' : ' style="display: none;"'}>${escapeHtml(editorialTitle)}</h1>
            <p class="cover-editorial-subtitle"${editorialSubtitle ? '' : ' style="display: none;"'}>${escapeHtml(editorialSubtitle)}</p>
          </div>
          ${!isPure ? '<div class="sticker-snap-guide-v"></div><div class="sticker-snap-guide-h"></div>' : ''}
          ${getStickersHtml(0, isPure)}
        </div>
      `;
    }

    const enShortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    let filmstripItemsHtml = '';
    for (let i = 0; i < TOTAL_MONTH_PAGES; i++) {
      const m = state.months[i];
      const isHero = (i === heroIdx);
      filmstripItemsHtml += `
        <div class="collage-item ${isHero ? 'is-hero-active' : ''}" data-month-index="${i}" title="${escapeHtml(isHero ? t('stage_collage_hero_title') : t('stage_collage_item_title'))}">
          <div class="collage-img" style="background-image: url('${sanitizeImageUrl(m.photo)}'); background-size: cover; background-position: ${m.objectPositionX}% ${m.objectPositionY}%; width: 100%; height: 100%; transform: scale(${(m.photoZoom || 100) / 100}); transform-origin: ${m.objectPositionX}% ${m.objectPositionY}%;"></div>
          <span class="collage-month-badge" style="font-size: 8px; padding: 1px 4px; bottom: 2px; left: 2px;">${enShortMonths[i]}</span>
          <div class="collage-edit-hover-badge" data-action="edit-month" data-month-index="${i}" title="${escapeHtml(t('stage_edit_badge_title'))}">
            <svg width="9" height="9" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
            <span>${escapeHtml(t('stage_edit_badge'))}</span>
          </div>
        </div>
      `;
    }

    return `
      <div class="cal-sheet cover-sheet ${(!isPure && state.hasBleed) ? 'has-bleed' : ''} ${hasSelectedOnCover ? 'has-selected-sticker' : ''}" id="${isPure ? 'pure-sheet-cover' : 'sheet-cover'}" data-cover-style="collage" data-binding="${state.size}" data-page-index="0">
        <div class="cover-hero-card">
          <div class="cover-hero-img" style="background-image: url('${sanitizeImageUrl(heroMonth.photo)}'); background-position: ${heroMonth.objectPositionX}% ${heroMonth.objectPositionY}%; transform: scale(${(heroMonth.photoZoom || 100) / 100}); transform-origin: ${heroMonth.objectPositionX}% ${heroMonth.objectPositionY}%;"></div>
          <div class="cover-hero-overlay"></div>
          <div class="cover-hero-content">
            <div class="cover-year-badge">ANNUAL CALENDAR · 2027</div>
            <h1 class="cover-main-title">${escapeHtml(state.cover.title)}</h1>
            <p class="cover-subtitle">${escapeHtml(state.cover.subtitle)}</p>
          </div>
        </div>

        <div class="cover-filmstrip-grid">
          ${filmstripItemsHtml}
        </div>

        <div class="cover-footer">
          <span>${escapeHtml(state.cover.footer)}</span>
        </div>
        ${!isPure ? '<div class="sticker-snap-guide-v"></div><div class="sticker-snap-guide-h"></div>' : ''}
        ${getStickersHtml(0, isPure)}
      </div>
    `;
  }

  function renderMonthSheet(monthNum, options = {}) {
    const isPure = options.isPure || false;
    const idx = monthNum - 1;
    const data = state.months[idx];
    const enName = MONTH_NAMES_EN[idx];
    const isWeekStartSun = (state.weekStart === 'sun');
    const weekdays = getWeekdays(isWeekStartSun, currentLang);
    const days = getMonthCalendarDays(state.year, idx, isWeekStartSun, state.customMemorials, state.showJkrMemorials, state.holidayRegion, currentLang);
    const rowCount = days.length / 7;

    let weekdaysHtml = weekdays.map((wd, i) => {
      const isSun = isWeekStartSun ? (i === 0) : (i === 6);
      const isSat = isWeekStartSun ? (i === 6) : (i === 5);
      const dayClass = isSun ? 'is-sunday' : (isSat ? 'is-saturday' : '');
      return `<div class="cal-weekday ${dayClass}">${wd}</div>`;
    }).join('');

    let daysHtml = days.map(cell => {
      if (!cell.currentMonth) {
        return `
          <div class="cal-day-cell other-month">
            <span class="cal-day-num">${cell.day}</span>
            <span class="cal-day-tag-slot"></span>
          </div>
        `;
      }
      const holidayClass = cell.isNationalHoliday ? 'is-holiday' : '';
      const sundayClass = cell.isSunday ? 'is-sunday' : '';
      const saturdayClass = cell.isSaturday ? 'is-saturday' : '';
      const memorialClass = (cell.isPersonalMemorial && !cell.isNationalHoliday) ? 'is-memorial' : '';
      
      let tagClass = 'holiday-tag';
      if (cell.isPersonalMemorial && !cell.isNationalHoliday) {
        tagClass = 'memorial-tag';
      }
      
      const holidayHtml = cell.holiday ? `<span class="${tagClass}" title="${escapeHtml(cell.holiday)}">${escapeHtml(cell.holiday)}</span>` : '';

      return `
        <div class="cal-day-cell ${sundayClass} ${saturdayClass} ${holidayClass} ${memorialClass}" data-action="click-day" data-month="${monthNum}" data-day="${cell.day}" title="${escapeHtml(t('stage_day_title'))}">
          <span class="cal-day-num">${cell.day}</span>
          <span class="cal-day-tag-slot">${holidayHtml}</span>
        </div>
      `;
    }).join('');

    const hasSelectedOnMonth = !isPure && state.selectedStickerId !== null &&
      state.stickers.some(s => s.month === monthNum && String(s.id) === String(state.selectedStickerId));

    const photoSectionHtml = `
        <div class="sheet-photo-section">
          <div class="sheet-photo-bg" style="background-image: url('${sanitizeImageUrl(data.photo)}'); background-position: ${data.objectPositionX}% ${data.objectPositionY}%; transform: scale(${(data.photoZoom || 100) / 100}); transform-origin: ${data.objectPositionX}% ${data.objectPositionY}%;"></div>
          ${!isPure ? `
          <div class="photo-crosshair-guide">
            <div class="crosshair-line-h"></div>
            <div class="crosshair-line-v"></div>
            <div class="crosshair-center-dot"></div>
          </div>
          <div class="photo-action-overlay">
            <div class="photo-action-badge">
              <svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
              <span>${escapeHtml(t('stage_drop_photo'))}</span>
            </div>
          </div>
          <label for="singlePhotoInput" class="photo-change-corner-btn" data-month="${monthNum}" title="${escapeHtml(t('btn_change_photo'))}" aria-label="${escapeHtml(t('btn_change_photo'))}">
            <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
            <span>${escapeHtml(t('btn_change_photo_short'))}</span>
          </label>
          ` : ''}
        </div>
    `;

    const photoContainerHtml = state.layout === 'polaroid' ? `
        <div class="polaroid-frame-card">
          <div class="polaroid-washi-tape" aria-hidden="true"></div>
          ${photoSectionHtml}
          <div class="polaroid-chin" aria-hidden="true">
            <span class="polaroid-chin-num">${String(monthNum).padStart(2, '0')}</span>
            <span class="polaroid-chin-sep">·</span>
            <span class="polaroid-chin-month">${enName}</span>
            <span class="polaroid-chin-sep">·</span>
            <span class="polaroid-chin-year">2027</span>
          </div>
        </div>
    ` : photoSectionHtml;

    return `
      <div class="cal-sheet month-sheet ${(!isPure && state.hasBleed) ? 'has-bleed' : ''} ${hasSelectedOnMonth ? 'has-selected-sticker' : ''}" id="${isPure ? 'pure-sheet-month-' + monthNum : 'sheet-month-' + monthNum}" data-layout="${state.layout}" data-binding="${state.size}" data-page-index="${monthNum}">
        ${photoContainerHtml}

        <div class="sheet-cal-section">
          <div class="month-header-row">
            <div class="month-header-left">
              <span class="month-number">${String(monthNum).padStart(2, '0')}</span>
              <span class="month-name-en">${enName}</span>
            </div>
            <div class="month-year">2027</div>
          </div>

          ${data.quote && data.quote.trim() !== '' ? `
          <div class="month-quote-box">
            <div class="month-quote-text">${escapeHtml(data.quote)}</div>
          </div>
          ` : ''}

          <div class="calendar-grid-wrapper">
            <div class="calendar-weekdays-row">
              ${weekdaysHtml}
            </div>
            <div class="calendar-days-matrix" style="--cal-rows: ${rowCount};">
              ${daysHtml}
            </div>
          </div>
          ${state.layout === 'split' ? `
          <div class="split-notes-area" aria-hidden="true">
            <div class="split-notes-title">NOTES</div>
            <div class="split-notes-lines">
              <div class="split-notes-line"></div>
              <div class="split-notes-line"></div>
              <div class="split-notes-line"></div>
              <div class="split-notes-line"></div>
            </div>
          </div>
          ` : ''}
        </div>
        ${!isPure ? '<div class="sticker-snap-guide-v"></div><div class="sticker-snap-guide-h"></div>' : ''}
        ${getStickersHtml(monthNum, isPure)}
      </div>
    `;
  }

  function getStickerHandlesHtml() {
    const delLabel = escapeHtml(t('sticker_handle_delete'));
    const resizeLabel = escapeHtml(t('sticker_handle_resize'));
    const rotateLabel = escapeHtml(t('sticker_handle_rotate'));
    return `
      <div class="sticker-delete-handle" role="button" aria-label="${delLabel}" title="${delLabel}">×</div>
      <div class="sticker-resize-handle" role="button" aria-label="${resizeLabel}" title="${resizeLabel}">⤡</div>
      <div class="sticker-rotate-handle" role="button" aria-label="${rotateLabel}" title="${rotateLabel}">
        ⟳
        <div class="sticker-rotate-stem"></div>
      </div>
    `;
  }

  function getStickersHtml(pageIndex, isPure = false) {
    const pageStickers = state.stickers.filter(s => s.month === pageIndex);
    return pageStickers.map(s => {
      const isSelected = !isPure && String(state.selectedStickerId) === String(s.id);
      const activeClass = isSelected ? 'selected-sticker' : '';
      return `
        <div class="sticker-container ${activeClass}" 
             data-sticker-id="${s.id}"
             tabindex="0"
             style="left: ${s.x}%; top: ${s.y}%; width: ${s.width}px; position: absolute; z-index: 100; cursor: ${isPure ? 'default' : 'move'}; outline: none; transform: translate(-50%, -50%) rotate(${s.rotation || 0}deg);">
          <img src="${sanitizeImageUrl(s.src)}" draggable="false">
          ${!isPure ? '<div class="sticker-border-guide"></div>' : ''}
          ${isSelected ? getStickerHandlesHtml() : ''}
        </div>
      `;
    }).join('');
  }

  let lastAutoFitZoom = 1.0;

  function updateMobilePinchBadge(forceVisible = false) {
    const badge = document.getElementById('mobilePinchZoomBadge');
    if (!badge) return;
    if (state.viewMode !== 'single') {
      badge.classList.remove('visible');
      return;
    }
    const zoom = state.zoomFactor || 1.0;
    const pct = Math.round(zoom * 100);
    const isDeviated = Math.abs(zoom - lastAutoFitZoom) > 0.04;
    const isMobile = window.innerWidth <= 768;
    badge.textContent = isDeviated ? `${pct}% ↺` : `${pct}%`;
    badge.classList.toggle('visible', isMobile && (forceVisible || isDeviated));
  }

  function applyStageZoom(zoom, options = {}) {
    if (state.viewMode !== 'single') return;
    const clamped = Math.max(0.28, Math.min(2.0, zoom));
    state.zoomFactor = clamped;

    DOM.stage.style.setProperty('--stage-zoom', String(clamped));
    DOM.stage.style.transform = `scale(${clamped})`;
    DOM.stage.style.transformOrigin = 'top center';

    const sheet = DOM.stage.querySelector('.cal-sheet');
    if (sheet) {
      const sheetW = sheet.offsetWidth;
      const sheetH = sheet.offsetHeight;
      DOM.stage.style.marginBottom = `${(clamped - 1) * sheetH}px`;

      const vp = DOM.previewViewport;
      if (vp && sheetW > 0) {
        const cs = window.getComputedStyle(vp);
        const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        const innerW = Math.max(0, vp.clientWidth - padX);
        const scaledW = clamped * sheetW;
        const halfDeltaX = ((clamped - 1) * sheetW) / 2;
        const extraCenterPad = Math.max(0, (innerW - scaledW) / 2);
        const sideMargin = extraCenterPad + halfDeltaX;
        DOM.stage.style.marginLeft = `${sideMargin}px`;
        DOM.stage.style.marginRight = `${sideMargin}px`;
      }
    }

    if (DOM.zoomPercentBadge) {
      DOM.zoomPercentBadge.textContent = Math.round(clamped * 100) + '%';
    }
    updateMobilePinchBadge(!!options.forceBadge);
  }

  function resetPreviewZoomToFit() {
    if (state.viewMode !== 'single') return;
    autoFitZoom();
    applyStageZoom(state.zoomFactor);
    if (DOM.previewViewport) {
      DOM.previewViewport.scrollLeft = 0;
      DOM.previewViewport.scrollTop = 0;
    }
  }

  function renderApp() {
    DOM.stage.dataset.viewMode = state.viewMode;
    if (state.viewMode === 'single') {
      if (state.currentPageIndex === 0) {
        DOM.stage.innerHTML = renderCoverSheet({ isPure: false });
      } else {
        DOM.stage.innerHTML = renderMonthSheet(state.currentPageIndex, { isPure: false });
      }
    } else {
      let fullHtml = renderCoverSheet({ isPure: false });
      for (let m = 1; m <= TOTAL_MONTH_PAGES; m++) {
        fullHtml += renderMonthSheet(m, { isPure: false });
      }
      DOM.stage.innerHTML = fullHtml;
    }

    if (state.viewMode === 'single') {
      document.getElementById('zoomControllerGroup').style.display = 'inline-flex';
      applyStageZoom(state.zoomFactor || 1.0);
    } else {
      document.getElementById('zoomControllerGroup').style.display = 'none';
      DOM.stage.style.setProperty('--stage-zoom', '1');
      DOM.stage.style.transform = 'none';
      DOM.stage.style.marginBottom = '0px';
      DOM.stage.style.marginLeft = 'auto';
      DOM.stage.style.marginRight = 'auto';
      updateMobilePinchBadge(false);
    }

    updateControlsState();
  }

  function updateControlsState() {
    if (state.viewMode === 'all') {
      DOM.pageIndicator.textContent = t('page_indicator_all');
      DOM.prevPageBtn.disabled = true;
      DOM.nextPageBtn.disabled = true;
    } else {
      DOM.prevPageBtn.disabled = (state.currentPageIndex === 0);
      DOM.nextPageBtn.disabled = (state.currentPageIndex === TOTAL_MONTH_PAGES);
      if (state.currentPageIndex === 0) {
        DOM.pageIndicator.textContent = t('page_indicator_cover');
      } else {
        DOM.pageIndicator.textContent = t('page_indicator_month', {
          month: state.currentPageIndex,
          monthName: getMonthShortName(state.currentPageIndex)
        });
      }
    }

    document.querySelectorAll('.month-pill').forEach(pill => {
      const target = pill.getAttribute('data-month-target');
      const isActive = (target === 'cover' && state.currentPageIndex === 0) ||
                       (parseInt(target) === state.currentPageIndex);
      pill.classList.toggle('active', isActive);
    });

    // #2: 手機單行橫向月份列自動平滑置中至目前選取月份（不影響頁面的垂直捲動）
    const pillsContainer = document.getElementById('monthPillsSelect');
    if (pillsContainer && window.innerWidth <= 768) {
      const activePill = pillsContainer.querySelector('.month-pill.active');
      if (activePill && typeof activePill.offsetLeft === 'number') {
        const targetLeft = activePill.offsetLeft - (pillsContainer.clientWidth - activePill.offsetWidth) / 2;
        if (typeof pillsContainer.scrollTo === 'function') {
          pillsContainer.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        } else {
          pillsContainer.scrollLeft = Math.max(0, targetLeft);
        }
      }
    }

    if (state.currentPageIndex === 0) {
      DOM.coverEditFields.style.display = 'block';
      DOM.monthEditFields.style.display = 'none';
      DOM.coverHeroMonthSelect.value = state.cover.heroMonthIndex;
    } else {
      DOM.coverEditFields.style.display = 'none';
      DOM.monthEditFields.style.display = 'block';
      const currMonthData = state.months[state.currentPageIndex - 1];
      DOM.monthlyQuoteInput.value = currMonthData.quote;
      
      DOM.vOffsetSlider.value = currMonthData.objectPositionY;
      DOM.vOffsetValue.textContent = currMonthData.objectPositionY + '%';
      DOM.hOffsetSlider.value = currMonthData.objectPositionX;
      DOM.hOffsetValue.textContent = currMonthData.objectPositionX + '%';
      DOM.photoZoomSlider.value = currMonthData.photoZoom || 100;
      DOM.photoZoomValue.textContent = (currMonthData.photoZoom || 100) + '%';
    }

    DOM.currentSizeBadge.textContent = getSizeName(state.size);
    DOM.previewViewport.className = `preview-viewport size-${state.size}`;

    document.querySelectorAll('.segmented-card').forEach(card => {
      card.classList.toggle('active', card.getAttribute('data-size') === state.size);
    });

    document.querySelectorAll('.theme-chip').forEach(chip => {
      chip.classList.toggle('active', chip.getAttribute('data-theme') === state.theme);
    });

    syncFontDropdownUi();

    document.querySelectorAll('#layoutSelector .font-card').forEach(card => {
      card.classList.toggle('active', card.getAttribute('data-layout') === state.layout);
    });

    const activeCoverStyle = (state.cover && state.cover.style === 'editorial') ? 'editorial' : 'collage';
    document.querySelectorAll('#coverStyleSelector .cover-style-card').forEach(card => {
      card.classList.toggle('active', card.getAttribute('data-cover-style') === activeCoverStyle);
    });
    const coverFooterGroup = document.getElementById('coverFooterGroup');
    if (coverFooterGroup) {
      coverFooterGroup.style.display = activeCoverStyle === 'editorial' ? 'none' : '';
    }

    const weekStartSunBtn = document.getElementById('weekStartSunBtn');
    const weekStartMonBtn = document.getElementById('weekStartMonBtn');
    if (weekStartSunBtn) {
      const isSun = (state.weekStart === 'sun');
      weekStartSunBtn.classList.toggle('active', isSun);
      weekStartSunBtn.setAttribute('aria-pressed', String(isSun));
    }
    if (weekStartMonBtn) {
      const isMon = (state.weekStart === 'mon');
      weekStartMonBtn.classList.toggle('active', isMon);
      weekStartMonBtn.setAttribute('aria-pressed', String(isMon));
    }

    document.body.setAttribute('data-theme', state.theme);
    document.documentElement.style.setProperty('--cal-font', buildFontStack(state.fontFamily));

    const customColorPanel = document.getElementById('customColorPanel');
    if (state.theme === 'custom') {
      customColorPanel.style.display = 'block';
      const primaryColor = state.customPrimaryColor || '#2563eb';
      const bgColor = state.customBgColor || '#ffffff';

      const primaryInput = document.getElementById('customPrimaryColor');
      const bgInput = document.getElementById('customBgColor');
      if (primaryInput && primaryInput.value.toLowerCase() !== primaryColor.toLowerCase()) primaryInput.value = primaryColor;
      if (bgInput && bgInput.value.toLowerCase() !== bgColor.toLowerCase()) bgInput.value = bgColor;

      document.getElementById('customPrimaryText').textContent = primaryColor.toUpperCase();
      document.getElementById('customBgText').textContent = bgColor.toUpperCase();

      document.getElementById('customThemePreview1').style.backgroundColor = bgColor;
      document.getElementById('customThemePreview2').style.backgroundColor = primaryColor;

      document.documentElement.style.setProperty('--theme-bg', bgColor);
      document.documentElement.style.setProperty('--theme-accent', primaryColor);
      document.documentElement.style.setProperty('--theme-text', getContrastColor(bgColor));
      document.documentElement.style.setProperty('--theme-secondary', hexToRgba(primaryColor, 0.08));
      document.documentElement.style.setProperty('--theme-border', hexToRgba(primaryColor, 0.15));
      document.documentElement.style.setProperty('--theme-holiday', '#ef4444');
      document.documentElement.style.setProperty('--theme-holiday-bg', 'rgba(239, 68, 68, 0.07)');
      document.documentElement.style.setProperty('--theme-glass', hexToRgba(bgColor, 0.84));
      document.documentElement.style.setProperty('--theme-paper', bgColor.toLowerCase() === '#ffffff' ? '#f2f1ed' : bgColor);
      document.documentElement.style.setProperty('--theme-tape', hexToRgba(primaryColor, 0.34));
    } else {
      customColorPanel.style.display = 'none';
      ['--theme-bg', '--theme-accent', '--theme-text', '--theme-secondary', '--theme-border', '--theme-holiday', '--theme-holiday-bg', '--theme-glass', '--theme-paper', '--theme-tape'].forEach(prop => {
        document.documentElement.style.removeProperty(prop);
      });
    }

    syncStickerUi();
  }

  function syncFormInputsFromState() {
    if (DOM.coverTitleInput) DOM.coverTitleInput.value = state.cover.title ?? '';
    if (DOM.coverSubtitleInput) DOM.coverSubtitleInput.value = state.cover.subtitle ?? '';
    if (DOM.coverFooterInput) DOM.coverFooterInput.value = state.cover.footer ?? '';
    if (DOM.coverHeroMonthSelect) {
      const heroIdx = state.cover.heroMonthIndex !== undefined
        ? state.cover.heroMonthIndex
        : DEFAULT_COVER_HERO_MONTH_INDEX;
      DOM.coverHeroMonthSelect.value = String(heroIdx);
    }

    const bleedCheckbox = document.getElementById('bleedCheckbox');
    if (bleedCheckbox) bleedCheckbox.checked = !!state.hasBleed;

    const jkrCheckbox = document.getElementById('jkrMemorialsCheckbox');
    if (jkrCheckbox) jkrCheckbox.checked = state.showJkrMemorials !== false;

    const holidayRegionSelect = document.getElementById('holidayRegionSelect');
    if (holidayRegionSelect) {
      holidayRegionSelect.value = normalizeHolidayRegion(state.holidayRegion);
    }

    const primaryColor = state.customPrimaryColor || '#2563eb';
    const bgColor = state.customBgColor || '#ffffff';
    const primaryInput = document.getElementById('customPrimaryColor');
    const bgInput = document.getElementById('customBgColor');
    if (primaryInput) primaryInput.value = primaryColor;
    if (bgInput) bgInput.value = bgColor;

    const primaryText = document.getElementById('customPrimaryText');
    const bgText = document.getElementById('customBgText');
    if (primaryText) primaryText.textContent = primaryColor.toUpperCase();
    if (bgText) bgText.textContent = bgColor.toUpperCase();

    const preview1 = document.getElementById('customThemePreview1');
    const preview2 = document.getElementById('customThemePreview2');
    if (preview1) preview1.style.backgroundColor = bgColor;
    if (preview2) preview2.style.backgroundColor = primaryColor;
  }

  function findStickerById(id) {
    if (id === null || id === undefined) return null;
    return state.stickers.find(st => String(st.id) === String(id)) || null;
  }

  function syncStickerUi(isAngleSnapped = false) {
    const stickerCountBadge = document.getElementById('stickerCountBadge');
    if (stickerCountBadge) {
      const count = Array.isArray(state.stickers) ? state.stickers.length : 0;
      stickerCountBadge.textContent = String(count);
      stickerCountBadge.classList.toggle('has-items', count > 0);
    }

    const s = findStickerById(state.selectedStickerId);
    const isVisibleOnPage = s && (state.viewMode === 'all' || s.month === state.currentPageIndex);

    if (isVisibleOnPage) {
      DOM.activeStickerControls.style.display = 'block';
      const stickersAccordion = document.getElementById('stickersAccordion');
      if (stickersAccordion && !stickersAccordion.open) {
        stickersAccordion.open = true;
      }
      DOM.stickerXSlider.value = Math.round(s.x);
      DOM.stickerXValue.textContent = Math.round(s.x) + '%';
      DOM.stickerYSlider.value = Math.round(s.y);
      DOM.stickerYValue.textContent = Math.round(s.y) + '%';
      DOM.stickerRotateSlider.value = Math.round(s.rotation || 0);
      DOM.stickerRotateValue.textContent = Math.round(s.rotation || 0) + '°';
      DOM.stickerSizeSlider.value = Math.round(s.width);
      DOM.stickerSizeValue.textContent = Math.round(s.width) + 'px';

      if (DOM.stickerQuickBar) {
        DOM.stickerQuickBar.classList.add('visible');
      }
      if (DOM.stickerQuickReadout) {
        DOM.stickerQuickReadout.textContent = `${Math.round(s.width)}px · ${Math.round(s.rotation || 0)}°`;
        DOM.stickerQuickReadout.classList.toggle('is-snapped', !!isAngleSnapped);
      }
    } else {
      if (s && state.viewMode === 'single' && s.month !== state.currentPageIndex) {
        state.selectedStickerId = null;
      }
      DOM.activeStickerControls.style.display = 'none';
      if (DOM.stickerQuickBar) {
        DOM.stickerQuickBar.classList.remove('visible');
      }
    }
  }

  /* =====================================================================
     SOLUTION B: Hybrid Vector Architecture Export Engine (方案 B)
     ===================================================================== */
  const MM_TO_PX = 300 / 25.4; // 11.811 pixels per mm at 300 DPI

  const PRINT_SPECS = {
    landscape: {
      widthMm: 190,
      heightMm: 130,
      orientation: 'landscape',
      previewWidthPx: 570,
      name: '190×130mm 橫式桌曆'
    },
    portrait: {
      widthMm: 110,
      heightMm: 150,
      orientation: 'portrait',
      previewWidthPx: 420,
      name: '110×150mm 直式桌曆'
    },
    postcard: {
      widthMm: 100,
      heightMm: 148,
      orientation: 'portrait',
      previewWidthPx: 400,
      name: '100×148mm 明信片'
    }
  };

  function mm2px(mm) {
    return Math.round(mm * MM_TO_PX);
  }

  function getPhotoUploadMaxDim() {
    // #P5: 保留足夠 300 DPI（含放大裁切餘裕）的原始像素上限
    return isMobileDevice() ? 2800 : 3600;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      // #P6: 僅對外部 URL 強制使用 anonymous CORS，絕不退回無 CORS 載入以免污染 Canvas 導致 PDF 匯出失敗
      const isLocalScheme = /^(data:|blob:)/i.test(src);
      if (!isLocalScheme) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function getMonthPhotoSlotMm(spec, size, layout) {
    const isLandscape = spec.orientation === 'landscape';
    const isPostcard = size === 'postcard';
    if (layout === 'split') {
      return { wMm: spec.widthMm * (isLandscape ? 0.50 : 0.44), hMm: spec.heightMm };
    }
    if (layout === 'full') {
      return { wMm: spec.widthMm, hMm: spec.heightMm };
    }
    if (layout === 'polaroid') {
      if (isLandscape) {
        const frameW = (spec.widthMm - 18 - 8) * 0.47;
        const frameH = spec.heightMm - 17.5 - 9.5;
        return { wMm: frameW - 6.4, hMm: frameH - 3.2 - 10.5 };
      }
      const frameW = spec.widthMm - 18;
      const frameH = isPostcard ? 74 : 70;
      return { wMm: frameW - 6.0, hMm: frameH - 3.0 - 10.5 };
    }
    return { wMm: spec.widthMm, hMm: spec.heightMm * (isLandscape ? 0.45 : 0.50) };
  }

  function computeEffectivePrintDpi(imgW, imgH, slotWMm, slotHMm, zoom = 100) {
    if (!imgW || !imgH || !slotWMm || !slotHMm) return 0;
    const dstRatio = slotWMm / slotHMm;
    const imgRatio = imgW / imgH;
    const z = Math.max(1.0, (zoom || 100) / 100);
    let cropW, cropH;
    if (imgRatio > dstRatio) {
      cropH = imgH / z;
      cropW = (imgH * dstRatio) / z;
    } else {
      cropW = imgW / z;
      cropH = (imgW / dstRatio) / z;
    }
    cropW = Math.min(imgW, cropW);
    cropH = Math.min(imgH, cropH);
    const dpiW = cropW / (slotWMm / 25.4);
    const dpiH = cropH / (slotHMm / 25.4);
    return Math.round(Math.min(dpiW, dpiH));
  }

  async function auditCalendarPrintDpi(srcState = state) {
    const spec = PRINT_SPECS[srcState.size] || PRINT_SPECS.portrait;
    const layout = srcState.layout || 'classic';
    const slot = getMonthPhotoSlotMm(spec, srcState.size, layout);
    const results = await Promise.all(
      (srcState.months || []).map(async (m, idx) => {
        const img = await loadImage(m && m.photo);
        if (!img) return { month: idx + 1, dpi: 0, unloaded: true };
        const imgW = img.naturalWidth || img.width;
        const imgH = img.naturalHeight || img.height;
        const dpi = computeEffectivePrintDpi(imgW, imgH, slot.wMm, slot.hMm, m.photoZoom || 100);
        return { month: idx + 1, dpi, unloaded: false };
      })
    );
    const lowDpi = results.filter(r => !r.unloaded && r.dpi > 0 && r.dpi < 200);
    const unloaded = results.filter(r => r.unloaded);
    return { results, lowDpi, unloaded };
  }

  function drawRoundRect(ctx, x, y, w, h, radius) {
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, radius);
    } else {
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }
  }

  async function drawPhotoCover(ctx, photoSrc, destX, destY, destW, destH, posX = 50, posY = 50, zoom = 100, borderRadius = 0) {
    const img = await loadImage(photoSrc);
    if (!img) {
      ctx.fillStyle = '#e2e8f0';
      if (borderRadius > 0) {
        ctx.beginPath();
        drawRoundRect(ctx, destX, destY, destW, destH, borderRadius);
        ctx.fill();
      } else {
        ctx.fillRect(destX, destY, destW, destH);
      }
      return;
    }

    ctx.save();
    if (borderRadius > 0) {
      ctx.beginPath();
      drawRoundRect(ctx, destX, destY, destW, destH, borderRadius);
      ctx.clip();
    } else {
      ctx.beginPath();
      ctx.rect(destX, destY, destW, destH);
      ctx.clip();
    }

    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    const dstRatio = destW / destH;
    const imgRatio = imgW / imgH;
    const z = Math.max(1.0, (zoom || 100) / 100);

    let cropW, cropH;
    if (imgRatio > dstRatio) {
      cropH = imgH / z;
      cropW = (imgH * dstRatio) / z;
    } else {
      cropW = imgW / z;
      cropH = (imgW / dstRatio) / z;
    }

    cropW = Math.min(imgW, cropW);
    cropH = Math.min(imgH, cropH);

    const srcX = Math.max(0, Math.min(imgW - cropW, (imgW - cropW) * (posX / 100)));
    const srcY = Math.max(0, Math.min(imgH - cropH, (imgH - cropH) * (posY / 100)));

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, srcX, srcY, cropW, cropH, destX, destY, destW, destH);
    ctx.restore();
  }

  function measureWrappedLines(ctx, text, maxWidth, maxLines = 2) {
    if (!text) return [];
    const paragraphs = String(text).split(/\r?\n/);
    let lines = [];

    for (const para of paragraphs) {
      const chars = para.split('');
      let currentLine = '';
      for (let i = 0; i < chars.length; i++) {
        const testLine = currentLine + chars[i];
        if (ctx.measureText(testLine).width > maxWidth) {
          if (currentLine !== '') {
            lines.push(currentLine);
            currentLine = chars[i];
          } else {
            lines.push(testLine);
            currentLine = '';
          }
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine !== '') {
        lines.push(currentLine);
      }
    }

    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      let lastLine = lines[maxLines - 1];
      while (ctx.measureText(lastLine + '...').width > maxWidth && lastLine.length > 0) {
        lastLine = lastLine.slice(0, -1);
      }
      lines[maxLines - 1] = lastLine + '...';
    }
    return lines;
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2, align = 'left', precomputedLines = null) {
    const lines = precomputedLines || measureWrappedLines(ctx, text, maxWidth, maxLines);
    if (lines.length === 0) return 0;

    ctx.save();
    ctx.textAlign = align;
    lines.forEach((l, idx) => {
      ctx.fillText(l, x, y + idx * lineHeight);
    });
    ctx.restore();
    return lines.length * lineHeight;
  }

  const VectorCalendarRenderer = {
    async renderCoverPage(spec, theme, srcState = state, options = {}) {
      const canvas = document.createElement('canvas');
      const widthPx = mm2px(spec.widthMm);
      const heightPx = mm2px(spec.heightMm);
      canvas.width = widthPx;
      canvas.height = heightPx;
      const ctx = canvas.getContext('2d');
      const fontStack = buildFontStack(srcState.fontFamily);
      const hideEditableCoverText = !!options.hideEditableCoverText;
      const coverStyle = (srcState.cover && srcState.cover.style === 'editorial') ? 'editorial' : 'collage';
      const isLandscapeCover = spec.orientation === 'landscape';
      const isPostcardCover = srcState.size === 'postcard';
      const heroIdx = srcState.cover.heroMonthIndex !== undefined ? srcState.cover.heroMonthIndex : DEFAULT_COVER_HERO_MONTH_INDEX;
      const heroMonth = srcState.months[heroIdx];

      // ================================================================
      // Cover Style: Editorial Magazine (Full-Bleed, Single 2027, No Masthead/Footer/Index)
      // ================================================================
      if (coverStyle === 'editorial') {
        const yearStr = String(srcState.year || 2027);
        const yearWeight = /^\s*['"]?(Playfair Display|Caveat)['"]?/i.test(fontStack) ? 600 : 700;
        ctx.fillStyle = '#18181b';
        ctx.fillRect(0, 0, widthPx, heightPx);

        // 1. Full-bleed Hero Photo
        await drawPhotoCover(ctx, heroMonth.photo, 0, 0, widthPx, heightPx, heroMonth.objectPositionX, heroMonth.objectPositionY, heroMonth.photoZoom, 0);

        // 2. Editorial Scrim Gradient (clean top, subtle bottom legibility gradient)
        if (isLandscapeCover) {
          const gradH = ctx.createLinearGradient(0, 0, widthPx, heightPx * 0.25);
          gradH.addColorStop(0, 'rgba(12, 10, 20, 0.56)');
          gradH.addColorStop(0.46, 'rgba(12, 10, 20, 0.16)');
          gradH.addColorStop(0.76, 'rgba(12, 10, 20, 0)');
          ctx.fillStyle = gradH;
          ctx.fillRect(0, 0, widthPx, heightPx);

          const gradV = ctx.createLinearGradient(0, heightPx * 0.42, 0, heightPx);
          gradV.addColorStop(0, 'rgba(12, 10, 20, 0)');
          gradV.addColorStop(1, 'rgba(12, 10, 20, 0.62)');
          ctx.fillStyle = gradV;
          ctx.fillRect(0, 0, widthPx, heightPx);
        } else {
          const gradV = ctx.createLinearGradient(0, 0, 0, heightPx);
          gradV.addColorStop(0, 'rgba(15, 12, 24, 0)');
          gradV.addColorStop(0.48, 'rgba(15, 12, 24, 0)');
          gradV.addColorStop(0.70, 'rgba(15, 12, 24, 0.28)');
          gradV.addColorStop(1, 'rgba(15, 12, 24, 0.78)');
          ctx.fillStyle = gradV;
          ctx.fillRect(0, 0, widthPx, heightPx);
        }

        // 3. Bottom Editorial Typography Block (Single 2027 + stripped Title/Subtitle only, following selected font)
        const padX = mm2px(isLandscapeCover ? 9.5 : (isPostcardCover ? 6.5 : 7));
        const contentW = widthPx - padX * 2;
        const bottomPadY = mm2px(isLandscapeCover ? 7.2 : 6.5);
        const rawTitle = !hideEditableCoverText
          ? stripYearForEditorial(srcState.cover.title !== undefined ? srcState.cover.title : '2027 MEMORIES', yearStr)
          : '';
        const rawSubtitle = !hideEditableCoverText
          ? stripYearForEditorial(srcState.cover.subtitle !== undefined ? srcState.cover.subtitle : 'Jao Kwam Rak', yearStr)
          : '';

        let cursorBottomY = heightPx - bottomPadY;
        const maxTitleW = isLandscapeCover ? contentW * 0.76 : contentW;

        // Subtitle (italic, follows selected font)
        if (rawSubtitle) {
          const subFontPx = mm2px(isLandscapeCover ? 3.8 : 3.5);
          ctx.save();
          ctx.font = `italic 400 ${subFontPx}px ${fontStack}`;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.textAlign = 'left';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
          ctx.shadowBlur = mm2px(1.2);
          const subLines = measureWrappedLines(ctx, rawSubtitle, maxTitleW, 1);
          if (subLines.length > 0) {
            ctx.fillText(subLines[0], padX, cursorBottomY);
            cursorBottomY -= (subFontPx + mm2px(isLandscapeCover ? 1.6 : 1.9));
          }
          ctx.restore();
        }

        // Main Title (without duplicate 2027)
        if (rawTitle) {
          const titleFontPx = mm2px(isLandscapeCover ? 4.5 : 4.2);
          const titleLineH = mm2px(isLandscapeCover ? 5.4 : 5.1);
          ctx.save();
          ctx.font = `700 ${titleFontPx}px ${fontStack}`;
          if ('letterSpacing' in ctx) ctx.letterSpacing = `${mm2px(0.85)}px`;
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'left';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
          ctx.shadowBlur = mm2px(1.6);
          const titleLines = measureWrappedLines(ctx, rawTitle, maxTitleW, 2);
          if (titleLines.length > 0) {
            const firstLineY = cursorBottomY - (titleLines.length - 1) * titleLineH;
            drawWrappedText(ctx, '', padX, firstLineY, maxTitleW, titleLineH, 2, 'left', titleLines);
            cursorBottomY = firstLineY - titleFontPx - mm2px(isLandscapeCover ? 1.5 : 1.9);
          }
          ctx.restore();
        }

        // Centerpiece Giant "2027" (follows selected font)
        const yearFontPx = mm2px(isLandscapeCover ? 17.5 : (isPostcardCover ? 16.5 : 18.5));
        ctx.save();
        ctx.font = `${yearWeight} ${yearFontPx}px ${fontStack}`;
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
        ctx.shadowBlur = mm2px(3.0);
        ctx.fillText(yearStr, padX, cursorBottomY);
        ctx.restore();

        // 4. Stickers for Cover (month 0)
        await this.drawPageStickers(ctx, 0, widthPx, heightPx, spec, srcState.stickers);
        return canvas;
      }

      // 1. Page Background (Classic Collage Cover)
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, widthPx, heightPx);

      const margin = mm2px(isLandscapeCover ? 6 : 5);
      const heroW = widthPx - margin * 2;
      const filmGap = mm2px(hideEditableCoverText ? 4 : (isLandscapeCover ? 2.8 : 2.5));
      const filmH = heightPx * (hideEditableCoverText ? 0.23 : 0.22);
      const footerGapPx = mm2px(1.8);
      const footerBandPx = mm2px(isLandscapeCover ? 5.6 : 6.0);
      const heroH = hideEditableCoverText
        ? (heightPx - margin * 2 - filmGap - filmH)
        : (heightPx - margin - filmGap - filmH - footerGapPx - footerBandPx);
      const heroX = margin;
      const heroY = margin;

      // 2. Hero Card Photo Injection (Full Res 300 DPI crop)
      await drawPhotoCover(ctx, heroMonth.photo, heroX, heroY, heroW, heroH, heroMonth.objectPositionX, heroMonth.objectPositionY, heroMonth.photoZoom, mm2px(3));

      // 3. Hero Overlay Gradient & Typography
      ctx.save();
      ctx.beginPath();
      drawRoundRect(ctx, heroX, heroY, heroW, heroH, mm2px(3));
      ctx.clip();
      const grad = ctx.createLinearGradient(0, heroY + heroH * (hideEditableCoverText ? 0.62 : 0.35), 0, heroY + heroH);
      grad.addColorStop(0, 'rgba(0,0,0,0.02)');
      grad.addColorStop(1, hideEditableCoverText ? 'rgba(0,0,0,0.38)' : 'rgba(0,0,0,0.55)');
      ctx.fillStyle = grad;
      ctx.fillRect(heroX, heroY, heroW, heroH);

      const textPadX = heroX + mm2px(6);
      const maxCoverTextW = heroW - mm2px(12);
      const textBottomY = heroY + heroH - mm2px(6);

      // Pre-measure main title wrapping (C6: 防止長封面標題在直式／明信片 PDF 右側被切斷)
      let titleLines = [];
      const titleFontPx = mm2px(spec.orientation === 'landscape' ? 7.0 : 6.2);
      const titleLineH = mm2px(spec.orientation === 'landscape' ? 8.2 : 7.4);
      if (!hideEditableCoverText) {
        const rawTitle = (srcState.cover.title !== undefined && srcState.cover.title !== '')
          ? srcState.cover.title
          : '2027 MEMORIES';
        ctx.font = `800 ${titleFontPx}px ${fontStack}`;
        titleLines = measureWrappedLines(ctx, rawTitle, maxCoverTextW, 2);
      }
      const extraTitleOffset = titleLines.length > 1 ? titleLineH * (titleLines.length - 1) : 0;

      // Static Badge ("ANNUAL CALENDAR · 2027") — follows selected font stack to match preview
      ctx.font = `700 ${mm2px(2.6)}px ${fontStack}`;
      const badgeText = "ANNUAL CALENDAR · 2027";
      const badgeW = ctx.measureText(badgeText).width + mm2px(5);
      const badgeH = mm2px(4.5);
      const badgeY = hideEditableCoverText
        ? (textBottomY - badgeH)
        : (textBottomY - mm2px(18) - extraTitleOffset);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = mm2px(0.3);
      ctx.beginPath();
      drawRoundRect(ctx, textPadX, badgeY, badgeW, badgeH, mm2px(2.2));
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(badgeText, textPadX + mm2px(2.5), badgeY + mm2px(3.2));

      if (!hideEditableCoverText) {
        // Main Title (up to 2 wrapped lines with clean ellipsis if longer)
        ctx.font = `800 ${titleFontPx}px ${fontStack}`;
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
        ctx.shadowBlur = mm2px(2);
        const firstTitleBaselineY = textBottomY - mm2px(7) - extraTitleOffset;
        drawWrappedText(ctx, '', textPadX, firstTitleBaselineY, maxCoverTextW, titleLineH, 2, 'left', titleLines);
        ctx.shadowColor = 'transparent';

        // Subtitle (clean 1-line ellipsis protection)
        const rawSubtitle = (srcState.cover.subtitle !== undefined && srcState.cover.subtitle !== '')
          ? srcState.cover.subtitle
          : 'Jao Kwam Rak';
        ctx.font = `500 ${mm2px(3.4)}px ${fontStack}`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        const subLines = measureWrappedLines(ctx, rawSubtitle, maxCoverTextW, 1);
        if (subLines.length > 0) {
          ctx.fillText(subLines[0], textPadX, textBottomY - mm2px(1.5));
        }
      }
      ctx.restore();

      // 4. 12-Month Filmstrip Grid (WYSIWYG parity with preview: Landscape 12x1, Portrait/Postcard 6x2)
      const filmY = heroY + heroH + filmGap;
      const filmW = heroW;
      ctx.fillStyle = theme.secondary;
      ctx.beginPath();
      drawRoundRect(ctx, heroX, filmY, filmW, filmH, mm2px(2.5));
      ctx.fill();

      const cols = isLandscapeCover ? TOTAL_MONTH_PAGES : 6;
      const rows = isLandscapeCover ? 1 : 2;
      const stripPad = mm2px(isLandscapeCover ? 1.4 : 1.5);
      const itemGapX = mm2px(isLandscapeCover ? 1.2 : 1.3);
      const itemGapY = mm2px(1.3);
      const availableW = filmW - stripPad * 2 - itemGapX * (cols - 1);
      const availableH = filmH - stripPad * 2 - itemGapY * (rows - 1);
      const itemW = availableW / cols;
      const itemH = availableH / rows;
      const itemRadius = mm2px(isLandscapeCover ? 1.4 : 1.5);
      const enShortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const labelFontPx = mm2px(isLandscapeCover ? 2.2 : 2.1);

      for (let i = 0; i < TOTAL_MONTH_PAGES; i++) {
        const m = srcState.months[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const itemX = heroX + stripPad + col * (itemW + itemGapX);
        const itemY = filmY + stripPad + row * (itemH + itemGapY);

        await drawPhotoCover(ctx, m.photo, itemX, itemY, itemW, itemH, m.objectPositionX, m.objectPositionY, m.photoZoom, itemRadius);

        ctx.font = `700 ${labelFontPx}px ${fontStack}`;
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = mm2px(1.2);
        ctx.fillText(enShortMonths[i], itemX + itemW / 2, itemY + itemH - mm2px(1.1));
        ctx.shadowColor = 'transparent';
        ctx.textAlign = 'left';
      }

      // 5. Footer Line & Text (omitted when hideEditableCoverText is enabled; 分隔線下移並擴大上方主圖空間)
      if (!hideEditableCoverText) {
        const footerY = filmY + filmH + footerGapPx;
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = mm2px(0.3);
        ctx.beginPath();
        ctx.moveTo(heroX, footerY);
        ctx.lineTo(heroX + heroW, footerY);
        ctx.stroke();

        ctx.font = `500 ${mm2px(2.3)}px ${fontStack}`;
        ctx.fillStyle = theme.text;
        ctx.globalAlpha = 0.7;
        ctx.textAlign = 'center';
        const rawFooter = srcState.cover.footer || 'DESIGNED WITH HEART · 2027 CALENDAR COLLECTION';
        const footerLines = measureWrappedLines(ctx, rawFooter, heroW - mm2px(2), 1);
        const footerText = footerLines[0] || rawFooter;
        const footerCenterY = footerY + (heightPx - footerY) / 2;
        const fMetrics = ctx.measureText(footerText);
        if (fMetrics && typeof fMetrics.actualBoundingBoxAscent === 'number' && typeof fMetrics.actualBoundingBoxDescent === 'number') {
          const opticalBaselineY = footerCenterY + (fMetrics.actualBoundingBoxAscent - fMetrics.actualBoundingBoxDescent) / 2;
          ctx.fillText(footerText, widthPx / 2, opticalBaselineY);
        } else {
          ctx.save();
          ctx.textBaseline = 'middle';
          ctx.fillText(footerText, widthPx / 2, footerCenterY);
          ctx.restore();
        }
        ctx.globalAlpha = 1.0;
        ctx.textAlign = 'left';
      }

      // 6. #P1: 編輯輔助紅線與線圈安全區僅供畫面預覽，絕不燒錄進送印 PDF

      // 7. Stickers for Cover (month 0)
      await this.drawPageStickers(ctx, 0, widthPx, heightPx, spec, srcState.stickers);

      return canvas;
    },

    async renderMonthPage(monthNum, spec, theme, srcState = state, options = {}) {
      const canvas = document.createElement('canvas');
      const widthPx = mm2px(spec.widthMm);
      const heightPx = mm2px(spec.heightMm);
      canvas.width = widthPx;
      canvas.height = heightPx;
      const ctx = canvas.getContext('2d');

      const idx = monthNum - 1;
      const monthData = srcState.months[idx];
      const layout = srcState.layout || 'classic';
      const fontStack = buildFontStack(srcState.fontFamily);
      const isLandscape = spec.orientation === 'landscape';
      const isPostcard = srcState.size === 'postcard';

      // Sheet background (Polaroid uses tinted archival paper backdrop to contrast pure white instant print)
      ctx.fillStyle = (layout === 'polaroid' && theme.paper) ? theme.paper : theme.bg;
      ctx.fillRect(0, 0, widthPx, heightPx);

      let photoX, photoY, photoW, photoH;
      let calX, calY, calW, calH;
      let padX, padTop, padBottom;
      let polaroidFrame = null;

      // Coordinate calculations decoupled from viewport (L1, L2, L4, L7):
      if (layout === 'split') {
        const photoWFrac = isLandscape ? 0.50 : 0.44;
        photoX = 0; photoY = 0; photoW = widthPx * photoWFrac; photoH = heightPx;
        calX = photoW; calY = 0; calW = widthPx - photoW; calH = heightPx;
        padX = mm2px(isLandscape ? 7 : (isPostcard ? 4.0 : 4.5));
        // L1: 裝訂款式（橫式／直式）避開上方 15mm 線圈打孔區；明信片無裝訂維持輕盈上邊距
        padTop = mm2px(isPostcard ? 7 : 16);
        padBottom = mm2px(6);
      } else if (layout === 'full') {
        // L4: 全幅滿版照片 ＋ 四周留白圓角懸浮毛玻璃卡片
        photoX = 0; photoY = 0; photoW = widthPx; photoH = heightPx;
        const cardMarginX = mm2px(isLandscape ? 5 : 4.5);
        const cardMarginBottom = mm2px(4.5);
        const overlayH = isLandscape ? heightPx * 0.52 : heightPx * 0.46;
        calX = cardMarginX;
        calW = widthPx - cardMarginX * 2;
        calH = overlayH;
        calY = heightPx - cardMarginBottom - overlayH;
        padX = mm2px(isLandscape ? 7 : 5.5);
        padTop = mm2px(3.5);
        padBottom = mm2px(3.5);
      } else if (layout === 'polaroid') {
        // L7 Upgraded: 手帳微傾角純白拍立得相紙 ＋ 和紙膠帶 ＋ 寬白下巴內嵌月份印記
        if (isLandscape) {
          const marginTop = mm2px(17.5);
          const marginBottom = mm2px(9.5);
          const marginX = mm2px(9);
          const gapX = mm2px(8);
          const framePad = mm2px(3.2);
          const chinH = mm2px(10.5);
          const frameW = (widthPx - marginX * 2 - gapX) * 0.47;
          const frameH = heightPx - marginTop - marginBottom;
          polaroidFrame = { x: marginX, y: marginTop, w: frameW, h: frameH, pad: framePad, chinH, tiltDeg: -1.5, radius: mm2px(0.9) };
          calX = marginX + frameW + gapX;
          calW = widthPx - marginX - calX;
          calY = marginTop;
          calH = frameH;
          padX = 0;
          padTop = mm2px(2);
          padBottom = mm2px(1);
        } else {
          const marginTop = mm2px(isPostcard ? 10.5 : 16.5);
          const marginBottom = mm2px(5.5);
          const marginX = mm2px(9);
          const framePad = mm2px(3.0);
          const chinH = mm2px(10.5);
          const frameW = widthPx - marginX * 2;
          const frameH = mm2px(isPostcard ? 74 : 70);
          polaroidFrame = { x: marginX, y: marginTop, w: frameW, h: frameH, pad: framePad, chinH, tiltDeg: -1.5, radius: mm2px(0.9) };
          calX = marginX;
          calW = frameW;
          calY = marginTop + frameH + mm2px(4);
          calH = heightPx - marginBottom - calY;
          padX = 0;
          padTop = mm2px(0.5);
          padBottom = mm2px(0.5);
        }
      } else {
        // L2: Classic Top-Bottom（橫式照片升級至 45%，大幅減少畫面裁切）
        const photoRatio = isLandscape ? 0.45 : 0.50;
        photoX = 0; photoY = 0; photoW = widthPx; photoH = heightPx * photoRatio;
        calX = 0; calY = photoH; calW = widthPx; calH = heightPx - photoH;
        padX = mm2px(isLandscape ? 11 : 7);
        padTop = mm2px(isLandscape ? 4 : 5);
        padBottom = mm2px(isLandscape ? 4 : 5);
      }

      const monthNumStr = String(monthNum).padStart(2, '0');
      const monthEnStr = MONTH_NAMES_EN[idx];

      // Layer 1: High-Res Photo Direct Injection (or Tilted Polaroid Print + Washi Tape + Embedded Chin Stamp)
      if (polaroidFrame) {
        const cx = polaroidFrame.x + polaroidFrame.w / 2;
        const cy = polaroidFrame.y + polaroidFrame.h / 2;
        const localX = -polaroidFrame.w / 2;
        const localY = -polaroidFrame.h / 2;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((polaroidFrame.tiltDeg * Math.PI) / 180);

        // White Polaroid instant-print card with realistic drop shadow
        ctx.save();
        ctx.shadowColor = 'rgba(15, 23, 42, 0.17)';
        ctx.shadowBlur = mm2px(3.2);
        ctx.shadowOffsetY = mm2px(1.2);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        drawRoundRect(ctx, localX, localY, polaroidFrame.w, polaroidFrame.h, polaroidFrame.radius);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.09)';
        ctx.lineWidth = mm2px(0.25);
        ctx.stroke();
        ctx.restore();

        // Inner high-res photo window
        const pX = localX + polaroidFrame.pad;
        const pY = localY + polaroidFrame.pad;
        const pW = polaroidFrame.w - polaroidFrame.pad * 2;
        const pH = polaroidFrame.h - polaroidFrame.pad - polaroidFrame.chinH;
        await drawPhotoCover(ctx, monthData.photo, pX, pY, pW, pH, monthData.objectPositionX, monthData.objectPositionY, monthData.photoZoom, mm2px(0.4));

        // Subtle inner photo window hairline
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
        ctx.lineWidth = mm2px(0.2);
        ctx.strokeRect(pX, pY, pW, pH);

        // Embedded Month Stamp inside Polaroid White Chin (Portrait & Postcard only; Landscape keeps clean blank chin since right calendar shows header)
        if (!isLandscape) {
          const chinCenterY = localY + polaroidFrame.h - polaroidFrame.chinH / 2;
          const chinNumSize = mm2px(4.8);
          const chinTextSize = mm2px(2.8);
          const sepStr = '  ·  ';
          const enUpper = monthEnStr.toUpperCase();

          ctx.font = `800 ${chinNumSize}px ${fontStack}`; const wNum = ctx.measureText(monthNumStr).width;
          ctx.font = `400 ${chinTextSize}px ${fontStack}`; const wSep = ctx.measureText(sepStr).width;
          ctx.font = `700 ${chinTextSize}px ${fontStack}`; const wEn = ctx.measureText(enUpper).width;
          ctx.font = `600 ${chinTextSize}px ${fontStack}`; const wYr = ctx.measureText('2027').width;

          const totalChinW = wNum + wSep + wEn + wSep + wYr;
          let chx = -totalChinW / 2;
          const chinBaseY = chinCenterY + chinNumSize * 0.34;

          ctx.font = `800 ${chinNumSize}px ${fontStack}`; ctx.fillStyle = theme.accent; ctx.fillText(monthNumStr, chx, chinBaseY); chx += wNum;
          ctx.font = `400 ${chinTextSize}px ${fontStack}`; ctx.fillStyle = theme.text; ctx.globalAlpha = 0.4; ctx.fillText(sepStr, chx, chinBaseY - chinNumSize * 0.06); chx += wSep;
          ctx.font = `700 ${chinTextSize}px ${fontStack}`; ctx.fillStyle = theme.text; ctx.globalAlpha = 0.88; ctx.fillText(enUpper, chx, chinBaseY - chinNumSize * 0.06); chx += wEn;
          ctx.font = `400 ${chinTextSize}px ${fontStack}`; ctx.fillStyle = theme.text; ctx.globalAlpha = 0.4; ctx.fillText(sepStr, chx, chinBaseY - chinNumSize * 0.06); chx += wSep;
          ctx.font = `600 ${chinTextSize}px ${fontStack}`; ctx.fillStyle = theme.accent; ctx.globalAlpha = 0.75; ctx.fillText('2027', chx, chinBaseY - chinNumSize * 0.06);
          ctx.globalAlpha = 1.0;
        }

        // Translucent Washi Tape pinned across top center of the Polaroid card
        const tapeW = mm2px(isLandscape ? 20 : 19);
        const tapeH = mm2px(5.7);
        ctx.save();
        ctx.translate(0, localY);
        ctx.rotate((-10 * Math.PI) / 180);
        ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
        ctx.shadowBlur = mm2px(0.8);
        ctx.shadowOffsetY = mm2px(0.3);
        ctx.fillStyle = theme.tape || 'rgba(212, 196, 172, 0.72)';
        ctx.fillRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = mm2px(0.2);
        ctx.beginPath();
        ctx.moveTo(-tapeW / 2, -tapeH / 2);
        ctx.lineTo(tapeW / 2, -tapeH / 2);
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      } else {
        await drawPhotoCover(ctx, monthData.photo, photoX, photoY, photoW, photoH, monthData.objectPositionX, monthData.objectPositionY, monthData.photoZoom, 0);
      }

      // Full Layout Floating Rounded Glassmorphism Card (L4)
      if (layout === 'full') {
        const glassRadius = mm2px(3.2);
        ctx.save();
        ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
        ctx.shadowBlur = mm2px(2.4);
        ctx.shadowOffsetY = mm2px(0.8);
        ctx.fillStyle = hexToRgba(theme.bg, 0.84);
        ctx.beginPath();
        drawRoundRect(ctx, calX, calY, calW, calH, glassRadius);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = mm2px(0.35);
        ctx.stroke();
        ctx.restore();
      }

      // Layer 2: Vector Typography & Header
      const contentX = calX + padX;
      const contentW = calW - padX * 2;
      let curY = calY + padTop;

      // Header Row
      const isNarrowSplit = (layout === 'split' && !isLandscape);
      const headerH = mm2px(
        layout === 'polaroid' ? (isLandscape ? 6.8 : 6.4) :
        isNarrowSplit ? 7.8 :
        layout === 'full' ? 6.8 :
        (isLandscape ? 7.2 : 8.5)
      );

      if (layout === 'polaroid') {
        // 直式／明信片的月份印記已直接嵌入拍立得白下巴，僅橫式右側保留置中藝廊標題
        if (isLandscape) {
          const sepStr = '  ·  ';
          const numFont = `800 ${headerH}px ${fontStack}`;
          const sepFont = `400 ${headerH * 0.48}px ${fontStack}`;
          const enFont = `700 ${headerH * 0.48}px ${fontStack}`;
          const yearFont = `600 ${headerH * 0.50}px ${fontStack}`;
          const enUpper = monthEnStr.toUpperCase();

          ctx.font = numFont; const wNum = ctx.measureText(monthNumStr).width;
          ctx.font = sepFont; const wSep = ctx.measureText(sepStr).width;
          ctx.font = enFont;  const wEn = ctx.measureText(enUpper).width;
          ctx.font = yearFont; const wYr = ctx.measureText('2027').width;

          const totalHeaderW = wNum + wSep + wEn + wSep + wYr;
          let hx = contentX + (contentW - totalHeaderW) / 2;
          const baseY = curY + headerH * 0.85;

          ctx.font = numFont; ctx.fillStyle = theme.accent; ctx.fillText(monthNumStr, hx, baseY); hx += wNum;
          ctx.font = sepFont; ctx.fillStyle = theme.text; ctx.globalAlpha = 0.45; ctx.fillText(sepStr, hx, baseY - headerH * 0.04); hx += wSep;
          ctx.font = enFont; ctx.fillStyle = theme.text; ctx.globalAlpha = 0.92; ctx.fillText(enUpper, hx, baseY - headerH * 0.04); hx += wEn;
          ctx.font = sepFont; ctx.fillStyle = theme.text; ctx.globalAlpha = 0.45; ctx.fillText(sepStr, hx, baseY - headerH * 0.04); hx += wSep;
          ctx.font = yearFont; ctx.fillStyle = theme.accent; ctx.globalAlpha = 0.78; ctx.fillText('2027', hx, baseY - headerH * 0.04);
          ctx.globalAlpha = 1.0;

          curY += headerH + mm2px(1.6);

          ctx.strokeStyle = theme.border;
          ctx.lineWidth = mm2px(0.28);
          ctx.beginPath();
          ctx.moveTo(contentX + contentW * 0.12, curY);
          ctx.lineTo(contentX + contentW * 0.88, curY);
          ctx.stroke();
          curY += mm2px(1.8);
        }
      } else if (isNarrowSplit) {
        // L1: 直式／明信片 Split 採用兩行標題（第 1 行：月份數字＋2027，第 2 行：英文月份），徹底避免撞字
        ctx.font = `800 ${headerH}px ${fontStack}`;
        ctx.fillStyle = theme.accent;
        ctx.fillText(monthNumStr, contentX, curY + headerH * 0.86);

        ctx.font = `600 ${headerH * 0.48}px ${fontStack}`;
        ctx.fillStyle = theme.accent;
        ctx.textAlign = 'right';
        ctx.fillText('2027', contentX + contentW, curY + headerH * 0.82);
        ctx.textAlign = 'left';

        const enSize = headerH * 0.34;
        ctx.font = `700 ${enSize}px ${fontStack}`;
        ctx.fillStyle = theme.text;
        ctx.fillText(monthEnStr.toUpperCase(), contentX, curY + headerH + mm2px(3.2));
        curY += headerH + mm2px(4.8);

        // Divider Line
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = mm2px(0.3);
        ctx.beginPath();
        ctx.moveTo(contentX, curY);
        ctx.lineTo(contentX + contentW, curY);
        ctx.stroke();
        curY += mm2px(2.0);
      } else {
        // Big Month Number
        ctx.font = `800 ${headerH}px ${fontStack}`;
        ctx.fillStyle = theme.accent;
        ctx.fillText(monthNumStr, contentX, curY + headerH * 0.88);

        const monthNumW = ctx.measureText(monthNumStr).width;

        // Month English Name
        let monthEnSize = headerH * 0.42;
        let yearEnSize = headerH * 0.48;
        if (layout === 'split') {
          monthEnSize = headerH * 0.32;
          yearEnSize = headerH * 0.42;
        }
        ctx.font = `700 ${monthEnSize}px ${fontStack}`;
        ctx.fillStyle = theme.text;
        ctx.fillText(monthEnStr.toUpperCase(), contentX + monthNumW + mm2px(2.6), curY + headerH * 0.82);

        // Year "2027" (Right aligned)
        ctx.font = `600 ${yearEnSize}px ${fontStack}`;
        ctx.fillStyle = theme.accent;
        ctx.textAlign = 'right';
        ctx.fillText('2027', contentX + contentW, curY + headerH * 0.82);
        ctx.textAlign = 'left';

        curY += headerH + mm2px(1.4);

        // Divider Line
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = mm2px(0.3);
        ctx.beginPath();
        ctx.moveTo(contentX, curY);
        ctx.lineTo(contentX + contentW, curY);
        ctx.stroke();
        curY += mm2px(2.0);
      }

      // Monthly Quote Box (L3: 依實際換行數動態計算高度，與預覽 100% 一致)
      const quoteText = options.hideMonthlyQuotes ? '' : monthData.quote?.trim();
      if (quoteText) {
        const quoteFontPx = mm2px(isNarrowSplit || layout === 'polaroid' ? 2.25 : 2.45);
        const quoteLineH = mm2px(isNarrowSplit || layout === 'polaroid' ? 2.85 : 3.1);
        ctx.font = `italic 500 ${quoteFontPx}px ${fontStack}`;
        const maxQuoteLines = (layout === 'split' || layout === 'polaroid') ? 2 : (isLandscape ? 1 : 2);

        if (layout === 'polaroid') {
          const wrappedLines = measureWrappedLines(ctx, quoteText, contentW - mm2px(4), maxQuoteLines);
          ctx.fillStyle = theme.text;
          ctx.globalAlpha = 0.8;
          const usedH = drawWrappedText(ctx, quoteText, contentX + contentW / 2, curY + quoteLineH * 0.82, contentW - mm2px(4), quoteLineH, maxQuoteLines, 'center', wrappedLines);
          ctx.globalAlpha = 1.0;
          curY += usedH + mm2px(1.8);
        } else if (layout === 'split') {
          const wrappedLines = measureWrappedLines(ctx, quoteText, contentW - mm2px(4), maxQuoteLines);
          ctx.strokeStyle = theme.border;
          ctx.lineWidth = mm2px(0.25);
          ctx.beginPath();
          ctx.moveTo(contentX + mm2px(2), curY);
          ctx.lineTo(contentX + contentW - mm2px(2), curY);
          ctx.stroke();
          curY += mm2px(1.6);

          ctx.fillStyle = theme.text;
          const usedH = drawWrappedText(ctx, quoteText, contentX + contentW / 2, curY + quoteLineH * 0.82, contentW - mm2px(4), quoteLineH, maxQuoteLines, 'center', wrappedLines);
          curY += usedH + mm2px(1.6);

          ctx.beginPath();
          ctx.moveTo(contentX + mm2px(2), curY);
          ctx.lineTo(contentX + contentW - mm2px(2), curY);
          ctx.stroke();
          curY += mm2px(2.2);
        } else {
          const quotePad = mm2px(1.3);
          const wrappedLines = measureWrappedLines(ctx, quoteText, contentW - mm2px(5.5), maxQuoteLines);
          const actualLines = Math.max(1, wrappedLines.length);
          const quoteBoxH = quoteLineH * actualLines + quotePad * 2;

          ctx.fillStyle = theme.secondary;
          ctx.beginPath();
          drawRoundRect(ctx, contentX, curY, contentW, quoteBoxH, mm2px(1.2));
          ctx.fill();

          // Left accent strip
          ctx.fillStyle = theme.accent;
          ctx.fillRect(contentX, curY, mm2px(1.0), quoteBoxH);

          ctx.fillStyle = theme.text;
          drawWrappedText(ctx, quoteText, contentX + mm2px(2.8), curY + quotePad + quoteLineH * 0.78, contentW - mm2px(5.5), quoteLineH, maxQuoteLines, 'left', wrappedLines);
          curY += quoteBoxH + mm2px(2.0);
        }
      }

      // Weekdays Header Row (週六、週日統一採用假日紅；支援中／英文星期列與對應字級)
      const renderLang = srcState.lang || currentLang;
      const isWeekStartSun = (srcState.weekStart === 'sun');
      const weekdays = getWeekdays(isWeekStartSun, renderLang);
      const colW = contentW / 7;
      const weekdayH = mm2px(isLandscape ? 3.2 : 3.6);
      const wdFontMm = renderLang === 'en'
        ? (isNarrowSplit ? 1.85 : 2.05)
        : (isNarrowSplit ? 2.2 : 2.4);

      ctx.font = `700 ${mm2px(wdFontMm)}px ${fontStack}`;
      ctx.textAlign = 'center';
      weekdays.forEach((wd, i) => {
        const isSun = isWeekStartSun ? (i === 0) : (i === 6);
        const isSat = isWeekStartSun ? (i === 6) : (i === 5);
        ctx.fillStyle = (isSun || isSat) ? theme.holiday : theme.text;
        ctx.fillText(wd, contentX + i * colW + colW / 2, curY + weekdayH * 0.78);
      });
      ctx.textAlign = 'left';
      curY += weekdayH + mm2px(1.2);

      // Days Matrix
      const days = getMonthCalendarDays(
        srcState.year,
        idx,
        isWeekStartSun,
        srcState.customMemorials,
        srcState.showJkrMemorials !== false,
        srcState.holidayRegion !== undefined ? srcState.holidayRegion : srcState.showTaiwanHolidays,
        renderLang
      );
      const numRows = days.length / 7;
      const remainingH = (calY + calH - padBottom) - curY;
      let rowH = remainingH / numRows;
      let notesReservedH = 0;

      // L1: 直式／明信片 Split 限制日曆格行高，下方預留乾淨橫線 NOTES 記事欄
      if (isNarrowSplit) {
        const maxSplitRowH = mm2px(9.2);
        const calMatrixH = Math.min(remainingH * 0.62, maxSplitRowH * numRows);
        rowH = calMatrixH / numRows;
        notesReservedH = remainingH - calMatrixH;
      }

      const dateFontPx = mm2px(isNarrowSplit || layout === 'full' || layout === 'polaroid' ? 2.95 : 3.25);
      const otherMonthFontPx = mm2px(isNarrowSplit || layout === 'full' || layout === 'polaroid' ? 2.5 : 2.7);
      const tagFontPx = mm2px(layout === 'split' ? (isLandscape ? 1.45 : 1.3) : (layout === 'full' || layout === 'polaroid' ? 1.65 : 1.85));
      const tagGapPx = mm2px(layout === 'full' || layout === 'polaroid' ? 0.5 : 0.6);
      const cellBlockH = dateFontPx + tagGapPx + tagFontPx;

      days.forEach((cell, i) => {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const cellX = contentX + col * colW;
        const cellY = curY + row * rowH;
        const centerX = cellX + colW / 2;

        // L5: 同排數字統一垂直置中基準線，兼顧 5 週／6 週留白平衡與水平齊平
        const blockTop = cellY + Math.max(mm2px(0.2), (rowH - cellBlockH) / 2);
        const dateNumY = blockTop + dateFontPx * 0.85;
        const tagY = dateNumY + tagGapPx + tagFontPx * 0.85;

        if (!cell.currentMonth) {
          ctx.font = `500 ${otherMonthFontPx}px ${fontStack}`;
          ctx.fillStyle = theme.text;
          ctx.globalAlpha = 0.22;
          ctx.textAlign = 'center';
          ctx.fillText(String(cell.day), centerX, dateNumY);
          ctx.globalAlpha = 1.0;
          return;
        }

        // L5: 僅國定放假日顯示淡色圓角膠囊底色（非放假日的一般紀念日不加底色）
        if (cell.isNationalHoliday) {
          const pillInsetX = mm2px(0.45);
          const pillInsetY = mm2px(0.3);
          ctx.fillStyle = hexToRgba(theme.holiday, 0.08);
          ctx.beginPath();
          drawRoundRect(
            ctx,
            cellX + pillInsetX,
            cellY + pillInsetY,
            Math.max(1, colW - pillInsetX * 2),
            Math.max(1, rowH - pillInsetY * 2),
            mm2px(1.2)
          );
          ctx.fill();
        }

        // 週六、週日與國定假日統一採用假日紅，平日深色
        const isRedDay = cell.isNationalHoliday || cell.isSunday || cell.isSaturday;
        ctx.font = `700 ${dateFontPx}px ${fontStack}`;
        ctx.fillStyle = isRedDay ? theme.holiday : theme.text;
        ctx.textAlign = 'center';
        ctx.fillText(String(cell.day), centerX, dateNumY);

        // Holiday or Memorial Tag
        if (cell.holiday) {
          ctx.font = `600 ${tagFontPx}px ${fontStack}`;
          ctx.fillStyle = cell.isNationalHoliday ? theme.holiday : theme.text;
          ctx.globalAlpha = cell.isNationalHoliday ? 1.0 : 0.85;

          let label = cell.holiday;
          const maxTagW = layout === 'split' ? colW - mm2px(0.9) : colW - mm2px(1.4);
          if (ctx.measureText(label).width > maxTagW) {
            while (ctx.measureText(label + '…').width > maxTagW && label.length > 1) {
              label = label.slice(0, -1);
            }
            if (ctx.measureText(label + '…').width <= maxTagW) {
              label += '…';
            }
          }
          ctx.fillText(label, centerX, tagY);
          ctx.globalAlpha = 1.0;
        }
      });
      ctx.textAlign = 'left';

      // L1: 直式／明信片 Split 底部橫線 NOTES 記事欄
      if (isNarrowSplit && notesReservedH >= mm2px(18)) {
        const notesTopY = curY + rowH * numRows + mm2px(3.2);
        const notesBottomY = calY + calH - padBottom;

        ctx.save();
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = mm2px(0.3);
        ctx.beginPath();
        ctx.moveTo(contentX, notesTopY);
        ctx.lineTo(contentX + contentW, notesTopY);
        ctx.stroke();

        ctx.font = `700 ${mm2px(2.2)}px ${fontStack}`;
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = 0.8;
        ctx.fillText('NOTES', contentX, notesTopY + mm2px(4.2));

        const linesStartY = notesTopY + mm2px(6.2);
        const linesCount = 4;
        const linesSpan = Math.max(mm2px(12), notesBottomY - linesStartY);
        const lineStep = linesSpan / linesCount;
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = mm2px(0.25);
        ctx.globalAlpha = 0.85;
        for (let ln = 1; ln <= linesCount; ln++) {
          const ly = linesStartY + ln * lineStep;
          ctx.beginPath();
          ctx.moveTo(contentX, ly);
          ctx.lineTo(contentX + contentW, ly);
          ctx.stroke();
        }
        ctx.restore();
      }

      // #P1: 編輯輔助紅線與線圈安全區僅供畫面預覽，絕不燒錄進送印 PDF

      // Stickers for this month
      await this.drawPageStickers(ctx, monthNum, widthPx, heightPx, spec, srcState.stickers);

      return canvas;
    },

    async drawPageStickers(ctx, pageIndex, widthPx, heightPx, spec, stickersList = state.stickers) {
      const pageStickers = (stickersList || []).filter(s => s.month === pageIndex);
      for (const s of pageStickers) {
        const img = await loadImage(s.src);
        if (!img) continue;
        ctx.save();
        const cx = (s.x / 100) * widthPx;
        const cy = (s.y / 100) * heightPx;
        const scaleFactor = widthPx / (spec.previewWidthPx || 420);
        const sw = s.width * scaleFactor;
        const sh = (img.height / img.width) * sw;

        ctx.translate(cx, cy);
        if (s.rotation) {
          ctx.rotate((s.rotation * Math.PI) / 180);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
        ctx.restore();
      }
    }
  };

  /* =====================================================================
     Export Engine Orchestration (Solution B: jsPDF + VectorRenderer)
     ===================================================================== */
  let isExporting = false;

  const CalendarExportEngine = {
    updatePrintPageStyle(size) {
      // #P7: 精準對應三種成品實體 mm 尺寸，避免瀏覽器列印備援退回 A4 比例
      let pageRule = '@page { size: 190mm 130mm; margin: 0; }';
      if (size === 'portrait') {
        pageRule = '@page { size: 110mm 150mm; margin: 0; }';
      } else if (size === 'postcard') {
        pageRule = '@page { size: 100mm 148mm; margin: 0; }';
      }

      let printStyleTag = document.getElementById('dynamicPrintPageStyle');
      if (!printStyleTag) {
        printStyleTag = document.createElement('style');
        printStyleTag.id = 'dynamicPrintPageStyle';
        document.head.appendChild(printStyleTag);
      }
      printStyleTag.textContent = pageRule;
    },

    renderAllSheetsPure() {
      let html = renderCoverSheet({ isPure: true });
      for (let m = 1; m <= TOTAL_MONTH_PAGES; m++) {
        html += renderMonthSheet(m, { isPure: true });
      }
      return html;
    },

    triggerNativePrint() {
      const host = document.getElementById('purePrintHost');
      if (!host) return;

      this.updatePrintPageStyle(state.size);
      host.className = `native-print-host size-${state.size}`;
      host.innerHTML = this.renderAllSheetsPure();

      const cleanup = () => {
        host.innerHTML = '';
        host.className = 'native-print-host';
        if (this._afterPrintHandler) {
          window.removeEventListener('afterprint', this._afterPrintHandler);
          this._afterPrintHandler = null;
        }
      };

      if (this._afterPrintHandler) {
        window.removeEventListener('afterprint', this._afterPrintHandler);
        this._afterPrintHandler = null;
      }

      if ('onafterprint' in window) {
        this._afterPrintHandler = cleanup;
        window.addEventListener('afterprint', this._afterPrintHandler, { once: true });
      }

      setTimeout(() => {
        window.print();
        if (!('onafterprint' in window)) {
          setTimeout(cleanup, 1500);
        }
      }, 150);
    },

    async exportDirectPdf(onProgress, exportOptions = {}) {
      if (isExporting) {
        showToast(t('toast_pdf_busy'));
        return false;
      }
      isExporting = true;

      try {
        const srcState = exportOptions.srcState || state;
        const renderOptions = exportOptions.renderOptions || {};
        await preloadCalendarFonts(srcState);

        let jsPDFConstructor = window.jsPDF;
        if (!jsPDFConstructor && window.jspdf && window.jspdf.jsPDF) {
          jsPDFConstructor = window.jspdf.jsPDF;
        }
        if (!jsPDFConstructor) {
          throw new Error(t('err_no_jspdf'));
        }

        const spec = PRINT_SPECS[srcState.size] || PRINT_SPECS.portrait;
        const theme = getThemeColors(srcState.theme);
        const qualityMode = exportOptions.qualityMode === 'lightweight' ? 'lightweight' : 'lossless';
        const isLossless = qualityMode === 'lossless';
        const jsPdfImgFormat = isLossless ? 'PNG' : 'JPEG';

        const pdf = new jsPDFConstructor({
          orientation: spec.orientation,
          unit: 'mm',
          format: [spec.widthMm, spec.heightMm],
          compress: true,
          putOnlyUsedFonts: true
        });

        // #P7: 寫入標準 PDF 文件屬性供印刷廠開檔檢視
        if (typeof pdf.setProperties === 'function') {
          pdf.setProperties({
            title: `2027 JKR Calendar (${getPrintSpecName(srcState.size, srcState.lang || currentLang)})`,
            subject: `${spec.widthMm}x${spec.heightMm}mm · ${isLossless ? 'Lossless PNG' : 'High Quality JPEG 98%'}`,
            creator: '2027 JKR Calendar Generator',
            keywords: '2027, JKR, calendar, print-ready'
          });
        }

        const totalPages = 13; // Cover + 12 Months
        const yieldFrame = () => new Promise(resolve => setTimeout(resolve, 0));

        // Page 1: Cover Page
        if (onProgress) onProgress(1, totalPages);
        const coverCanvas = await VectorCalendarRenderer.renderCoverPage(spec, theme, srcState, renderOptions);
        const coverImgData = isLossless
          ? coverCanvas.toDataURL('image/png')
          : coverCanvas.toDataURL('image/jpeg', 0.98);
        pdf.addImage(coverImgData, jsPdfImgFormat, 0, 0, spec.widthMm, spec.heightMm, undefined, 'FAST');
        coverCanvas.width = 0; coverCanvas.height = 0; // immediate deallocation
        await yieldFrame();

        // Pages 2-13: Months 1..12
        for (let m = 1; m <= TOTAL_MONTH_PAGES; m++) {
          if (onProgress) onProgress(m + 1, totalPages);
          const monthCanvas = await VectorCalendarRenderer.renderMonthPage(m, spec, theme, srcState, renderOptions);
          const monthImgData = isLossless
            ? monthCanvas.toDataURL('image/png')
            : monthCanvas.toDataURL('image/jpeg', 0.98);
          pdf.addPage([spec.widthMm, spec.heightMm], spec.orientation);
          pdf.addImage(monthImgData, jsPdfImgFormat, 0, 0, spec.widthMm, spec.heightMm, undefined, 'FAST');
          monthCanvas.width = 0; monthCanvas.height = 0; // immediate deallocation
          await yieldFrame();
        }

        // Mobile & Desktop Reliable Download
        const defaultSuffix = isLossless ? 'PRINT_PNG' : 'LITE_JPG';
        const filename = exportOptions.filename || `2027_JKR_Calendar_${srcState.size.toUpperCase()}_${defaultSuffix}.pdf`;
        const pdfBlob = pdf.output('blob');
        const blobUrl = URL.createObjectURL(pdfBlob);

        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const isLineOrFB = /Line|FBAV|Instagram|FBAN|Messenger/i.test(navigator.userAgent);

        if (isLineOrFB) {
          showToast(t('toast_inapp_browser'));
        }

        let keepBlobAliveForFallback = false;
        if (isIOS) {
          // iOS Safari: open blob in new tab so user can use native Share/Save sheet
          const newWindow = window.open(blobUrl, '_blank');
          if (!newWindow) {
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            if (typeof exportOptions.onIosPopupBlocked === 'function') {
              keepBlobAliveForFallback = true;
              exportOptions.onIosPopupBlocked(blobUrl, filename);
            }
          }
        } else {
          // Android & Desktop
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }

        if (!keepBlobAliveForFallback) {
          setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
        }
        return true;
      } catch (err) {
        console.error('Vector PDF Export error:', err);
        throw err;
      } finally {
        isExporting = false;
      }
    }
  };

  /* =====================================================================
     Throttled Mouse / Touch Photo Panning (Unified PointerEvents)
     ===================================================================== */
  let isDraggingPhoto = false;
  let activePhotoPointerId = null;
  let photoDragStartX = 0;
  let photoDragStartY = 0;
  let photoStartOffsetX = 50;
  let photoStartOffsetY = 50;
  let photoDragMoved = false;
  let activePhotoSection = null;
  let ticking = false;

  function handlePhotoPointerMove(e) {
    if (!isDraggingPhoto || !activePhotoSection) return;
    if (activePhotoPointerId !== null && e.pointerId !== activePhotoPointerId) return;

    const deltaX = e.clientX - photoDragStartX;
    const deltaY = e.clientY - photoDragStartY;
    
    if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
      photoDragMoved = true;
      if (!activePhotoSection.classList.contains('is-panning')) {
        activePhotoSection.classList.add('is-panning');
      }
    }

    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        if (!isDraggingPhoto || !activePhotoSection) {
          ticking = false;
          return;
        }
        const rect = activePhotoSection.getBoundingClientRect();
        const pctX = (deltaX / rect.width) * 100;
        const pctY = (deltaY / rect.height) * 100;

        let rawX = Math.round(photoStartOffsetX - pctX);
        let rawY = Math.round(photoStartOffsetY - pctY);

        let hitBoundary = rawX <= 0 || rawX >= 100 || rawY <= 0 || rawY >= 100;
        if (hitBoundary) {
          activePhotoSection.classList.add('boundary-hit');
        } else {
          activePhotoSection.classList.remove('boundary-hit');
        }

        let newX = Math.max(0, Math.min(100, rawX));
        let newY = Math.max(0, Math.min(100, rawY));

        const monthData = state.months[state.currentPageIndex - 1];
        monthData.objectPositionX = newX;
        monthData.objectPositionY = newY;

        const bg = activePhotoSection.querySelector('.sheet-photo-bg');
        if (bg) {
          bg.style.backgroundPosition = `${newX}% ${newY}%`;
          bg.style.transformOrigin = `${newX}% ${newY}%`;
        }

        DOM.vOffsetSlider.value = newY;
        DOM.vOffsetValue.textContent = newY + '%';
        DOM.hOffsetSlider.value = newX;
        DOM.hOffsetValue.textContent = newX + '%';
        
        ticking = false;
      });
    }
  }

  function handlePhotoPointerUp(e) {
    if (!isDraggingPhoto) return;
    if (e && activePhotoPointerId !== null && e.pointerId !== activePhotoPointerId) return;

    const pointerIdToRelease = activePhotoPointerId;
    const sectionToClean = activePhotoSection;

    isDraggingPhoto = false;
    activePhotoPointerId = null;
    document.removeEventListener('pointermove', handlePhotoPointerMove);
    document.removeEventListener('pointerup', handlePhotoPointerUp);
    document.removeEventListener('pointercancel', handlePhotoPointerUp);

    if (sectionToClean) {
      sectionToClean.classList.remove('is-panning', 'boundary-hit');
      if (pointerIdToRelease !== null && typeof sectionToClean.releasePointerCapture === 'function') {
        try {
          if (sectionToClean.hasPointerCapture && sectionToClean.hasPointerCapture(pointerIdToRelease)) {
            sectionToClean.releasePointerCapture(pointerIdToRelease);
          }
        } catch (_) {}
      }
    }

    if (photoDragMoved) {
      renderApp();
      triggerAutoSave();
    }
    activePhotoSection = null;
  }

  function cancelPhotoDragForPinch() {
    if (!isDraggingPhoto) return;
    const pointerIdToRelease = activePhotoPointerId;
    const sectionToClean = activePhotoSection;

    isDraggingPhoto = false;
    activePhotoPointerId = null;
    document.removeEventListener('pointermove', handlePhotoPointerMove);
    document.removeEventListener('pointerup', handlePhotoPointerUp);
    document.removeEventListener('pointercancel', handlePhotoPointerUp);

    if (state.currentPageIndex > 0 && state.months[state.currentPageIndex - 1]) {
      const m = state.months[state.currentPageIndex - 1];
      m.objectPositionX = photoStartOffsetX;
      m.objectPositionY = photoStartOffsetY;
      if (sectionToClean) {
        const bg = sectionToClean.querySelector('.sheet-photo-bg');
        if (bg) {
          bg.style.backgroundPosition = `${photoStartOffsetX}% ${photoStartOffsetY}%`;
          bg.style.transformOrigin = `${photoStartOffsetX}% ${photoStartOffsetY}%`;
        }
      }
      DOM.hOffsetSlider.value = photoStartOffsetX;
      DOM.hOffsetValue.textContent = photoStartOffsetX + '%';
      DOM.vOffsetSlider.value = photoStartOffsetY;
      DOM.vOffsetValue.textContent = photoStartOffsetY + '%';
    }

    if (sectionToClean) {
      sectionToClean.classList.remove('is-panning', 'boundary-hit');
      if (pointerIdToRelease !== null && typeof sectionToClean.releasePointerCapture === 'function') {
        try {
          if (sectionToClean.hasPointerCapture && sectionToClean.hasPointerCapture(pointerIdToRelease)) {
            sectionToClean.releasePointerCapture(pointerIdToRelease);
          }
        } catch (_) {}
      }
    }
    photoDragMoved = false;
    activePhotoSection = null;
  }

  /* =====================================================================
     Sticker Gesture Engine (Unified PointerEvents: Drag, 2-Finger Pinch/Rotate/Pan, Snap, Delete)
     ===================================================================== */
  const activePointers = new Map();
  let stickerGesture = null;

  function normalizeAngle(deg) {
    let a = ((deg + 180) % 360 + 360) % 360 - 180;
    return a === -180 ? 180 : a;
  }

  function angleDelta(curr, start) {
    return normalizeAngle(curr - start);
  }

  function snapAngle(rawDeg) {
    const normalized = normalizeAngle(rawDeg);
    const targets = [0, 90, -90, 180, -180];
    const threshold = 4;
    for (const t of targets) {
      if (Math.abs(normalized - t) <= threshold) {
        return { value: t === -180 ? 180 : t, snapped: true };
      }
    }
    return { value: Math.round(normalized), snapped: false };
  }

  function snapPosition(rawX, rawY) {
    const clampedX = Math.max(0, Math.min(100, rawX));
    const clampedY = Math.max(0, Math.min(100, rawY));
    const threshold = 2;
    const snappedX = Math.abs(clampedX - 50) <= threshold;
    const snappedY = Math.abs(clampedY - 50) <= threshold;
    return {
      x: snappedX ? 50 : Math.round(clampedX * 10) / 10,
      y: snappedY ? 50 : Math.round(clampedY * 10) / 10,
      snappedX,
      snappedY
    };
  }

  function triggerSnapHaptic(prevSnap, nextSnap) {
    const entered = (!prevSnap.x && nextSnap.x) ||
                    (!prevSnap.y && nextSnap.y) ||
                    (!prevSnap.angle && nextSnap.angle);
    if (entered && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(10); } catch (err) {}
    }
  }

  function setSnapGuides(sheet, showV, showH) {
    if (!sheet) return;
    const vGuide = sheet.querySelector('.sticker-snap-guide-v');
    const hGuide = sheet.querySelector('.sticker-snap-guide-h');
    if (vGuide) vGuide.classList.toggle('visible', !!showV);
    if (hGuide) hGuide.classList.toggle('visible', !!showH);
  }

  function applyStickerDomTransform(container, sticker) {
    if (!container || !sticker) return;
    container.style.left = sticker.x + '%';
    container.style.top = sticker.y + '%';
    container.style.width = sticker.width + 'px';
    container.style.transform = `translate(-50%, -50%) rotate(${sticker.rotation || 0}deg)`;
  }

  function getPointerPairMetrics(p1, p2) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    return {
      dist: Math.max(10, Math.hypot(dx, dy)),
      angle: Math.atan2(dy, dx) * (180 / Math.PI),
      midX: (p1.x + p2.x) / 2,
      midY: (p1.y + p2.y) / 2
    };
  }

  function selectStickerInPlace(id, sheet) {
    const sticker = findStickerById(id);
    if (!sticker) return null;

    const alreadySelected = String(state.selectedStickerId) === String(sticker.id);
    state.selectedStickerId = sticker.id;

    if (!alreadySelected) {
      DOM.stage.querySelectorAll('.sticker-container.selected-sticker').forEach(el => {
        el.classList.remove('selected-sticker');
        el.querySelectorAll('.sticker-delete-handle, .sticker-resize-handle, .sticker-rotate-handle').forEach(h => h.remove());
      });
      DOM.stage.querySelectorAll('.cal-sheet.has-selected-sticker').forEach(sh => {
        sh.classList.remove('has-selected-sticker');
      });
    }

    const container = (sheet || DOM.stage).querySelector(`.sticker-container[data-sticker-id="${sticker.id}"]`);
    if (container) {
      container.classList.add('selected-sticker');
      if (!container.querySelector('.sticker-delete-handle')) {
        container.insertAdjacentHTML('beforeend', getStickerHandlesHtml());
      }
      const ownerSheet = sheet || container.closest('.cal-sheet');
      if (ownerSheet) ownerSheet.classList.add('has-selected-sticker');
    }

    syncStickerUi();
    return container;
  }

  function deselectStickerInPlace() {
    clearStickerGesture();
    if (state.selectedStickerId === null) return;
    state.selectedStickerId = null;

    DOM.stage.querySelectorAll('.sticker-container.selected-sticker').forEach(el => {
      el.classList.remove('selected-sticker');
      el.querySelectorAll('.sticker-delete-handle, .sticker-resize-handle, .sticker-rotate-handle').forEach(h => h.remove());
    });
    DOM.stage.querySelectorAll('.cal-sheet.has-selected-sticker').forEach(sh => {
      sh.classList.remove('has-selected-sticker');
      setSnapGuides(sh, false, false);
    });
    syncStickerUi();
  }

  function clearStickerGesture() {
    if (stickerGesture && stickerGesture.sheet) {
      setSnapGuides(stickerGesture.sheet, false, false);
    }
    stickerGesture = null;
    activePointers.clear();
    window.removeEventListener('pointermove', handleGlobalStickerPointerMove);
    window.removeEventListener('pointerup', handleGlobalStickerPointerUp);
    window.removeEventListener('pointercancel', handleGlobalStickerPointerUp);
  }

  function deleteStickerById(targetId, toastMsg = null) {
    if (targetId === null || targetId === undefined) return false;
    const idx = state.stickers.findIndex(st => String(st.id) === String(targetId));
    if (idx === -1) return false;

    const [removed] = state.stickers.splice(idx, 1);
    const srcStillUsed = removed && state.stickers.some(st => st.src === removed.src);
    if (removed && !srcStillUsed) {
      releaseObjectUrl(removed.src);
    }

    if (String(state.selectedStickerId) === String(targetId)) {
      state.selectedStickerId = null;
    }

    clearStickerGesture();
    renderApp();
    const msg = toastMsg === null ? t('toast_sticker_deleted') : toastMsg;
    if (msg) showToast(msg);
    saveProjectNow(true);
    return true;
  }

  function bringSelectedStickerToFront() {
    if (state.selectedStickerId === null) return;
    const idx = state.stickers.findIndex(s => String(s.id) === String(state.selectedStickerId));
    if (idx !== -1) {
      const [sticker] = state.stickers.splice(idx, 1);
      state.stickers.push(sticker); // 移動到數組最後面即為最上層
      renderApp();
      showToast(t('toast_sticker_front'));
      triggerAutoSave();
    }
  }

  function sendSelectedStickerToBack() {
    if (state.selectedStickerId === null) return;
    const idx = state.stickers.findIndex(s => String(s.id) === String(state.selectedStickerId));
    if (idx !== -1) {
      const [sticker] = state.stickers.splice(idx, 1);
      state.stickers.unshift(sticker); // 移動到數組最前面即為最下層
      renderApp();
      showToast(t('toast_sticker_back'));
      triggerAutoSave();
    }
  }

  function resetSelectedSticker() {
    const s = findStickerById(state.selectedStickerId);
    if (!s) return;
    s.x = s.initialX !== undefined ? s.initialX : 50;
    s.y = s.initialY !== undefined ? s.initialY : 50;
    s.width = s.initialWidth !== undefined ? s.initialWidth : 80;
    s.rotation = s.initialRotation !== undefined ? s.initialRotation : 0;

    renderApp();
    showToast(t('toast_sticker_reset'));
    triggerAutoSave();
  }

  function duplicateSelectedSticker() {
    const original = findStickerById(state.selectedStickerId);
    if (!original) return;
    const initX = Math.min(95, original.x + 6);
    const initY = Math.min(95, original.y + 6);
    const clone = {
      id: Math.floor(Date.now() + Math.random() * 10000),
      src: original.src,
      x: initX,
      y: initY,
      width: original.width,
      rotation: original.rotation || 0,
      month: original.month,
      initialX: initX,
      initialY: initY,
      initialWidth: original.width,
      initialRotation: original.rotation || 0
    };
    state.stickers.push(clone);
    state.selectedStickerId = clone.id;
    renderApp();
    showToast(t('toast_sticker_duplicated'));
    triggerAutoSave();
  }

  function attachGlobalStickerListeners() {
    window.addEventListener('pointermove', handleGlobalStickerPointerMove, { passive: false });
    window.addEventListener('pointerup', handleGlobalStickerPointerUp);
    window.addEventListener('pointercancel', handleGlobalStickerPointerUp);
  }

  function promoteGestureToPinch() {
    if (!stickerGesture || activePointers.size < 2) return;
    const sticker = findStickerById(stickerGesture.id);
    if (!sticker) return;

    const pts = Array.from(activePointers.values());
    const metrics = getPointerPairMetrics(pts[0], pts[1]);

    stickerGesture.mode = 'pinch';
    stickerGesture.sheetRect = stickerGesture.sheet.getBoundingClientRect();
    stickerGesture.startDist = metrics.dist;
    stickerGesture.startAngle = metrics.angle;
    stickerGesture.startMidX = metrics.midX;
    stickerGesture.startMidY = metrics.midY;
    stickerGesture.startLeft = sticker.x;
    stickerGesture.startTop = sticker.y;
    stickerGesture.startWidth = sticker.width;
    stickerGesture.startRotation = sticker.rotation || 0;
  }

  function handleGlobalStickerPointerMove(e) {
    if (!stickerGesture) return;

    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    const sticker = findStickerById(stickerGesture.id);
    if (!sticker) {
      clearStickerGesture();
      return;
    }

    if (stickerGesture.mode === 'pending-deselect') {
      return;
    }

    e.preventDefault();

    if (stickerGesture.mode === 'pinch' && activePointers.size >= 2) {
      const pts = Array.from(activePointers.values());
      const metrics = getPointerPairMetrics(pts[0], pts[1]);

      // 1. Scale
      const scale = metrics.dist / Math.max(10, stickerGesture.startDist);
      const newWidth = Math.max(30, Math.min(250, Math.round(stickerGesture.startWidth * scale)));

      // 2. Rotation with magnetic snap
      const deltaAngle = angleDelta(metrics.angle, stickerGesture.startAngle);
      const snappedRot = snapAngle(stickerGesture.startRotation + deltaAngle);

      // 3. Midpoint Pan with magnetic center snap
      const rect = stickerGesture.sheetRect;
      const pctDx = ((metrics.midX - stickerGesture.startMidX) / rect.width) * 100;
      const pctDy = ((metrics.midY - stickerGesture.startMidY) / rect.height) * 100;
      const snappedPos = snapPosition(stickerGesture.startLeft + pctDx, stickerGesture.startTop + pctDy);

      sticker.width = newWidth;
      sticker.rotation = snappedRot.value;
      sticker.x = snappedPos.x;
      sticker.y = snappedPos.y;
      stickerGesture.moved = true;

      const nextSnap = { x: snappedPos.snappedX, y: snappedPos.snappedY, angle: snappedRot.snapped };
      triggerSnapHaptic(stickerGesture.lastSnap, nextSnap);
      stickerGesture.lastSnap = nextSnap;

      setSnapGuides(stickerGesture.sheet, snappedPos.snappedX, snappedPos.snappedY);
      applyStickerDomTransform(stickerGesture.container, sticker);
      syncStickerUi(snappedRot.snapped);
      return;
    }

    if (stickerGesture.mode === 'drag' && activePointers.has(e.pointerId)) {
      const dx = e.clientX - stickerGesture.startPointerX;
      const dy = e.clientY - stickerGesture.startPointerY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        stickerGesture.moved = true;
      }

      const rect = stickerGesture.sheetRect;
      const pctDx = (dx / rect.width) * 100;
      const pctDy = (dy / rect.height) * 100;
      const snappedPos = snapPosition(stickerGesture.startLeft + pctDx, stickerGesture.startTop + pctDy);

      sticker.x = snappedPos.x;
      sticker.y = snappedPos.y;

      const nextSnap = { x: snappedPos.snappedX, y: snappedPos.snappedY, angle: false };
      triggerSnapHaptic(stickerGesture.lastSnap, nextSnap);
      stickerGesture.lastSnap = nextSnap;

      setSnapGuides(stickerGesture.sheet, snappedPos.snappedX, snappedPos.snappedY);
      applyStickerDomTransform(stickerGesture.container, sticker);
      syncStickerUi(false);
      return;
    }

    if (stickerGesture.mode === 'resize' && e.pointerId === stickerGesture.pointerId) {
      const currRadius = Math.hypot(e.clientX - stickerGesture.centerX, e.clientY - stickerGesture.centerY);
      const scale = currRadius / Math.max(10, stickerGesture.startRadius);
      const newWidth = Math.max(30, Math.min(250, Math.round(stickerGesture.startWidth * scale)));

      if (newWidth !== sticker.width) {
        sticker.width = newWidth;
        stickerGesture.moved = true;
      }

      applyStickerDomTransform(stickerGesture.container, sticker);
      syncStickerUi(false);
      return;
    }

    if (stickerGesture.mode === 'rotate' && e.pointerId === stickerGesture.pointerId) {
      const currAngle = Math.atan2(e.clientY - stickerGesture.centerY, e.clientX - stickerGesture.centerX) * (180 / Math.PI);
      const deltaAngle = angleDelta(currAngle, stickerGesture.startPointerAngle);
      const snappedRot = snapAngle(stickerGesture.startRotation + deltaAngle);

      if (snappedRot.value !== sticker.rotation) {
        sticker.rotation = snappedRot.value;
        stickerGesture.moved = true;
      }

      const nextSnap = { x: false, y: false, angle: snappedRot.snapped };
      triggerSnapHaptic(stickerGesture.lastSnap, nextSnap);
      stickerGesture.lastSnap = nextSnap;

      applyStickerDomTransform(stickerGesture.container, sticker);
      syncStickerUi(snappedRot.snapped);
    }
  }

  function handleGlobalStickerPointerUp(e) {
    if (!stickerGesture) return;

    activePointers.delete(e.pointerId);

    // Handle 2-finger -> 1-finger smooth downgrade back to 1-finger drag
    if (stickerGesture.mode === 'pinch' && activePointers.size === 1) {
      const sticker = findStickerById(stickerGesture.id);
      const remaining = Array.from(activePointers.values())[0];
      if (sticker && remaining) {
        stickerGesture.mode = 'drag';
        stickerGesture.sheetRect = stickerGesture.sheet.getBoundingClientRect();
        stickerGesture.startPointerX = remaining.x;
        stickerGesture.startPointerY = remaining.y;
        stickerGesture.startLeft = sticker.x;
        stickerGesture.startTop = sticker.y;
        setSnapGuides(stickerGesture.sheet, false, false);
        return;
      }
    }

    // Wait until all pointers involved in multi-touch have lifted
    if (activePointers.size > 0 && (stickerGesture.mode === 'pinch' || stickerGesture.mode === 'drag' || stickerGesture.mode === 'pending-deselect')) {
      return;
    }

    const finishedMode = stickerGesture.mode;
    const didMove = stickerGesture.moved;
    const sheet = stickerGesture.sheet;

    clearStickerGesture();
    if (sheet) setSnapGuides(sheet, false, false);

    if (finishedMode === 'pending-deselect') {
      deselectStickerInPlace();
      return;
    }

    syncStickerUi(false);
    if (didMove) {
      triggerAutoSave();
    }
  }

  /* =====================================================================
     Event Listeners Wiring
     ===================================================================== */
  DOM.coverTitleInput.addEventListener('input', (e) => {
    state.cover.title = e.target.value;
    if (state.currentPageIndex === 0) {
      if (state.cover.style === 'editorial') {
        const el = DOM.stage.querySelector('.cover-editorial-title');
        if (el) {
          const cleaned = stripYearForEditorial(e.target.value, state.year);
          el.textContent = cleaned;
          el.style.display = cleaned ? '' : 'none';
        }
      } else {
        const el = DOM.stage.querySelector('.cover-main-title');
        if (el) el.textContent = e.target.value;
      }
    }
  });

  DOM.coverSubtitleInput.addEventListener('input', (e) => {
    state.cover.subtitle = e.target.value;
    if (state.currentPageIndex === 0) {
      if (state.cover.style === 'editorial') {
        const el = DOM.stage.querySelector('.cover-editorial-subtitle');
        if (el) {
          const cleaned = stripYearForEditorial(e.target.value, state.year);
          el.textContent = cleaned;
          el.style.display = cleaned ? '' : 'none';
        }
      } else {
        const el = DOM.stage.querySelector('.cover-subtitle');
        if (el) el.textContent = e.target.value;
      }
    }
  });

  DOM.coverFooterInput.addEventListener('input', (e) => {
    state.cover.footer = e.target.value;
    if (state.currentPageIndex === 0 && state.cover.style !== 'editorial') {
      const el = DOM.stage.querySelector('.cover-footer span');
      if (el) el.textContent = e.target.value;
    }
  });

  document.querySelectorAll('#coverStyleSelector .cover-style-card').forEach(card => {
    card.addEventListener('click', () => {
      state.cover.style = card.getAttribute('data-cover-style') || 'collage';
      // 封面版型移至「版型色彩」分頁後，若正在單頁檢視其他月份，切換封面版型時自動跳回封面即時預覽效果
      if (state.viewMode === 'single' && state.currentPageIndex !== 0) {
        state.currentPageIndex = 0;
      }
      renderApp();
      triggerAutoSave();
    });
  });

  DOM.monthlyQuoteInput.addEventListener('input', (e) => {
    if (state.currentPageIndex > 0) {
      state.months[state.currentPageIndex - 1].quote = e.target.value;
      const el = DOM.stage.querySelector('.month-quote-text');
      if (el) {
        const wrapper = DOM.stage.querySelector('.month-quote-box');
        if (e.target.value.trim() === '') {
          if (wrapper) wrapper.style.display = 'none';
        } else {
          if (wrapper) wrapper.style.display = 'block';
          el.textContent = e.target.value;
        }
      } else {
        renderApp();
      }
    }
  });

  function resetSidebarContentScroll() {
    const sidebarContentEl = document.querySelector('.sidebar-content');
    if (!sidebarContentEl) return;
    if (window.innerWidth > 768) {
      sidebarContentEl.scrollTop = 0;
      return;
    }
    const sidebarTabsEl = document.querySelector('.sidebar-tabs');
    if (!sidebarTabsEl) return;
    const tabsBottom = sidebarTabsEl.getBoundingClientRect().bottom;
    const contentTop = sidebarContentEl.getBoundingClientRect().top;
    if (contentTop < tabsBottom - 2) {
      const targetY = Math.max(0, window.scrollY + (contentTop - tabsBottom));
      window.scrollTo(0, targetY);
    }
  }

  document.querySelectorAll('.sidebar-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-tab').forEach(t => {
        const isCurrent = (t === tab);
        t.classList.toggle('active', isCurrent);
        t.setAttribute('aria-selected', String(isCurrent));
      });
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      const paneId = tab.getAttribute('data-tab');
      const paneEl = document.getElementById(paneId);
      if (paneEl) paneEl.classList.add('active');
      resetSidebarContentScroll();
    });
  });

  document.querySelectorAll('.month-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      const target = pill.getAttribute('data-month-target');
      state.currentPageIndex = (target === 'cover') ? 0 : parseInt(target);
      if (state.viewMode === 'all') {
        state.viewMode = 'single';
        document.getElementById('singlePageViewBtn').classList.add('active');
        document.getElementById('allPagesViewBtn').classList.remove('active');
        syncMobilePreviewPane();
        autoFitZoom();
      }
      renderApp();
    });
  });

  let mobilePreviewMode = 'pinned'; // 'pinned' | 'expanded' | 'collapsed'
  let mobilePreviewResizeTimer = null;
  let mobileStickyRafId = null;
  let lastMobileStickyTop = null;
  const appPreviewPane = document.getElementById('appPreviewPane');
  const mobilePreviewToggleBtn = document.getElementById('mobilePreviewToggleBtn');
  const mobilePreviewExpandBtn = document.getElementById('mobilePreviewExpandBtn');

  function syncMobileStickyOffsets() {
    const root = document.documentElement;
    if (!root) return;
    if (window.innerWidth > 768) {
      if (lastMobileStickyTop !== null) {
        root.style.removeProperty('--mobile-tabs-sticky-top');
        lastMobileStickyTop = null;
      }
      return;
    }
    const headerEl = document.querySelector('.app-header');
    const headerH = headerEl ? headerEl.getBoundingClientRect().height : (window.innerWidth <= 480 ? 52 : 58);
    const previewH = appPreviewPane ? appPreviewPane.getBoundingClientRect().height : 0;
    // 減 1px 緊貼預覽區下框線，避免高解析度螢幕出現 0.5px 白縫
    const stickyTop = Math.max(0, Math.floor(headerH + previewH) - 1);
    if (stickyTop !== lastMobileStickyTop) {
      lastMobileStickyTop = stickyTop;
      root.style.setProperty('--mobile-tabs-sticky-top', `${stickyTop}px`);
    }
  }

  function trackMobileStickyDuringTransition(durationMs = 260) {
    if (window.innerWidth > 768) return;
    if (mobileStickyRafId !== null) {
      cancelAnimationFrame(mobileStickyRafId);
      mobileStickyRafId = null;
    }
    const start = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const tick = (now) => {
      syncMobileStickyOffsets();
      const elapsed = now - start;
      if (elapsed < durationMs) {
        mobileStickyRafId = requestAnimationFrame(tick);
      } else {
        mobileStickyRafId = null;
      }
    };
    mobileStickyRafId = requestAnimationFrame(tick);
  }

  if (typeof ResizeObserver === 'function') {
    const mobileStickyObserver = new ResizeObserver(() => {
      syncMobileStickyOffsets();
    });
    const headerForSticky = document.querySelector('.app-header');
    if (headerForSticky) mobileStickyObserver.observe(headerForSticky);
    if (appPreviewPane) mobileStickyObserver.observe(appPreviewPane);
  }
  if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
    window.visualViewport.addEventListener('resize', syncMobileStickyOffsets);
  }

  function syncMobilePreviewPane() {
    if (!appPreviewPane) return;
    const isCollapsed = (mobilePreviewMode === 'collapsed');
    const isExpanded = (mobilePreviewMode === 'expanded' && state.viewMode === 'single');
    const isAllView = (!isCollapsed && state.viewMode === 'all');

    appPreviewPane.classList.toggle('mobile-collapsed', isCollapsed);
    appPreviewPane.classList.toggle('mobile-expanded', isExpanded);
    appPreviewPane.classList.toggle('mobile-all-view', isAllView);

    if (mobilePreviewToggleBtn) {
      mobilePreviewToggleBtn.textContent = isCollapsed ? t('btn_mobile_expand') : t('btn_mobile_collapse');
      mobilePreviewToggleBtn.classList.toggle('active', isCollapsed);
      mobilePreviewToggleBtn.setAttribute('aria-expanded', String(!isCollapsed));
    }
    if (mobilePreviewExpandBtn) {
      mobilePreviewExpandBtn.textContent = isExpanded ? '⤡' : '⤢';
      mobilePreviewExpandBtn.classList.toggle('active', isExpanded);
      mobilePreviewExpandBtn.style.display = (isCollapsed || state.viewMode === 'all') ? 'none' : '';
    }
    syncMobileStickyOffsets();
    trackMobileStickyDuringTransition(260);
  }

  function scheduleMobilePreviewRefit() {
    if (mobilePreviewResizeTimer) clearTimeout(mobilePreviewResizeTimer);
    requestAnimationFrame(() => {
      autoFitZoom();
      renderApp();
    });
    mobilePreviewResizeTimer = setTimeout(() => {
      mobilePreviewResizeTimer = null;
      autoFitZoom();
      renderApp();
    }, 240);
  }

  if (mobilePreviewToggleBtn) {
    mobilePreviewToggleBtn.addEventListener('click', () => {
      mobilePreviewMode = (mobilePreviewMode === 'collapsed') ? 'pinned' : 'collapsed';
      syncMobilePreviewPane();
      if (mobilePreviewMode !== 'collapsed') {
        scheduleMobilePreviewRefit();
      }
    });
  }

  if (mobilePreviewExpandBtn) {
    mobilePreviewExpandBtn.addEventListener('click', () => {
      mobilePreviewMode = (mobilePreviewMode === 'expanded') ? 'pinned' : 'expanded';
      syncMobilePreviewPane();
      scheduleMobilePreviewRefit();
    });
  }

  syncMobilePreviewPane();

  document.getElementById('singlePageViewBtn').addEventListener('click', () => {
    state.viewMode = 'single';
    if (mobilePreviewMode === 'collapsed') mobilePreviewMode = 'pinned';
    document.getElementById('singlePageViewBtn').classList.add('active');
    document.getElementById('allPagesViewBtn').classList.remove('active');
    syncMobilePreviewPane();
    autoFitZoom();
    renderApp();
  });

  document.getElementById('allPagesViewBtn').addEventListener('click', () => {
    state.viewMode = 'all';
    if (mobilePreviewMode === 'collapsed') mobilePreviewMode = 'pinned';
    document.getElementById('allPagesViewBtn').classList.add('active');
    document.getElementById('singlePageViewBtn').classList.remove('active');
    syncMobilePreviewPane();
    renderApp();
  });

  DOM.prevPageBtn.addEventListener('click', () => {
    if (state.currentPageIndex > 0) {
      state.currentPageIndex--;
      state.viewMode = 'single';
      document.getElementById('singlePageViewBtn').classList.add('active');
      document.getElementById('allPagesViewBtn').classList.remove('active');
      syncMobilePreviewPane();
      renderApp();
    }
  });

  DOM.nextPageBtn.addEventListener('click', () => {
    if (state.currentPageIndex < TOTAL_MONTH_PAGES) {
      state.currentPageIndex++;
      state.viewMode = 'single';
      document.getElementById('singlePageViewBtn').classList.add('active');
      document.getElementById('allPagesViewBtn').classList.remove('active');
      syncMobilePreviewPane();
      renderApp();
    }
  });

  document.querySelectorAll('.segmented-card').forEach(card => {
    card.addEventListener('click', () => {
      state.size = card.getAttribute('data-size');
      autoFitZoom();
      renderApp();
      triggerAutoSave();
    });
  });

  document.getElementById('bleedCheckbox').addEventListener('change', (e) => {
    state.hasBleed = e.target.checked;
    renderApp();
  });

  const jkrMemorialsCheckbox = document.getElementById('jkrMemorialsCheckbox');
  if (jkrMemorialsCheckbox) {
    jkrMemorialsCheckbox.addEventListener('change', (e) => {
      state.showJkrMemorials = e.target.checked;
      renderApp();
      triggerAutoSave();
    });
  }

  const holidayRegionSelect = document.getElementById('holidayRegionSelect');
  if (holidayRegionSelect) {
    holidayRegionSelect.addEventListener('change', (e) => {
      holidayRegionTouched = true;
      state.holidayRegion = normalizeHolidayRegion(e.target.value);
      renderApp();
      triggerAutoSave();
    });
  }

  document.getElementById('zoomInBtn').addEventListener('click', () => {
    if (state.zoomFactor < 2.0) {
      const next = Math.min(2.0, parseFloat((state.zoomFactor + 0.1).toFixed(2)));
      applyStageZoom(next);
    }
  });

  document.getElementById('zoomOutBtn').addEventListener('click', () => {
    if (state.zoomFactor > 0.3) {
      const next = Math.max(0.28, parseFloat((state.zoomFactor - 0.1).toFixed(2)));
      applyStageZoom(next);
    }
  });

  if (DOM.zoomPercentBadge) {
    DOM.zoomPercentBadge.addEventListener('click', resetPreviewZoomToFit);
  }
  const mobilePinchZoomBadgeEl = document.getElementById('mobilePinchZoomBadge');
  if (mobilePinchZoomBadgeEl) {
    mobilePinchZoomBadgeEl.addEventListener('click', resetPreviewZoomToFit);
  }

  document.querySelectorAll('#layoutSelector .font-card').forEach(card => {
    card.addEventListener('click', () => {
      state.layout = card.getAttribute('data-layout');
      renderApp();
      triggerAutoSave();
    });
  });

  // Custom Mobile-Friendly Font Preview Dropdown
  function syncFontDropdownUi() {
    const options = Array.from(document.querySelectorAll('#fontSelector .font-option-item'));
    if (options.length === 0) return;

    let activeOpt = null;
    options.forEach((opt) => {
      const isActive = opt.getAttribute('data-font') === state.fontFamily;
      opt.classList.toggle('active', isActive);
      opt.setAttribute('aria-selected', String(isActive));
      if (isActive) activeOpt = opt;
    });
    if (!activeOpt) {
      activeOpt = options[0];
      activeOpt.classList.add('active');
      activeOpt.setAttribute('aria-selected', 'true');
    }

    const titleEl = document.getElementById('fontDropdownCurrentTitle');
    const sampleEl = document.getElementById('fontDropdownCurrentSample');
    const optTitle = activeOpt.querySelector('.font-option-title');
    const optSample = activeOpt.querySelector('.font-option-sample');
    if (titleEl && optTitle) titleEl.textContent = optTitle.textContent;
    if (sampleEl && optSample) {
      sampleEl.textContent = optSample.textContent;
      sampleEl.style.fontFamily = activeOpt.getAttribute('data-font') || state.fontFamily;
    }
  }

  function setFontDropdownOpen(isOpen) {
    const dropdown = document.getElementById('fontSelector');
    const trigger = document.getElementById('fontDropdownTrigger');
    if (!dropdown || !trigger) return;
    dropdown.classList.toggle('is-open', !!isOpen);
    trigger.setAttribute('aria-expanded', String(!!isOpen));
    if (isOpen) {
      const activeOpt = dropdown.querySelector('.font-option-item.active');
      if (activeOpt && typeof activeOpt.scrollIntoView === 'function') {
        activeOpt.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  const fontDropdownEl = document.getElementById('fontSelector');
  const fontDropdownTriggerEl = document.getElementById('fontDropdownTrigger');
  if (fontDropdownEl && fontDropdownTriggerEl) {
    fontDropdownTriggerEl.addEventListener('click', (e) => {
      e.stopPropagation();
      setFontDropdownOpen(!fontDropdownEl.classList.contains('is-open'));
    });

    fontDropdownEl.querySelectorAll('.font-option-item').forEach((opt) => {
      opt.addEventListener('click', () => {
        const chosenFont = opt.getAttribute('data-font');
        if (chosenFont) {
          state.fontFamily = chosenFont;
          setFontDropdownOpen(false);
          renderApp();
          triggerAutoSave();
        }
      });
    });

    fontDropdownEl.addEventListener('keydown', (e) => {
      const options = Array.from(fontDropdownEl.querySelectorAll('.font-option-item'));
      if (options.length === 0) return;
      const isOpen = fontDropdownEl.classList.contains('is-open');

      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        setFontDropdownOpen(false);
        fontDropdownTriggerEl.focus();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen) setFontDropdownOpen(true);
        const curIdx = Math.max(0, options.findIndex(o => o.getAttribute('data-font') === state.fontFamily));
        const nextIdx = e.key === 'ArrowDown'
          ? (curIdx + 1) % options.length
          : (curIdx - 1 + options.length) % options.length;
        const nextOpt = options[nextIdx];
        if (nextOpt) {
          state.fontFamily = nextOpt.getAttribute('data-font');
          renderApp();
          triggerAutoSave();
          if (typeof nextOpt.scrollIntoView === 'function') {
            nextOpt.scrollIntoView({ block: 'nearest' });
          }
        }
      }
    });

    document.addEventListener('click', (e) => {
      if (fontDropdownEl.classList.contains('is-open') && !fontDropdownEl.contains(e.target)) {
        setFontDropdownOpen(false);
      }
    });
  }

  document.querySelectorAll('.theme-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      state.theme = chip.getAttribute('data-theme');
      renderApp();
      triggerAutoSave();
    });
  });

  document.getElementById('customPrimaryColor').addEventListener('input', (e) => {
    state.customPrimaryColor = e.target.value;
    if (state.theme === 'custom') renderApp();
  });
  document.getElementById('customBgColor').addEventListener('input', (e) => {
    state.customBgColor = e.target.value;
    if (state.theme === 'custom') renderApp();
  });

  // Quick Swatches Click Interaction (項目 11)
  document.querySelectorAll('[data-swatch-primary]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const primary = btn.getAttribute('data-swatch-primary');
      const bg = btn.getAttribute('data-swatch-bg');

      state.customPrimaryColor = primary;
      state.customBgColor = bg;
      const inputPrimary = document.getElementById('customPrimaryColor');
      const inputBg = document.getElementById('customBgColor');
      if (inputPrimary) inputPrimary.value = primary;
      if (inputBg) inputBg.value = bg;

      renderApp();
      triggerAutoSave();
      showToast(t('toast_swatch_applied'));
    });
  });

  document.getElementById('weekStartSunBtn').addEventListener('click', () => {
    state.weekStart = 'sun';
    renderApp();
    triggerAutoSave();
  });
  document.getElementById('weekStartMonBtn').addEventListener('click', () => {
    state.weekStart = 'mon';
    renderApp();
    triggerAutoSave();
  });

  DOM.coverHeroMonthSelect.addEventListener('change', (e) => {
    state.cover.heroMonthIndex = parseInt(e.target.value);
    if (state.currentPageIndex === 0 || state.viewMode === 'all') renderApp();
  });

  DOM.vOffsetSlider.addEventListener('input', (e) => {
    if (state.currentPageIndex > 0) {
      const val = parseInt(e.target.value);
      state.months[state.currentPageIndex - 1].objectPositionY = val;
      DOM.vOffsetValue.textContent = val + '%';
      const bg = DOM.stage.querySelector('.sheet-photo-bg');
      if (bg) {
        bg.style.backgroundPosition = `${state.months[state.currentPageIndex - 1].objectPositionX}% ${val}%`;
        bg.style.transformOrigin = `${state.months[state.currentPageIndex - 1].objectPositionX}% ${val}%`;
      }
    }
  });

  DOM.hOffsetSlider.addEventListener('input', (e) => {
    if (state.currentPageIndex > 0) {
      const val = parseInt(e.target.value);
      state.months[state.currentPageIndex - 1].objectPositionX = val;
      DOM.hOffsetValue.textContent = val + '%';
      const bg = DOM.stage.querySelector('.sheet-photo-bg');
      if (bg) {
        bg.style.backgroundPosition = `${val}% ${state.months[state.currentPageIndex - 1].objectPositionY}%`;
        bg.style.transformOrigin = `${val}% ${state.months[state.currentPageIndex - 1].objectPositionY}%`;
      }
    }
  });

  DOM.photoZoomSlider.addEventListener('input', (e) => {
    if (state.currentPageIndex > 0) {
      const val = parseInt(e.target.value);
      state.months[state.currentPageIndex - 1].photoZoom = val;
      DOM.photoZoomValue.textContent = val + '%';
      const bg = DOM.stage.querySelector('.sheet-photo-bg');
      if (bg) {
        bg.style.transform = `scale(${val / 100})`;
      }
    }
  });

  document.getElementById('applyInspirationalQuoteBtn').addEventListener('click', () => {
    if (state.currentPageIndex > 0) {
      const quotePool = getDefaultQuotes(currentLang);
      const rand = quotePool[Math.floor(Math.random() * quotePool.length)];
      state.months[state.currentPageIndex - 1].quote = rand;
      DOM.monthlyQuoteInput.value = rand;
      renderApp();
      triggerAutoSave();
    }
  });

  document.getElementById('quoteInspirationSelect').addEventListener('change', (e) => {
    const val = e.target.value;
    if (!val) return;
    if (state.currentPageIndex > 0) {
      state.months[state.currentPageIndex - 1].quote = val;
      DOM.monthlyQuoteInput.value = val;
      renderApp();
      triggerAutoSave();
    }
    e.target.selectedIndex = 0;
  });

  document.getElementById('clearQuoteBtn').addEventListener('click', () => {
    if (state.currentPageIndex > 0) {
      state.months[state.currentPageIndex - 1].quote = '';
      DOM.monthlyQuoteInput.value = '';
      renderApp();
      triggerAutoSave();
    }
  });

  function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (window.innerWidth <= 768);
  }

  /* =====================================================================
     Unified 3-Tier Smart Face Detection & Framing Engine (#F1-#F6)
     Tier 1: MediaPipe BlazeFace WASM AI (lazy-loaded, tilted/profile/stage-lit)
     Tier 2: Native Browser FaceDetector API (hardware accelerated where supported)
     Tier 3: Tuned tracking.js Viola-Jones (100% offline / file:// fallback)
     ===================================================================== */
  const MEDIAPIPE_VISION_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const MEDIAPIPE_FACE_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
  const FACE_DETECT_MAX_SIDE = 400;

  let mediapipeFaceDetector = null;
  let mediapipeFaceDetectorPromise = null;
  let mediapipeUnavailable = false;

  function withTimeout(promise, ms, fallbackValue = null) {
    return new Promise((resolve) => {
      let finished = false;
      const timer = setTimeout(() => {
        if (!finished) {
          finished = true;
          resolve(fallbackValue);
        }
      }, ms);
      Promise.resolve(promise).then(
        (val) => {
          if (!finished) {
            finished = true;
            clearTimeout(timer);
            resolve(val);
          }
        },
        () => {
          if (!finished) {
            finished = true;
            clearTimeout(timer);
            resolve(fallbackValue);
          }
        }
      );
    });
  }

  async function getMediaPipeFaceDetector() {
    if (mediapipeFaceDetector) return mediapipeFaceDetector;
    if (mediapipeUnavailable) return null;
    // file:// 或離線環境略過遠端 WASM 載入，直接交由原生 API 或 tracking.js 離線處理
    if (typeof location !== 'undefined' && location.protocol === 'file:') {
      mediapipeUnavailable = true;
      return null;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return null;
    }
    if (!mediapipeFaceDetectorPromise) {
      mediapipeFaceDetectorPromise = withTimeout((async () => {
        const visionPkg = await import(`${MEDIAPIPE_VISION_CDN}/vision_bundle.mjs`);
        const FilesetResolver = visionPkg.FilesetResolver;
        const FaceDetector = visionPkg.FaceDetector;
        if (!FilesetResolver || !FaceDetector) {
          throw new Error('MediaPipe exports unavailable');
        }
        const vision = await FilesetResolver.forVisionTasks(`${MEDIAPIPE_VISION_CDN}/wasm`);
        const detector = await FaceDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MEDIAPIPE_FACE_MODEL_URL,
            delegate: 'CPU' // CPU WASM 避免搶佔 300 DPI Canvas / Safari WebGL 上下文
          },
          runningMode: 'IMAGE',
          minDetectionConfidence: 0.45
        });
        mediapipeFaceDetector = detector;
        return detector;
      })(), 8000, null).then((det) => {
        if (!det) {
          mediapipeUnavailable = true;
          mediapipeFaceDetectorPromise = null;
        }
        return det;
      });
    }
    return mediapipeFaceDetectorPromise;
  }

  async function detectFacesWithMediaPipe(canvas) {
    const detector = await getMediaPipeFaceDetector();
    if (!detector || typeof detector.detect !== 'function') return [];
    try {
      const result = detector.detect(canvas);
      const detections = result && Array.isArray(result.detections) ? result.detections : [];
      return detections
        .map((d) => {
          const bb = d && d.boundingBox;
          if (!bb) return null;
          const score = d.categories && d.categories[0] && typeof d.categories[0].score === 'number'
            ? d.categories[0].score
            : 0.8;
          return {
            x: bb.originX,
            y: bb.originY,
            width: bb.width,
            height: bb.height,
            score
          };
        })
        .filter(Boolean);
    } catch (_) {
      return [];
    }
  }

  async function detectFacesWithNativeApi(canvas) {
    if (typeof window === 'undefined' || typeof window.FaceDetector !== 'function') return [];
    try {
      const nativeDetector = new window.FaceDetector({ fastMode: false, maxDetectedFaces: 6 });
      const faces = await withTimeout(nativeDetector.detect(canvas), 2000, []);
      if (!Array.isArray(faces)) return [];
      return faces
        .map((f) => {
          const bb = f && f.boundingBox;
          if (!bb) return null;
          return {
            x: bb.x,
            y: bb.y,
            width: bb.width,
            height: bb.height,
            score: 0.85
          };
        })
        .filter(Boolean);
    } catch (_) {
      return [];
    }
  }

  function detectFacesWithTrackingJs(imageData, detectW, detectH) {
    return new Promise((resolve) => {
      if (typeof tracking === 'undefined' || !tracking.ViolaJones || !tracking.ViolaJones.classifiers || !tracking.ViolaJones.classifiers.face) {
        resolve([]);
        return;
      }
      let settled = false;
      const done = (faces) => {
        if (!settled) {
          settled = true;
          resolve(Array.isArray(faces) ? faces : []);
        }
      };
      try {
        const tracker = new tracking.ObjectTracker('face');
        // #F2: 調降初始縮放與步長（原 initialScale=4 在 400px 圖上漏抓 <96px 半身／雙人臉）
        tracker.setInitialScale(1.6);
        tracker.setStepSize(1.5);
        tracker.setEdgesDensity(0.1);
        tracker.on('track', (event) => {
          const list = event && Array.isArray(event.data) ? event.data : [];
          done(list.map(f => ({ x: f.x, y: f.y, width: f.width, height: f.height, score: 0.7 })));
        });
        tracker.track(imageData.data, detectW, detectH);
        // #F4: 防止極端情況未觸發 'track' 事件導致 Promise 永不結束
        done([]);
      } catch (_) {
        done([]);
      }
    });
  }

  function computeFallbackFocus(imgW, imgH) {
    // 直圖未偵測到人臉時設較低 objectPositionY（12%）保留上方頭頂留白，讓主體往下移離頂邊
    const isVertical = imgH > imgW;
    return {
      objectPositionX: 50,
      objectPositionY: isVertical ? 12 : 50,
      photoZoom: 100,
      detectedFaces: 0,
      engine: 'fallback'
    };
  }

  function computeSmartFocusFromFaces(rawFaces, detectW, detectH, imgW, imgH, engine = 'ai', targetContext = null) {
    if (!Array.isArray(rawFaces) || rawFaces.length === 0 || !detectW || !detectH) {
      return computeFallbackFocus(imgW, imgH);
    }

    // #F1: 過濾無效框、極小背景誤判雜訊與異常長寬比
    const minFaceW = Math.max(16, detectW * 0.065);
    const minFaceH = Math.max(16, detectH * 0.065);
    const validFaces = rawFaces
      .map((f) => {
        const x = Math.max(0, Math.min(detectW, Number(f.x) || 0));
        const y = Math.max(0, Math.min(detectH, Number(f.y) || 0));
        const width = Math.max(0, Math.min(detectW - x, Number(f.width) || 0));
        const height = Math.max(0, Math.min(detectH - y, Number(f.height) || 0));
        const score = typeof f.score === 'number' ? f.score : 0.75;
        return { x, y, width, height, score, area: width * height };
      })
      .filter((f) => {
        if (f.width < minFaceW || f.height < minFaceH) return false;
        if (f.score < 0.4) return false;
        const aspect = f.width / f.height;
        return aspect >= 0.55 && aspect <= 1.85;
      });

    if (validFaces.length === 0) {
      return computeFallbackFocus(imgW, imgH);
    }

    // 僅保留主要人物（面積達最大人臉 35% 以上），剔除背景路人與角落雜訊
    const maxArea = Math.max(...validFaces.map(f => f.area));
    const primaryFaces = validFaces
      .filter(f => f.area >= maxArea * 0.35)
      .sort((a, b) => b.area - a.area)
      .slice(0, 4);

    // #F1: 單人取主角中心；雙人／多人合照取所有主角人臉的聯集包圍盒中心，不再把右側人物切出畫面
    const minX = Math.min(...primaryFaces.map(f => f.x));
    const maxX = Math.max(...primaryFaces.map(f => f.x + f.width));
    const minY = Math.min(...primaryFaces.map(f => f.y));
    const maxY = Math.max(...primaryFaces.map(f => f.y + f.height));
    const groupW = maxX - minX;
    const groupH = maxY - minY;

    const fx = (minX + groupW * 0.5) / detectW;
    const fy = (minY + groupH * 0.5) / detectH;

    // 依實際照片畫框比例反解 CSS background-position 公式：
    //   visibleFramePos = (f - p * (1 - r)) / r  =>  p = (f - targetFrame * r) / (1 - r)
    // 將人臉中心精準下移至畫框中央偏下（targetFrameY = 0.54~0.58），徹底遠離頂邊與 15mm 線圈打孔區
    const size = (targetContext && targetContext.size) || state.size || 'portrait';
    const layout = (targetContext && targetContext.layout) || state.layout || 'classic';
    const spec = PRINT_SPECS[size] || PRINT_SPECS.portrait;
    const slot = getMonthPhotoSlotMm(spec, size, layout);
    const dstRatio = (slot && slot.wMm && slot.hMm) ? (slot.wMm / slot.hMm) : (110 / 75);
    const imgRatio = (imgW && imgH) ? (imgW / imgH) : (detectW / detectH);

    let pctX = 50;
    if (imgRatio > dstRatio * 1.01) {
      const rx = dstRatio / imgRatio;
      const px = (fx - 0.50 * rx) / (1 - rx);
      pctX = Math.max(0, Math.min(100, Math.round(px * 100)));
    } else {
      pctX = Math.max(0, Math.min(100, Math.round(fx * 100)));
    }

    const isBoundTopEdge = (size !== 'postcard') && (layout !== 'polaroid');
    const targetFrameY = (size === 'landscape' && layout === 'classic')
      ? 0.58
      : (isBoundTopEdge ? 0.54 : 0.50);

    let pctY = 50;
    if (imgRatio < dstRatio * 0.99) {
      const ry = imgRatio / dstRatio;
      const py = (fy - targetFrameY * ry) / (1 - ry);
      pctY = Math.max(0, Math.min(100, Math.round(py * 100)));
    } else {
      pctY = Math.max(0, Math.min(100, Math.round((fy - 0.08) * 100)));
    }

    return {
      objectPositionX: pctX,
      objectPositionY: pctY,
      photoZoom: 100,
      detectedFaces: primaryFaces.length,
      engine
    };
  }

  function detectPhotoFocusAsync(dataUrl, targetContext = null) {
    return new Promise((resolve) => {
      if (!dataUrl) {
        resolve({ objectPositionX: 50, objectPositionY: 50, photoZoom: 100, detectedFaces: 0, engine: 'fallback' });
        return;
      }
      const img = new Image();
      img.onload = async () => {
        const imgW = img.naturalWidth || img.width || 1;
        const imgH = img.naturalHeight || img.height || 1;
        // #F2: 改以「最長邊上限 400px」縮放偵測畫布，長直圖運算速度更穩定
        const scale = Math.min(1, FACE_DETECT_MAX_SIDE / Math.max(imgW, imgH));
        const detectW = Math.max(1, Math.round(imgW * scale));
        const detectH = Math.max(1, Math.round(imgH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = detectW;
        canvas.height = detectH;

        try {
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, detectW, detectH);

          // Tier 1 (#F6): MediaPipe BlazeFace WASM AI
          let rawFaces = await detectFacesWithMediaPipe(canvas);
          let engine = 'mediapipe';

          // Tier 2 (#F5): Native Browser FaceDetector API
          if (rawFaces.length === 0) {
            rawFaces = await detectFacesWithNativeApi(canvas);
            engine = 'native';
          }

          // Tier 3 (#F2): Tuned tracking.js Offline Fallback
          if (rawFaces.length === 0) {
            const imageData = ctx.getImageData(0, 0, detectW, detectH);
            rawFaces = await detectFacesWithTrackingJs(imageData, detectW, detectH);
            engine = 'tracking';
          }

          resolve(computeSmartFocusFromFaces(rawFaces, detectW, detectH, imgW, imgH, engine, targetContext));
        } catch (_) {
          resolve(computeFallbackFocus(imgW, imgH));
        } finally {
          canvas.width = 0;
          canvas.height = 0;
        }
      };
      img.onerror = () => resolve({ objectPositionX: 50, objectPositionY: 50, photoZoom: 100, detectedFaces: 0, engine: 'fallback' });
      img.src = dataUrl;
    });
  }

  // #F4: 單張／拖曳上傳統一共用 detectPhotoFocusAsync，消除重複實作並補齊 onerror／initialPosition／isSilent 防護
  function autoDetectFace(base64OrUrl, monthIndex, isSilent = false, callback = null) {
    detectPhotoFocusAsync(base64OrUrl, { size: state.size, layout: state.layout })
      .then((focus) => {
        const targetMonth = state.months[monthIndex];
        if (targetMonth) {
          targetMonth.objectPositionX = focus.objectPositionX;
          targetMonth.objectPositionY = focus.objectPositionY;
          targetMonth.photoZoom = focus.photoZoom || 100;
          targetMonth.initialPositionX = focus.objectPositionX;
          targetMonth.initialPositionY = focus.objectPositionY;
          targetMonth.initialZoom = focus.photoZoom || 100;
        }

        if (state.currentPageIndex === monthIndex + 1) {
          DOM.vOffsetSlider.value = focus.objectPositionY;
          DOM.vOffsetValue.textContent = focus.objectPositionY + '%';
          DOM.hOffsetSlider.value = focus.objectPositionX;
          DOM.hOffsetValue.textContent = focus.objectPositionX + '%';
          DOM.photoZoomSlider.value = 100;
          DOM.photoZoomValue.textContent = '100%';
        }

        if (!isSilent) renderApp();
      })
      .catch(() => {
        if (!isSilent) renderApp();
      })
      .finally(() => {
        if (callback) callback();
      });
  }

  function resizeImage(file, maxSide, callback, options = {}) {
    if (!isSupportedImageFile(file)) {
      showToast(t('toast_unsupported_img'));
      if (typeof options.onError === 'function') options.onError(new Error('Unsupported image format'));
      return;
    }

    const img = new Image();
    const blobUrl = URL.createObjectURL(file);
    const keepAlpha = !!options.preserveAlpha && (
      ['image/png', 'image/webp', 'image/gif'].includes((file.type || '').toLowerCase()) ||
      /\.(png|webp|gif)$/i.test(file.name || '')
    );

    img.onload = function() {
      let width = img.width;
      let height = img.height;

      if (width > maxSide || height > maxSide) {
        if (width > height) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      // 強制經由 Canvas 重新編碼，確保自動清除相片 EXIF 與 GPS 拍攝定位資訊（#P3/#P5: 採用 0.96 高品質減少壓縮損失）
      const dataUrl = keepAlpha
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', 0.96);
      canvas.width = 0;
      canvas.height = 0;
      URL.revokeObjectURL(blobUrl);
      callback(dataUrl);
    };

    img.onerror = function() {
      URL.revokeObjectURL(blobUrl);
      // P3: 不退回未去 EXIF 的原始 FileReader 檔案，改提示使用者轉存標準圖片格式
      showToast(t('toast_decode_failed'));
      if (typeof options.onError === 'function') options.onError(new Error('Failed to decode image'));
    };

    img.src = blobUrl;
  }

  // Single Photo Upload
  document.getElementById('singlePhotoInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // 允許重新選取同一張圖片
    if (file && state.currentPageIndex > 0) {
      if (!isSupportedImageFile(file)) {
        showToast(t('toast_select_img_file'));
        return;
      }
      const idx = state.currentPageIndex - 1;
      const maxDim = getPhotoUploadMaxDim(); // 300 DPI high-res cap
      resizeImage(file, maxDim, (resizedBase64) => {
        state.months[idx].photo = resizedBase64;
        autoDetectFace(resizedBase64, idx, false, () => {
          triggerAutoSave();
        });
      });
    }
  });

  document.getElementById('resetCurrentPhotoBtn').addEventListener('click', () => {
    if (state.currentPageIndex > 0) {
      const idx = state.currentPageIndex - 1;
      const monthData = state.months[idx];
      const targetX = monthData.initialPositionX !== undefined ? monthData.initialPositionX : 50;
      const targetY = monthData.initialPositionY !== undefined ? monthData.initialPositionY : 50;
      const targetZoom = monthData.initialZoom !== undefined ? monthData.initialZoom : 100;

      monthData.objectPositionX = targetX;
      monthData.objectPositionY = targetY;
      monthData.photoZoom = targetZoom;

      renderApp();
      triggerAutoSave();
      showToast(t('toast_photo_reset'));
    }
  });

  let isBatchUploading = false;

  function isSupportedImageFile(file) {
    if (!file) return false;
    const mime = (file.type || '').toLowerCase();
    const name = file.name || '';
    // S3: 明確排除 SVG（避免向量檔夾帶指令碼風險）
    if (mime === 'image/svg+xml' || /\.svg$/i.test(name)) return false;
    if (mime) return mime.startsWith('image/');
    return /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(name);
  }

  const batchUploadBtn = document.getElementById('batchUploadBtn');
  const batchUploadInput = document.getElementById('batchUploadInput');
  if (batchUploadBtn && batchUploadInput) {
    batchUploadBtn.addEventListener('click', () => {
      if (isBatchUploading || isQuickPdfRunning || isExporting) {
        showToast(t('toast_processing_busy'));
        return;
      }
      batchUploadInput.click();
    });
  }

  if (batchUploadInput) {
    batchUploadInput.addEventListener('change', async (e) => {
      const allFiles = Array.from(e.target.files || []);
      e.target.value = '';
      if (allFiles.length === 0) return;

      if (isBatchUploading || isQuickPdfRunning || isExporting) {
        showToast(t('toast_processing_busy'));
        return;
      }

      const imageFiles = allFiles.filter(isSupportedImageFile);
      if (imageFiles.length === 0) {
        showToast(t('toast_batch_no_img'));
        return;
      }

      const selectedFiles = imageFiles.slice(0, TOTAL_MONTH_PAGES);
      const skippedNonImages = allFiles.length - imageFiles.length;
      if (skippedNonImages > 0) {
        showToast(t('toast_batch_skipped', { skipped: skippedNonImages, count: selectedFiles.length }));
      } else if (imageFiles.length > TOTAL_MONTH_PAGES) {
        showToast(t('toast_batch_trimmed', { count: TOTAL_MONTH_PAGES }));
      }

      isBatchUploading = true;
      const spinner = document.getElementById('loadingSpinnerOverlay');
      const spinnerTitle = document.getElementById('loadingOverlayTitle');
      const progressText = document.getElementById('loadingOverlayProgress');
      if (spinnerTitle) spinnerTitle.textContent = t('loading_batch_title');
      if (spinner) {
        spinner.style.display = 'flex';
        spinner.classList.add('open');
      }

      let importedCount = 0;
      let failedCount = 0;

      try {
        const maxDim = getPhotoUploadMaxDim();
        // 逐張壓縮與人臉對焦並立即釋放畫布記憶體，避免手機瀏覽器 OOM 閃退
        for (let i = 0; i < selectedFiles.length; i++) {
          if (progressText) {
            progressText.textContent = t('loading_batch_progress', { current: i + 1, total: selectedFiles.length });
          }
          try {
            const resizedBase64 = await resizeImageAsync(selectedFiles[i], maxDim);
            const focus = await detectPhotoFocusAsync(resizedBase64);
            const prevPhoto = state.months[i].photo;
            state.months[i].photo = resizedBase64;
            if (prevPhoto && prevPhoto !== resizedBase64) {
              releaseObjectUrl(prevPhoto);
            }
            state.months[i].objectPositionX = focus.objectPositionX;
            state.months[i].objectPositionY = focus.objectPositionY;
            state.months[i].photoZoom = focus.photoZoom;
            state.months[i].initialPositionX = focus.objectPositionX;
            state.months[i].initialPositionY = focus.objectPositionY;
            state.months[i].initialZoom = focus.photoZoom;
            importedCount++;
          } catch (fileErr) {
            console.warn(`Batch upload photo #${i + 1} failed:`, fileErr);
            failedCount++;
          }
        }

        if (importedCount > 0) {
          renderApp();
          triggerAutoSave();
          if (failedCount > 0) {
            showToast(t('toast_batch_partial', { imported: importedCount, failed: failedCount }));
          } else {
            showToast(t('toast_batch_done', { imported: importedCount }));
          }
        } else {
          showToast(t('toast_batch_failed'));
        }
      } finally {
        if (spinnerTitle) spinnerTitle.textContent = t('loading_pdf_title');
        if (spinner) {
          spinner.classList.remove('open');
          setTimeout(() => {
            if (!spinner.classList.contains('open')) {
              spinner.style.display = 'none';
            }
          }, 200);
        }
        isBatchUploading = false;
      }
    });
  }

  /* =====================================================================
     Super Button: 1-Click Default PDF Pipeline (12 Photos -> Instant PDF)
     ===================================================================== */
  function resizeImageAsync(file, maxSide) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const blobUrl = URL.createObjectURL(file);

      img.onload = () => {
        try {
          let width = img.width;
          let height = img.height;
          if (width > maxSide || height > maxSide) {
            if (width > height) {
              height = Math.round((height * maxSide) / width);
              width = maxSide;
            } else {
              width = Math.round((width * maxSide) / height);
              height = maxSide;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.96);
          canvas.width = 0;
          canvas.height = 0;
          URL.revokeObjectURL(blobUrl);
          resolve(dataUrl);
        } catch (err) {
          URL.revokeObjectURL(blobUrl);
          reject(err);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(blobUrl);
        // P3: 拒絕無法經 Canvas 重繪去除 EXIF 的檔案，避免未清理的原始檔留存於本機
        reject(new Error(t('err_decode_async')));
      };

      img.src = blobUrl;
    });
  }

  let isQuickPdfRunning = false;
  let pendingQuickPdfBlobUrl = null;
  const quickPdfReadyModal = document.getElementById('quickPdfReadyModal');
  const quickPdfFallbackLink = document.getElementById('quickPdfFallbackLink');
  const closeQuickPdfReadyBtn = document.getElementById('closeQuickPdfReadyBtn');

  function closeQuickPdfReadyModal() {
    if (quickPdfReadyModal) quickPdfReadyModal.classList.remove('open');
    if (pendingQuickPdfBlobUrl) {
      const urlToRevoke = pendingQuickPdfBlobUrl;
      pendingQuickPdfBlobUrl = null;
      setTimeout(() => URL.revokeObjectURL(urlToRevoke), 5000);
    }
  }

  if (closeQuickPdfReadyBtn) {
    closeQuickPdfReadyBtn.addEventListener('click', closeQuickPdfReadyModal);
  }
  if (quickPdfReadyModal) {
    quickPdfReadyModal.addEventListener('click', (e) => {
      if (e.target === quickPdfReadyModal) closeQuickPdfReadyModal();
    });
  }

  function showQuickPdfReadyModal(blobUrl, filename, customTitle = null) {
    if (!quickPdfReadyModal || !quickPdfFallbackLink) return;
    if (pendingQuickPdfBlobUrl && pendingQuickPdfBlobUrl !== blobUrl) {
      URL.revokeObjectURL(pendingQuickPdfBlobUrl);
    }
    pendingQuickPdfBlobUrl = blobUrl;
    const titleEl = document.getElementById('pdfReadyModalTitle');
    if (titleEl) titleEl.textContent = customTitle || t('pdf_ready_default_title');
    quickPdfFallbackLink.href = blobUrl;
    quickPdfFallbackLink.download = filename;
    quickPdfReadyModal.classList.add('open');
  }

  const quickPdfIntroModal = document.getElementById('quickPdfIntroModal');
  const closeQuickPdfIntroBtn = document.getElementById('closeQuickPdfIntroBtn');
  const confirmQuickPdfUploadBtn = document.getElementById('confirmQuickPdfUploadBtn');
  const quickPdfUploadInput = document.getElementById('quickPdfUploadInput');
  const quickPdfBtn = document.getElementById('quickPdfBtn');

  function closeQuickPdfIntroModal() {
    if (quickPdfIntroModal) quickPdfIntroModal.classList.remove('open');
  }

  if (quickPdfBtn) {
    quickPdfBtn.addEventListener('click', () => {
      if (isBatchUploading || isQuickPdfRunning || isExporting) {
        showToast(t('toast_processing_busy'));
        return;
      }
      if (quickPdfIntroModal) {
        quickPdfIntroModal.classList.add('open');
      } else if (quickPdfUploadInput) {
        quickPdfUploadInput.click();
      }
    });
  }

  if (closeQuickPdfIntroBtn) {
    closeQuickPdfIntroBtn.addEventListener('click', closeQuickPdfIntroModal);
  }
  if (quickPdfIntroModal) {
    quickPdfIntroModal.addEventListener('click', (e) => {
      if (e.target === quickPdfIntroModal) closeQuickPdfIntroModal();
    });
  }
  if (confirmQuickPdfUploadBtn && quickPdfUploadInput) {
    confirmQuickPdfUploadBtn.addEventListener('click', () => {
      closeQuickPdfIntroModal();
      quickPdfUploadInput.click();
    });
  }

  if (quickPdfUploadInput) {
    quickPdfUploadInput.addEventListener('change', async (e) => {
      const allFiles = Array.from(e.target.files || []);
      e.target.value = ''; // 允許重新選取同一組照片

      if (allFiles.length === 0) return;

      if (isBatchUploading || isQuickPdfRunning || isExporting) {
        showToast(t('toast_processing_busy'));
        return;
      }

      const imageFiles = allFiles.filter(isSupportedImageFile);
      if (imageFiles.length < TOTAL_MONTH_PAGES) {
        showToast(t('toast_quick_need_12', { count: imageFiles.length }));
        return;
      }

      const selectedFiles = imageFiles.slice(0, TOTAL_MONTH_PAGES);
      if (imageFiles.length > TOTAL_MONTH_PAGES) {
        showToast(t('toast_quick_trimmed', { count: TOTAL_MONTH_PAGES }));
      }

      isQuickPdfRunning = true;
      if (quickPdfBtn) quickPdfBtn.classList.add('is-busy');

      const spinner = document.getElementById('loadingSpinnerOverlay');
      const spinnerTitle = document.getElementById('loadingOverlayTitle');
      const progressText = document.getElementById('loadingOverlayProgress');
      if (spinnerTitle) spinnerTitle.textContent = t('loading_pdf_title');
      if (spinner) {
        spinner.style.display = 'flex';
        spinner.classList.add('open');
      }

      try {
        const maxDim = getPhotoUploadMaxDim();
        const quickMonths = [];

        // 逐張處理照片並立即釋放暫存畫布，避免手機瀏覽器記憶體爆表
        for (let i = 0; i < TOTAL_MONTH_PAGES; i++) {
          if (progressText) {
            progressText.textContent = t('loading_quick_photo_progress', { current: i + 1, total: TOTAL_MONTH_PAGES });
          }
          const resizedBase64 = await resizeImageAsync(selectedFiles[i], maxDim);
          const focus = await detectPhotoFocusAsync(resizedBase64, { size: 'portrait', layout: 'classic' });
          quickMonths.push({
            month: i + 1,
            photo: resizedBase64,
            quote: '',
            objectPositionX: focus.objectPositionX,
            objectPositionY: focus.objectPositionY,
            photoZoom: focus.photoZoom
          });
        }

        const defaultQuickState = {
          year: 2027,
          hasBleed: false,
          showJkrMemorials: true,
          holidayRegion: holidayRegionTouched ? state.holidayRegion : (currentLang === 'zh' ? 'tw' : 'none'),
          lang: currentLang,
          size: 'portrait',
          fontFamily: "'Huninn', sans-serif",
          theme: 'minimal',
          weekStart: 'sun',
          layout: 'classic',
          cover: {
            title: '',
            subtitle: '',
            footer: '',
            heroMonthIndex: DEFAULT_COVER_HERO_MONTH_INDEX
          },
          months: quickMonths,
          customMemorials: [],
          stickers: []
        };

        await CalendarExportEngine.exportDirectPdf(
          (current, total) => {
            if (progressText) {
              progressText.textContent = t('loading_quick_pdf_progress', { current, total });
            }
          },
          {
            srcState: defaultQuickState,
            qualityMode: 'lossless',
            filename: '2027_JKR_Calendar_QUICK_PRINT_PNG.pdf',
            renderOptions: {
              hideEditableCoverText: true,
              hideMonthlyQuotes: true
            },
            onIosPopupBlocked: (url, fname) => showQuickPdfReadyModal(url, fname, t('pdf_ready_quick_title'))
          }
        );

        showToast(t('toast_quick_done'));
      } catch (err) {
        console.error('Quick PDF error:', err);
        showToast(t('toast_quick_failed'));
      } finally {
        if (spinner) {
          spinner.classList.remove('open');
          setTimeout(() => {
            if (!spinner.classList.contains('open')) {
              spinner.style.display = 'none';
            }
          }, 200);
        }
        if (quickPdfBtn) quickPdfBtn.classList.remove('is-busy');
        isQuickPdfRunning = false;
      }
    });
  }

  // Export Modal Actions (含印前有效 DPI 健檢與無損/輕量品質切換)
  const pdfModal = document.getElementById('pdfModal');
  const pdfQualityGroup = document.getElementById('pdfQualityGroup');
  const pdfDpiCheckBanner = document.getElementById('pdfDpiCheckBanner');
  let pdfDpiAuditSeq = 0;

  function getSelectedPdfQualityMode() {
    const checked = document.querySelector('input[name="pdfQualityMode"]:checked');
    return checked && checked.value === 'lightweight' ? 'lightweight' : 'lossless';
  }

  if (pdfQualityGroup) {
    pdfQualityGroup.addEventListener('change', () => {
      const mode = getSelectedPdfQualityMode();
      pdfQualityGroup.querySelectorAll('.pdf-quality-option').forEach(opt => {
        opt.classList.toggle('is-active', opt.getAttribute('data-quality') === mode);
      });
    });
  }

  async function refreshPdfDpiAuditBanner() {
    if (!pdfDpiCheckBanner) return;
    const seq = ++pdfDpiAuditSeq;
    pdfDpiCheckBanner.className = 'pdf-dpi-banner is-checking';
    pdfDpiCheckBanner.textContent = t('pdf_dpi_checking');

    const { lowDpi, unloaded } = await auditCalendarPrintDpi(state);
    if (seq !== pdfDpiAuditSeq) return; // 避免過期非同步結果蓋掉最新檢查

    if (lowDpi.length === 0 && unloaded.length === 0) {
      pdfDpiCheckBanner.className = 'pdf-dpi-banner is-ok';
      pdfDpiCheckBanner.textContent = t('pdf_dpi_ok');
      return;
    }

    const sep = currentLang === 'zh' ? '、' : ', ';
    const partSep = currentLang === 'zh' ? '；' : '; ';
    const parts = [];
    if (lowDpi.length > 0) {
      const listStr = lowDpi
        .map(item => t('pdf_dpi_low_item', { month: item.month, monthName: getMonthShortName(item.month), dpi: item.dpi }))
        .join(sep);
      parts.push(t('pdf_dpi_low_part', { list: listStr }));
    }
    if (unloaded.length > 0) {
      const failStr = unloaded
        .map(item => (currentLang === 'zh' ? `${item.month}月` : getMonthShortName(item.month)))
        .join(sep);
      parts.push(t('pdf_dpi_unloaded_part', { list: failStr }));
    }
    pdfDpiCheckBanner.className = 'pdf-dpi-banner is-warn';
    pdfDpiCheckBanner.textContent = t('pdf_dpi_warn', { detail: parts.join(partSep) });
  }

  const exportPdfBtnEl = document.getElementById('exportPdfBtn');
  if (exportPdfBtnEl) {
    exportPdfBtnEl.addEventListener('click', () => {
      if (pdfModal) pdfModal.classList.add('open');
      refreshPdfDpiAuditBanner();
    });
  }
  const closeModalBtnEl = document.getElementById('closeModalBtn');
  if (closeModalBtnEl) {
    closeModalBtnEl.addEventListener('click', () => {
      if (pdfModal) pdfModal.classList.remove('open');
    });
  }
  if (pdfModal) {
    pdfModal.addEventListener('click', (e) => {
      if (e.target === pdfModal) pdfModal.classList.remove('open');
    });
  }

  const downloadPdfDirectBtnEl = document.getElementById('downloadPdfDirectBtn');
  if (downloadPdfDirectBtnEl) downloadPdfDirectBtnEl.addEventListener('click', async () => {
    const qualityMode = getSelectedPdfQualityMode();
    const isLossless = qualityMode === 'lossless';
    pdfModal.classList.remove('open');
    const btn = document.getElementById('downloadPdfDirectBtn');
    btn.disabled = true;

    const spinner = document.getElementById('loadingSpinnerOverlay');
    const spinnerTitle = document.getElementById('loadingOverlayTitle');
    if (spinnerTitle) spinnerTitle.textContent = isLossless ? t('loading_pdf_print_title') : t('loading_pdf_lite_title');
    if (spinner) {
      spinner.style.display = 'flex';
      spinner.classList.add('open');
    }

    try {
      await CalendarExportEngine.exportDirectPdf(
        (current, total) => {
          btn.textContent = t('btn_generating_progress', { current, total });
          const progressText = document.getElementById('loadingOverlayProgress');
          if (progressText) {
            progressText.textContent = isLossless
              ? t('loading_render_png', { current, total })
              : t('loading_render_jpg', { current, total });
          }
        },
        {
          qualityMode,
          onIosPopupBlocked: (url, fname) => showQuickPdfReadyModal(url, fname, t('pdf_ready_print_title'))
        }
      );
      showToast(isLossless ? t('toast_pdf_done_png') : t('toast_pdf_done_jpg'));
    } catch (err) {
      console.error('PDF generation error:', err);
      showToast(t('toast_pdf_fallback_print'));
      CalendarExportEngine.triggerNativePrint();
    } finally {
      if (spinner) {
        spinner.classList.remove('open');
        setTimeout(() => {
          if (!spinner.classList.contains('open')) {
            spinner.style.display = 'none';
          }
        }, 200);
      }
      btn.textContent = t('btn_download_pdf');
      btn.disabled = false;
    }
  });

  const PRESET_EMOJIS = [
    '🎂', '⭐', '❤️', '🎉', '✨', '🐾', '🌸', '🎁',
    '📸', '🎶', '🍀', '🦮', '🦋', '💜', '🩶', '🐻',
    '🍮', '🌶️', '🫑', '🍅', '💅', '✌️', '🥚', '🍳'
  ];

  function initQuickEmojiPickers() {
    const c1 = document.getElementById('quickEmojiContainer');
    if (c1) {
      c1.innerHTML = PRESET_EMOJIS.map(em => `<button type="button" class="btn btn-sm btn-outline quick-emoji-btn" style="width: 32px; height: 32px; padding: 0; display: flex; align-items: center; justify-content: center; font-size: 14px; line-height: 1; flex-shrink: 0; border-radius: var(--radius-sm);">${em}</button>`).join('');
      c1.querySelectorAll('.quick-emoji-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          DOM.newMemorialEmoji.value = btn.textContent;
        });
      });
    }
    const c2 = document.getElementById('quickModalEmojiContainer');
    if (c2) {
      c2.innerHTML = PRESET_EMOJIS.map(em => `<button type="button" class="btn btn-sm btn-outline quick-modal-emoji-btn" style="width: 28px; height: 28px; padding: 0; font-size: 13px;">${em}</button>`).join('');
      c2.querySelectorAll('.quick-modal-emoji-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          quickModalEmoji.value = btn.textContent;
        });
      });
    }
  }
  initQuickEmojiPickers();

  function updateMemorialDayDropdown() {
    const month = parseInt(DOM.newMemorialMonth.value);
    const daySelect = DOM.newMemorialDay;
    if (!daySelect) return;
    const currentSelectedDay = parseInt(daySelect.value) || 1;
    
    let maxDays = 31;
    if (month === 2) maxDays = 28;
    else if ([4, 6, 9, 11].includes(month)) maxDays = 30;
    
    daySelect.innerHTML = '';
    for (let d = 1; d <= maxDays; d++) {
      const opt = document.createElement('option');
      opt.value = d;
      opt.textContent = t('day_option', { day: d });
      if (d === currentSelectedDay || (d === maxDays && currentSelectedDay > maxDays)) {
        opt.selected = true;
      }
      daySelect.appendChild(opt);
    }
  }

  const stickerInputEl = document.getElementById('stickerInput');
  if (stickerInputEl) stickerInputEl.addEventListener('change', (e) => {
    const allFiles = Array.from(e.target.files || []);
    if (allFiles.length === 0) return;

    const files = allFiles.filter(isSupportedImageFile);
    if (files.length === 0) {
      e.target.value = '';
      showToast(t('toast_sticker_invalid'));
      return;
    }

    let finishedCount = 0;
    let addedCount = 0;
    const finalizeIfDone = () => {
      if (finishedCount === files.length) {
        e.target.value = ''; // 全部讀取完成後再清空，允許刪除後重新上傳同一張貼圖
        if (addedCount > 0) {
          renderApp();
          showToast(t('toast_sticker_uploaded'));
          triggerAutoSave();
        }
      }
    };

    files.forEach((file, index) => {
      // #P4: 貼圖解析度上限由 400px 升級至 1200px，即使放大到最大尺寸仍達 300 DPI 送印銳利度
      resizeImage(file, 1200, (resizedBase64) => {
        const initX = 50 + (index * 4);
        const initY = 50 + (index * 4);
        const newSticker = {
          id: Math.floor(Date.now() + index + Math.random() * 10000),
          src: resizedBase64,
          x: initX,
          y: initY,
          width: 80,
          rotation: 0,
          month: state.currentPageIndex,
          initialX: initX,
          initialY: initY,
          initialWidth: 80,
          initialRotation: 0
        };
        state.stickers.push(newSticker);
        state.selectedStickerId = newSticker.id;
        addedCount++;
        finishedCount++;
        finalizeIfDone();
      }, {
        preserveAlpha: true,
        onError: () => {
          finishedCount++;
          finalizeIfDone();
        }
      });
    });
  });

  DOM.stickerXSlider.addEventListener('input', (e) => {
    const s = findStickerById(state.selectedStickerId);
    if (s) {
      const val = parseInt(e.target.value, 10);
      s.x = val;
      DOM.stickerXValue.textContent = val + '%';
      const el = document.querySelector(`.sticker-container[data-sticker-id="${s.id}"]`);
      if (el) el.style.left = val + '%';
    }
  });

  DOM.stickerYSlider.addEventListener('input', (e) => {
    const s = findStickerById(state.selectedStickerId);
    if (s) {
      const val = parseInt(e.target.value, 10);
      s.y = val;
      DOM.stickerYValue.textContent = val + '%';
      const el = document.querySelector(`.sticker-container[data-sticker-id="${s.id}"]`);
      if (el) el.style.top = val + '%';
    }
  });

  DOM.stickerRotateSlider.addEventListener('input', (e) => {
    const s = findStickerById(state.selectedStickerId);
    if (s) {
      const val = parseInt(e.target.value, 10);
      s.rotation = val;
      DOM.stickerRotateValue.textContent = val + '°';
      const el = document.querySelector(`.sticker-container[data-sticker-id="${s.id}"]`);
      if (el) el.style.transform = `translate(-50%, -50%) rotate(${val}deg)`;
      syncStickerUi();
    }
  });

  DOM.stickerSizeSlider.addEventListener('input', (e) => {
    const s = findStickerById(state.selectedStickerId);
    if (s) {
      const val = parseInt(e.target.value, 10);
      s.width = val;
      DOM.stickerSizeValue.textContent = val + 'px';
      const el = document.querySelector(`.sticker-container[data-sticker-id="${s.id}"]`);
      if (el) el.style.width = val + 'px';
      syncStickerUi();
    }
  });

  // Layer Order & Sticker Action Controls (Sidebar + Floating Quick Bar)
  document.getElementById('stickerBringToFrontBtn').addEventListener('click', bringSelectedStickerToFront);
  document.getElementById('stickerSendToBackBtn').addEventListener('click', sendSelectedStickerToBack);

  const resetStickerBtn = document.getElementById('resetStickerBtn');
  if (resetStickerBtn) {
    resetStickerBtn.addEventListener('click', resetSelectedSticker);
  }

  document.getElementById('deleteStickerBtn').addEventListener('click', () => {
    deleteStickerById(state.selectedStickerId, t('toast_sticker_deleted'));
  });

  document.getElementById('duplicateStickerBtn').addEventListener('click', duplicateSelectedSticker);

  // Floating Mobile/Desktop Sticker Quick-Action Bar Wiring
  const quickFrontBtn = document.getElementById('quickStickerFrontBtn');
  const quickBackBtn = document.getElementById('quickStickerBackBtn');
  const quickDupBtn = document.getElementById('quickStickerDuplicateBtn');
  const quickResetBtn = document.getElementById('quickStickerResetBtn');
  const quickDelBtn = document.getElementById('quickStickerDeleteBtn');
  const quickDoneBtn = document.getElementById('quickStickerDoneBtn');

  if (quickFrontBtn) quickFrontBtn.addEventListener('click', bringSelectedStickerToFront);
  if (quickBackBtn) quickBackBtn.addEventListener('click', sendSelectedStickerToBack);
  if (quickDupBtn) quickDupBtn.addEventListener('click', duplicateSelectedSticker);
  if (quickResetBtn) quickResetBtn.addEventListener('click', resetSelectedSticker);
  if (quickDelBtn) quickDelBtn.addEventListener('click', () => deleteStickerById(state.selectedStickerId, t('toast_sticker_deleted')));
  if (quickDoneBtn) quickDoneBtn.addEventListener('click', deselectStickerInPlace);

  let lastThumbnailClickTime = 0;
  let lastThumbnailTargetIndex = -1;

  // Quick Memorial Modal State & Handlers
  let currentQuickDate = { month: 1, day: 1 };
  const quickDayModal = document.getElementById('quickDayModal');
  const quickModalDateText = document.getElementById('quickModalDateText');
  const quickModalLabel = document.getElementById('quickModalLabel');
  const quickModalEmoji = document.getElementById('quickModalEmoji');
  const quickModalCancelBtn = document.getElementById('quickModalCancelBtn');
  const quickModalDeleteBtn = document.getElementById('quickModalDeleteBtn');
  const quickModalSaveBtn = document.getElementById('quickModalSaveBtn');

  function openQuickDayModal(month, day) {
    currentQuickDate = { month, day };
    quickModalDateText.textContent = formatMonthDay(month, day);
    
    // 檢查該日期是否已有自訂紀念日
    const existing = state.customMemorials.find(m => m.month === month && m.day === day);
    if (existing) {
      quickModalLabel.value = existing.label || '';
      quickModalEmoji.value = existing.emoji || '❤️';
      quickModalDeleteBtn.style.display = 'inline-flex';
    } else {
      quickModalLabel.value = '';
      quickModalEmoji.value = '❤️';
      quickModalDeleteBtn.style.display = 'none';
    }

    quickDayModal.classList.add('open');
    setTimeout(() => quickModalLabel.focus(), 150);
  }

  function closeQuickDayModal() {
    quickDayModal.classList.remove('open');
  }

  if (quickModalCancelBtn) quickModalCancelBtn.addEventListener('click', closeQuickDayModal);
  if (quickDayModal) {
    quickDayModal.addEventListener('click', (e) => {
      if (e.target === quickDayModal) closeQuickDayModal();
    });
  }

  if (quickModalDeleteBtn) {
    quickModalDeleteBtn.addEventListener('click', () => {
      const idx = state.customMemorials.findIndex(m => m.month === currentQuickDate.month && m.day === currentQuickDate.day);
      if (idx !== -1) {
        state.customMemorials.splice(idx, 1);
        updateCustomMemorialList();
        renderApp();
        triggerAutoSave();
        showToast(t('toast_memorial_removed', { date: formatMonthDay(currentQuickDate.month, currentQuickDate.day) }));
      }
      closeQuickDayModal();
    });
  }

  if (quickModalSaveBtn) {
    quickModalSaveBtn.addEventListener('click', () => {
      const label = quickModalLabel.value.trim();
      const emoji = quickModalEmoji.value.trim();

      if (!label && !emoji) {
        showToast(t('toast_memorial_empty'));
        return;
      }

      const existingIdx = state.customMemorials.findIndex(m => m.month === currentQuickDate.month && m.day === currentQuickDate.day);
      if (existingIdx !== -1) {
        state.customMemorials[existingIdx] = {
          month: currentQuickDate.month,
          day: currentQuickDate.day,
          label,
          emoji
        };
      } else {
        state.customMemorials.push({
          month: currentQuickDate.month,
          day: currentQuickDate.day,
          label,
          emoji
        });
      }

      updateCustomMemorialList();
      renderApp();
      triggerAutoSave();
      const formattedLabel = label ? (currentLang === 'zh' ? `「${label}」` : ` "${label}"`) : (emoji ? ` ${emoji}` : '');
      showToast(t('toast_memorial_saved', {
        date: formatMonthDay(currentQuickDate.month, currentQuickDate.day),
        label: formattedLabel
      }));
      closeQuickDayModal();
    });
  }

  // Drag & Drop to upload photo onto preview canvas (項目 6)
  DOM.stage.addEventListener('dragenter', (e) => {
    const photoSection = e.target.closest('.sheet-photo-section');
    if (photoSection && state.currentPageIndex > 0) {
      e.preventDefault();
      photoSection.classList.add('drag-over');
    }
  });

  DOM.stage.addEventListener('dragover', (e) => {
    const photoSection = e.target.closest('.sheet-photo-section');
    if (photoSection && state.currentPageIndex > 0) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      photoSection.classList.add('drag-over');
    }
  });

  DOM.stage.addEventListener('dragleave', (e) => {
    const photoSection = e.target.closest('.sheet-photo-section');
    if (photoSection && !photoSection.contains(e.relatedTarget)) {
      photoSection.classList.remove('drag-over');
    }
  });

  DOM.stage.addEventListener('drop', (e) => {
    const photoSection = e.target.closest('.sheet-photo-section');
    if (photoSection && state.currentPageIndex > 0) {
      e.preventDefault();
      photoSection.classList.remove('drag-over');

      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        const file = files[0];
        if (isSupportedImageFile(file)) {
          const idx = state.currentPageIndex - 1;
          const maxDim = getPhotoUploadMaxDim();
          resizeImage(file, maxDim, (resizedBase64) => {
            state.months[idx].photo = resizedBase64;
            autoDetectFace(resizedBase64, idx, false, () => {
              triggerAutoSave();
              showToast(t('toast_drop_photo_done', {
                month: state.currentPageIndex,
                monthName: getMonthShortName(state.currentPageIndex)
              }));
            });
          });
        } else {
          showToast(t('toast_drop_photo_invalid'));
        }
      }
    }
  });

  DOM.stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    // 預覽照片角落的原生「換圖」label 按鈕：放行給瀏覽器原生觸發檔案選擇器，避免被相片拖曳攔截
    if (e.target.closest('.photo-change-corner-btn')) return;

    // 1. Sticker Handles & Containers & Active Multi-Touch Pinch (Highest Priority)
    const deleteHandle = e.target.closest('.sticker-delete-handle');
    const resizeHandle = e.target.closest('.sticker-resize-handle');
    const rotateHandle = e.target.closest('.sticker-rotate-handle');
    const container = e.target.closest('.sticker-container');
    const sheet = e.target.closest('.cal-sheet');

    if (deleteHandle && container) {
      e.preventDefault();
      e.stopPropagation();
      const id = container.getAttribute('data-sticker-id');
      deleteStickerById(id, t('toast_sticker_deleted'));
      return;
    }

    if (rotateHandle && container && sheet) {
      e.preventDefault();
      e.stopPropagation();

      const id = container.getAttribute('data-sticker-id');
      const activeContainer = selectStickerInPlace(id, sheet) || container;
      const sticker = findStickerById(id);
      if (!sticker) return;

      clearStickerGesture();
      const rect = activeContainer.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const startPointerAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);

      stickerGesture = {
        mode: 'rotate',
        id: sticker.id,
        pointerId: e.pointerId,
        sheet,
        container: activeContainer,
        centerX,
        centerY,
        startPointerAngle,
        startRotation: sticker.rotation || 0,
        moved: false,
        lastSnap: { x: false, y: false, angle: false }
      };
      attachGlobalStickerListeners();
      return;
    }

    if (resizeHandle && container && sheet) {
      e.preventDefault();
      e.stopPropagation();

      const id = container.getAttribute('data-sticker-id');
      const activeContainer = selectStickerInPlace(id, sheet) || container;
      const sticker = findStickerById(id);
      if (!sticker) return;

      clearStickerGesture();
      const rect = activeContainer.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const startRadius = Math.max(10, Math.hypot(e.clientX - centerX, e.clientY - centerY));

      stickerGesture = {
        mode: 'resize',
        id: sticker.id,
        pointerId: e.pointerId,
        sheet,
        container: activeContainer,
        centerX,
        centerY,
        startRadius,
        startWidth: sticker.width,
        moved: false,
        lastSnap: { x: false, y: false, angle: false }
      };
      attachGlobalStickerListeners();
      return;
    }

    // If a sticker gesture is already in progress on this sheet and a 2nd finger lands anywhere on the sheet -> Pinch/Rotate/Pan
    if (stickerGesture && sheet && sheet === stickerGesture.sheet &&
        (stickerGesture.mode === 'drag' || stickerGesture.mode === 'pinch' || stickerGesture.mode === 'pending-deselect')) {
      e.preventDefault();
      e.stopPropagation();
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size >= 2) {
        promoteGestureToPinch();
      }
      return;
    }

    if (container && sheet) {
      e.preventDefault();
      e.stopPropagation();

      const id = container.getAttribute('data-sticker-id');
      const activeContainer = selectStickerInPlace(id, sheet) || container;
      const sticker = findStickerById(id);
      if (!sticker) return;

      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stickerGesture = {
        mode: 'drag',
        id: sticker.id,
        sheet,
        sheetRect: sheet.getBoundingClientRect(),
        container: activeContainer,
        startPointerX: e.clientX,
        startPointerY: e.clientY,
        startLeft: sticker.x,
        startTop: sticker.y,
        moved: false,
        lastSnap: { x: false, y: false, angle: false }
      };

      if (activePointers.size >= 2) {
        promoteGestureToPinch();
      }

      attachGlobalStickerListeners();
      return;
    }

    // If a sticker is currently selected on this sheet and user touches outside it:
    // Wait briefly for a possible 2nd finger (for anywhere-on-sheet pinch); if single tap, deselect on pointerup.
    if (state.selectedStickerId !== null && sheet) {
      const selectedContainer = sheet.querySelector(`.sticker-container[data-sticker-id="${state.selectedStickerId}"]`);
      if (selectedContainer) {
        e.preventDefault();
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        stickerGesture = {
          mode: 'pending-deselect',
          id: state.selectedStickerId,
          sheet,
          sheetRect: sheet.getBoundingClientRect(),
          container: selectedContainer,
          startPointerX: e.clientX,
          startPointerY: e.clientY,
          moved: false,
          lastSnap: { x: false, y: false, angle: false }
        };
        attachGlobalStickerListeners();
        return;
      } else {
        deselectStickerInPlace();
      }
    } else if (state.selectedStickerId !== null) {
      deselectStickerInPlace();
    }

    // 2. 點擊日期格子直接喚醒設定紀念日對話框
    const dayCell = e.target.closest('[data-action="click-day"]');
    if (dayCell && !e.target.closest('.sticker-container')) {
      const month = parseInt(dayCell.getAttribute('data-month'), 10);
      const day = parseInt(dayCell.getAttribute('data-day'), 10);
      if (!isNaN(month) && !isNaN(day)) {
        e.preventDefault();
        openQuickDayModal(month, day);
        return;
      }
    }
    // 3. 點擊「編輯」快捷徽章，或雙擊月份照片縮圖
    const editBadge = e.target.closest('[data-action="edit-month"]');
    const collageItem = e.target.closest('.collage-item');

    if (editBadge || (collageItem && collageItem.hasAttribute('data-month-index'))) {
      const targetIndex = parseInt((editBadge || collageItem).getAttribute('data-month-index'), 10);
      
      if (!isNaN(targetIndex) && targetIndex >= 0 && targetIndex < TOTAL_MONTH_PAGES) {
        const now = Date.now();
        const isDoubleClick = (now - lastThumbnailClickTime < 350) && (lastThumbnailTargetIndex === targetIndex);

        // 若點擊編輯按鈕或在 350ms 內連續兩次點擊同一個縮圖：觸發跳轉編輯
        if (editBadge || isDoubleClick) {
          e.preventDefault();
          e.stopPropagation();
          lastThumbnailClickTime = 0;
          lastThumbnailTargetIndex = -1;

          state.currentPageIndex = targetIndex + 1;
          if (state.viewMode === 'all') {
            state.viewMode = 'single';
            document.getElementById('singlePageViewBtn').classList.add('active');
            document.getElementById('allPagesViewBtn').classList.remove('active');
          }
          // 確保左側分頁切回「圖文字型」，直接看到對應月份的相片／語錄／字型／貼圖編輯區
          document.querySelectorAll('.sidebar-tab').forEach(t => {
            const isMonthly = t.getAttribute('data-tab') === 'tab-monthly';
            t.classList.toggle('active', isMonthly);
            t.setAttribute('aria-selected', String(isMonthly));
          });
          document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === 'tab-monthly'));
          resetSidebarContentScroll();
          renderApp();
          showToast(t('toast_jump_month', {
            month: targetIndex + 1,
            monthName: getMonthShortName(targetIndex + 1)
          }));
          return;
        }

        // 單擊：更新記錄時間戳，並設為封面主視覺
        lastThumbnailClickTime = now;
        lastThumbnailTargetIndex = targetIndex;

        e.preventDefault();
        state.cover.heroMonthIndex = targetIndex;
        DOM.coverHeroMonthSelect.value = targetIndex;
        renderApp();
        showToast(t('toast_set_hero', {
          month: targetIndex + 1,
          monthName: getMonthShortName(targetIndex + 1)
        }));
        triggerAutoSave();
        return;
      }
    }

    // 4. Photo Panning (Unified PointerEvents: Mouse + Touch + Pen)
    const photoSection = e.target.closest('.sheet-photo-section');
    if (photoSection && state.viewMode === 'single' && state.currentPageIndex > 0 && !isDraggingPhoto && !previewPinchState && Date.now() >= previewPinchCooldownUntil) {
      if (!e.target.closest('.sticker-container')) {
        e.preventDefault();
        activePhotoSection = photoSection;
        activePhotoPointerId = e.pointerId;
        isDraggingPhoto = true;
        photoDragMoved = false;
        photoDragStartX = e.clientX;
        photoDragStartY = e.clientY;
        
        const monthData = state.months[state.currentPageIndex - 1];
        photoStartOffsetX = monthData.objectPositionX;
        photoStartOffsetY = monthData.objectPositionY;

        if (typeof photoSection.setPointerCapture === 'function') {
          try { photoSection.setPointerCapture(e.pointerId); } catch (_) {}
        }

        document.addEventListener('pointermove', handlePhotoPointerMove);
        document.addEventListener('pointerup', handlePhotoPointerUp);
        document.addEventListener('pointercancel', handlePhotoPointerUp);
        return;
      }
    }
  });

  // Mobile Touch support (Page swipe on non-photo areas + 2-finger pinch-to-zoom on preview viewport)
  let touchStartX = 0;
  let touchStartY = 0;
  let previewPinchState = null;
  let previewPinchCooldownUntil = 0;

  function canStartPreviewPinch(e) {
    if (state.viewMode !== 'single') return false;
    if (state.selectedStickerId !== null || stickerGesture !== null) return false;
    if (e.target && e.target.closest && (e.target.closest('.sticker-container') || e.target.closest('.photo-change-corner-btn'))) return false;
    return true;
  }

  if (DOM.previewViewport) {
    DOM.previewViewport.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2 && canStartPreviewPinch(e)) {
        const sheet = DOM.stage.querySelector('.cal-sheet');
        if (!sheet) return;
        e.preventDefault();
        cancelPhotoDragForPinch();
        touchStartX = 0;
        touchStartY = 0;

        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        const sheetRect = sheet.getBoundingClientRect();

        previewPinchState = {
          startDist: dist,
          startZoom: state.zoomFactor || 1.0,
          relX: sheetRect.width > 0 ? (midX - sheetRect.left) / sheetRect.width : 0.5,
          relY: sheetRect.height > 0 ? (midY - sheetRect.top) / sheetRect.height : 0.5
        };
        updateMobilePinchBadge(true);
      } else if (previewPinchState && e.touches.length !== 2) {
        previewPinchState = null;
        previewPinchCooldownUntil = Date.now() + 260;
        updateMobilePinchBadge(false);
      }
    }, { passive: false });

    DOM.previewViewport.addEventListener('touchmove', (e) => {
      if (!previewPinchState) return;
      if (e.touches.length !== 2 || state.viewMode !== 'single') {
        previewPinchState = null;
        previewPinchCooldownUntil = Date.now() + 260;
        updateMobilePinchBadge(false);
        return;
      }
      e.preventDefault();
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      const rawZoom = previewPinchState.startZoom * (dist / previewPinchState.startDist);
      const nextZoom = Math.round(Math.max(0.28, Math.min(2.0, rawZoom)) * 1000) / 1000;

      applyStageZoom(nextZoom, { forceBadge: true });

      const sheet = DOM.stage.querySelector('.cal-sheet');
      if (sheet) {
        const newRect = sheet.getBoundingClientRect();
        const targetMidX = newRect.left + previewPinchState.relX * newRect.width;
        const targetMidY = newRect.top + previewPinchState.relY * newRect.height;
        DOM.previewViewport.scrollLeft += (targetMidX - midX);
        DOM.previewViewport.scrollTop += (targetMidY - midY);
      }
    }, { passive: false });

    const endPreviewPinch = (e) => {
      if (!previewPinchState) return;
      if (!e.touches || e.touches.length < 2) {
        previewPinchState = null;
        previewPinchCooldownUntil = Date.now() + 260;
        touchStartX = 0;
        touchStartY = 0;
        updateMobilePinchBadge(false);
      }
    };
    DOM.previewViewport.addEventListener('touchend', endPreviewPinch, { passive: true });
    DOM.previewViewport.addEventListener('touchcancel', endPreviewPinch, { passive: true });

    // iOS Safari 專屬 gesture 事件：雙指縮放預覽時避免整個網頁跟著彈性放大
    DOM.previewViewport.addEventListener('gesturestart', (e) => {
      if (canStartPreviewPinch(e)) e.preventDefault();
    }, { passive: false });
    DOM.previewViewport.addEventListener('gesturechange', (e) => {
      if (canStartPreviewPinch(e)) e.preventDefault();
    }, { passive: false });
  }

  DOM.stage.addEventListener('touchstart', (e) => {
    const isZoomedBeyondFit = Math.abs((state.zoomFactor || 1.0) - lastAutoFitZoom) > 0.05;
    // 貼圖編輯中、雙指縮放中、已放大預覽（需保留自由拖移）、相片拖曳區內或正在拖曳相片時，停用左右滑動翻頁
    if (
      previewPinchState ||
      Date.now() < previewPinchCooldownUntil ||
      isZoomedBeyondFit ||
      isDraggingPhoto ||
      state.selectedStickerId !== null ||
      stickerGesture !== null ||
      e.target.closest('.sticker-container') ||
      e.target.closest('.photo-change-corner-btn') ||
      (state.currentPageIndex > 0 && e.target.closest('.sheet-photo-section'))
    ) {
      touchStartX = 0;
      touchStartY = 0;
      return;
    }

    // 當不在拖曳相片、沒有選取貼圖、且為單頁檢視時，記錄起始觸控點以判定左右翻頁滑動
    if (state.viewMode === 'single' && e.touches.length === 1) {
      const firstTouch = e.touches[0];
      touchStartX = firstTouch.clientX;
      touchStartY = firstTouch.clientY;
    }
  }, { passive: true });

  DOM.stage.addEventListener('touchend', (e) => {
    const isZoomedBeyondFit = Math.abs((state.zoomFactor || 1.0) - lastAutoFitZoom) > 0.05;
    if (previewPinchState || Date.now() < previewPinchCooldownUntil || isZoomedBeyondFit || state.selectedStickerId !== null || stickerGesture !== null) {
      touchStartX = 0;
      touchStartY = 0;
      return;
    }

    if (state.viewMode === 'single' && !isDraggingPhoto && touchStartX !== 0) {
      const touch = e.changedTouches[0];
      const diffX = touch.clientX - touchStartX;
      const diffY = touch.clientY - touchStartY;

      // 判斷是否為明顯的水平滑動（水平滑動距離大於 80px 且垂直位移小於水平位移的一半，防止斜滑誤觸）
      if (Math.abs(diffX) > 80 && Math.abs(diffY) < Math.abs(diffX) * 0.5) {
        if (diffX < 0) {
          // 向左滑動 ➔ 下一頁 (下一月)
          if (state.currentPageIndex < TOTAL_MONTH_PAGES) {
            state.currentPageIndex++;
            renderApp();
            showToast(t('toast_swipe_page', { page: formatPageLabel(state.currentPageIndex) }));
          }
        } else {
          // 向右滑動 ➔ 上一頁 (上一月)
          if (state.currentPageIndex > 0) {
            state.currentPageIndex--;
            renderApp();
            showToast(t('toast_swipe_page', { page: formatPageLabel(state.currentPageIndex) }));
          }
        }
      }
    }
    // 重置觸控記錄點
    touchStartX = 0;
    touchStartY = 0;
  }, { passive: true });

  function updateCustomMemorialList() {
    const countBadge = document.getElementById('customMemorialCountBadge');
    if (countBadge) {
      const count = Array.isArray(state.customMemorials) ? state.customMemorials.length : 0;
      countBadge.textContent = String(count);
      countBadge.classList.toggle('has-items', count > 0);
    }

    if (state.customMemorials.length === 0) {
      DOM.customMemorialList.innerHTML = `<div style="font-size: 11px; color: var(--ink-muted); text-align: center; padding: 6px 0;">${escapeHtml(t('empty_memorials'))}</div>`;
      return;
    }

    const delText = escapeHtml(t('btn_delete'));
    DOM.customMemorialList.innerHTML = state.customMemorials.map((m, idx) => `
      <div style="display: flex; justify-content: space-between; align-items: center; background: white; border: 1px solid var(--border); padding: 4px 8px; border-radius: 6px; font-size: 12px;">
        <span style="font-weight: 500;">
          ${escapeHtml(formatMonthDay(m.month, m.day))}: ${escapeHtml(m.label)} ${escapeHtml(m.emoji || '')}
        </span>
        <button class="btn btn-outline btn-sm delete-memorial-btn" data-index="${idx}" style="padding: 2px 6px; font-size: 11px; color: var(--theme-holiday);">
          ${delText}
        </button>
      </div>
    `).join('');

    DOM.customMemorialList.querySelectorAll('.delete-memorial-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-index'));
        if (idx >= 0 && idx < state.customMemorials.length) {
          const deleted = state.customMemorials.splice(idx, 1)[0];
          updateCustomMemorialList();
          renderApp();
          showToast(t('toast_memorial_deleted', {
            date: formatMonthDay(deleted.month, deleted.day),
            label: deleted.label || deleted.emoji || ''
          }));
          triggerAutoSave();
        }
      });
    });
  }

  DOM.newMemorialMonth.addEventListener('change', updateMemorialDayDropdown);

  document.getElementById('addMemorialBtn').addEventListener('click', () => {
    const month = parseInt(DOM.newMemorialMonth.value);
    const day = parseInt(DOM.newMemorialDay.value);
    const label = DOM.newMemorialLabel.value.trim();
    const emoji = DOM.newMemorialEmoji.value.trim();

    if (!label && !emoji) {
      showToast(t('toast_memorial_empty'));
      return;
    }

    const exists = state.customMemorials.some(m => m.month === month && m.day === day);
    if (exists) {
      showToast(t('toast_memorial_duplicate', { date: formatMonthDay(month, day) }));
      return;
    }

    state.customMemorials.push({ month, day, label, emoji });
    DOM.newMemorialLabel.value = '';
    updateCustomMemorialList();
    renderApp();
    const formattedLabel = label ? (currentLang === 'zh' ? `「${label}」` : ` "${label}"`) : (emoji ? ` ${emoji}` : '');
    showToast(t('toast_memorial_added', { date: formatMonthDay(month, day), label: formattedLabel }));
    triggerAutoSave();
  });

  function autoFitZoom() {
    if (state.viewMode !== 'single') return;
    const viewport = DOM.previewViewport;
    if (!viewport) return;

    const pad = window.innerWidth <= 768 ? 16 : 32;
    const availableWidth = viewport.clientWidth - pad;
    const availableHeight = viewport.clientHeight - pad;
    if (availableWidth <= 80 || availableHeight <= 80) return;

    const sheetWidths = { landscape: 570, portrait: 420, postcard: 400 };
    const sheetHeights = { landscape: 390, portrait: 573, postcard: 592 };
    
    const targetWidth = sheetWidths[state.size] || 570;
    const targetHeight = sheetHeights[state.size] || 390;

    const zoomX = availableWidth / targetWidth;
    const zoomY = availableHeight / targetHeight;

    let idealZoom = Math.min(zoomX, zoomY);
    idealZoom = Math.max(0.28, Math.min(1.2, idealZoom));
    idealZoom = Math.round(idealZoom * 20) / 20;

    lastAutoFitZoom = idealZoom;
    state.zoomFactor = idealZoom;
    DOM.zoomPercentBadge.textContent = Math.round(idealZoom * 100) + '%';
    updateMobilePinchBadge(false);
  }

  let lastWindowWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    const nextWidth = window.innerWidth;
    const isMobileNow = nextWidth <= 768;
    const wasMobile = lastWindowWidth <= 768;
    const widthChanged = Math.abs(nextWidth - lastWindowWidth) >= 2;
    lastWindowWidth = nextWidth;

    // 手機直向捲動時網址列伸縮或鍵盤彈出僅改變高度、寬度不變，
    // 跳過 autoFitZoom() 與 renderApp() 以避免預覽圖忽大忽小縮放。
    if (isMobileNow && wasMobile && !widthChanged) {
      syncMobileStickyOffsets();
      return;
    }

    syncMobilePreviewPane();
    autoFitZoom();
    renderApp();
  });

  /* =====================================================================
     Background Auto-Save Engine (IndexedDB + LocalStorage)
     ===================================================================== */
  const ProjectStorage = {
    DB_NAME: 'JKR_Calendar_DB',
    STORE_NAME: 'project_data',
    DB_VERSION: 1,

    async openDb() {
      return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
          reject(new Error('IndexedDB not supported'));
          return;
        }
        const req = indexedDB.open(this.DB_NAME, this.DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(this.STORE_NAME)) {
            db.createObjectStore(this.STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    },

    async saveProject(isSilent = true) {
      setSaveStatus('save_status_saving', '#f59e0b');

      try {
        const db = await this.openDb();
        const monthsToSave = await Promise.all(state.months.map(async (m) => {
          let photoData = m.photo;
          if (typeof m.photo === 'string' && m.photo.startsWith('blob:')) {
            try {
              const resp = await fetch(m.photo);
              photoData = await resp.blob();
            } catch (e) {
              photoData = m.photo;
            }
          }
          return {
            month: m.month,
            photo: photoData,
            quote: m.quote,
            objectPositionX: m.objectPositionX,
            objectPositionY: m.objectPositionY,
            photoZoom: m.photoZoom
          };
        }));

        const stickersToSave = await Promise.all(state.stickers.map(async (s) => {
          let srcData = s.src;
          if (typeof s.src === 'string' && s.src.startsWith('blob:')) {
            try {
              const resp = await fetch(s.src);
              srcData = await resp.blob();
            } catch (e) {
              srcData = s.src;
            }
          }
          return {
            id: s.id,
            src: srcData,
            x: s.x,
            y: s.y,
            width: s.width,
            rotation: s.rotation || 0,
            month: s.month,
            initialX: s.initialX !== undefined ? s.initialX : s.x,
            initialY: s.initialY !== undefined ? s.initialY : s.y,
            initialWidth: s.initialWidth !== undefined ? s.initialWidth : s.width,
            initialRotation: s.initialRotation !== undefined ? s.initialRotation : (s.rotation || 0)
          };
        }));

        const projectData = {
          savedAt: new Date().toISOString(),
          version: 1,
          year: state.year,
          hasBleed: state.hasBleed,
          showJkrMemorials: state.showJkrMemorials !== false,
          holidayRegion: normalizeHolidayRegion(state.holidayRegion),
          holidayRegionTouched: !!holidayRegionTouched,
          size: state.size,
          fontFamily: state.fontFamily,
          theme: state.theme,
          weekStart: state.weekStart,
          layout: state.layout,
          customPrimaryColor: state.customPrimaryColor,
          customBgColor: state.customBgColor,
          cover: { ...state.cover },
          months: monthsToSave,
          customMemorials: [...state.customMemorials],
          stickers: stickersToSave
        };

        await new Promise((resolve, reject) => {
          const tx = db.transaction(this.STORE_NAME, 'readwrite');
          const store = tx.objectStore(this.STORE_NAME);
          store.put(projectData, 'current_state');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
        });

        // 狀態已寫入單一資料源 IndexedDB，不再寫入 LocalStorage，避免雙軌儲存與狀態同步冗餘

        setSaveStatus('save_status_saved', '#10b981');

        if (!isSilent) showToast(t('toast_project_saved'));
        return true;
      } catch (err) {
        console.error('Save error:', err);
        setSaveStatus('save_status_failed', '#ef4444');
        return false;
      }
    },

    async loadProject(isSilent = true) {
      try {
        const db = await this.openDb();
        const projectData = await new Promise((resolve, reject) => {
          const tx = db.transaction(this.STORE_NAME, 'readonly');
          const store = tx.objectStore(this.STORE_NAME);
          const getReq = store.get('current_state');
          getReq.onsuccess = () => resolve(getReq.result);
          getReq.onerror = () => reject(getReq.error);
        });

        if (!projectData) return false;

        state.year = projectData.year || 2027;
        state.hasBleed = !!projectData.hasBleed;
        state.showJkrMemorials = projectData.showJkrMemorials !== undefined ? !!projectData.showJkrMemorials : true;
        if (projectData.holidayRegion !== undefined) {
          state.holidayRegion = normalizeHolidayRegion(projectData.holidayRegion);
          holidayRegionTouched = projectData.holidayRegionTouched !== undefined ? !!projectData.holidayRegionTouched : true;
        } else if (projectData.showTaiwanHolidays !== undefined) {
          // 相容舊版自動存檔欄位：true -> 'tw'、false -> 'none'
          state.holidayRegion = projectData.showTaiwanHolidays ? 'tw' : 'none';
          holidayRegionTouched = projectData.taiwanHolidaysTouched !== undefined ? !!projectData.taiwanHolidaysTouched : true;
        } else {
          state.holidayRegion = (currentLang === 'zh' ? 'tw' : 'none');
          holidayRegionTouched = false;
        }
        state.size = projectData.size || 'portrait';
        state.fontFamily = projectData.fontFamily || "'Huninn', sans-serif";
        state.theme = projectData.theme || 'minimal';
        state.weekStart = projectData.weekStart || 'sun';
        state.layout = projectData.layout || 'classic';
        state.customPrimaryColor = projectData.customPrimaryColor || '#2563eb';
        state.customBgColor = projectData.customBgColor || '#ffffff';
        if (projectData.cover) state.cover = { style: 'collage', ...projectData.cover };
        if (Array.isArray(projectData.customMemorials)) state.customMemorials = [...projectData.customMemorials];

        state.months.forEach(m => releaseObjectUrl(m.photo));
        state.stickers.forEach(s => releaseObjectUrl(s.src));

        const restoredDefaultQuotes = getDefaultQuotes(currentLang);
        if (Array.isArray(projectData.months)) {
          state.months = projectData.months.map((m, idx) => {
            let photoUrl = PRESET_PHOTOS[idx];
            if (m.photo instanceof Blob) {
              photoUrl = URL.createObjectURL(m.photo);
            } else if (typeof m.photo === 'string') {
              photoUrl = sanitizeImageUrl(m.photo) || PRESET_PHOTOS[idx];
            }
            return {
              month: m.month || (idx + 1),
              photo: photoUrl,
              quote: m.quote !== undefined ? m.quote : (restoredDefaultQuotes[idx] || ''),
              objectPositionX: m.objectPositionX !== undefined ? m.objectPositionX : 50,
              objectPositionY: m.objectPositionY !== undefined ? m.objectPositionY : 50,
              photoZoom: m.photoZoom || 100
            };
          });
        }

        if (Array.isArray(projectData.stickers)) {
          state.stickers = projectData.stickers.map((s) => {
            let srcUrl = '';
            if (s.src instanceof Blob) {
              srcUrl = URL.createObjectURL(s.src);
            } else if (typeof s.src === 'string') {
              srcUrl = sanitizeImageUrl(s.src);
            }
            return {
              id: s.id,
              src: srcUrl,
              x: s.x,
              y: s.y,
              width: s.width,
              rotation: s.rotation || 0,
              month: s.month,
              initialX: s.initialX !== undefined ? s.initialX : s.x,
              initialY: s.initialY !== undefined ? s.initialY : s.y,
              initialWidth: s.initialWidth !== undefined ? s.initialWidth : s.width,
              initialRotation: s.initialRotation !== undefined ? s.initialRotation : (s.rotation || 0)
            };
          });
        }

        syncFormInputsFromState();
        updateCustomMemorialList();
        updateMemorialDayDropdown();
        autoFitZoom();
        renderApp();

        setSaveStatus('save_status_restored', '#10b981');

        if (!isSilent) showToast(t('toast_project_restored'));
        return true;
      } catch (err) {
        console.error('Load error:', err);
        return false;
      }
    }
  };

  let autoSaveTimer = null;
  let isSavingProject = false;
  let queuedSaveOptions = null;

  async function flushSaveProject(isSilent = true) {
    if (isSavingProject) {
      queuedSaveOptions = {
        isSilent: queuedSaveOptions ? (queuedSaveOptions.isSilent && isSilent) : isSilent
      };
      return true;
    }
    isSavingProject = true;
    let ok = false;
    try {
      ok = await ProjectStorage.saveProject(isSilent);
    } finally {
      isSavingProject = false;
      if (queuedSaveOptions) {
        const next = queuedSaveOptions;
        queuedSaveOptions = null;
        flushSaveProject(next.isSilent);
      }
    }
    return ok;
  }

  function saveProjectNow(isSilent = true) {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    return flushSaveProject(isSilent);
  }

  function triggerAutoSave() {
    setSaveStatus('save_status_dirty', '#f59e0b');

    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      autoSaveTimer = null;
      flushSaveProject(true);
    }, 600);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && autoSaveTimer !== null) {
      saveProjectNow(true);
    }
  });
  window.addEventListener('pagehide', () => {
    if (autoSaveTimer !== null) {
      saveProjectNow(true);
    }
  });

  // Reset Project Guard
  const resetModal = document.getElementById('resetModal');
  const resetProjectBtn = document.getElementById('resetProjectBtn');
  const cancelResetBtn = document.getElementById('cancelResetBtn');
  const confirmResetBtn = document.getElementById('confirmResetBtn');
  let resetCountdownTimer = null;

  if (resetProjectBtn) {
    resetProjectBtn.addEventListener('click', () => {
      resetModal.classList.add('open');
      let seconds = 3;
      confirmResetBtn.disabled = true;
      confirmResetBtn.style.opacity = '0.5';
      confirmResetBtn.style.cursor = 'not-allowed';
      confirmResetBtn.textContent = t('btn_reset_countdown', { sec: seconds });

      clearInterval(resetCountdownTimer);
      resetCountdownTimer = setInterval(() => {
        seconds--;
        if (seconds > 0) {
          confirmResetBtn.textContent = t('btn_reset_countdown', { sec: seconds });
        } else {
          clearInterval(resetCountdownTimer);
          confirmResetBtn.disabled = false;
          confirmResetBtn.style.opacity = '1';
          confirmResetBtn.style.cursor = 'pointer';
          confirmResetBtn.textContent = t('btn_reset_confirm');
        }
      }, 1000);
    });
  }

  function closeResetModal() {
    clearInterval(resetCountdownTimer);
    if (resetModal) resetModal.classList.remove('open');
  }

  if (cancelResetBtn) {
    cancelResetBtn.addEventListener('click', closeResetModal);
  }
  if (resetModal) {
    resetModal.addEventListener('click', (e) => {
      if (e.target === resetModal) closeResetModal();
    });
  }

  if (confirmResetBtn) {
    confirmResetBtn.addEventListener('click', async () => {
      clearInterval(resetCountdownTimer);
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
      queuedSaveOptions = null;
      clearStickerGesture();
      resetModal.classList.remove('open');

      state.months.forEach(m => releaseObjectUrl(m.photo));
      state.stickers.forEach(s => releaseObjectUrl(s.src));

      state.year = 2027;
      state.hasBleed = false;
      state.showJkrMemorials = true;
      state.holidayRegion = (currentLang === 'zh' ? 'tw' : 'none');
      holidayRegionTouched = false;
      state.size = 'portrait';
      state.fontFamily = "'Huninn', sans-serif";
      state.theme = 'minimal';
      state.customPrimaryColor = '#2563eb';
      state.customBgColor = '#ffffff';
      state.weekStart = 'sun';
      state.currentPageIndex = 0;
      state.layout = 'classic';
      state.cover = {
        style: 'collage',
        title: '2027 MEMORIES',
        subtitle: 'Jao Kwam Rak',
        footer: 'DESIGNED WITH HEART · 2027 CALENDAR COLLECTION',
        heroMonthIndex: DEFAULT_COVER_HERO_MONTH_INDEX
      };
      state.customMemorials = [];
      state.stickers = [];
      state.selectedStickerId = null;

      const resetDefaultQuotes = getDefaultQuotes(currentLang);
      for (let i = 0; i < TOTAL_MONTH_PAGES; i++) {
        state.months[i] = {
          month: i + 1,
          photo: PRESET_PHOTOS[i],
          quote: resetDefaultQuotes[i] || DEFAULT_QUOTES[i],
          objectPositionX: 50,
          objectPositionY: 50,
          photoZoom: 100
        };
      }

      try {
        const db = await ProjectStorage.openDb();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(ProjectStorage.STORE_NAME, 'readwrite');
          tx.objectStore(ProjectStorage.STORE_NAME).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch (e) {}

      syncFormInputsFromState();
      updateCustomMemorialList();
      updateMemorialDayDropdown();
      autoFitZoom();
      renderApp();

      setSaveStatus('save_status_reset', '#10b981');

      showToast(t('toast_project_reset'));
    });
  }

  ['input', 'change'].forEach(evt => {
    window.addEventListener(evt, (e) => {
      if (e.target.closest('.app-sidebar') || e.target.closest('.preview-toolbar')) {
        triggerAutoSave();
      }
    });
  });

  // Bootstrap runs at the end of IIFE after all modules (tour, feedback, i18n) are initialized.

  /* =====================================================================
     Onboarding Guided Tour Engine (分步聚光燈引導教學)
     ===================================================================== */
  let currentTourStep = 0;
  let tourRepositionTimers = [];
  let tourScrollRafId = null;

  function clearTourRepositionTimers() {
    tourRepositionTimers.forEach(id => clearTimeout(id));
    tourRepositionTimers = [];
    if (tourScrollRafId !== null) {
      cancelAnimationFrame(tourScrollRafId);
      tourScrollRafId = null;
    }
  }
  const tourSteps = [
    {
      targetSelector: '#batchUploadBtn',
      titleKey: 'tour_step_1_title',
      bodyKey: 'tour_step_1_body',
      position: 'bottom'
    },
    {
      targetSelector: '.sidebar-tabs',
      titleKey: 'tour_step_2_title',
      bodyKey: 'tour_step_2_body',
      position: 'bottom'
    },
    {
      targetSelector: '#exportPdfBtn',
      titleKey: 'tour_step_3_title',
      bodyKey: 'tour_step_3_body',
      position: 'bottom'
    },
    {
      targetSelector: '#quickPdfBtn',
      titleKey: 'tour_step_4_title',
      bodyKey: 'tour_step_4_body',
      position: 'bottom'
    }
  ];

  function startGuidedTour() {
    currentTourStep = 0;
    const overlay = document.getElementById('tourOverlay');
    if (overlay) overlay.classList.add('open');
    showTourStep(0);
  }

  function showTourStep(stepIndex) {
    if (stepIndex < 0 || stepIndex >= tourSteps.length) {
      endGuidedTour();
      return;
    }
    currentTourStep = stepIndex;
    const step = tourSteps[stepIndex];
    const targetEl = document.querySelector(step.targetSelector);
    
    if (!targetEl) {
      // 若目標元素因頁籤切換而暫時隱藏，主動切換至對應頁籤
      if (stepIndex === 1) {
        // 切換至每月圖文設定頁籤
        document.querySelector('[data-tab="tab-monthly"]').click();
      }
      setTimeout(() => {
        retryShowTourStep(stepIndex);
      }, 100);
      return;
    }

    renderTourHighlight(targetEl, step);
  }

  function retryShowTourStep(stepIndex) {
    const step = tourSteps[stepIndex];
    const targetEl = document.querySelector(step.targetSelector);
    if (targetEl) {
      renderTourHighlight(targetEl, step);
    } else {
      // 若仍不存在則直接前進下一步
      showTourStep(stepIndex + 1);
    }
  }

  function positionTourHighlight(targetEl, step) {
    const rect = targetEl.getBoundingClientRect();
    const spotlight = document.getElementById('tourSpotlight');
    const tooltip = document.getElementById('tourTooltip');
    if (!spotlight || !tooltip) return;

    // 調整聚光燈位置（加上些微 padding 效果更佳）
    const pad = 6;
    spotlight.style.left = (rect.left - pad) + 'px';
    spotlight.style.top = (rect.top - pad) + 'px';
    spotlight.style.width = (rect.width + pad * 2) + 'px';
    spotlight.style.height = (rect.height + pad * 2) + 'px';

    // 填寫提示卡文字
    document.getElementById('tourTitle').textContent = t(step.titleKey);
    document.getElementById('tourBody').textContent = t(step.bodyKey);

    const nextBtn = document.getElementById('tourNextBtn');
    if (currentTourStep === tourSteps.length - 1) {
      nextBtn.textContent = t('tour_finish');
    } else {
      nextBtn.textContent = t('tour_next');
    }

    // 計算提示卡位置（視窗空間不足時自動上下翻轉，避免遮擋目標元件）
    const tooltipW = tooltip.offsetWidth || Math.min(290, window.innerWidth - 32);
    const tooltipH = tooltip.offsetHeight || 120;
    const targetCenterX = rect.left + rect.width / 2;
    const targetCenterY = rect.top + rect.height / 2;
    let effectivePos = step.position;
    if (effectivePos === 'bottom' && rect.bottom + 12 + tooltipH > window.innerHeight - 16 && rect.top - 12 - tooltipH >= 16) {
      effectivePos = 'top';
    } else if (effectivePos === 'top' && rect.top - 12 - tooltipH < 16 && rect.bottom + 12 + tooltipH <= window.innerHeight - 16) {
      effectivePos = 'bottom';
    }

    let tLeft = 0;
    let tTop = 0;

    if (effectivePos === 'bottom') {
      tLeft = targetCenterX - tooltipW / 2;
      tTop = rect.bottom + 12;
    } else if (effectivePos === 'right') {
      tLeft = rect.right + 12;
      tTop = targetCenterY - tooltipH / 2;
    } else if (effectivePos === 'left') {
      tLeft = rect.left - tooltipW - 12;
      tTop = targetCenterY - tooltipH / 2;
    } else { // top
      tLeft = targetCenterX - tooltipW / 2;
      tTop = rect.top - tooltipH - 12;
    }

    // 防止超出視窗邊界，並計算邊界位移 clamp
    const clampedLeft = Math.max(16, Math.min(window.innerWidth - tooltipW - 16, tLeft));
    const clampedTop = Math.max(16, Math.min(window.innerHeight - tooltipH - 16, tTop));

    tooltip.setAttribute('data-pos', effectivePos);
    tooltip.style.left = clampedLeft + 'px';
    tooltip.style.top = clampedTop + 'px';

    // 動態計算箭頭位置，使其精確垂直/水平對準目標按鈕中心
    const arrow = tooltip.querySelector('.tour-tooltip-arrow');
    if (arrow) {
      if (effectivePos === 'bottom' || effectivePos === 'top') {
        const arrowX = Math.max(16, Math.min(tooltipW - 24, targetCenterX - clampedLeft - 8));
        arrow.style.left = arrowX + 'px';
        arrow.style.right = 'auto';
        arrow.style.top = '';
        arrow.style.bottom = '';
      } else {
        const arrowY = Math.max(16, Math.min(tooltipH - 24, targetCenterY - clampedTop - 8));
        arrow.style.top = arrowY + 'px';
        arrow.style.bottom = 'auto';
        arrow.style.left = '';
        arrow.style.right = '';
      }
    }
  }

  function renderTourHighlight(targetEl, step, allowScroll = true) {
    clearTourRepositionTimers();
    positionTourHighlight(targetEl, step);

    // 手機版或窄視窗目標元素位於可視區外或被釘選預覽遮擋時，自動平滑捲動並於捲動結束後重算座標
    if (allowScroll && !targetEl.closest('.app-header')) {
      const rect = targetEl.getBoundingClientRect();
      const headerEl = document.querySelector('.app-header');
      const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 60;
      let stickyBottom = headerBottom;
      const isBelowPreview = !!(targetEl.closest('.sidebar-month-selector') || targetEl.closest('.sidebar-tabs') || targetEl.closest('.sidebar-content'));
      if (isBelowPreview && appPreviewPane && window.innerWidth <= 768) {
        const previewPos = window.getComputedStyle(appPreviewPane).position;
        if (previewPos === 'sticky' || previewPos === '-webkit-sticky') {
          stickyBottom = Math.max(stickyBottom, appPreviewPane.getBoundingClientRect().bottom);
        }
        if (targetEl.closest('.sidebar-content')) {
          const tabsEl = document.querySelector('.sidebar-tabs');
          if (tabsEl) {
            const tabsPos = window.getComputedStyle(tabsEl).position;
            if (tabsPos === 'sticky' || tabsPos === '-webkit-sticky') {
              stickyBottom = Math.max(stickyBottom, tabsEl.getBoundingClientRect().bottom);
            }
          }
        }
      }
      const safeTop = Math.max(16, stickyBottom + 12);
      const safeBottom = window.innerHeight - 24;
      const needsScroll = rect.top < safeTop || rect.bottom > safeBottom || rect.left < 0 || rect.right > window.innerWidth;

      if (needsScroll) {
        const expectedStep = currentTourStep;
        if (isBelowPreview && window.innerWidth <= 768) {
          const desiredTop = Math.min(safeTop + 12, window.innerHeight - rect.height - 24);
          window.scrollBy({ top: rect.top - desiredTop, behavior: 'smooth' });
        } else if (typeof targetEl.scrollIntoView === 'function') {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
        [150, 350, 600].forEach(delay => {
          const timerId = setTimeout(() => {
            const overlay = document.getElementById('tourOverlay');
            if (!overlay || !overlay.classList.contains('open') || currentTourStep !== expectedStep) return;
            const liveTarget = document.querySelector(step.targetSelector);
            if (liveTarget) positionTourHighlight(liveTarget, step);
          }, delay);
          tourRepositionTimers.push(timerId);
        });
      }
    }
  }

  function endGuidedTour() {
    clearTourRepositionTimers();
    const overlay = document.getElementById('tourOverlay');
    if (overlay) overlay.classList.remove('open');
    try {
      localStorage.setItem('JKR_SEEN_TOUR', 'true');
    } catch (e) {}
    showToast(t('toast_tour_done'));
  }

  function handleTourViewportChange() {
    const overlay = document.getElementById('tourOverlay');
    if (!overlay || !overlay.classList.contains('open')) return;
    if (tourScrollRafId !== null) return;
    tourScrollRafId = requestAnimationFrame(() => {
      tourScrollRafId = null;
      const currentOverlay = document.getElementById('tourOverlay');
      if (!currentOverlay || !currentOverlay.classList.contains('open')) return;
      const step = tourSteps[currentTourStep];
      if (!step) return;
      const targetEl = document.querySelector(step.targetSelector);
      if (targetEl) positionTourHighlight(targetEl, step);
    });
  }

  // 綁定教學按鈕與重播按鈕事件
  document.getElementById('tourNextBtn').addEventListener('click', () => {
    showTourStep(currentTourStep + 1);
  });
  document.getElementById('tourSkipBtn').addEventListener('click', endGuidedTour);

  const replayTourBtn = document.getElementById('replayTourBtn');
  if (replayTourBtn) {
    replayTourBtn.addEventListener('click', () => {
      startGuidedTour();
    });
  }

  window.addEventListener('resize', handleTourViewportChange);
  window.addEventListener('scroll', handleTourViewportChange, { passive: true });

  /* =====================================================================
     In-App User Feedback Engine (Google Apps Script -> Google Sheet)
     ===================================================================== */
  const feedbackModal = document.getElementById('feedbackModal');
  const feedbackBtn = document.getElementById('feedbackBtn');
  const sidebarFeedbackBtn = document.getElementById('sidebarFeedbackBtn');
  const closeFeedbackModalBtn = document.getElementById('closeFeedbackModalBtn');
  const submitFeedbackBtn = document.getElementById('submitFeedbackBtn');
  const feedbackMessageInput = document.getElementById('feedbackMessage');
  const feedbackContactInput = document.getElementById('feedbackContact');
  const feedbackIncludeEnvCheckbox = document.getElementById('feedbackIncludeEnv');
  const feedbackEnvPreview = document.getElementById('feedbackEnvPreview');
  const feedbackCharCount = document.getElementById('feedbackCharCount');
  const feedbackWebsiteInput = document.getElementById('feedbackWebsite');
  const feedbackCatPills = Array.from(document.querySelectorAll('#feedbackCategoryGroup .feedback-cat-pill'));

  let selectedFeedbackCategory = '功能許願';
  let isSubmittingFeedback = false;
  let lastFeedbackSubmitAt = 0;

  function getCoarseBrowserLabel() {
    const ua = navigator.userAgent || '';
    if (/Line\//i.test(ua)) return currentLang === 'zh' ? 'LINE 瀏覽器' : 'LINE In-App';
    if (/Instagram|FBAN|FBAV|Messenger/i.test(ua)) return t('env_browser_igfb');
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    const os = isIOS ? 'iOS' : (isAndroid ? 'Android' : t('env_os_desktop'));
    if (/Edg/i.test(ua)) return `${os} Edge`;
    if (/Firefox|FxiOS/i.test(ua)) return `${os} Firefox`;
    if (/Chrome|CriOS/i.test(ua)) return `${os} Chrome`;
    if (/Safari/i.test(ua)) return `${os} Safari`;
    return t('env_browser_generic', { os });
  }

  function buildFeedbackEnvSummary() {
    const sizeMap = {
      landscape: t('size_landscape_name'),
      portrait: t('size_portrait_name'),
      postcard: t('size_postcard_name')
    };
    const layoutMap = {
      classic: t('layout_a_title'),
      split: t('layout_b_title'),
      full: t('layout_c_title'),
      polaroid: t('layout_d_title')
    };
    const viewLabel = state.viewMode === 'all'
      ? t('env_view_all')
      : t('env_view_single', { page: formatPageLabel(state.currentPageIndex) });
    return t('env_summary', {
      size: sizeMap[state.size] || state.size,
      layout: layoutMap[state.layout] || state.layout,
      theme: state.theme,
      view: viewLabel,
      browser: getCoarseBrowserLabel(),
      res: `${window.innerWidth}×${window.innerHeight}`
    });
  }

  function updateFeedbackEnvPreview() {
    if (!feedbackEnvPreview) return;
    if (feedbackIncludeEnvCheckbox && !feedbackIncludeEnvCheckbox.checked) {
      feedbackEnvPreview.textContent = t('feedback_no_env');
      return;
    }
    feedbackEnvPreview.textContent = buildFeedbackEnvSummary();
  }

  function openFeedbackModal() {
    if (!feedbackModal) return;
    updateFeedbackEnvPreview();
    if (feedbackCharCount && feedbackMessageInput) {
      feedbackCharCount.textContent = `${feedbackMessageInput.value.length} / 1000`;
    }
    feedbackModal.classList.add('open');
    if (feedbackMessageInput) {
      setTimeout(() => feedbackMessageInput.focus(), 80);
    }
  }

  function closeFeedbackModal() {
    if (!feedbackModal || isSubmittingFeedback) return;
    feedbackModal.classList.remove('open');
  }

  if (feedbackBtn) feedbackBtn.addEventListener('click', openFeedbackModal);
  if (sidebarFeedbackBtn) sidebarFeedbackBtn.addEventListener('click', openFeedbackModal);
  if (closeFeedbackModalBtn) closeFeedbackModalBtn.addEventListener('click', closeFeedbackModal);
  if (feedbackModal) {
    feedbackModal.addEventListener('click', (e) => {
      if (e.target === feedbackModal) closeFeedbackModal();
    });
  }

  feedbackCatPills.forEach(pill => {
    pill.addEventListener('click', () => {
      selectedFeedbackCategory = pill.getAttribute('data-category') || '功能許願';
      feedbackCatPills.forEach(btn => {
        const isActive = (btn === pill);
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-checked', String(isActive));
      });
    });
  });

  if (feedbackMessageInput && feedbackCharCount) {
    feedbackMessageInput.addEventListener('input', () => {
      feedbackCharCount.textContent = `${feedbackMessageInput.value.length} / 1000`;
    });
  }
  if (feedbackIncludeEnvCheckbox) {
    feedbackIncludeEnvCheckbox.addEventListener('change', updateFeedbackEnvPreview);
  }

  if (submitFeedbackBtn) {
    submitFeedbackBtn.addEventListener('click', async () => {
      if (isSubmittingFeedback) return;

      // Honeypot check: silently ignore automated bot submissions
      if (feedbackWebsiteInput && feedbackWebsiteInput.value.trim() !== '') {
        closeFeedbackModal();
        showToast(t('toast_feedback_thanks'));
        return;
      }

      const message = feedbackMessageInput ? feedbackMessageInput.value.trim() : '';
      if (!message) {
        showToast(t('toast_feedback_empty'));
        if (feedbackMessageInput) feedbackMessageInput.focus();
        return;
      }

      const now = Date.now();
      if (lastFeedbackSubmitAt > 0 && now - lastFeedbackSubmitAt < FEEDBACK_COOLDOWN_MS) {
        const waitSec = Math.ceil((FEEDBACK_COOLDOWN_MS - (now - lastFeedbackSubmitAt)) / 1000);
        showToast(t('toast_feedback_cooldown', { sec: waitSec }));
        return;
      }

      const endpoint = (FEEDBACK_ENDPOINT || '').trim();
      if (!endpoint) {
        showToast(t('toast_feedback_no_endpoint'));
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        showToast(t('toast_feedback_offline'));
        return;
      }

      const includeEnv = !feedbackIncludeEnvCheckbox || feedbackIncludeEnvCheckbox.checked;
      // P2: 資料最小化與透明原則 — 僅送出介面預覽所揭露的精簡摘要，不額外夾帶原始 User-Agent 與完整網址
      const payload = {
        submissionId: `${now}-${Math.random().toString(36).slice(2, 8)}`,
        category: selectedFeedbackCategory,
        message: message.slice(0, 1000),
        contact: feedbackContactInput ? feedbackContactInput.value.trim().slice(0, 120) : '',
        env: includeEnv ? buildFeedbackEnvSummary() : '',
        website: ''
      };

      isSubmittingFeedback = true;
      submitFeedbackBtn.disabled = true;
      submitFeedbackBtn.textContent = t('btn_submitting');
      if (closeFeedbackModalBtn) closeFeedbackModalBtn.disabled = true;

      try {
        let delivered = false;
        try {
          // text/plain 屬於 CORS Simple Request，可避開 Google Apps Script 不支援 OPTIONS preflight 的限制
          const res = await fetch(endpoint, {
            method: 'POST',
            mode: 'cors',
            redirect: 'follow',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
          });
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          const text = await res.text();
          if (text) {
            try {
              const parsed = JSON.parse(text);
              if (parsed && parsed.ok === false) {
                throw new Error(parsed.error || 'Server rejected feedback');
              }
            } catch (jsonErr) {
              if (jsonErr instanceof SyntaxError) {
                // Non-JSON 200 response still indicates successful receipt
              } else {
                throw jsonErr;
              }
            }
          }
          delivered = true;
        } catch (corsErr) {
          // 部分行動內嵌瀏覽器若阻擋跨網域轉址標頭，以 no-cors 備援（Apps Script 端依 submissionId 去重防重複寫入）
          if (corsErr instanceof TypeError && navigator.onLine !== false) {
            await fetch(endpoint, {
              method: 'POST',
              mode: 'no-cors',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify(payload)
            });
            delivered = true;
          } else {
            throw corsErr;
          }
        }

        if (delivered) {
          lastFeedbackSubmitAt = Date.now();
          if (feedbackMessageInput) feedbackMessageInput.value = '';
          if (feedbackCharCount) feedbackCharCount.textContent = '0 / 1000';
          isSubmittingFeedback = false;
          closeFeedbackModal();
          showToast(t('toast_feedback_sent'));
        }
      } catch (err) {
        console.error('Feedback submission failed:', err);
        showToast(t('toast_feedback_failed'));
      } finally {
        isSubmittingFeedback = false;
        submitFeedbackBtn.disabled = false;
        submitFeedbackBtn.textContent = t('btn_submit_feedback');
        if (closeFeedbackModalBtn) closeFeedbackModalBtn.disabled = false;
      }
    });
  }

  /* =====================================================================
     Privacy Policy & Legal Disclaimer Modal (P1, L1, L2, L3)
     ===================================================================== */
  const legalModal = document.getElementById('legalModal');
  const openLegalModalBtn = document.getElementById('openLegalModalBtn');
  const feedbackLegalLinkBtn = document.getElementById('feedbackLegalLinkBtn');
  const closeLegalModalBtn = document.getElementById('closeLegalModalBtn');

  function openLegalModal() {
    if (legalModal) legalModal.classList.add('open');
  }
  function closeLegalModal() {
    if (legalModal) legalModal.classList.remove('open');
  }

  if (openLegalModalBtn) openLegalModalBtn.addEventListener('click', openLegalModal);
  if (feedbackLegalLinkBtn) feedbackLegalLinkBtn.addEventListener('click', openLegalModal);
  if (closeLegalModalBtn) closeLegalModalBtn.addEventListener('click', closeLegalModal);
  if (legalModal) {
    legalModal.addEventListener('click', (e) => {
      if (e.target === legalModal) closeLegalModal();
    });
  }

  /* =====================================================================
     Keyboard Shortcuts Engine (項目 10：選中貼圖時鍵盤微調與刪除)
     ===================================================================== */
  window.addEventListener('keydown', (e) => {
    // Esc 優先關閉任何開啟中的可關閉彈窗或新手導覽（不關閉 loadingSpinnerOverlay）
    if (e.key === 'Escape') {
      if (fontDropdownEl && fontDropdownEl.classList.contains('is-open')) {
        e.preventDefault();
        setFontDropdownOpen(false);
        return;
      }
      const tourOverlayEl = document.getElementById('tourOverlay');
      if (tourOverlayEl && tourOverlayEl.classList.contains('open')) {
        e.preventDefault();
        endGuidedTour();
        return;
      }
      if (legalModal && legalModal.classList.contains('open')) {
        e.preventDefault();
        closeLegalModal();
        return;
      }
      if (feedbackModal && feedbackModal.classList.contains('open')) {
        e.preventDefault();
        closeFeedbackModal();
        return;
      }
      if (quickDayModal && quickDayModal.classList.contains('open')) {
        e.preventDefault();
        closeQuickDayModal();
        return;
      }
      if (pdfModal && pdfModal.classList.contains('open')) {
        e.preventDefault();
        pdfModal.classList.remove('open');
        return;
      }
      if (resetModal && resetModal.classList.contains('open')) {
        e.preventDefault();
        closeResetModal();
        return;
      }
      if (quickPdfIntroModal && quickPdfIntroModal.classList.contains('open')) {
        e.preventDefault();
        closeQuickPdfIntroModal();
        return;
      }
      if (quickPdfReadyModal && quickPdfReadyModal.classList.contains('open')) {
        e.preventDefault();
        closeQuickPdfReadyModal();
        return;
      }
    }

    // 如果使用者目前正在輸入文字（如輸入語錄或自訂紀念日），不觸發貼圖快捷鍵
    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag) || (document.activeElement && document.activeElement.isContentEditable)) {
      return;
    }

    if (state.selectedStickerId !== null) {
      const s = findStickerById(state.selectedStickerId);
      if (!s) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        deselectStickerInPlace();
        return;
      }

      const container = document.querySelector(`.sticker-container[data-sticker-id="${s.id}"]`);

      // 判斷按鍵
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        const stepPercent = e.shiftKey ? 2 : 0.5; // 按住 Shift 移動 2%，否則微調 0.5%
        
        if (e.key === 'ArrowUp') s.y = Math.max(0, Math.min(100, Math.round((s.y - stepPercent) * 10) / 10));
        if (e.key === 'ArrowDown') s.y = Math.max(0, Math.min(100, Math.round((s.y + stepPercent) * 10) / 10));
        if (e.key === 'ArrowLeft') s.x = Math.max(0, Math.min(100, Math.round((s.x - stepPercent) * 10) / 10));
        if (e.key === 'ArrowRight') s.x = Math.max(0, Math.min(100, Math.round((s.x + stepPercent) * 10) / 10));

        // 即時反應至 DOM
        applyStickerDomTransform(container, s);
        syncStickerUi(false);
        triggerAutoSave();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        deleteStickerById(s.id, t('toast_sticker_deleted_kbd'));
        return;
      }
    }
  }, true);

  /* =====================================================================
     Multi-Language DOM Application, Language Switcher & System Bootstrap
     ===================================================================== */
  function applyI18nToDom() {
    const meta = (I18N.langMeta && I18N.langMeta[currentLang]) || {
      htmlLang: currentLang === 'en' ? 'en' : 'zh-Hant',
      switchToLabel: currentLang === 'en' ? '正體中文' : 'EN',
      switchToTitle: currentLang === 'en' ? '切換為正體中文' : 'Switch to English'
    };

    if (document.documentElement) {
      document.documentElement.lang = meta.htmlLang;
    }

    const langToggleBtn = document.getElementById('langToggleBtn');
    const langToggleLabel = document.getElementById('langToggleLabel');
    if (langToggleLabel) langToggleLabel.textContent = meta.switchToLabel;
    if (langToggleBtn) {
      langToggleBtn.title = meta.switchToTitle;
      langToggleBtn.setAttribute('aria-label', meta.switchToTitle);
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (key) el.innerHTML = t(key);
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.title = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.placeholder = t(key);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (key) el.setAttribute('aria-label', t(key));
    });
    document.querySelectorAll('[data-i18n-label]').forEach((el) => {
      const key = el.getAttribute('data-i18n-label');
      if (key) el.setAttribute('label', t(key));
    });

    // Dynamic Month Pills (1~12)
    const shortMonths = (I18N.monthShort && I18N.monthShort[currentLang]) || [];
    document.querySelectorAll('#monthPillsSelect .month-pill[data-month-target]').forEach((pill) => {
      const target = pill.getAttribute('data-month-target');
      const mNum = parseInt(target, 10);
      if (!isNaN(mNum) && mNum >= 1 && mNum <= TOTAL_MONTH_PAGES && shortMonths[mNum - 1]) {
        pill.textContent = shortMonths[mNum - 1];
      }
    });

    // Cover Hero Month Dropdown
    const longMonths = (I18N.monthLong && I18N.monthLong[currentLang]) || [];
    if (DOM.coverHeroMonthSelect && longMonths.length === TOTAL_MONTH_PAGES) {
      Array.from(DOM.coverHeroMonthSelect.options).forEach((opt, i) => {
        if (longMonths[i]) opt.textContent = longMonths[i];
      });
    }

    // Memorial Month Dropdown
    const compactMonths = (I18N.monthCompact && I18N.monthCompact[currentLang]) || [];
    if (DOM.newMemorialMonth && compactMonths.length === TOTAL_MONTH_PAGES) {
      Array.from(DOM.newMemorialMonth.options).forEach((opt, i) => {
        if (compactMonths[i]) opt.textContent = compactMonths[i];
      });
    }

    // Refresh save status, dynamic lists, mobile preview toggle & open modals
    const saveTextEl = document.getElementById('saveStatusText');
    if (saveTextEl) saveTextEl.textContent = t(currentSaveStatusKey);

    updateMemorialDayDropdown();
    updateCustomMemorialList();
    syncMobilePreviewPane();
    syncFontDropdownUi();
    updateFeedbackEnvPreview();

    if (quickDayModal && quickDayModal.classList.contains('open') && quickModalDateText) {
      quickModalDateText.textContent = formatMonthDay(currentQuickDate.month, currentQuickDate.day);
    }
    if (pdfModal && pdfModal.classList.contains('open')) {
      refreshPdfDpiAuditBanner();
    }
    const tourOverlayEl = document.getElementById('tourOverlay');
    if (tourOverlayEl && tourOverlayEl.classList.contains('open')) {
      const activeStep = tourSteps[currentTourStep];
      const liveTarget = activeStep ? document.querySelector(activeStep.targetSelector) : null;
      if (liveTarget) positionTourHighlight(liveTarget, activeStep);
    }
  }

  function setLanguage(nextLang, options = { notify: true }) {
    const supported = Array.isArray(I18N.supportedLangs) ? I18N.supportedLangs : ['zh', 'en'];
    if (!supported.includes(nextLang)) return;

    const prevLang = currentLang;
    if (prevLang === nextLang) {
      applyI18nToDom();
      return;
    }

    // 僅自動替換「尚未被使用者修改」的預設語錄，保留使用者自訂語錄
    const prevDefaults = getDefaultQuotes(prevLang);
    const nextDefaults = getDefaultQuotes(nextLang);
    state.months.forEach((m, i) => {
      if (m && m.quote === prevDefaults[i]) {
        m.quote = nextDefaults[i];
      }
    });

    currentLang = nextLang;

    // 若使用者未手動選擇國定假日地區，依語系預設規則同步（中文顯示台灣、英文預設不顯示）
    if (!holidayRegionTouched) {
      state.holidayRegion = (nextLang === 'zh' ? 'tw' : 'none');
    }

    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch (e) {}

    applyI18nToDom();
    syncFormInputsFromState();
    renderApp();

    if (options && options.notify) {
      showToast(t('toast_lang_switched'));
    }
  }

  const langToggleBtnEl = document.getElementById('langToggleBtn');
  if (langToggleBtnEl) {
    langToggleBtnEl.addEventListener('click', () => {
      const nextLang = (currentLang === 'zh') ? 'en' : 'zh';
      setLanguage(nextLang, { notify: true });
    });
  }

  // System Bootstrap: 先同步套用介面語系與預設表單狀態（避免英文介面閃現已勾選台灣節假日），再嘗試還原 IndexedDB 進度
  applyI18nToDom();
  syncFormInputsFromState();
  (async () => {
    try {
      const restored = await ProjectStorage.loadProject(true);
      applyI18nToDom();
      if (!restored) {
        syncFormInputsFromState();
        updateCustomMemorialList();
        updateMemorialDayDropdown();
        autoFitZoom();
        renderApp();
      }

      // 檢查是否首次進入並執行引導教學 (Onboarding Tour)
      let hasSeenTour = false;
      try {
        hasSeenTour = localStorage.getItem('JKR_SEEN_TOUR') === 'true';
      } catch (e) {}

      if (!hasSeenTour) {
        setTimeout(() => {
          startGuidedTour();
        }, 800);
      }
    } catch (e) {
      console.warn('Initial load fallback:', e);
      applyI18nToDom();
      syncFormInputsFromState();
      updateCustomMemorialList();
      updateMemorialDayDropdown();
      autoFitZoom();
      renderApp();
    }
  })();

})();
