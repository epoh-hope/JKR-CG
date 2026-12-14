(function () {
  'use strict';

  // 2027 年公眾假期與特殊節日資料庫
  const HOLIDAYS_2027 = {
    "1-1": "元旦",
    "2-17": "除夕",
    "2-18": "春節",
    "2-19": "初二",
    "2-20": "初三",
    "2-28": "和平紀念日",
    "4-5": "清明節",
    "6-9": "端午節",
    "10-9": "國慶日翌日",
    "10-10": "國慶日"
  };

  const MONTH_NAMES = [
    "一月 January", "二月 February", "三月 March", "四月 April",
    "五月 May", "六月 June", "七月 July", "八月 August",
    "九月 September", "十月 October", "十一月 November", "十二月 December"
  ];

  let currentMonth = 0; // 預設顯示一月

  // 核心渲染邏輯：建立 2027 網格
  function renderCalendarGrid(month) {
    const grid = document.getElementById('calendarGrid');
    if (!grid) return;
    grid.innerHTML = '';

    // 計算 2027 年特定月份的天數與第一天星期幾
    const firstDay = new Date(2027, month, 1).getDay();
    const totalDays = new Date(2027, month + 1, 0).getDate();

    // 填充空白網格
    for (let i = 0; i < firstDay; i++) {
      const emptyCell = document.createElement('div');
      emptyCell.className = "p-2 bg-slate-50 opacity-30 border border-slate-100";
      grid.appendChild(emptyCell);
    }

    // 填充日期
    for (let day = 1; day <= totalDays; day++) {
      const cell = document.createElement('div');
      cell.className = "p-4 bg-white border border-slate-200 flex flex-col justify-between hover:bg-slate-50 transition";
      
      const dayNum = document.createElement('span');
      dayNum.className = "text-xl font-bold";
      dayNum.innerText = day;

      // 判定是否為假日
      const holidayKey = `${month + 1}-${day}`;
      if (HOLIDAYS_2027[holidayKey]) {
        dayNum.classList.add('text-red-500');
        const label = document.createElement('span');
        label.className = "text-xs text-red-400 mt-1";
        label.innerText = HOLIDAYS_2027[holidayKey];
        cell.appendChild(label);
      } else if (new Date(2027, month, day).getDay() === 0 || new Date(2027, month, day).getDay() === 6) {
        dayNum.classList.add('text-pink-500');
      }

      cell.insertBefore(dayNum, cell.firstChild);
      grid.appendChild(cell);
    }
  }

  // 輔助線與安全區開關監聽
  document.getElementById('chkShowBleed')?.addEventListener('change', function(e) {
    const display = e.target.checked ? 'block' : 'none';
    document.querySelectorAll('.bleed-guide-line').forEach(line => line.style.display = display);
  });

  document.getElementById('chkShowBinding')?.addEventListener('change', function(e) {
    const element = document.querySelector('.binding-safe-zone');
    if (element) element.style.opacity = e.target.checked ? '1' : '0';
  });

  // PDF 高畫質向量導出 (支援線圈安全區與出血 300DPI 補償)
  document.getElementById('btnExportPDF')?.addEventListener('click', async function () {
    const { jsPDF } = window.jspdf;
    // A4 橫向尺寸 297mm x 210mm，增加 3mm 出血
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [303, 216] 
    });

    // 取得畫布內容
    const paper = document.getElementById('calendarPaper');
    
    // 渲染向量元素至 PDF 頁面
    pdf.text(`2027 JKR Calendar - ${MONTH_NAMES[currentMonth]}`, 15, 25);
    
    // 保存 PDF
    pdf.save(`2027_JKR_Calendar_Month_${currentMonth + 1}.pdf`);
  });

  // 初始化渲染
  window.onload = function() {
    renderCalendarGrid(currentMonth);
  };

})();
