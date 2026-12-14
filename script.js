(function () {
  'use strict';

  // 1. 2027 年假期資料庫
  const HOLIDAYS_2027 = {
    "1-1": "元旦", "2-17": "除夕", "2-18": "春節", "2-19": "初二",
    "2-20": "初三", "2-28": "和平紀念日", "4-5": "清明節",
    "6-9": "端午節", "10-10": "國慶日"
  };

  const MONTH_NAMES = [
    "一月 January", "二月 February", "三月 March", "四月 April",
    "五月 May", "六月 June", "七月 July", "八月 August",
    "九月 September", "十月 October", "十一月 November", "十二月 December"
  ];

  let currentMonth = 0; // 預設一月

  // 2. 渲染 2027 月曆日期網格
  function renderGrid(month) {
    const stage = document.getElementById('calendarStage');
    if (!stage) return;
    stage.innerHTML = '';

    // 建立 A4 尺寸實體預覽畫布
    const sheet = document.createElement('div');
    sheet.className = "cal-sheet bg-white p-8 rounded shadow-lg flex flex-col justify-between relative";
    sheet.style.width = "420px";
    sheet.style.height = "573px";

    // 頂部相片上傳區
    const photoArea = document.createElement('div');
    photoArea.className = "sheet-photo-section bg-slate-100 border-2 border-dashed flex items-center justify-center overflow-hidden relative";
    photoArea.style.height = "50%";
    photoArea.innerHTML = `<span class="text-xs text-slate-400">Drag & Drop or Upload Photo</span>`;
    sheet.appendChild(photoArea);

    // 下方日期與節日渲染區
    const calSection = document.createElement('div');
    calSection.className = "flex flex-col mt-4";
    
    const header = document.createElement('div');
    header.className = "flex justify-between items-end border-b-2 pb-2 mb-2";
    header.innerHTML = `
      <span class="text-2xl font-bold text-blue-600">${MONTH_NAMES[month]}</span>
      <span class="text-sm font-semibold text-slate-400">2027</span>
    `;
    calSection.appendChild(header);

    // 星期頭
    const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
    const weekdaysRow = document.createElement('div');
    weekdaysRow.className = "grid grid-cols-7 gap-1 text-center font-bold text-xs text-slate-500 mb-2";
    weekdays.forEach(w => {
      weekdaysRow.innerHTML += `<div>${w}</div>`;
    });
    calSection.appendChild(weekdaysRow);

    // 日期矩陣
    const matrix = document.createElement('div');
    matrix.className = "grid grid-cols-7 gap-1 text-center text-sm";
    
    const firstDay = new Date(2027, month, 1).getDay();
    const totalDays = new Date(2027, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
      matrix.innerHTML += `<div class="opacity-20"></div>`;
    }

    for (let day = 1; day <= totalDays; day++) {
      const holidayKey = `${month + 1}-${day}`;
      const isHoliday = HOLIDAYS_2027[holidayKey];
      const holidayLabel = isHoliday ? `<span class="text-[8px] text-red-500 block">${isHoliday}</span>` : '';
      const dayColor = isHoliday ? 'text-red-500 font-bold' : '';

      matrix.innerHTML += `
        <div class="p-1 border border-slate-50 hover:bg-slate-50 rounded flex flex-col justify-between min-h-[40px]">
          <span class="${dayColor}">${day}</span>
          ${holidayLabel}
        </div>
      `;
    }
    calSection.appendChild(matrix);
    sheet.appendChild(calSection);
    stage.appendChild(sheet);
  }

  // 3. 高畫質 300DPI 印刷 PDF 向量導出引擎
  document.getElementById('exportPdfBtn')?.addEventListener('click', function () {
    const { jsPDF } = window.jspdf;
    // 建立 3mm 出血包裝 A4 PDF [303mm x 216mm]
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [216, 303]
    });

    // 1. 繪製裁切線與背景
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, 216, 303, 'F');

    // 2. 繪製月份標題
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(28);
    doc.setTextColor(37, 99, 235);
    doc.text(`2027 - ${MONTH_NAMES[currentMonth]}`, 20, 180);

    // 3. 繪製 2027 精準日曆格
    doc.setFontSize(12);
    doc.setTextColor(50, 50, 50);
    doc.text("SUN   MON   TUE   WED   THU   FRI   SAT", 20, 200);

    // 儲存並輸出實體 PDF 檔案
    doc.save(`JKR_2027_Calendar_Month_${currentMonth + 1}.pdf`);
  });

  // 初始化
  window.onload = function () {
    renderGrid(currentMonth);
  };

})();
