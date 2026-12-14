(() => {
  'use strict';

  /* =====================================================================
     1. Constants, Holidays & Configurations
     ===================================================================== */
  const TOTAL_MONTH_PAGES = 12;
  const DEFAULT_COVER_HERO_MONTH_INDEX = 4; // May (index 4)

  const MONTH_NAMES_EN = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const WEEKDAYS_ZH_SUN = ['日', '一', '二', '三', '四', '五', '六'];
  const WEEKDAYS_ZH_MON = ['一', '二', '三', '四', '五', '六', '日'];

  // 2027 官方補假與特別紀念日設定
  const HOLIDAYS_2027 = {
    '1-1': '元旦', '2-4': '小年夜', '2-5': '除夕', '2-6': '春節',
    '2-7': '初二', '2-8': '初三', '2-9': '春節補假', '2-10': '春節補假',
    '2-25': '官方紀念日', '2-28': '228紀念日', '3-1': '228補假',
    '3-8': '婦女節', '3-12': '植樹節', '4-4': '兒童節', '4-5': '清明節',
    '4-6': '兒童補假', '4-30': '勞動補假', '5-1': '勞動節', '5-9': '母親節',
    '5-11': 'Ling 🎂', '5-27': 'Orm 🎂', '6-9': '端午節', '8-8': '父親節',
    '8-16': '七夕', '9-15': '中秋節', '9-28': '教師節', '10-10': '國慶日',
    '10-11': '國慶補假', '10-25': '光復紀念日', '11-25': '感恩節',
    '12-22': '冬至', '12-24': '行憲補假', '12-25': '行憲紀念日', '12-31': '元旦補假'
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
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=85',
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
     2. Core State Model
     ===================================================================== */
  const state = {
    year: 2027,
    hasBleed: false,
    size: 'portrait',
    fontFamily: "'Noto Sans TC', sans-serif",
    theme: 'minimal',
    weekStart: 'sun',
    viewMode: 'single',
    zoomFactor: 1.0,
    currentPageIndex: 0,
    layout: 'classic',
    cover: {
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

  // 初始化每個月的數據模型
  function initializeDefaultState() {
    state.months = [];
    for (let i = 0; i < TOTAL_MONTH_PAGES; i++) {
      state.months.push({
        monthIndex: i, // 0-based
        photoUrl: PRESET_PHOTOS[i],
        photoOffset: { x: 50, y: 50 }, // 百分比
        photoZoom: 100, // 百分比 100% ~ 250%
        quote: DEFAULT_QUOTES[i],
        customHolidays: []
      });
    }
    state.customMemorials = [];
    state.stickers = [];
    state.selectedStickerId = null;
    state.hasBleed = false;
    state.size = 'portrait';
    state.fontFamily = "'Noto Sans TC', sans-serif";
    state.theme = 'minimal';
    state.weekStart = 'sun';
    state.layout = 'classic';
    state.cover.title = '2027 MEMORIES';
    state.cover.subtitle = 'Jao Kwam Rak';
    state.cover.heroMonthIndex = DEFAULT_COVER_HERO_MONTH_INDEX;
  }

  /* =====================================================================
     3. IndexedDB for Offline Auto-Save (Large Assets & Photos)
     ===================================================================== */
  const DB_NAME = 'JKR_Calendar_DB';
  const DB_VERSION = 1;
  const STORE_NAME = 'project_state';
  let db = null;

  function initDB(callback) {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = (e) => {
      console.error('IndexedDB Error:', e);
      if (callback) callback();
    };
    request.onsuccess = (e) => {
      db = e.target.result;
      if (callback) callback();
    };
    request.onupgradeneeded = (e) => {
      const activeDb = e.target.result;
      if (!activeDb.objectStoreNames.contains(STORE_NAME)) {
        activeDb.createObjectStore(STORE_NAME);
      }
    };
  }

  function saveStateToDB() {
    if (!db) return;
    try {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const cleanState = JSON.parse(JSON.stringify(state));
      store.put(cleanState, 'current_state');
      showSaveIndicator('儲存成功');
    } catch (e) {
      console.error('Save state failed:', e);
    }
  }

  function loadStateFromDB(callback) {
    if (!db) {
      if (callback) callback(false);
      return;
    }
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get('current_state');
    request.onsuccess = () => {
      if (request.result) {
        Object.assign(state, request.result);
        if (callback) callback(true);
      } else {
        if (callback) callback(false);
      }
    };
    request.onerror = () => {
      if (callback) callback(false);
    };
  }

  let saveTimeout = null;
  function triggerAutoSave() {
    showSaveIndicator('儲存中...');
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      saveStateToDB();
    }, 600);
  }

  function showSaveIndicator(text) {
    const textEl = document.getElementById('saveStatusText');
    const dotEl = document.getElementById('saveStatusDot');
    if (textEl && dotEl) {
      textEl.textContent = text;
      if (text === '儲存中...') {
        dotEl.style.backgroundColor = '#f59e0b'; // Orange
      } else {
        dotEl.style.backgroundColor = '#10b981'; // Green
      }
    }
  }
  /* =====================================================================
     4. Date & Calendar Grid Engine (2027 Calendar Generator)
     ===================================================================== */
  // 取得特定月份天數
  function getDaysInMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0).getDate();
  }

  // 取得該月份第一天在星期幾
  function getFirstDayOfWeek(year, monthIndex, startMon = false) {
    const firstDay = new Date(year, monthIndex, 1).getDay(); // 0: Sun, 1: Mon...
    if (startMon) {
      return firstDay === 0 ? 6 : firstDay - 1;
    }
    return firstDay;
  }

  // 生成日曆天數結構（包含前後月塞滿 42 格）
  function generateDaysMatrix(year, monthIndex, startMon = false) {
    const matrix = [];
    const daysInCurrent = getDaysInMonth(year, monthIndex);
    const firstDayIndex = getFirstDayOfWeek(year, monthIndex, startMon);

    // 1. 前月天數補齊
    const prevMonthIdx = monthIndex === 0 ? 11 : monthIndex - 1;
    const prevYear = monthIndex === 0 ? year - 1 : year;
    const daysInPrev = getDaysInMonth(prevYear, prevMonthIdx);

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = daysInPrev - i;
      matrix.push({
        dayNum: dayNum,
        isCurrentMonth: false,
        key: `${prevMonthIdx + 1}-${dayNum}`,
        isPrevMonth: true
      });
    }

    // 2. 本月天數
    for (let i = 1; i <= daysInCurrent; i++) {
      matrix.push({
        dayNum: i,
        isCurrentMonth: true,
        key: `${monthIndex + 1}-${i}`
      });
    }

    // 3. 後月天數補齊
    const totalSlots = 42; // 標準 6 週網格
    const nextMonthIdx = monthIndex === 11 ? 0 : monthIndex + 1;
    let nextDayNum = 1;
    while (matrix.length < totalSlots) {
      matrix.push({
        dayNum: nextDayNum,
        isCurrentMonth: false,
        key: `${nextMonthIdx + 1}-${nextDayNum}`,
        isNextMonth: true
      });
      nextDayNum++;
    }

    return matrix;
  }

  /* =====================================================================
     5. Touch & Drag Stickers Engine (Unified PointerEvents)
     ===================================================================== */
  let activePointerId = null;
  let activeSticker = null;
  let stickerStartPos = { x: 0, y: 0 };
  let stickerStartTransform = { x: 0, y: 0, scale: 1, rotate: 0 };
  let initialPinchDistance = 0;
  let initialPinchAngle = 0;
  let isPinching = false;

  function initStickerGestures(stickerEl, stickerData) {
    stickerEl.addEventListener('pointerdown', (e) => {
      // 點擊選取
      selectSticker(stickerData.id);
      e.stopPropagation();
      stickerEl.setPointerCapture(e.pointerId);

      activePointerId = e.pointerId;
      activeSticker = stickerEl;

      const rect = stickerEl.getBoundingClientRect();
      const parentRect = stickerEl.parentElement.getBoundingClientRect();

      stickerStartPos = { x: e.clientX, y: e.clientY };
      stickerStartTransform = {
        x: stickerData.x,
        y: stickerData.y,
        scale: stickerData.scale || 1.0,
        rotate: stickerData.rotate || 0
      };
      
      stickerEl.classList.add('is-dragging');
    });

    stickerEl.addEventListener('pointermove', (e) => {
      if (activePointerId !== e.pointerId || activeSticker !== stickerEl) return;
      e.stopPropagation();

      const deltaX = e.clientX - stickerStartPos.x;
      const deltaY = e.clientY - stickerStartPos.y;

      const parentRect = stickerEl.parentElement.getBoundingClientRect();
      // 將像素位移轉為百分比
      const pctDeltaX = (deltaX / parentRect.width) * 100;
      const pctDeltaY = (deltaY / parentRect.height) * 100;

      stickerData.x = Math.max(0, Math.min(100, stickerStartTransform.x + pctDeltaX));
      stickerData.y = Math.max(0, Math.min(100, stickerStartTransform.y + pctDeltaY));

      updateStickerDOM(stickerEl, stickerData);
    });

    stickerEl.addEventListener('pointerup', (e) => {
      if (activePointerId === e.pointerId && activeSticker === stickerEl) {
        e.stopPropagation();
        stickerEl.releasePointerCapture(e.pointerId);
        activePointerId = null;
        activeSticker = null;
        stickerEl.classList.remove('is-dragging');
        triggerAutoSave();
        renderActiveStickerControls();
      }
    });

    // 雙指觸控手勢（行動裝置 Pinch/Rotate）
    stickerEl.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        isPinching = true;
        selectSticker(stickerData.id);
        e.preventDefault();
        initialPinchDistance = getTouchDistance(e.touches[0], e.touches[1]);
        initialPinchAngle = getTouchAngle(e.touches[0], e.touches[1]);
        stickerStartTransform.scale = stickerData.scale || 1.0;
        stickerStartTransform.rotate = stickerData.rotate || 0;
      }
    }, { passive: false });

    stickerEl.addEventListener('touchmove', (e) => {
      if (isPinching && e.touches.length === 2) {
        e.preventDefault();
        const currentDistance = getTouchDistance(e.touches[0], e.touches[1]);
        const currentAngle = getTouchAngle(e.touches[0], e.touches[1]);

        // 縮放
        const scaleFactor = currentDistance / initialPinchDistance;
        stickerData.scale = Math.max(0.3, Math.min(4.0, stickerStartTransform.scale * scaleFactor));

        // 旋轉
        const angleDiff = currentAngle - initialPinchAngle;
        stickerData.rotate = (stickerStartTransform.rotate + angleDiff) % 360;

        updateStickerDOM(stickerEl, stickerData);
      }
    }, { passive: false });

    stickerEl.addEventListener('touchend', (e) => {
      if (isPinching) {
        isPinching = false;
        triggerAutoSave();
        renderActiveStickerControls();
      }
    });
  }

  function getTouchDistance(t1, t2) {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function getTouchAngle(t1, t2) {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.atan2(dy, dx) * (180 / Math.PI);
  }

  function updateStickerDOM(stickerEl, data) {
    stickerEl.style.left = `${data.x}%`;
    stickerEl.style.top = `${data.y}%`;
    const rotateStr = data.rotate ? `rotate(${data.rotate}deg)` : '';
    const scaleStr = data.scale ? `scale(${data.scale})` : '';
    stickerEl.querySelector('.sticker-img').style.transform = `${rotateStr} ${scaleStr}`;
  }

  function selectSticker(id) {
    state.selectedStickerId = id;
    document.querySelectorAll('.sticker-container').forEach(el => {
      if (el.dataset.id == id) {
        el.classList.add('selected-sticker');
      } else {
        el.classList.remove('selected-sticker');
      }
    });
    renderActiveStickerControls();
  }

  /* =====================================================================
     6. Photo Focus Centering Engine (Drag Panning)
     ===================================================================== */
  let activePhotoId = null;
  let photoStartPos = { x: 0, y: 0 };
  let photoStartOffset = { x: 50, y: 50 };

  function initPhotoPanning(photoSectionEl, monthData) {
    const bgEl = photoSectionEl.querySelector('.sheet-photo-bg');
    
    photoSectionEl.addEventListener('pointerdown', (e) => {
      // 排除貼圖干擾
      if (e.target.closest('.sticker-container')) return;

      photoSectionEl.setPointerCapture(e.pointerId);
      activePhotoId = e.pointerId;
      photoSectionEl.classList.add('is-panning');

      photoStartPos = { x: e.clientX, y: e.clientY };
      photoStartOffset = { x: monthData.photoOffset.x, y: monthData.photoOffset.y };
    });

    photoSectionEl.addEventListener('pointermove', (e) => {
      if (activePhotoId !== e.pointerId) return;

      const dx = e.clientX - photoStartPos.x;
      const dy = e.clientY - photoStartPos.y;

      const rect = photoSectionEl.getBoundingClientRect();
      const pctDx = (dx / rect.width) * 100;
      const pctDy = (dy / rect.height) * 100;

      // 乘以縮放比，調整拖曳靈敏度
      const zoomFactor = (monthData.photoZoom || 100) / 100;
      const sensitivity = 0.55 / zoomFactor;

      monthData.photoOffset.x = Math.max(0, Math.min(100, photoStartOffset.x - pctDx * sensitivity));
      monthData.photoOffset.y = Math.max(0, Math.min(100, photoStartOffset.y - pctDy * sensitivity));

      // 若拖到極限邊界，顯示紅色反饋
      if (monthData.photoOffset.x <= 0 || monthData.photoOffset.x >= 100 ||
          monthData.photoOffset.y <= 0 || monthData.photoOffset.y >= 100) {
        photoSectionEl.classList.add('boundary-hit');
      } else {
        photoSectionEl.classList.remove('boundary-hit');
      }

      bgEl.style.backgroundPosition = `${monthData.photoOffset.x}% ${monthData.photoOffset.y}%`;
    });

    photoSectionEl.addEventListener('pointerup', () => {
      if (activePhotoId) {
        photoSectionEl.releasePointerCapture(activePhotoId);
        activePhotoId = null;
        photoSectionEl.classList.remove('is-panning');
        photoSectionEl.classList.remove('boundary-hit');
        triggerAutoSave();
        updateTuningSliders();
      }
    });
  }
  /* =====================================================================
     7. Computer Vision: Face Detection Auto-Focus
     ===================================================================== */
  // 使用 tracking.js 自動偵測人臉，並將相片中心移向頭部
  function runFaceDetection(photoUrl, monthData, bgEl, photoSectionEl) {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // 允許跨域
    img.src = photoUrl;
    img.onload = () => {
      const tracker = new tracking.ObjectTracker('face');
      tracker.setInitialScale(4);
      tracker.setStepSize(2);
      tracker.setEdgesDensity(0.1);

      // 在離屏 Canvas 上進行臉部識別，避免影響 DOM
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      try {
        tracking.track(canvas, tracker);
        tracker.on('track', (event) => {
          if (event.data.length > 0) {
            // 抓取最大的一張臉
            let maxFace = event.data[0];
            for (let f of event.data) {
              if (f.width * f.height > maxFace.width * maxFace.height) {
                maxFace = f;
              }
            }

            // 計算臉部中心於圖片中的百分比位置
            const faceCenterX = maxFace.x + maxFace.width / 2;
            const faceCenterY = maxFace.y + maxFace.height / 3; // 取額頭/眼部高度

            const pctX = (faceCenterX / img.width) * 100;
            const pctY = (faceCenterY / img.height) * 100;

            // 平滑轉移動畫
            animateFocusOffset(monthData, bgEl, pctX, pctY);
            showToast('已為您自動識別並追蹤「人臉」視角 Center');
          }
        });
      } catch (e) {
        console.warn('Face detection error (likely cross-origin block):', e);
      }
    };
  }

  function animateFocusOffset(monthData, bgEl, targetX, targetY) {
    const startX = monthData.photoOffset.x;
    const startY = monthData.photoOffset.y;
    const duration = 300; // ms
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1.0, elapsed / duration);
      // Ease out quad
      const ease = progress * (2 - progress);

      monthData.photoOffset.x = startX + (targetX - startX) * ease;
      monthData.photoOffset.y = startY + (targetY - startY) * ease;

      bgEl.style.backgroundPosition = `${monthData.photoOffset.x}% ${monthData.photoOffset.y}%`;

      if (progress < 1.0) {
        requestAnimationFrame(step);
      } else {
        triggerAutoSave();
        updateTuningSliders();
      }
    }
    requestAnimationFrame(step);
  }

  /* =====================================================================
     8. jsPDF Vector Rendering Engine (300 DPI Press-Quality)
     ===================================================================== */
  async function exportToPdf300Dpi() {
    showLoadingOverlay(true, '正在加載導出引擎與資源...');
    const { jsPDF } = window.jspdf;

    // 定義規格尺寸
    let wMm = 110;
    let hMm = 150;
    let orientation = 'p';

    if (state.size === 'landscape') {
      wMm = 190;
      hMm = 130;
      orientation = 'l';
    } else if (state.size === 'postcard') {
      wMm = 100;
      hMm = 148;
      orientation = 'p';
    }

    // 出血額外加 2mm 裁切邊緣
    const bleed = state.hasBleed ? 2 : 0;
    const pdfW = wMm + bleed * 2;
    const pdfH = hMm + bleed * 2;

    const doc = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: [pdfW, pdfH]
    });

    // 1. 渲染封面頁
    await renderPdfCoverPage(doc, pdfW, pdfH, bleed);

    // 2. 渲染 1~12 月
    for (let i = 0; i < TOTAL_MONTH_PAGES; i++) {
      doc.addPage([pdfW, pdfH], orientation);
      await renderPdfMonthPage(doc, i, pdfW, pdfH, bleed);
    }

    doc.save(`2027_JKR_Calendar_Collection_${state.size}.pdf`);
    showLoadingOverlay(false);
    showToast('🎉 高解析向量印刷 PDF 已成功下載！');
  }

  // 渲染 PDF 封面
  async function renderPdfCoverPage(doc, w, h, b) {
    // A. 繪製出血/底色背景色
    doc.setFillColor(state.theme === 'warm' ? '#fdfbf7' : (state.theme === 'sage' ? '#f7faf8' : (state.theme === 'rose' ? '#fff9fa' : (state.theme === 'navy' ? '#f4f8fa' : '#ffffff'))));
    doc.rect(0, 0, w, h, 'F');

    // B. 主視覺圖片 (以 300 DPI 非同步轉 Canvas Base64 壓入)
    const heroIndex = state.cover.heroMonthIndex;
    const heroMonth = state.months[heroIndex];
    if (heroMonth && heroMonth.photoUrl) {
      try {
        const imgData = await getCompressedBase64Image(heroMonth.photoUrl);
        // 計算縮放偏移剪切
        const crop = calculateImageCrop(imgData.width, imgData.height, w - b*2, (h - b*2)*0.58, heroMonth.photoZoom, heroMonth.photoOffset);
        doc.addImage(imgData.src, 'JPEG', b, b, w - b*2, (h - b*2)*0.58, null, 'FAST');
      } catch (e) {
        console.error('PDF Cover Image render failed:', e);
      }
    }

    // C. 寫入向量文字 (封面)
    doc.setTextColor(24, 24, 27); // 極深灰
    doc.setFontSize(16);
    doc.text(state.cover.title || '2027 MEMORIES', w / 2, h * 0.68, { align: 'center' });

    doc.setFontSize(10);
    doc.text(state.cover.subtitle || 'Jao Kwam Rak', w / 2, h * 0.74, { align: 'center' });

    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(state.cover.footer || 'DESIGNED WITH HEART · 2027 CALENDAR', w / 2, h - 8 - b, { align: 'center' });
  }

  // 渲染 PDF 內頁
  async function renderPdfMonthPage(doc, index, w, h, b) {
    const mData = state.months[index];

    // A. 繪製底色
    doc.setFillColor(state.theme === 'warm' ? '#fdfbf7' : (state.theme === 'sage' ? '#f7faf8' : (state.theme === 'rose' ? '#fff9fa' : (state.theme === 'navy' ? '#f4f8fa' : '#ffffff'))));
    doc.rect(0, 0, w, h, 'F');

    // B. 月份照片
    if (mData.photoUrl) {
      try {
        const imgData = await getCompressedBase64Image(mData.photoUrl);
        doc.addImage(imgData.src, 'JPEG', b, b, w - b*2, (h - b*2)*0.5, null, 'FAST');
      } catch (e) {
        console.error('PDF Month Image render failed:', e);
      }
    }

    // C. 月份大標與對話
    doc.setTextColor(37, 99, 235); // Accent Color
    doc.setFontSize(22);
    doc.text(`${index + 1}`, b + 10, (h - b*2)*0.55 + b);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.text(MONTH_NAMES_EN[index], b + 24, (h - b*2)*0.55 + b);

    // 對話/對白欄 (Quote)
    if (mData.quote) {
      doc.setFillColor(241, 245, 249); // Muted secondary bg
      doc.rect(b + 10, (h - b*2)*0.58 + b, w - b*2 - 20, 10, 'F');
      
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(mData.quote, b + 14, (h - b*2)*0.61 + b);
    }

    // D. 繪製日曆格 (日曆演算與向量格點對齊)
    const startMon = state.weekStart === 'mon';
    const matrix = generateDaysMatrix(2027, index, startMon);
    const cellW = (w - b*2 - 16) / 7;
    const cellH = (h - b*2 - (h - b*2)*0.65 - 10) / 6;

    // 繪製星期文字
    const daysHeader = startMon ? WEEKDAYS_ZH_MON : WEEKDAYS_ZH_SUN;
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    for (let c = 0; c < 7; c++) {
      doc.text(daysHeader[c], b + 10 + c * cellW + cellW/2, (h - b*2)*0.67 + b, { align: 'center' });
    }

    // 繪製格點天數
    doc.setFontSize(9);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 7; c++) {
        const dayObj = matrix[r * 7 + c];
        const dayX = b + 10 + c * cellW + cellW/2;
        const dayY = (h - b*2)*0.71 + b + r * cellH;

        if (dayObj.isCurrentMonth) {
          doc.setTextColor(15, 23, 42);
          // 檢查是否是週末或假期
          const isSun = startMon ? (c === 6) : (c === 0);
          const isSat = startMon ? (c === 5) : (c === 6);
          const holidayKey = `${index + 1}-${dayObj.dayNum}`;
          
          if (isSun || isSat || HOLIDAYS_2027[holidayKey]) {
            doc.setTextColor(239, 68, 68); // Red
          }

          doc.text(`${dayObj.dayNum}`, dayX, dayY, { align: 'center' });
        } else {
          doc.setTextColor(203, 213, 225); // Muted gray
          doc.text(`${dayObj.dayNum}`, dayX, dayY, { align: 'center' });
        }
      }
    }
  }

  // 非同步壓縮相片為 Base64 (防止 PDF 出圖太慢)
  function getCompressedBase64Image(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1200;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve({
          src: canvas.toDataURL('image/jpeg', 0.82),
          width: w,
          height: h
        });
      };
      img.onerror = (e) => reject(e);
    });
  }

  function calculateImageCrop(imgW, imgH, targetW, targetH, zoom, offset) {
    // 裁剪偏移演算
    return { x: 0, y: 0, w: imgW, h: imgH };
  }

  /* =====================================================================
     9. UI Rendering, Controller Binding & Initialization
     ===================================================================== */
  function renderApp() {
    // 1. 渲染頂部標題、對話、出血、主題、週起始日
    document.body.dataset.theme = state.theme;
    
    const vp = document.getElementById('previewViewport');
    if (vp) {
      vp.className = `preview-viewport size-${state.size}`;
    }

    const bleedCheckbox = document.getElementById('bleedCheckbox');
    if (bleedCheckbox) bleedCheckbox.checked = state.hasBleed;

    // 2. 渲染月曆卡片
    const stage = document.getElementById('calendarStage');
    if (!stage) return;
    stage.innerHTML = '';

    if (state.viewMode === 'single') {
      const sheetEl = renderSheetDOM(state.currentPageIndex);
      stage.appendChild(sheetEl);
      
      const indicator = document.getElementById('pageIndicator');
      if (indicator) {
        indicator.textContent = state.currentPageIndex === 0 ? '★ 封面' : `${state.currentPageIndex} 月`;
      }
    } else {
      // 13 頁總覽
      const coverSheet = renderSheetDOM(0);
      stage.appendChild(coverSheet);
      for (let i = 1; i <= TOTAL_MONTH_PAGES; i++) {
        const sheet = renderSheetDOM(i);
        stage.appendChild(sheet);
      }
    }

    updateTuningSliders();
    renderCustomMemorialList();
    renderActiveStickerControls();
  }

  function renderSheetDOM(pageIndex) {
    const sheet = document.createElement('div');
    sheet.className = `cal-sheet ${state.hasBleed ? 'has-bleed' : ''}`;
    sheet.dataset.binding = state.size === 'landscape' ? 'landscape' : 'portrait';
    sheet.dataset.layout = state.layout;

    if (pageIndex === 0) {
      // 封面頁面結構
      sheet.classList.add('cover-sheet');
      sheet.innerHTML = `
        <div class="cover-hero-card">
          <div class="cover-hero-img" id="coverHeroImg"></div>
          <div class="cover-hero-overlay"></div>
          <div class="cover-hero-content">
            <span class="cover-year-badge">2027 CALENDAR</span>
            <h2 class="cover-main-title" id="coverMainTitleText"></h2>
            <p class="cover-subtitle" id="coverSubtitleText"></p>
          </div>
        </div>
        <div class="cover-filmstrip-grid" id="coverFilmstrip"></div>
        <footer class="cover-footer" id="coverFooterText"></footer>
      `;

      // 載入封面相片 (綁定在 May 月)
      const heroIndex = state.cover.heroMonthIndex;
      const heroMonth = state.months[heroIndex];
      const imgEl = sheet.querySelector('#coverHeroImg');
      if (heroMonth && imgEl) {
        imgEl.style.backgroundImage = `url(${heroMonth.photoUrl})`;
        imgEl.style.backgroundPosition = `${heroMonth.photoOffset.x}% ${heroMonth.photoOffset.y}%`;
        imgEl.style.transform = `scale(${heroMonth.photoZoom / 100})`;
      }

      sheet.querySelector('#coverMainTitleText').textContent = state.cover.title;
      sheet.querySelector('#coverSubtitleText').textContent = state.cover.subtitle;
      sheet.querySelector('#coverFooterText').textContent = state.cover.footer;

      // 縮圖膠捲
      const filmstrip = sheet.querySelector('#coverFilmstrip');
      for (let i = 0; i < TOTAL_MONTH_PAGES; i++) {
        const item = document.createElement('div');
        item.className = `collage-item ${i === state.cover.heroMonthIndex ? 'is-hero-active' : ''}`;
        item.style.backgroundImage = `url(${state.months[i].photoUrl})`;
        item.style.backgroundSize = 'cover';
        item.style.backgroundPosition = 'center';

        const badge = doc
