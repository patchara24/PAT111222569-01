export function buildPureHtmlTopicRuntimeJs(): string {
  return `
    var activeSyllabusTab = 'S22107';
    var showSyllabusPdfPreview = false;
    var activeLessonUnitNumber = 1;
    var showLessonPdfPreview = false;
    var activeAssignmentFilter = 'all';
    var activeArchivePdfId = '';
    var standaloneFolderIdx = 0;
    var topicFolderIdxMap = {};

    function formatCategoryIndicatorsLabel(categoryId, label) {
      var trimmed = String(label || '').trim();
      if (trimmed) return trimmed;
      if (categoryId === 'cat-curriculum') return 'ส22107 · ส23105 · 29/30';
      if (categoryId === 'cat-learners') return '7 ชิ้นงาน · ใบงาน 1.1–5.4';
      if (categoryId === 'cat-professional') return 'PLC · CAR · PA · T-SAR';
      if (categoryId === 'workload-12') return '12 เมนูย่อย';
      return 'หมวดหมู่เพิ่มเติม';
    }

    function generateMenuIdFromTitle(menuTitle, existingIds) {
      var normalized = String(menuTitle || '').trim().toLowerCase()
        .replace(/[^\\u0E00-\\u0E7Fa-z0-9\\s_-]+/g, '')
        .replace(/[\\s_]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');
      var base = normalized || 'menu';
      var taken = {};
      (existingIds || []).forEach(function (id) {
        var clean = String(id || '').trim();
        if (clean) taken[clean] = true;
      });
      if (!taken[base]) return base;
      var counter = 2;
      while (taken[base + '-' + counter]) {
        counter += 1;
      }
      return base + '-' + counter;
    }

    function normalizeCanvaUrls(rawUrl) {
      var trimmed = String(rawUrl || '').trim();
      if (!trimmed) {
        return { valid: false, viewUrl: '', embedUrl: '', error: 'กรุณาระบุลิงก์งานออกแบบ Canva' };
      }
      var parsed;
      try {
        var candidate = /^https?:\\/\\//i.test(trimmed) ? trimmed : ('https://' + trimmed);
        parsed = new URL(candidate);
      } catch (e) {
        return { valid: false, viewUrl: '', embedUrl: '', error: 'รูปแบบลิงก์ Canva ไม่ถูกต้อง' };
      }
      var host = String(parsed.hostname || '').toLowerCase();
      var isCanva = host === 'canva.com' || host.slice(-10) === '.canva.com' || host === 'canva.site' || host.slice(-11) === '.canva.site';
      if (!isCanva) {
        return { valid: false, viewUrl: '', embedUrl: '', error: 'กรุณาใช้ลิงก์จาก canva.com หรือ canva.site เท่านั้น' };
      }
      var m = parsed.pathname.match(/^\\/design\\/([^/]+)(?:\\/([^/]+))?/);
      if (m) {
        var designId = m[1];
        var seg = m[2];
        var token = (seg && seg !== 'edit' && seg !== 'view' && seg !== 'watch') ? ('/' + seg) : '';
        var base = 'https://www.canva.com/design/' + designId + token + '/view';
        return { valid: true, viewUrl: base, embedUrl: base + '?embed' };
      }
      var viewUrl = parsed.toString();
      return { valid: true, viewUrl: viewUrl, embedUrl: viewUrl };
    }

    function renderPdfEmbedBox(pdfUrl, title) {
      var href = safeUrl(pdfUrl);
      if (!href) return '';
      return '<div class="mt-4 overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">' +
        '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7D8EF] bg-[#FAF6FB] px-4 py-2.5 text-xs">' +
          '<span class="font-bold text-[#431853]">เอกสารต้นฉบับ: ' + esc(title) + '</span>' +
          '<div class="flex items-center gap-3">' +
            '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-semibold text-[#742B90] hover:underline">' +
              '<span>เปิดเต็มหน้าจอ</span>' +
              svgIcon('external-link', 'h-3.5 w-3.5') +
            '</a>' +
            '<a href="' + esc(href) + '" download class="inline-flex items-center gap-1 font-semibold text-zinc-700 hover:text-[#742B90] hover:underline">' +
              svgIcon('download', 'h-3.5 w-3.5') +
              '<span>ดาวน์โหลด PDF</span>' +
            '</a>' +
          '</div>' +
        '</div>' +
        '<iframe src="' + esc(href) + '" title="' + esc(title) + '" class="h-[520px] w-full border-0 bg-zinc-100"></iframe>' +
      '</div>';
    }

    function renderSyllabusView() {
      var s = activeSyllabusTab === 'S22107' ? CURR.syllabusS22107 : CURR.syllabusS23105;
      if (!s) return '';
      var totalHours = (s.scheduleRows || []).reduce(function (sum, r) { return sum + (Number(r.hours) || 0); }, 0);
      var totalWeight = (s.scheduleRows || []).reduce(function (sum, r) { return sum + (Number(r.weightScore) || 0); }, 0);

      return '<div class="space-y-6">' +
        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-4 sm:p-5">' +
          '<div class="flex flex-col justify-between gap-3 rounded-xl border border-[#E7D8EF] bg-[#FAF6FB] px-4 py-3 sm:flex-row sm:items-center">' +
            '<div class="flex flex-wrap gap-2">' +
              '<button type="button" data-syllabus-tab="S22107" class="rounded-lg border px-4 py-2 text-xs font-bold transition whitespace-nowrap ' +
                (activeSyllabusTab === 'S22107' ? 'border-[#742B90] bg-[#742B90] text-white' : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853] hover:bg-[#F4ECF7]') +
              '">ส22107 เศรษฐศาสตร์ 2 (ม.2 · 8 ตัวชี้วัด)</button>' +
              '<button type="button" data-syllabus-tab="S23105" class="rounded-lg border px-4 py-2 text-xs font-bold transition whitespace-nowrap ' +
                (activeSyllabusTab === 'S23105' ? 'border-[#742B90] bg-[#742B90] text-white' : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853] hover:bg-[#F4ECF7]') +
              '">ส23105 ศาสนา ศีลธรรม จริยธรรม 6 (ม.3 · 10 ตัวชี้วัด)</button>' +
            '</div>' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<button type="button" id="toggle-syllabus-pdf" class="inline-flex items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#FAF6FB] whitespace-nowrap">' +
                svgIcon('file-text', 'h-3.5 w-3.5') +
                '<span>' + (showSyllabusPdfPreview ? 'ซ่อนเอกสาร PDF ต้นฉบับ' : 'เปิดอ่าน PDF โครงการสอน') + '</span>' +
              '</button>' +
              '<a href="' + esc(safeUrl(s.pdfUrl)) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-lg bg-[#FAF6FB] px-3 py-2 text-xs font-semibold text-[#431853] ring-1 ring-[#D5B9E1] hover:bg-[#F4ECF7] whitespace-nowrap">' +
                '<span>ไฟล์ PDF ฉบับเต็ม</span>' +
                svgIcon('external-link', 'h-3.5 w-3.5') +
              '</a>' +
            '</div>' +
          '</div>' +

          '<dl class="mt-4 grid gap-3 border-t border-[#E7D8EF] pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">' +
              '<dt class="text-zinc-500">รหัสวิชา / รายวิชา</dt>' +
              '<dd class="mt-1 font-bold text-[#2A0F35]">' + esc(s.subjectCode) + ' ' + esc(s.subjectName) + '</dd>' +
            '</div>' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">' +
              '<dt class="text-zinc-500">หน่วยกิต / เวลาเรียน</dt>' +
              '<dd class="mt-1 font-bold text-[#2A0F35] tabular-nums">' + Number(s.credits).toFixed(1) + ' หน่วยกิต · ' + s.hoursPerWeek + ' ชม./สัปดาห์ (' + s.totalHours + ' ชม.)</dd>' +
            '</div>' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">' +
              '<dt class="text-zinc-500">ระดับชั้น / ภาคเรียน</dt>' +
              '<dd class="mt-1 font-bold text-[#2A0F35]">' + esc(s.gradeLevel) + '</dd>' +
            '</div>' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">' +
              '<dt class="text-zinc-500">ครูผู้สอนในโครงการสอน</dt>' +
              '<dd class="mt-1 font-bold text-[#431853]">' + esc((s.teachers || []).join(', ')) + '</dd>' +
            '</div>' +
          '</dl>' +
          (showSyllabusPdfPreview ? renderPdfEmbedBox(s.pdfUrl, 'โครงการสอน ' + s.subjectCode + ' ' + s.subjectName) : '') +
        '</section>' +

        '<div class="grid gap-6 lg:grid-cols-12">' +
          '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 lg:col-span-5 space-y-3">' +
            '<h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">คำอธิบายรายวิชา (' + esc(s.subjectCode) + ')</h3>' +
            '<div class="space-y-2.5 text-xs leading-relaxed text-zinc-800">' +
              (s.courseDescription || []).map(function (para) { return '<p>' + esc(para) + '</p>'; }).join('') +
            '</div>' +
          '</section>' +

          '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 lg:col-span-7 space-y-3">' +
            '<div class="flex items-center justify-between border-b border-[#E7D8EF] pb-2.5">' +
              '<h3 class="text-sm font-bold text-[#431853]">มาตรฐานการเรียนรู้และตัวชี้วัด</h3>' +
              '<span class="font-mono text-xs font-bold text-[#742B90] tabular-nums">รวม ' + (s.indicators || []).length + ' ตัวชี้วัด</span>' +
            '</div>' +
            '<ol class="divide-y divide-[#E7D8EF] text-xs">' +
              (s.indicators || []).map(function (ind, i) {
                return '<li class="flex gap-3 py-2.5">' +
                  '<span class="w-6 shrink-0 font-mono font-bold text-[#742B90] tabular-nums">' + (i + 1) + '.</span>' +
                  '<div><span class="font-mono font-bold text-[#431853]">' + esc(ind.code) + '</span>' +
                  '<span class="ml-1.5 text-zinc-800">' + esc(ind.description) + '</span></div>' +
                '</li>';
              }).join('') +
            '</ol>' +
          '</section>' +
        '</div>' +

        '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">' +
          '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">' +
            '<h3 class="text-sm font-bold text-[#431853]">กำหนดการสอนและกิจกรรมตลอดภาคเรียน (' + esc(s.semester) + ')</h3>' +
            '<span class="font-mono text-xs font-bold text-[#742B90] tabular-nums">รวม ' + totalHours + ' ชั่วโมง · ' + totalWeight + ' คะแนน</span>' +
          '</div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left text-xs">' +
              '<thead>' +
                '<tr class="border-b border-[#D5B9E1] bg-[#742B90] text-white">' +
                  '<th class="px-4 py-3 whitespace-nowrap">สัปดาห์ / หน่วย</th>' +
                  '<th class="px-4 py-3">หน่วยการเรียนรู้ / รายการ</th>' +
                  '<th class="px-4 py-3 whitespace-nowrap">ตัวชี้วัด</th>' +
                  '<th class="px-4 py-3">สาระสำคัญ / ความคิดรวบยอด</th>' +
                  '<th class="px-4 py-3 text-right whitespace-nowrap">เวลา (ชม.)</th>' +
                  '<th class="px-4 py-3 text-right whitespace-nowrap">คะแนน</th>' +
                '</tr>' +
              '</thead>' +
              '<tbody class="divide-y divide-[#E7D8EF]">' +
                (s.scheduleRows || []).map(function (row) {
                  return '<tr class="' + (row.isExam ? 'bg-[#FAF6FB] font-semibold' : 'hover:bg-[#FAF6FB]/60') + '">' +
                    '<td class="px-4 py-3 font-mono text-[#431853] whitespace-nowrap tabular-nums">' + esc(row.weeksOrOrder) + '</td>' +
                    '<td class="px-4 py-3 font-bold text-[#2A0F35]">' + esc(row.unitTitle) + '</td>' +
                    '<td class="px-4 py-3 font-mono text-[#742B90] whitespace-nowrap">' + esc(row.indicators) + '</td>' +
                    '<td class="px-4 py-3 text-zinc-700 leading-relaxed">' + esc(row.coreConcept) + '</td>' +
                    '<td class="px-4 py-3 text-right font-mono tabular-nums">' + row.hours + '</td>' +
                    '<td class="px-4 py-3 text-right font-mono font-bold text-[#742B90] tabular-nums">' + row.weightScore + '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +

        '<div class="grid gap-6 lg:grid-cols-12">' +
          '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 lg:col-span-5 space-y-4">' +
            '<h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">โครงสร้างอัตราส่วนคะแนน</h3>' +
            '<div class="grid grid-cols-2 gap-3 text-center">' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] p-3"><div class="text-[11px] text-zinc-600">ระหว่างภาค : ปลายภาค</div><div class="mt-1 font-mono text-lg font-bold text-[#742B90] tabular-nums">' + esc(s.ratioMidtermToFinal) + '</div></div>' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] p-3"><div class="text-[11px] text-zinc-600">อัตราส่วน K : P : A</div><div class="mt-1 font-mono text-lg font-bold text-[#742B90] tabular-nums">' + esc(s.ratioKpa) + '</div></div>' +
            '</div>' +
            '<div class="space-y-2 text-xs">' +
              (s.scoreBreakdown || []).map(function (item) {
                return '<div class="flex items-center justify-between border-b border-[#E7D8EF]/70 py-1.5">' +
                  '<span class="text-zinc-800">' + esc(item.label) + '</span>' +
                  '<span class="font-mono font-bold text-[#431853] tabular-nums">' + item.score + ' คะแนน</span>' +
                '</div>';
              }).join('') +
              '<div class="flex items-center justify-between pt-1 font-bold text-[#742B90]"><span>รวมคะแนนทั้งสิ้น</span><span class="font-mono tabular-nums">100 คะแนน</span></div>' +
            '</div>' +
            '<div class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"><span class="font-bold">เกณฑ์ภาระงาน: </span>' + esc(s.missingWorkRule) + '</div>' +
          '</section>' +

          '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white lg:col-span-7 flex flex-col justify-between">' +
            '<div>' +
              '<div class="border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3"><h3 class="text-sm font-bold text-[#431853]">5.1 แผนการวัดและประเมินผล</h3></div>' +
              '<div class="overflow-x-auto">' +
                '<table class="w-full text-left text-xs">' +
                  '<thead><tr class="border-b border-[#D5B9E1] bg-zinc-50 text-[#431853]"><th class="px-4 py-2.5">การประเมิน</th><th class="px-3 py-2.5 text-right">คะแนน</th><th class="px-4 py-2.5">วิธีวัด / เครื่องมือ</th><th class="px-4 py-2.5">ตัวชี้วัด / เวลา</th></tr></thead>' +
                  '<tbody class="divide-y divide-[#E7D8EF]">' +
                    (s.assessmentRows || []).map(function (ar) {
                      return '<tr>' +
                        '<td class="px-4 py-2.5 font-bold text-[#2A0F35] whitespace-nowrap">' + esc(ar.phase) + '</td>' +
                        '<td class="px-3 py-2.5 text-right font-mono font-bold text-[#742B90] tabular-nums">' + ar.score + '</td>' +
                        '<td class="px-4 py-2.5 text-zinc-700"><div class="font-semibold">' + esc(ar.method) + '</div><div class="text-[11px] text-zinc-500">' + esc(ar.tools) + '</div></td>' +
                        '<td class="px-4 py-2.5 text-zinc-700"><div class="font-mono text-[11px]">' + esc(ar.indicators) + '</div><div class="text-[11px] text-zinc-500 tabular-nums">' + esc(ar.durationOrFrequency) + '</div></td>' +
                      '</tr>';
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>' +
            '<div class="grid gap-3 border-t border-[#E7D8EF] bg-[#FAF6FB] px-5 py-3 text-[11px] text-zinc-700 sm:grid-cols-3">' +
              '<div><span class="text-zinc-500">หัวหน้ากลุ่มสาระฯ:</span><div class="font-bold text-[#2A0F35]">' + esc(s.departmentHead) + ' <span class="font-medium text-emerald-700">(ลงนามแล้ว)</span></div></div>' +
              '<div><span class="text-zinc-500">รองผู้อำนวยการฝ่ายวิชาการ:</span><div class="font-bold text-[#2A0F35]">' + esc(s.deputyDirector) + ' <span class="font-normal text-amber-700">(รอลงนามพิจารณาอนุมัติ)</span></div></div>' +
              '<div><span class="text-zinc-500">ผู้อำนวยการโรงเรียน:</span><div class="font-bold text-[#2A0F35]">' + esc(s.director) + ' <span class="font-normal text-amber-700">(รอลงนามพิจารณาอนุมัติ)</span></div></div>' +
            '</div>' +
          '</section>' +
        '</div>' +
      '</div>';
    }

    function renderLessonPlanView() {
      var units = CURR.lessonPlansS22107 || [];
      var unit = units.find(function (u) { return u.unitNumber === activeLessonUnitNumber; }) || units[0];
      var memo = CURR.officialMemo || {};
      var pdfDoc = (CURR.pdfDocuments || [])[0] || {};
      if (!unit) return '';

      return '<div class="space-y-6">' +
        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5">' +
          '<div class="flex flex-col justify-between gap-3 border-b border-[#E7D8EF] pb-4 lg:flex-row lg:items-center">' +
            '<div>' +
              '<div class="text-xs font-bold text-[#742B90]">บันทึกข้อความขออนุมัติใช้แผนการจัดการเรียนรู้ · ' + esc(memo.docNumber) + '</div>' +
              '<h3 class="mt-0.5 text-base font-bold text-[#2A0F35]">' + esc(memo.subject) + '</h3>' +
              '<p class="mt-0.5 text-xs text-zinc-600">ลงวันที่ ' + esc(memo.dateThai) + ' · อ้างอิง ' + esc(memo.orderReference) + '</p>' +
            '</div>' +
            '<div class="flex flex-wrap items-center gap-2 shrink-0">' +
              '<button type="button" id="toggle-lesson-pdf" class="inline-flex items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#FAF6FB] whitespace-nowrap">' +
                svgIcon('file-text', 'h-3.5 w-3.5') +
                '<span>' + (showLessonPdfPreview ? 'ซ่อนไฟล์ PDF 89 หน้า' : 'เปิดอ่าน PDF ต้นฉบับ (89 หน้า)') + '</span>' +
              '</button>' +
              '<a href="' + esc(safeUrl(pdfDoc.url)) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-lg bg-[#742B90] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#581E6E] whitespace-nowrap">' +
                '<span>เปิด PDF ฉบับเต็ม</span>' +
                svgIcon('external-link', 'h-3.5 w-3.5') +
              '</a>' +
            '</div>' +
          '</div>' +

          '<div class="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3"><div class="text-zinc-500">ครูผู้เสนอขออนุมัติ</div><div class="mt-0.5 font-bold text-[#2A0F35]">' + esc(memo.teacherName) + '</div></div>' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3"><div class="text-zinc-500">หัวหน้ากลุ่มสาระฯ</div><div class="mt-0.5 font-bold text-[#2A0F35]">' + esc(memo.departmentHeadName) + '</div><div class="mt-0.5 text-[11px] text-emerald-700">' + esc(memo.departmentHeadOpinion) + '</div></div>' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3"><div class="text-zinc-500">รองผู้อำนวยการฯ ฝ่ายวิชาการ</div><div class="mt-0.5 font-bold text-[#2A0F35]">' + esc(memo.deputyDirectorName) + '</div><div class="mt-0.5 text-[11px] text-amber-700">รอลงนามพิจารณาอนุมัติ (ตามเอกสารต้นฉบับ)</div></div>' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3"><div class="text-zinc-500">ผู้อำนวยการโรงเรียนนครสวรรค์</div><div class="mt-0.5 font-bold text-[#2A0F35]">' + esc(memo.directorName) + '</div><div class="mt-0.5 text-[11px] text-amber-700">รอลงนามพิจารณาอนุมัติ (ตามเอกสารต้นฉบับ)</div></div>' +
          '</div>' +
          (showLessonPdfPreview ? renderPdfEmbedBox(pdfDoc.url, pdfDoc.title) : '') +
        '</section>' +

        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-5">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<h3 class="text-sm font-bold text-[#431853]">เลือกดูรายละเอียดแผนการจัดการเรียนรู้ (ครบทั้ง 8 หน่วย · ส22107 เศรษฐศาสตร์ 2)</h3>' +
            '<span class="font-mono text-xs font-semibold text-[#742B90] tabular-nums">กำลังแสดง แผนฯ ที่ ' + unit.unitNumber + ' / ' + units.length + '</span>' +
          '</div>' +

          '<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">' +
            units.map(function (u) {
              var isActive = u.unitNumber === unit.unitNumber;
              return '<button type="button" data-lesson-unit="' + u.unitNumber + '" class="flex flex-col rounded-lg border p-3 text-left transition ' +
                (isActive ? 'border-[#742B90] bg-[#742B90] text-white' : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#2A0F35] hover:border-[#814297] hover:bg-[#F4ECF7]') + '">' +
                '<div class="flex items-center justify-between gap-2 text-[11px] font-mono ' + (isActive ? 'text-[#FDE68A]' : 'text-[#742B90]') + '">' +
                  '<span>แผนฯ ' + u.unitNumber + ' · ' + esc(u.indicatorCode) + '</span>' +
                  '<span class="tabular-nums">' + u.hoursCover + ' ชม.</span>' +
                '</div>' +
                '<div class="mt-1 line-clamp-1 text-xs font-bold">' + esc(u.title) + '</div>' +
              '</button>';
            }).join('') +
          '</div>' +

          '<div class="rounded-xl border border-[#D5B9E1] bg-[#FAF6FB]/55 p-5 space-y-5">' +
            '<div class="flex flex-col justify-between gap-3 border-b border-[#D5B9E1] pb-4 lg:flex-row lg:items-start">' +
              '<div>' +
                '<div class="text-xs font-mono font-bold text-[#742B90]">หน่วยการเรียนรู้ที่ ' + unit.unitNumber + ' · ' + esc(unit.weeksLabel) + ' · น้ำหนัก ' + unit.weightScore + ' คะแนน</div>' +
                '<h4 class="mt-1 text-lg font-bold text-[#2A0F35]">' + esc(unit.title) + ' (' + esc(unit.learningAreaTitle) + ')</h4>' +
                '<p class="mt-1 text-xs text-zinc-700"><span class="font-bold text-[#431853]">ตัวชี้วัด ' + esc(unit.indicatorCode) + ':</span> ' + esc(unit.indicatorText) + '</p>' +
              '</div>' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-white px-3.5 py-2 text-xs text-right shrink-0">' +
                '<div class="text-zinc-500">เวลาจัดการเรียนรู้</div>' +
                '<div class="font-bold text-[#742B90]">' + esc(unit.hoursDetail) + '</div>' +
              '</div>' +
            '</div>' +

            '<div class="rounded-lg border border-[#D5B9E1] bg-white p-4">' +
              '<div class="text-xs font-bold text-[#431853]">สาระสำคัญ / ความคิดรวบยอด</div>' +
              '<p class="mt-1.5 text-sm leading-relaxed text-zinc-800">' + esc(unit.coreConcept) + '</p>' +
            '</div>' +

            '<div class="grid gap-4 md:grid-cols-3">' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-white p-4"><div class="text-xs font-bold text-[#742B90]">ด้านความรู้ (K: Knowledge)</div><ul class="mt-2 list-disc space-y-1.5 pl-4 text-xs text-zinc-800">' + (unit.objectivesK || []).map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul></div>' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-white p-4"><div class="text-xs font-bold text-[#431853]">ด้านทักษะ/กระบวนการ (P: Process)</div><ul class="mt-2 list-disc space-y-1.5 pl-4 text-xs text-zinc-800">' + (unit.objectivesP || []).map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul></div>' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-white p-4"><div class="text-xs font-bold text-emerald-800">ด้านเจตคติ (A: Attitude)</div><ul class="mt-2 list-disc space-y-1.5 pl-4 text-xs text-zinc-800">' + (unit.objectivesA || []).map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul></div>' +
            '</div>' +

            '<div class="grid gap-4 lg:grid-cols-12">' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-white p-4 lg:col-span-7 space-y-3">' +
                '<div class="text-xs font-bold text-[#431853]">กระบวนการจัดการเรียนรู้เชิงรุก (' + esc((unit.teachingModels || []).join(' / ')) + ')</div>' +
                '<div class="space-y-2.5">' +
                  (unit.learningSteps || []).map(function (st) {
                    return '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3 text-xs">' +
                      '<div class="font-bold text-[#742B90]">' + esc(st.stage) + '</div>' +
                      '<p class="mt-1 leading-relaxed text-zinc-800">' + esc(st.detail) + '</p>' +
                    '</div>';
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-white p-4 lg:col-span-5 space-y-3 text-xs">' +
                '<div><div class="font-bold text-[#431853]">คำถามชวนคิดประจำหน่วย</div><ul class="mt-1.5 list-disc space-y-1 pl-4 text-zinc-700">' + (unit.guidingQuestions || []).map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul></div>' +
                '<div class="border-t border-[#E7D8EF] pt-3"><div class="font-bold text-[#431853]">ใบงาน / สื่อประกอบ &amp; ชิ้นงานที่เกิดกับผู้เรียน</div><ul class="mt-1.5 list-disc space-y-1 pl-4 text-zinc-700">' + (unit.worksheetsAndMedia || []).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul><div class="mt-2 rounded bg-[#FAF6FB] px-3 py-2 font-semibold text-[#742B90]">ชิ้นงานหลัก: ' + esc(unit.learningProduct) + '</div></div>' +
                '<div class="border-t border-[#E7D8EF] pt-3 text-[11px] text-zinc-600"><span class="font-bold text-[#431853]">บูรณาการ: </span>' + esc((unit.integrations || []).join(' · ')) + '</div>' +
              '</div>' +
            '</div>' +

            '<div class="overflow-hidden rounded-lg border border-[#D5B9E1] bg-white">' +
              '<div class="border-b border-[#E7D8EF] bg-[#F4ECF7] px-4 py-2.5 text-xs font-bold text-[#431853]">' + esc(unit.rubricTitle) + '</div>' +
              '<div class="overflow-x-auto">' +
                '<table class="w-full text-left text-xs">' +
                  '<thead><tr class="border-b border-[#E7D8EF] bg-zinc-50 text-zinc-700"><th class="w-36 px-4 py-2">ระดับคุณภาพ</th><th class="px-4 py-2">เกณฑ์การให้คะแนน</th></tr></thead>' +
                  '<tbody class="divide-y divide-[#E7D8EF]">' +
                    (unit.rubricLevels || []).map(function (rl) {
                      return '<tr><td class="px-4 py-2.5 font-bold text-[#742B90] whitespace-nowrap">' + esc(rl.level) + '</td><td class="px-4 py-2.5 text-zinc-800">' + esc(rl.criteria) + '</td></tr>';
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>';
    }

    function renderSupervisionView() {
      var ev = CURR.supervision;
      if (!ev) return '';
      return '<div class="space-y-6">' +
        '<section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-4"><div class="text-xs font-semibold text-zinc-500">คะแนนรวมผลการตรวจแผนฯ</div><div class="mt-1 font-mono text-2xl font-bold text-[#742B90] tabular-nums">' + ev.totalScore + ' / ' + ev.maxTotalScore + ' คะแนน</div><div class="mt-1 text-xs text-zinc-600">รายวิชา ' + esc(ev.subjectCode) + ' ' + esc(ev.subjectName) + '</div></div>' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-4"><div class="text-xs font-semibold text-zinc-500">คะแนนเฉลี่ย · ระดับคุณภาพ</div><div class="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">' + Number(ev.averageScore).toFixed(2) + ' · ' + esc(ev.qualityLevel) + '</div><div class="mt-1 text-xs text-zinc-600">ช่วงระดับดีมาก (2.50 – 3.00)</div></div>' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-4"><div class="text-xs font-semibold text-zinc-500">ผู้ตรวจประเมินแผนการสอน</div><div class="mt-1 text-sm font-bold text-[#2A0F35]">' + esc(ev.evaluatorName) + '</div><div class="mt-1 text-xs text-zinc-600">' + esc(ev.evaluatorRole) + '</div></div>' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-4"><div class="text-xs font-semibold text-zinc-500">วันที่ตรวจและกำหนดเวลาส่ง</div><div class="mt-1 text-sm font-bold text-[#2A0F35]">' + esc(ev.evaluatedDateThai) + '</div><div class="mt-1 text-xs font-semibold text-emerald-700">ส่งแผนฯ: ' + esc(ev.submissionTimeliness) + '</div></div>' +
        '</section>' +

        '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">' +
          '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">' +
            '<h3 class="text-sm font-bold text-[#431853]">แบบประเมินแผนการจัดการเรียนรู้ (10 รายการ · เต็มข้อละ 3 คะแนน)</h3>' +
            '<span class="font-mono text-xs font-bold text-[#742B90] tabular-nums">ได้ 3/3 จำนวน 9 ข้อ · ได้ 2/3 จำนวน 1 ข้อ</span>' +
          '</div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left text-xs">' +
              '<thead><tr class="border-b border-[#D5B9E1] bg-[#742B90] text-white"><th class="w-16 px-4 py-3 text-center">ข้อที่</th><th class="px-4 py-3">รายการประเมินตามเกณฑ์โรงเรียนนครสวรรค์</th><th class="w-40 px-4 py-3">ระดับคะแนน</th><th class="w-24 px-4 py-3 text-right">คะแนนที่ได้</th></tr></thead>' +
              '<tbody class="divide-y divide-[#E7D8EF]">' +
                (ev.criteria || []).map(function (c) {
                  var pct = Math.round((c.score / c.maxScore) * 100);
                  return '<tr class="hover:bg-[#FAF6FB]/60">' +
                    '<td class="px-4 py-3 text-center font-mono font-bold text-[#742B90] tabular-nums">' + c.no + '</td>' +
                    '<td class="px-4 py-3"><div class="font-semibold text-[#2A0F35]">' + esc(c.criterion) + '</div>' + (c.note ? '<div class="mt-0.5 text-[11px] font-medium text-amber-800">' + esc(c.note) + '</div>' : '') + '</td>' +
                    '<td class="px-4 py-3"><div class="h-2 w-full overflow-hidden rounded bg-[#E7D8EF]"><div class="h-full ' + (c.score === 3 ? 'bg-[#742B90]' : 'bg-amber-500') + '" style="width:' + pct + '%"></div></div></td>' +
                    '<td class="px-4 py-3 text-right font-mono font-bold tabular-nums ' + (c.score === 3 ? 'text-emerald-700' : 'text-amber-700') + '">' + c.score + ' / ' + c.maxScore + '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +

        '<div class="grid gap-4 md:grid-cols-3">' +
          (ev.qualityScale || []).map(function (qs) {
            var active = qs.label === ev.qualityLevel;
            return '<div class="rounded-xl border p-4 text-center ' + (active ? 'border-[#742B90] bg-[#FAF6FB]' : 'border-[#E7D8EF] bg-white') + '">' +
              '<div class="text-xs font-bold ' + (active ? 'text-[#742B90]' : 'text-zinc-700') + '">ระดับ' + esc(qs.label) + '</div>' +
              '<div class="mt-1 font-mono text-sm font-bold text-[#2A0F35] tabular-nums">' + esc(qs.range) + '</div>' +
              (active ? '<div class="mt-1 text-[11px] font-semibold text-emerald-700">ระดับที่ประเมินได้</div>' : '') +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
    }

    function renderCurriculumFrameworkView() {
      var fw = CURR.frameworks;
      var memo = CURR.officialMemo || {};
      var subs = (state.profile && state.profile.taughtSubjects) || [];
      if (!fw) return '';
      return '<div class="space-y-6">' +
        '<div class="grid gap-6 lg:grid-cols-2">' +
          '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-4">' +
            '<h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">หลักการและจุดหมายหลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน พ.ศ. 2551</h3>' +
            '<div><div class="text-xs font-bold text-[#742B90]">หลักการสำคัญ (6 ประการ)</div><ol class="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-800">' + (fw.corePrinciples2551 || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol></div>' +
            '<div class="border-t border-[#E7D8EF] pt-3"><div class="text-xs font-bold text-[#742B90]">จุดหมายของหลักสูตร (5 ประการ)</div><ol class="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-800">' + (fw.coreGoals2551 || []).map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ol></div>' +
          '</section>' +

          '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-4">' +
            '<h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">มาตรฐานสากล (World-Class Standard) และทักษะศตวรรษที่ 21</h3>' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-4"><div class="text-xs font-bold text-[#742B90]">คุณลักษณะผู้เรียนโรงเรียนมาตรฐานสากล (5 ประการ)</div><ol class="mt-2 grid gap-1.5 text-xs font-semibold text-[#2A0F35] sm:grid-cols-2">' + (fw.worldClassQualities5 || []).map(function (q, idx) { return '<li>' + (idx + 1) + '. ' + esc(q) + '</li>'; }).join('') + '</ol></div>' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-white p-4"><div class="text-xs font-bold text-[#742B90]">คุณลักษณะผู้เรียนในศตวรรษที่ 21 (10 ประการตามเอกสารแผนฯ)</div><div class="mt-2 grid gap-2 text-xs text-zinc-800 sm:grid-cols-2">' + (fw.century21Characteristics10 || []).map(function (c) { return '<div class="rounded border border-[#E7D8EF] bg-[#FAF6FB]/60 px-3 py-1.5 font-medium">' + esc(c) + '</div>'; }).join('') + '</div></div>' +
            '<div class="rounded-lg border border-[#D5B9E1] bg-[#F4ECF7]/75 p-4 text-xs text-[#431853]"><span class="font-bold">วิสัยทัศน์สถานศึกษา: </span>' + esc(memo.schoolVision) + '</div>' +
          '</section>' +
        '</div>' +

        '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">' +
          '<div class="border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3"><h3 class="text-sm font-bold text-[#431853]">รายวิชาตามโครงสร้างหลักสูตรที่รับผิดชอบ (ภาคเรียนที่ 2/2569)</h3></div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left text-xs">' +
              '<thead><tr class="border-b border-[#D5B9E1] bg-[#742B90] text-white"><th class="px-4 py-3">รหัสวิชา</th><th class="px-4 py-3">ชื่อรายวิชา</th><th class="px-4 py-3">ระดับชั้น</th><th class="px-4 py-3 text-right">หน่วยกิต</th><th class="px-4 py-3 text-right">ชม./สัปดาห์</th><th class="px-4 py-3">รายละเอียดภาคเรียน</th></tr></thead>' +
              '<tbody class="divide-y divide-[#E7D8EF]">' +
                subs.map(function (sub) {
                  return '<tr class="hover:bg-[#FAF6FB]">' +
                    '<td class="px-4 py-3 font-mono font-bold text-[#742B90]">' + esc(sub.code) + '</td>' +
                    '<td class="px-4 py-3 font-semibold text-[#2A0F35]">' + esc(sub.name) + '</td>' +
                    '<td class="px-4 py-3 text-zinc-700">' + esc(sub.gradeLevel) + '</td>' +
                    '<td class="px-4 py-3 text-right font-mono tabular-nums">' + Number(sub.credits || 0).toFixed(1) + '</td>' +
                    '<td class="px-4 py-3 text-right font-mono font-bold tabular-nums">' + sub.hoursPerWeek + '</td>' +
                    '<td class="px-4 py-3 text-zinc-600">' + esc(sub.semester) + '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +
      '</div>';
    }

    function renderStudentWorksView() {
      var allAssign = CURR.allAssignments || [];
      var filtered = activeAssignmentFilter === 'all' ? allAssign : allAssign.filter(function (a) { return a.subjectCode === activeAssignmentFilter; });
      var s22 = CURR.syllabusS22107 || {};
      var s23 = CURR.syllabusS23105 || {};
      var units = CURR.lessonPlansS22107 || [];

      return '<div class="space-y-6">' +
        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-4">' +
          '<div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">' +
            '<div class="flex flex-wrap gap-2">' +
              '<button type="button" data-assign-filter="all" class="rounded-lg border px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ' + (activeAssignmentFilter === 'all' ? 'border-[#742B90] bg-[#742B90] text-white' : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853] hover:bg-[#F4ECF7]') + '">ทั้งหมด (ส22107 + ส23105)</button>' +
              '<button type="button" data-assign-filter="ส22107" class="rounded-lg border px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ' + (activeAssignmentFilter === 'ส22107' ? 'border-[#742B90] bg-[#742B90] text-white' : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853] hover:bg-[#F4ECF7]') + '">ส22107 เศรษฐศาสตร์ 2 (4 รายการ)</button>' +
              '<button type="button" data-assign-filter="ส23105" class="rounded-lg border px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ' + (activeAssignmentFilter === 'ส23105' ? 'border-[#742B90] bg-[#742B90] text-white' : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853] hover:bg-[#F4ECF7]') + '">ส23105 ศาสนาฯ 6 (3 ชิ้นงาน)</button>' +
            '</div>' +
            '<span class="text-xs font-semibold text-zinc-600 tabular-nums">แสดง ' + filtered.length + ' หัวข้อภาระงาน</span>' +
          '</div>' +
          '<div class="grid gap-3 md:grid-cols-2">' +
            '<div class="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"><div class="font-bold">ข้อกำหนด ส22107 (ม.2):</div><p class="mt-0.5">' + esc(s22.missingWorkRule) + '</p></div>' +
            '<div class="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"><div class="font-bold">ข้อกำหนด ส23105 (ม.3):</div><p class="mt-0.5">' + esc(s23.missingWorkRule) + '</p></div>' +
          '</div>' +
        '</section>' +

        '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">' +
          '<div class="border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3"><h3 class="text-sm font-bold text-[#431853]">5.2 ตารางกำหนดภาระงานนักเรียน (หัวข้อ 5.2 ในโครงการสอนจริง)</h3></div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left text-xs">' +
              '<thead><tr class="border-b border-[#D5B9E1] bg-[#742B90] text-white"><th class="px-4 py-3 whitespace-nowrap">รายวิชา</th><th class="px-3 py-3 text-center">ที่</th><th class="px-4 py-3">ชื่องาน / ชิ้นงาน</th><th class="px-4 py-3 whitespace-nowrap">ตัวชี้วัด</th><th class="px-4 py-3 text-center whitespace-nowrap">ประเภท</th><th class="px-4 py-3 whitespace-nowrap">กำหนดส่ง</th></tr></thead>' +
              '<tbody class="divide-y divide-[#E7D8EF]">' +
                filtered.map(function (a) {
                  return '<tr class="hover:bg-[#FAF6FB]">' +
                    '<td class="px-4 py-3 font-mono font-bold text-[#742B90] whitespace-nowrap">' + esc(a.subjectCode) + '</td>' +
                    '<td class="px-3 py-3 text-center font-mono tabular-nums">' + a.no + '</td>' +
                    '<td class="px-4 py-3"><div class="font-bold text-[#2A0F35]">' + esc(a.title) + '</div><ul class="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-zinc-600">' + (a.subItems || []).map(function (si) { return '<li>' + esc(si) + '</li>'; }).join('') + '</ul></td>' +
                    '<td class="px-4 py-3 font-mono text-[#431853]">' + esc(a.indicators) + '</td>' +
                    '<td class="px-4 py-3 text-center font-bold ' + (a.workType === 'กลุ่ม' ? 'text-[#742B90]' : 'text-zinc-800') + '">' + esc(a.workType) + '</td>' +
                    '<td class="px-4 py-3 font-medium text-zinc-700 whitespace-nowrap">' + esc(a.dueDate) + '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +

        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">' +
          '<h3 class="text-sm font-bold text-[#431853]">ชิ้นงานและผลผลิตที่เชื่อมโยงกับแผนการจัดการเรียนรู้ ส22107 (หน่วยที่ 1–8)</h3>' +
          '<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">' +
            units.map(function (u) {
              return '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3 text-xs">' +
                '<div class="font-mono font-bold text-[#742B90]">แผนฯ ' + u.unitNumber + ' · ' + esc(u.indicatorCode) + '</div>' +
                '<div class="mt-1 font-bold text-[#2A0F35]">' + esc(u.title) + '</div>' +
                '<p class="mt-1 text-zinc-700">' + esc(u.learningProduct) + '</p>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>';
    }

    function renderMediaAndModelsView() {
      var units = CURR.lessonPlansS22107 || [];
      return '<div class="space-y-6">' +
        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">' +
          '<h3 class="text-sm font-bold text-[#431853]">การใช้เทคโนโลยีและแอปพลิเคชันเพื่อการเรียนรู้ (ส22107 &amp; ส23105)</h3>' +
          '<p class="text-xs leading-relaxed text-zinc-700">แผนการวัดผลข้อ 5.1 ของรายวิชา ส22107 กำหนดเครื่องมือวัดและประเมินผล “แบบประเมินการใช้แอปพลิเคชันเพื่อการเรียนรู้และนำเสนอผลงาน” คู่กับแบบทดสอบออนไลน์ระหว่างเรียนและใบงานเชิงโต้ตอบ เพื่อพัฒนาทักษะศตวรรษที่ 21 ด้านสารสนเทศและการสื่อสาร</p>' +
        '</section>' +
        '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">' +
          '<div class="border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3"><h3 class="text-sm font-bold text-[#431853]">ดัชนีรูปแบบการสอน สื่อ นวัตกรรม และใบงาน (1.1 – 5.4) แผนฯ 1–8</h3></div>' +
          '<div class="overflow-x-auto">' +
            '<table class="w-full text-left text-xs">' +
              '<thead><tr class="border-b border-[#D5B9E1] bg-[#742B90] text-white"><th class="px-4 py-3 whitespace-nowrap">แผนฯ</th><th class="px-4 py-3">หน่วยการเรียนรู้</th><th class="px-4 py-3">รูปแบบ / เทคนิคการสอน</th><th class="px-4 py-3">ใบงาน &amp; สื่อประกอบจริงในแผนฯ</th><th class="px-4 py-3">แหล่งเรียนรู้ที่อ้างอิง</th></tr></thead>' +
              '<tbody class="divide-y divide-[#E7D8EF]">' +
                units.map(function (u) {
                  return '<tr class="hover:bg-[#FAF6FB]">' +
                    '<td class="px-4 py-3 font-mono font-bold text-[#742B90] whitespace-nowrap">หน่วย ' + u.unitNumber + '</td>' +
                    '<td class="px-4 py-3 font-bold text-[#2A0F35]">' + esc(u.title) + '</td>' +
                    '<td class="px-4 py-3 font-medium text-[#431853]">' + esc((u.teachingModels || []).join(' + ')) + '</td>' +
                    '<td class="px-4 py-3 text-zinc-700"><ul class="list-disc space-y-0.5 pl-4">' + (u.worksheetsAndMedia || []).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></td>' +
                    '<td class="px-4 py-3 text-zinc-600">' + esc((u.sources || []).join(' / ')) + '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</section>' +
      '</div>';
    }

    function renderCharacterView() {
      var fw = CURR.frameworks;
      if (!fw) return '';
      var rubric = fw.desirableTraitRubric10 || { totalScore: 10, passRange: '', indicators: [] };
      return '<div class="space-y-6">' +
        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<h3 class="text-sm font-bold text-[#431853]">คุณลักษณะอันพึงประสงค์ 9 ประการ (ตามแผนการจัดการเรียนรู้โรงเรียนนครสวรรค์)</h3>' +
            '<span class="font-mono text-xs font-bold text-[#742B90]">8 ข้อมาตรฐาน + 1 ข้อเอกลักษณ์สถานศึกษา</span>' +
          '</div>' +
          '<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">' +
            (fw.desirableTraits9 || []).map(function (trait, idx) {
              return '<div class="rounded-lg border p-3 text-xs ' + (idx === 8 ? 'border-[#742B90] bg-[#F4ECF7]' : 'border-[#E7D8EF] bg-[#FAF6FB]') + '">' +
                '<span class="font-mono font-bold text-[#742B90] tabular-nums">ข้อ ' + (idx + 1) + '</span>' +
                '<div class="mt-1 font-bold text-[#2A0F35]">' + esc(trait) + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">' +
          '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">' +
            '<h3 class="text-sm font-bold text-[#431853]">เกณฑ์การประเมินคุณลักษณะอันพึงประสงค์ / จิตพิสัย (เต็ม ' + rubric.totalScore + ' คะแนน)</h3>' +
            '<span class="text-xs font-bold text-emerald-700">เกณฑ์ผ่าน: ' + esc(rubric.passRange) + '</span>' +
          '</div>' +
          '<div class="border-b border-[#E7D8EF] bg-white px-5 py-2.5 text-xs text-[#431853]">' +
            '<span class="font-bold">เกณฑ์การตัดสิน (รวม 10 คะแนน):</span>' +
            '<span class="ml-1.5 font-mono">8–10 ดีมาก · 6–7 ดี · 4–5 พอใช้ · 2–3 ปรับปรุง · ผ่านเกณฑ์: 6–10 คะแนน</span>' +
          '</div>' +
          '<div class="grid gap-6 p-5 lg:grid-cols-2">' +
            (rubric.indicators || []).map(function (ind) {
              return '<div class="overflow-hidden rounded-lg border border-[#D5B9E1]">' +
                '<div class="flex items-center justify-between bg-[#742B90] px-4 py-2.5 text-xs font-bold text-white">' +
                  '<span>ด้านที่ประเมิน: ' + esc(ind.name) + '</span>' +
                  '<span class="font-mono tabular-nums">เต็ม ' + ind.maxScore + ' คะแนน · เกณฑ์ 4 ระดับ</span>' +
                '</div>' +
                '<table class="w-full text-left text-xs"><tbody class="divide-y divide-[#E7D8EF]">' +
                  (ind.criteria || []).map(function (c) {
                    return '<tr><td class="w-24 px-3 py-2 text-center font-mono font-bold text-[#742B90] tabular-nums whitespace-nowrap">ระดับ ' + c.score + '</td><td class="px-3 py-2 text-zinc-800">' + esc(c.desc) + '</td></tr>';
                  }).join('') +
                '</tbody></table>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>';
    }

    function renderCompetencyAndActivitiesView() {
      var activitySlots = (state.schedule || []).filter(function (s) { return s.isActivity || s.subjectCode === 'ส20232'; });
      var fw = CURR.frameworks || {};
      return '<div class="space-y-6">' +
        '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">' +
          '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">' +
            '<h3 class="text-sm font-bold text-[#431853]">คาบกิจกรรมพัฒนาผู้เรียน รายวิชาเพิ่มเติม และโฮมรูม (จากตารางสอน 2/2569)</h3>' +
            '<button type="button" data-nav="home-schedule" class="text-xs font-bold text-[#742B90] hover:underline">ดูตารางสอนเต็ม →</button>' +
          '</div>' +
          '<div class="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">' +
            activitySlots.map(function (sl) {
              return '<div class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB]/75 p-3.5 text-xs">' +
                '<div class="flex items-center justify-between font-mono font-bold text-[#742B90]"><span>วัน' + esc(sl.day) + ' · คาบ ' + sl.period + '</span><span class="tabular-nums">' + esc(sl.timeRange) + '</span></div>' +
                '<div class="mt-1.5 text-sm font-bold text-[#2A0F35]">' + esc(sl.subjectCode) + ' · ' + esc(sl.subjectName) + '</div>' +
                '<div class="mt-0.5 text-zinc-600">' + esc(sl.classroom) + (sl.room ? ' · ห้อง ' + esc(sl.room) : '') + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</section>' +

        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">' +
          '<h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">สมรรถนะสำคัญของผู้เรียน 5 ประการ ที่บูรณาการในแผนฯ ส22107 และ ส23105</h3>' +
          '<div class="grid gap-3 md:grid-cols-2">' +
            (fw.coreCompetencies5 || []).map(function (comp, idx) {
              return '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-4 text-xs"><div class="font-bold text-[#742B90]">' + (idx + 1) + '. ' + esc(comp.name) + '</div><p class="mt-1 leading-relaxed text-zinc-700">' + esc(comp.detail) + '</p></div>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>';
    }

    function renderPlcView() {
      var plcSlots = (state.schedule || []).filter(function (s) { return String(s.subjectCode || '').indexOf('PLC') >= 0; });
      var sup = CURR.supervision || {};
      var s23 = CURR.syllabusS23105 || {};
      return '<div class="space-y-6">' +
        '<section class="grid gap-6 lg:grid-cols-12">' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-5 lg:col-span-5 space-y-3">' +
            '<h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">คาบปฏิบัติการ PLC ประจำสัปดาห์</h3>' +
            (plcSlots.length > 0
              ? plcSlots.map(function (sl) {
                  return '<div class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] p-4 text-xs">' +
                    '<div class="font-mono font-bold text-[#742B90]">ทุกวัน' + esc(sl.day) + ' · คาบที่ ' + sl.period + ' (' + esc(sl.timeRange) + ')</div>' +
                    '<div class="mt-1 text-sm font-bold text-[#2A0F35]">' + esc(sl.subjectName) + '</div>' +
                    '<div class="mt-0.5 text-zinc-600">' + esc(sl.classroom) + '</div>' +
                  '</div>';
                }).join('')
              : '<div class="text-xs text-zinc-500">ทุกวันศุกร์ คาบที่ 5 (12:15–13:10)</div>') +
            '<div class="rounded-lg border border-[#E7D8EF] bg-white p-4 text-xs">' +
              '<div class="font-bold text-[#431853]">คณะครูผู้ร่วมสอนและนิเทศในกลุ่มสาระฯ</div>' +
              '<ul class="mt-2 space-y-1 text-zinc-700">' +
                '<li>• หัวหน้ากลุ่มสาระฯ / ผู้ตรวจแผน: <span class="font-semibold text-[#2A0F35]">' + esc(sup.evaluatorName) + '</span></li>' +
                (s23.teachers || []).map(function (t) { return '<li>• ทีมผู้สอน ส23105: <span class="font-semibold text-[#2A0F35]">' + esc(t) + '</span></li>'; }).join('') +
              '</ul>' +
            '</div>' +
          '</div>' +

          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-5 lg:col-span-7 space-y-3">' +
            '<h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">กรอบแลกเปลี่ยนเรียนรู้เชิงวิชาชีพ (PLC) อ้างอิงข้อมูลจริง</h3>' +
            '<div class="grid gap-3 sm:grid-cols-2 text-xs">' +
              '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5"><div class="font-bold text-[#742B90]">1. Plan (ร่วมวางแผน)</div><p class="mt-1 text-zinc-700">ร่วมจัดทำโครงการสอน ส23105 ทั้ง 3 ครูผู้สอน และจัดทำแผนฯ ส22107 ครบ 8 หน่วย</p></div>' +
              '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5"><div class="font-bold text-[#742B90]">2. Do (นำสู่ชั้นเรียน)</div><p class="mt-1 text-zinc-700">จัดการเรียนรู้เชิงรุกด้วยรูปแบบ 5 STEPs, 5E, Roundrobin, CIPPA Jigsaw และ 4 MAT</p></div>' +
              '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5"><div class="font-bold text-[#742B90]">3. Check (ตรวจสอบผล)</div><p class="mt-1 text-zinc-700">หัวหน้ากลุ่มสาระฯ ตรวจประเมินแผนฯ ได้ 29 / 30 (ดีมาก) เมื่อ 22 ต.ค. 2569</p></div>' +
              '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5"><div class="font-bold text-[#742B90]">4. Act (เติมเต็มหลักฐาน)</div><p class="mt-1 text-zinc-700">เพิ่มหลักฐานประกอบแผนฯ ข้อ 10 ให้ครบทั้ง 8 หน่วย (จากระดับ 2 สู่ระดับ 3) และติดตามส่งงานนักเรียน</p></div>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>';
    }

    function renderResearchCarView(topic, readOnly) {
      return '<div class="space-y-6">' +
        '<section class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">' +
          '<div class="font-bold">หมายเหตุข้อมูลจริง (ความโปร่งใสของหลักฐาน):</div>' +
          '<p class="mt-1 leading-relaxed">เอกสารที่ส่งมา 3 ฉบับ (ส22107.pdf, โครงการสอน ส22107 และ ส23105) ยังไม่ได้แนบรายงานวิจัยในชั้นเรียนฉบับสมบูรณ์ ระบบจึงแสดงกรอบข้อมูลพื้นฐานของชั้นเรียนจริงและโครงสร้าง K:P:A จากโครงการสอนโดยไม่จำลองสถิติสมมติ ' +
          (readOnly ? '' : 'ท่านสามารถกด “แก้ไขข้อมูล” เพื่อแนบไฟล์ PDF รายงาน CAR หรือผลคะแนนก่อน-หลังเรียนจริงได้ทันที') + '</p>' +
        '</section>' +
        '<div class="grid gap-4 md:grid-cols-3 text-xs">' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-4"><div class="text-zinc-500">กลุ่มเป้าหมายวิจัย</div><div class="mt-1 font-bold text-[#2A0F35]">นักเรียน ม.2/1 – ม.2/12 (ส22107) และ ม.3/6 – ม.3/10 (ส23105)</div></div>' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-4"><div class="text-zinc-500">นวัตกรรมและกระบวนการที่ใช้ทดลอง</div><div class="mt-1 font-bold text-[#742B90]">5 STEPs · 5E · Roundrobin · CIPPA Jigsaw · 4 MAT 8 ขั้น</div></div>' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-4"><div class="text-zinc-500">เครื่องมือวัดผลฐานจากโครงการสอน</div><div class="mt-1 font-bold text-[#2A0F35]">70 : 30 (K:P:A = 60:20:20) · ใบงาน 1.1–5.4 &amp; แบบทดสอบ 28/40 ข้อ</div></div>' +
        '</div>' +
        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">' +
          '<h3 class="text-sm font-bold text-[#431853]">จุดพัฒนาที่ค้นพบจากหลักฐานจริง (' + esc(topic.menuTitle) + ')</h3>' +
          '<ul class="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-800">' +
            '<li>ติดตามการส่งภาระงานนักเรียน ส22107 (4 รายการ) และ ส23105 (3 ชิ้นงาน) เพื่อป้องกันผลการเรียน “ร” ตามประกาศโครงการสอน</li>' +
            '<li>ยกระดับความครบถ้วนของหลักฐานประกอบแผน (สื่อ ใบกิจกรรม เครื่องมือวัดผล) ในเกณฑ์ข้อ 10 จาก 2/3 เป็น 3/3 คะแนน</li>' +
            '<li>เตรียมผลเปรียบเทียบคะแนนก่อนสอบกลางภาค–ปลายภาค (20/20/20/10/30) หลังสิ้นสุดภาคเรียนที่ 2/2569</li>' +
          '</ul>' +
        '</section>' +
      '</div>';
    }

    function renderPaView(readOnly) {
      var wl = state.workload || [];
      var sch = state.schedule || [];
      var sup = CURR.supervision || {};
      var totalWlHours = wl.reduce(function (s, w) { return s + (Number(w.hoursPerWeek) || 0); }, 0);
      return '<div class="space-y-6">' +
        '<section class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">' +
          '<div class="font-bold">ขอบเขตข้อมูลตามเอกสารจริง:</div>' +
          '<p class="mt-1">หน้านี้เชื่อมโยงข้อมูลภาระงานสอนจริงตามตารางสอน (' + sch.length + ' รายการ · ' + totalWlHours + ' ชม./สัปดาห์) และผลตรวจแผนฯ จริง (' + sup.totalScore + '/' + sup.maxTotalScore + ') เข้ากับกรอบมาตรฐานตำแหน่งครู (ว9/2564) ' +
          (readOnly ? '' : '· สามารถกด “แก้ไขข้อมูล” เพื่ออัปโหลดไฟล์ วPA 1/ส และ วPA 2/ส ได้') + '</p>' +
        '</section>' +
        '<div class="grid gap-4 md:grid-cols-3">' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-2"><div class="font-mono text-xs font-bold text-[#742B90]">ส่วนที่ 1 · ภาระงานตาม ก.ค.ศ.</div><h3 class="text-sm font-bold text-[#2A0F35]">ชั่วโมงสอนและงานสนับสนุน (' + totalWlHours + ' ชม./สัปดาห์)</h3><ul class="space-y-1 text-xs text-zinc-700">' + wl.map(function (w) { return '<li>• ' + esc(w.taskTitle) + ': <strong class="tabular-nums">' + w.hoursPerWeek + ' ชม.</strong></li>'; }).join('') + '</ul></div>' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-2"><div class="font-mono text-xs font-bold text-[#742B90]">ส่วนที่ 2 · งานตามมาตรฐานตำแหน่ง</div><h3 class="text-sm font-bold text-[#2A0F35]">การปฏิบัติงานตามกรอบ วPA (ว9/2564)</h3><p class="text-xs leading-relaxed text-zinc-700">ผ่านการอนุมัติโครงการสอน ส22107 / ส23105 และผลตรวจแผนการจัดการเรียนรู้ ' + sup.totalScore + '/' + sup.maxTotalScore + ' (เฉลี่ย ' + Number(sup.averageScore || 0).toFixed(2) + ' · ระดับ' + esc(sup.qualityLevel) + ')</p></div>' +
          '<div class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-2"><div class="font-mono text-xs font-bold text-[#742B90]">ส่วนที่ 3 · ประเด็นท้าทาย (กรอบเชื่อมโยง)</div><h3 class="text-sm font-bold text-[#2A0F35]">การเรียนรู้เชิงรุก 5E · CIPPA · 4 MAT</h3><p class="text-xs leading-relaxed text-zinc-700">เชื่อมการใช้แอปพลิเคชันเพื่อการเรียนรู้และนำเสนอผลงาน + ใบงาน 1.1–5.4 ในรายวิชา ส22107 ม.2 และ ส23105 ม.3</p></div>' +
        '</div>' +
      '</div>';
    }

    function renderPdfArchiveTsarView() {
      var pdfDocs = CURR.pdfDocuments || [];
      if (!activeArchivePdfId && pdfDocs[0]) activeArchivePdfId = pdfDocs[0].id;
      var activePdf = pdfDocs.find(function (d) { return d.id === activeArchivePdfId; }) || pdfDocs[0];
      if (!activePdf) return '';

      return '<div class="space-y-6">' +
        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div><h3 class="text-sm font-bold text-[#431853]">คลังเอกสาร PDF ต้นฉบับจริง (ครบทั้ง 3 ฉบับ · รวม 101 หน้า)</h3><p class="text-xs text-zinc-600">เลือกเอกสารเพื่อเปิดอ่านตัวอย่างฉบับเต็มภายในหน้านี้ หรือเปิด/ดาวน์โหลดไฟล์ต้นฉบับ</p></div>' +
            '<span class="font-mono text-xs font-bold text-[#742B90] tabular-nums">3 ไฟล์ · 101 หน้า</span>' +
          '</div>' +
          '<div class="grid gap-3 md:grid-cols-3">' +
            pdfDocs.map(function (doc) {
              var isActive = doc.id === activePdf.id;
              return '<button type="button" data-archive-pdf="' + esc(doc.id) + '" class="flex flex-col justify-between rounded-xl border p-4 text-left transition ' +
                (isActive ? 'border-[#742B90] bg-[#742B90] text-white' : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#2A0F35] hover:border-[#814297] hover:bg-[#F4ECF7]') + '">' +
                '<div>' +
                  '<div class="flex items-center justify-between gap-2 text-[11px] font-mono ' + (isActive ? 'text-[#FDE68A]' : 'text-[#742B90]') + '"><span>' + esc(doc.subjectCode) + '</span><span class="tabular-nums">' + doc.pageCount + ' หน้า</span></div>' +
                  '<div class="mt-1.5 text-sm font-bold leading-snug">' + esc(doc.shortTitle) + '</div>' +
                  '<p class="mt-1 text-[11px] leading-relaxed ' + (isActive ? 'text-white/90' : 'text-zinc-600') + '">' + esc(doc.summary) + '</p>' +
                '</div>' +
                '<div class="mt-3 text-[11px] font-bold ' + (isActive ? 'text-[#FDE68A]' : 'text-[#742B90]') + '">' + (isActive ? 'กำลังแสดงเอกสารนี้' : 'คลิกเพื่อเปิดอ่าน →') + '</div>' +
              '</button>';
            }).join('') +
          '</div>' +
          renderPdfEmbedBox(activePdf.url, activePdf.title) +
        '</section>' +

        '<section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">' +
          '<h3 class="text-sm font-bold text-[#431853]">สรุปรายงานความพร้อมเอกสาร T-SAR ภาคเรียนที่ 2/2569 (อ้างอิงเฉพาะข้อมูลที่มีอยู่จริง)</h3>' +
          '<div class="grid gap-3 sm:grid-cols-3 text-xs">' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5"><div class="font-bold text-[#742B90]">1. หลักสูตร &amp; แผนการสอน</div><p class="mt-1 text-zinc-700">มีโครงการสอน ส22107 (8 ตัวชี้วัด), ส23105 (10 ตัวชี้วัด) และแผนฯ ส22107 ครบ 8 หน่วย ผ่านการตรวจ 29/30</p></div>' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5"><div class="font-bold text-[#742B90]">2. ตารางสอน &amp; ภาระงาน</div><p class="mt-1 text-zinc-700">ปฏิบัติการสอน 17 คาบหลัก (ส22107: 12 คาบ, ส23105: 5 คาบ) + ส20232 (1) + กิจกรรม/PLC/โฮมรูม (4)</p></div>' +
            '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5"><div class="font-bold text-[#742B90]">3. เอกสารประกอบรอบสิ้นภาค</div><p class="mt-1 text-zinc-700">รออัปโหลดรายงานวิจัย CAR ฉบับสมบูรณ์, ผลสัมฤทธิ์ปลายภาค และแบบ วPA 2/ส หลังปิดภาคเรียน 2/2569</p></div>' +
          '</div>' +
        '</section>' +
      '</div>';
    }

    function renderRealTopicSpecialView(topic, readOnly) {
      switch (topic.id) {
        case 'syllabus-s22107-s23105': return renderSyllabusView();
        case 'd1-lesson-plan': return renderLessonPlanView();
        case 'd1-supervision': return renderSupervisionView();
        case 'd4-curriculum': return renderCurriculumFrameworkView();
        case 'd2-student-works': return renderStudentWorksView();
        case 'd1-media': return renderMediaAndModelsView();
        case 'd2-character': return renderCharacterView();
        case 'd2-competency': return renderCompetencyAndActivitiesView();
        case 'd3-plc': return renderPlcView();
        case 'd1-research': return renderResearchCarView(topic, readOnly);
        case 'd3-pa': return renderPaView(readOnly);
        case 'd3-tsar': return renderPdfArchiveTsarView();
        default: return null;
      }
    }

    function bindRealTopicSpecialView(container, rerender) {
      container.querySelectorAll('[data-syllabus-tab]').forEach(function (btn) {
        btn.onclick = function () {
          var next = btn.getAttribute('data-syllabus-tab');
          if (next === 'S22107' || next === 'S23105') {
            activeSyllabusTab = next;
            rerender();
          }
        };
      });
      var toggleSylPdf = container.querySelector('#toggle-syllabus-pdf');
      if (toggleSylPdf) {
        toggleSylPdf.onclick = function () {
          showSyllabusPdfPreview = !showSyllabusPdfPreview;
          rerender();
        };
      }
      var toggleLessonPdf = container.querySelector('#toggle-lesson-pdf');
      if (toggleLessonPdf) {
        toggleLessonPdf.onclick = function () {
          showLessonPdfPreview = !showLessonPdfPreview;
          rerender();
        };
      }
      container.querySelectorAll('[data-lesson-unit]').forEach(function (btn) {
        btn.onclick = function () {
          var num = Number(btn.getAttribute('data-lesson-unit'));
          var maxU = (CURR.lessonPlansS22107 || []).length;
          if (num >= 1 && num <= maxU) {
            activeLessonUnitNumber = num;
            rerender();
          }
        };
      });
      container.querySelectorAll('[data-assign-filter]').forEach(function (btn) {
        btn.onclick = function () {
          var f = btn.getAttribute('data-assign-filter');
          if (f === 'all' || f === 'ส22107' || f === 'ส23105') {
            activeAssignmentFilter = f;
            rerender();
          }
        };
      });
      container.querySelectorAll('[data-archive-pdf]').forEach(function (btn) {
        btn.onclick = function () {
          var pid = btn.getAttribute('data-archive-pdf');
          if (pid) {
            activeArchivePdfId = pid;
            rerender();
          }
        };
      });
    }

    function renderDriveDocsImagesInnerHtml(initialFolder, selectedIndex, selectId, embedded) {
      var folders = (DRIVE_FOLDERS_CFG && DRIVE_FOLDERS_CFG.folders) || [];
      var headerSelectorHtml = embedded ? '' :
        '<div class="mb-5 flex flex-col gap-3 rounded-xl border border-[#E7D8EF] bg-[#FAF6FB] px-4 py-3 md:flex-row md:items-center md:justify-between">' +
          '<div class="flex items-center gap-3 min-w-0">' +
            '<span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#742B90] to-[#9A5DAE] text-[#FDE68A] shadow-xs">' + svgIcon('folder-open', 'h-5 w-5') + '</span>' +
            '<div class="min-w-0">' +
              '<h2 data-ddi-heading class="font-display truncate text-base sm:text-lg font-bold text-[#431853]">' + esc(initialFolder.title) + '</h2>' +
              '<p class="mt-0.5 text-xs text-[#6B4A7A]">แสดงรายการเอกสารและภาพหลักฐานของโฟลเดอร์ที่เลือก</p>' +
            '</div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-2 shrink-0">' +
            '<label for="' + esc(selectId) + '" class="text-xs font-bold text-[#431853]">เลือกโฟลเดอร์:</label>' +
            '<select id="' + esc(selectId) + '" data-ddi-select class="rounded-lg border border-[#D5B9E1] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#431853] shadow-2xs transition hover:border-[#B98CCA] focus:border-[#742B90] focus:outline-none focus:ring-2 focus:ring-[#742B90]/20 cursor-pointer">' +
              folders.map(function (item, idx) {
                return '<option value="' + idx + '" ' + (idx === selectedIndex ? 'selected' : '') + '>' + esc(item.title) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
        '</div>';

      var innerContent = headerSelectorHtml +
        '<div data-ddi-status class="' + (embedded
          ? 'rounded-xl border border-[#D5B9E1] bg-white py-10 text-center text-sm font-medium text-[#6B4A7A] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]'
          : 'py-12 text-center text-sm font-medium text-[#6B4A7A]') + '">กำลังโหลดข้อมูล...</div>' +

        '<div data-ddi-content-wrapper class="' + (embedded ? 'space-y-6' : 'space-y-8') + ' hidden">' +
          '<section class="overflow-hidden rounded-2xl border-[1.5px] border-[#B98CCA] bg-white shadow-[0_4px_20px_-2px_rgba(116,43,144,0.08)]">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#742B90] via-[#8D4AA2] to-[#A56AB7] px-4 py-3 text-white">' +
              '<h3 data-ddi-docs-title class="font-display text-sm sm:text-base font-bold text-white">📄 รายการเอกสาร</h3>' +
              '<a data-ddi-open-doc-drive href="#" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-xl bg-[#FBBF24] px-3 py-1.5 text-xs font-bold text-[#2A0F35] shadow transition hover:bg-[#F59E0B]"><span>เปิดโฟลเดอร์เอกสารใน Drive ↗</span></a>' +
            '</div>' +
            '<div class="bg-[#FAF6FB]/80 p-3">' +
              '<div data-ddi-docs-empty class="hidden rounded-xl border border-[#D5B9E1] bg-[#F4ECF7]/75 py-8 text-center text-sm font-medium text-[#431853]">ไม่พบรายการเอกสารในโฟลเดอร์นี้</div>' +
              '<div data-ddi-docs-panel class="hidden"><div data-ddi-docs-tbody class="space-y-2"></div></div>' +
            '</div>' +
          '</section>' +

          '<section class="overflow-hidden rounded-2xl border-[1.5px] border-[#B98CCA] bg-white shadow-[0_4px_20px_-2px_rgba(116,43,144,0.08)]">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#742B90] via-[#8D4AA2] to-[#A56AB7] px-4 py-3 text-white">' +
              '<div class="flex items-center gap-2">' + svgIcon('camera', 'h-4 w-4 shrink-0 text-[#FDE68A]') + '<h3 data-ddi-images-title class="font-display text-sm sm:text-base font-bold text-white">🖼️ ภาพหลักฐาน</h3></div>' +
              '<div class="flex flex-wrap items-center gap-1.5">' +
                '<button type="button" data-ddi-randomize-cover class="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-[#FDE68A] transition hover:bg-white/25 cursor-pointer">' + svgIcon('sparkles', 'h-3.5 w-3.5') + '<span>สุ่มหน้าปก</span></button>' +
                '<a data-ddi-open-img-drive href="#" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-xl bg-[#FBBF24] px-3 py-1.5 text-xs font-bold text-[#2A0F35] shadow transition hover:bg-[#F59E0B]"><span>เปิดโฟลเดอร์รูปภาพใน Drive ↗</span></a>' +
              '</div>' +
            '</div>' +
            '<div class="bg-[#FAF6FB]/80 p-3">' +
              '<div data-ddi-images-empty class="hidden rounded-xl border border-[#D5B9E1] bg-[#F4ECF7]/75 py-8 text-center text-sm font-medium text-[#431853]">ไม่พบรูปภาพในโฟลเดอร์นี้</div>' +
              '<div data-ddi-images-panel class="hidden"></div>' +
            '</div>' +
          '</section>' +
        '</div>';

      var lightboxHtml = '<div data-ddi-lightbox-modal class="hidden fixed inset-0 z-50 bg-black/85 flex-col items-center justify-center p-4" role="dialog" aria-modal="true">' +
        '<img data-ddi-lightbox-img src="" alt="ภาพขยาย" class="max-w-[90vw] max-h-[78vh] rounded-xl shadow-2xl object-contain" />' +
        '<div class="mt-3 flex flex-wrap items-center justify-center gap-3 text-white">' +
          '<span data-ddi-lightbox-title class="text-sm font-medium"></span>' +
          '<a data-ddi-lightbox-link href="#" target="_blank" rel="noopener noreferrer" class="px-3.5 py-1.5 rounded-lg bg-[#1a73e8] text-xs font-semibold hover:bg-[#1557b0]">เปิดต้นฉบับ ↗</a>' +
          '<button type="button" data-ddi-lightbox-close class="px-3.5 py-1.5 rounded-lg bg-white/20 text-xs font-semibold hover:bg-white/30 cursor-pointer">ปิด (ESC)</button>' +
        '</div>' +
      '</div>';

      if (embedded) return innerContent + lightboxHtml;
      return '<div class="max-w-5xl mx-auto rounded-2xl border border-[#D5B9E1] bg-white p-5 sm:p-7 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">' + innerContent + '</div>' + lightboxHtml;
    }

    function mountDriveDocsImagesWidget(host, initialIndex, onSelectChange, options) {
      var folders = (DRIVE_FOLDERS_CFG && DRIVE_FOLDERS_CFG.folders) || [];
      var apiUrl = (DRIVE_FOLDERS_CFG && DRIVE_FOLDERS_CFG.apiUrl) || '';
      if (!folders.length) return;
      var selectedIndex = initialIndex || 0;
      var loadGeneration = 0;
      var initialFolder = folders[selectedIndex] || folders[0];

      host.innerHTML = renderDriveDocsImagesInnerHtml(initialFolder, selectedIndex, options.selectId, options.embedded);

      var selectEl = host.querySelector('[data-ddi-select]');
      var headingEl = host.querySelector('[data-ddi-heading]');
      var openDocDriveBtn = host.querySelector('[data-ddi-open-doc-drive]');
      var openImgDriveBtn = host.querySelector('[data-ddi-open-img-drive]');
      var statusBox = host.querySelector('[data-ddi-status]');
      var contentWrapper = host.querySelector('[data-ddi-content-wrapper]');

      var docsTitle = host.querySelector('[data-ddi-docs-title]');
      var docsEmpty = host.querySelector('[data-ddi-docs-empty]');
      var docsPanel = host.querySelector('[data-ddi-docs-panel]');
      var docsTbody = host.querySelector('[data-ddi-docs-tbody]');

      var imagesTitle = host.querySelector('[data-ddi-images-title]');
      var imagesEmpty = host.querySelector('[data-ddi-images-empty]');
      var imagesPanel = host.querySelector('[data-ddi-images-panel]');
      var randomizeCoverBtn = host.querySelector('[data-ddi-randomize-cover]');

      var lightboxModal = host.querySelector('[data-ddi-lightbox-modal]');
      var lightboxImg = host.querySelector('[data-ddi-lightbox-img]');
      var lightboxTitle = host.querySelector('[data-ddi-lightbox-title]');
      var lightboxLink = host.querySelector('[data-ddi-lightbox-link]');
      var lightboxCloseBtn = host.querySelector('[data-ddi-lightbox-close]');

      var currentImages = [];
      var currentCoverIndex = 0;
      var currentFolderTitle = initialFolder.title;

      function openDdiLightbox(imgSrc, title, linkUrl) {
        if (!lightboxModal || !lightboxImg || !lightboxTitle || !lightboxLink) return;
        lightboxImg.src = safeUrl(imgSrc) || '#';
        lightboxTitle.textContent = title;
        lightboxLink.href = safeUrl(linkUrl) || '#';
        lightboxModal.classList.remove('hidden');
        lightboxModal.classList.add('flex');
      }

      function closeDdiLightbox() {
        if (!lightboxModal) return;
        lightboxModal.classList.add('hidden');
        lightboxModal.classList.remove('flex');
      }

      if (lightboxCloseBtn) lightboxCloseBtn.addEventListener('click', closeDdiLightbox);
      if (lightboxModal) {
        lightboxModal.addEventListener('click', function (e) {
          if (e.target === lightboxModal) closeDdiLightbox();
        });
      }

      function onDdiKeyDown(e) {
        if (!host.isConnected) {
          document.removeEventListener('keydown', onDdiKeyDown);
          return;
        }
        if (e.key === 'Escape' && lightboxModal && !lightboxModal.classList.contains('hidden')) {
          closeDdiLightbox();
        }
      }
      document.addEventListener('keydown', onDdiKeyDown);

      function renderDocs(files, driveUrl) {
        if (docsTitle) docsTitle.textContent = '📄 รายการเอกสาร (' + files.length + ' รายการ)';
        if (!docsPanel || !docsEmpty || !docsTbody) return;
        if (files.length === 0) {
          docsPanel.classList.add('hidden');
          docsEmpty.classList.remove('hidden');
          return;
        }
        docsEmpty.classList.add('hidden');
        docsTbody.innerHTML = files.map(function (file, i) {
          var href = safeUrl(file.url || driveUrl) || driveUrl;
          return '<div class="group flex flex-col gap-2.5 rounded-xl border border-[#D5B9E1] bg-[#E7D8EF]/75 p-3 text-[#2A0F35] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] transition-all hover:border-[#B98CCA] hover:bg-[#F4ECF7] sm:flex-row sm:items-center sm:justify-between">' +
            '<div class="flex min-w-0 flex-1 items-center gap-3">' +
              '<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B98CCA]/70 bg-gradient-to-br from-white to-[#F4ECF7] font-mono text-xs font-bold text-[#742B90] shadow-xs tabular-nums">' + (i + 1) + '</span>' +
              '<div class="min-w-0 flex-1">' +
                '<div class="truncate text-sm font-bold text-[#2A0F35]" title="' + esc(file.name) + '">' + esc(file.name) + '</div>' +
                '<div class="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">' +
                  '<span class="rounded-md border border-[#D5B9E1] bg-white/95 px-2 py-0.5 font-bold text-[#431853]">' + esc(file.type || 'FILE') + '</span>' +
                  '<span class="rounded-md bg-[#9A5DAE] px-2 py-0.5 font-bold text-white tabular-nums">' + esc(file.createdDate || '-') + '</span>' +
                  '<span class="rounded-md bg-[#FBBF24]/90 px-2 py-0.5 font-bold text-[#2A0F35]">' + esc(file.status || 'บันทึกแล้ว') + '</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-[#814297] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#742B90]"><span>เปิดไฟล์ ↗</span></a>' +
          '</div>';
        }).join('');
        docsPanel.classList.remove('hidden');
      }

      function renderSelectedCoverCard() {
        if (!imagesPanel || currentImages.length === 0) return;
        var cover = currentImages[currentCoverIndex] || currentImages[0];
        if (!cover) return;

        imagesPanel.innerHTML = '<div class="group w-full sm:w-1/2 lg:w-[30%] overflow-hidden rounded-xl border border-[#D5B9E1] bg-[#E7D8EF]/75 text-[#2A0F35] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] transition-all hover:border-[#B98CCA] hover:bg-[#F4ECF7]">' +
          '<button type="button" data-ddi-img-idx="' + currentCoverIndex + '" class="relative block h-36 sm:h-44 w-full overflow-hidden bg-[#2A0F35] cursor-pointer text-left">' +
            '<img src="' + esc(cover.imgSrc) + '" alt="' + esc(cover.name) + '" loading="lazy" referrerpolicy="no-referrer" data-ddi-cover-img="true" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />' +
            '<div class="hidden h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#5B2072] via-[#742B90] to-[#4338CA] p-3 text-center text-white">' +
              svgIcon('image', 'mb-1.5 h-6 w-6 text-[#FDE68A]') +
              '<span class="line-clamp-2 text-[11px] font-bold">' + esc(cover.name) + '</span>' +
            '</div>' +
            '<span class="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold text-[#FDE68A] shadow backdrop-blur-xs tabular-nums">' + svgIcon('camera', 'h-3 w-3') + '<span>สุ่ม 1/' + currentImages.length + ' รูป</span></span>' +
          '</button>' +
          '<div class="space-y-2 border-t border-[#D5B9E1] bg-[#E7D8EF]/85 p-2.5">' +
            '<div class="flex min-w-0 items-center gap-2">' +
              '<span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#B98CCA]/70 bg-gradient-to-br from-white to-[#F4ECF7] text-[#742B90] shadow-xs">' + svgIcon('image', 'h-3.5 w-3.5') + '</span>' +
              '<div class="min-w-0 flex-1">' +
                '<div class="truncate text-xs font-bold text-[#2A0F35]" title="' + esc(cover.name) + '">' + esc(cover.name) + '</div>' +
                '<div class="truncate text-[10px] font-semibold text-[#431853]/85" title="' + esc(currentFolderTitle) + '">' + esc(currentFolderTitle) + ' · ' + currentImages.length + ' รูป</div>' +
              '</div>' +
            '</div>' +
            '<div class="flex items-center gap-1.5">' +
              '<button type="button" data-ddi-img-idx="' + currentCoverIndex + '" class="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#B98CCA] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#431853] shadow-xs transition hover:bg-[#FAF6FB] cursor-pointer">' + svgIcon('maximize-2', 'h-3 w-3 text-[#742B90]') + '<span>ขยายภาพ</span></button>' +
              '<a href="' + esc(cover.linkUrl) + '" target="_blank" rel="noopener noreferrer" class="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#814297] px-2.5 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#742B90]"><span>เปิดไฟล์ ↗</span></a>' +
            '</div>' +
          '</div>' +
        '</div>';

        var imgEl = imagesPanel.querySelector('[data-ddi-cover-img]');
        if (imgEl) {
          imgEl.addEventListener('error', function () {
            imgEl.style.display = 'none';
            var fallback = imgEl.nextElementSibling;
            if (fallback) {
              fallback.classList.remove('hidden');
              fallback.classList.add('flex');
            }
          });
        }
        imagesPanel.classList.remove('hidden');
      }

      function renderImages(images, driveUrl) {
        if (imagesTitle) imagesTitle.textContent = '🖼️ ภาพหลักฐาน (' + images.length + ' รูป)';
        if (!imagesPanel || !imagesEmpty) return;
        if (images.length === 0) {
          currentImages = [];
          currentCoverIndex = 0;
          imagesPanel.classList.add('hidden');
          imagesEmpty.classList.remove('hidden');
          return;
        }
        currentImages = images.map(function (img) {
          return {
            imgSrc: safeUrl(img.thumbnailUrl || img.url) || driveUrl,
            name: img.name,
            linkUrl: safeUrl(img.url || driveUrl) || driveUrl
          };
        });
        currentCoverIndex = Math.floor(Math.random() * currentImages.length);
        imagesEmpty.classList.add('hidden');
        renderSelectedCoverCard();
      }

      if (randomizeCoverBtn) {
        randomizeCoverBtn.addEventListener('click', function () {
          if (currentImages.length <= 1) {
            if (currentImages.length === 1) renderSelectedCoverCard();
            return;
          }
          var nextIdx = currentCoverIndex;
          while (nextIdx === currentCoverIndex) {
            nextIdx = Math.floor(Math.random() * currentImages.length);
          }
          currentCoverIndex = nextIdx;
          renderSelectedCoverCard();
        });
      }

      if (imagesPanel) {
        imagesPanel.addEventListener('click', function (e) {
          var btn = e.target && e.target.closest ? e.target.closest('[data-ddi-img-idx]') : null;
          if (!btn) return;
          var idx = Number(btn.getAttribute('data-ddi-img-idx'));
          var item = currentImages[idx];
          if (item) openDdiLightbox(item.imgSrc, item.name, item.linkUrl);
        });
      }

      function loadSelectedFolder() {
        var folder = folders[selectedIndex];
        if (!folder) return;
        var currentGen = ++loadGeneration;
        currentFolderTitle = folder.title;
        var docDriveUrl = 'https://drive.google.com/drive/folders/' + encodeURIComponent(folder.docFolderId);
        var imgDriveUrl = 'https://drive.google.com/drive/folders/' + encodeURIComponent(folder.imgFolderId);

        if (headingEl) headingEl.textContent = folder.title;
        if (openDocDriveBtn) openDocDriveBtn.href = docDriveUrl;
        if (openImgDriveBtn) openImgDriveBtn.href = imgDriveUrl;

        if (contentWrapper) contentWrapper.classList.add('hidden');
        if (statusBox) {
          statusBox.classList.remove('hidden');
          statusBox.textContent = 'กำลังโหลดรายการเอกสารและภาพหลักฐานใน "' + folder.title + '"...';
        }

        var makeOfflineCoverSvg = function (title, badge, c1, c2) {
          var safeTitle = String(title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
          var safeBadge = String(badge || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
          var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">' +
            '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + c1 + '"/><stop offset="100%" stop-color="' + c2 + '"/></linearGradient></defs>' +
            '<rect width="800" height="500" fill="url(#g)"/>' +
            '<circle cx="710" cy="85" r="130" fill="#ffffff" fill-opacity="0.07"/>' +
            '<circle cx="95" cy="435" r="160" fill="#fde68a" fill-opacity="0.09"/>' +
            '<rect x="44" y="42" width="168" height="36" rx="10" fill="#000000" fill-opacity="0.28"/>' +
            '<text x="128" y="66" text-anchor="middle" fill="#FDE68A" font-family="Sarabun, sans-serif" font-size="18" font-weight="700">' + safeBadge + '</text>' +
            '<rect x="352" y="138" width="96" height="76" rx="14" fill="#ffffff" fill-opacity="0.16" stroke="#FDE68A" stroke-width="2.5"/>' +
            '<circle cx="382" cy="166" r="10" fill="#FDE68A"/>' +
            '<path d="M366 202 L392 178 L412 194 L424 182 L436 202 Z" fill="#ffffff" fill-opacity="0.9"/>' +
            '<text x="400" y="274" text-anchor="middle" fill="#ffffff" font-family="Sarabun, sans-serif" font-size="30" font-weight="700">' + safeTitle + '</text>' +
            '<text x="400" y="318" text-anchor="middle" fill="#F3E8FF" font-family="Sarabun, sans-serif" font-size="20" font-weight="600">คลังภาพหลักฐาน Google Drive · โรงเรียนนครสวรรค์</text>' +
          '</svg>';
          return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        };

        var showOfflineFallback = function () {
          if (currentGen !== loadGeneration || !host.isConnected) return;
          renderDocs([
            { name: 'เอกสารหลัก_' + folder.title + '_01.pdf', type: 'PDF', createdDate: '15 พ.ค. 2569', status: 'บันทึกแล้ว', url: docDriveUrl },
            { name: 'แบบบันทึก_' + folder.title + '_02.docx', type: 'เอกสาร (Doc/Word)', createdDate: '16 พ.ค. 2569', status: 'บันทึกแล้ว', url: docDriveUrl }
          ], docDriveUrl);
          renderImages([
            { name: 'ภาพหลักฐาน_' + folder.title + '_01.jpg', thumbnailUrl: makeOfflineCoverSvg(folder.title, 'ภาพหลักฐาน 01', '#5B2072', '#814297'), url: imgDriveUrl },
            { name: 'ภาพหลักฐาน_' + folder.title + '_02.jpg', thumbnailUrl: makeOfflineCoverSvg(folder.title, 'ภาพหลักฐาน 02', '#312E81', '#742B90'), url: imgDriveUrl }
          ], imgDriveUrl);
          if (statusBox) statusBox.classList.add('hidden');
          if (contentWrapper) contentWrapper.classList.remove('hidden');
        };

        if (!apiUrl) {
          showOfflineFallback();
          return;
        }

        Promise.all([
          fetch(apiUrl + '?mode=docs&folderId=' + encodeURIComponent(folder.docFolderId), { cache: 'no-store' }),
          fetch(apiUrl + '?mode=images&folderId=' + encodeURIComponent(folder.imgFolderId), { cache: 'no-store' })
        ]).then(function (responses) {
          if (!responses[0].ok || !responses[1].ok) throw new Error('HTTP error');
          return Promise.all([responses[0].json(), responses[1].json()]);
        }).then(function (results) {
          var docData = results[0] || {};
          var imgData = results[1] || {};
          if (docData.error || imgData.error) throw new Error(docData.error || imgData.error);
          if (currentGen !== loadGeneration || !host.isConnected) return;
          renderDocs(docData.files || [], docDriveUrl);
          renderImages(imgData.files || [], imgDriveUrl);
          if (statusBox) statusBox.classList.add('hidden');
          if (contentWrapper) contentWrapper.classList.remove('hidden');
        }).catch(showOfflineFallback);
      }

      if (selectEl) {
        selectEl.addEventListener('change', function () {
          var nextIdx = Number(selectEl.value);
          if (!isNaN(nextIdx) && nextIdx >= 0 && nextIdx < folders.length) {
            selectedIndex = nextIdx;
            onSelectChange(nextIdx);
            loadSelectedFolder();
          }
        });
      }
      loadSelectedFolder();
    }

    function mountDriveDocsImagesView(host) {
      mountDriveDocsImagesWidget(host, standaloneFolderIdx, function (nextIdx) {
        standaloneFolderIdx = nextIdx;
      }, { embedded: false, selectId: 'ddi-folder-select' });
    }

    function mountDriveDocsImagesSection(sectionHost, topicId) {
      var map = (DRIVE_FOLDERS_CFG && DRIVE_FOLDERS_CFG.topicToFolderIndex) || {};
      var defIdx = typeof map[topicId] === 'number' ? map[topicId] : 0;
      var initIdx = typeof topicFolderIdxMap[topicId] === 'number' ? topicFolderIdxMap[topicId] : defIdx;
      mountDriveDocsImagesWidget(sectionHost, initIdx, function (nextIdx) {
        topicFolderIdxMap[topicId] = nextIdx;
      }, { embedded: true, selectId: 'ddi-folder-select-' + topicId });
    }

    function renderTopicDetailView(host, topic) {
      var readOnly = isReadOnlyMode();
      var topicIcon = getTopicIcon(topic.id, topic.menuTitle);
      var topicEmoji = getTopicEmoji(topic.id, topic.menuTitle);
      var categoryIcon = getCategoryIcon(topic.domainId, 0);
      var specialHtml = renderRealTopicSpecialView(topic, readOnly);

      var evRows = topic.evidenceRows || [];
      var evidenceBodyHtml = evRows.length === 0
        ? '<div class="p-8 text-center text-sm text-[#6B4A7A]">' + (readOnly ? 'ยังไม่มีรายการหลักฐานในหมวดนี้' : 'ยังไม่มีรายการหลักฐานในหมวดนี้ คลิก “แก้ไขข้อมูล” เพื่อเพิ่มรายการหลักฐาน') + '</div>'
        : '<div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead><tr class="border-b border-[#D5B9E1] bg-[#F4ECF7]/75 text-xs font-bold text-[#431853]"><th class="w-14 px-5 py-3 text-center">ลำดับ</th><th class="px-4 py-3">รายการหลักฐาน / เอกสาร</th><th class="px-4 py-3">ประเภท</th><th class="px-4 py-3">วันที่บันทึก</th><th class="px-4 py-3">สถานะ</th><th class="px-5 py-3 text-right">เชื่อมโยงเอกสาร</th></tr></thead><tbody class="divide-y divide-[#E7D8EF]">' +
          evRows.map(function (ev, index) {
            var href = safeUrl(ev.linkUrl);
            return '<tr class="transition-colors hover:bg-[#FAF6FB]">' +
              '<td class="px-5 py-3.5 text-center font-mono text-xs text-[#6B4A7A] tabular-nums">' + (index + 1) + '</td>' +
              '<td class="px-4 py-3.5"><div class="font-semibold text-black">' + esc(ev.title) + '</div>' + (ev.note ? '<div class="mt-0.5 text-xs text-zinc-500">' + esc(ev.note) + '</div>' : '') + '</td>' +
              '<td class="px-4 py-3.5 text-xs font-medium text-[#431853]">' + esc(ev.fileType) + '</td>' +
              '<td class="px-4 py-3.5 font-mono text-xs text-zinc-600 tabular-nums">' + esc(ev.recordedDate) + '</td>' +
              '<td class="px-4 py-3.5 text-xs font-semibold text-[#431853]">' + esc(ev.status) + '</td>' +
              '<td class="px-5 py-3.5 text-right">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-xs font-semibold text-[#742B90] hover:underline"><span>เปิดไฟล์</span>' + svgIcon('external-link', 'h-3.5 w-3.5') + '</a>' : '<span class="text-xs text-zinc-400">—</span>') + '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>';

      var atts = topic.attachments || [];
      var attachmentsHtml = atts.length === 0
        ? '<div class="rounded-lg border border-dashed border-[#B98CCA]/70 bg-[#FAF6FB] p-6 text-center text-xs text-[#6B4A7A]">ยังไม่มีภาพหลักฐาน ไฟล์ PDF หรือลิงก์ Canva ในหมวดนี้</div>'
        : '<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">' + atts.map(function (att) {
            var imgUrl = safeUrl(att.url);
            var embedUrl = safeUrl(att.embedUrl || att.url);
            var prev = att.kind === 'image'
              ? '<div class="relative aspect-[4/3] bg-zinc-100"><img src="' + esc(imgUrl) + '" alt="' + esc(att.name) + '" referrerpolicy="no-referrer" class="h-full w-full object-cover" /><button type="button" data-lightbox-id="' + esc(att.id) + '" aria-label="ขยายภาพ ' + esc(att.name) + '" class="absolute bottom-2 right-2 rounded-lg bg-black/70 p-1.5 text-white hover:bg-black">' + svgIcon('maximize-2', 'h-3.5 w-3.5') + '</button></div>'
              : att.kind === 'canva'
                ? '<div class="relative aspect-[4/3] bg-gradient-to-br from-[#00C4CC]/10 to-[#742B90]/10"><iframe src="' + esc(embedUrl) + '" title="' + esc(att.name) + '" loading="lazy" allowfullscreen class="h-full w-full border-0"></iframe><div class="absolute bottom-2 right-2 flex items-center gap-1.5"><a href="' + esc(imgUrl) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#742B90] shadow-sm hover:bg-white"><span>เปิดใน Canva</span>' + svgIcon('external-link', 'h-3 w-3') + '</a><button type="button" data-lightbox-id="' + esc(att.id) + '" aria-label="ขยายดู ' + esc(att.name) + '" class="rounded-lg bg-black/75 p-1.5 text-white hover:bg-black">' + svgIcon('maximize-2', 'h-3.5 w-3.5') + '</button></div></div>'
                : '<div class="flex aspect-[4/3] flex-col items-center justify-center bg-[#F4ECF7]/75 p-4 text-center">' + svgIcon('file-text', 'h-10 w-10 text-[#742B90]') + '<span class="mt-2 text-xs font-semibold text-[#431853]">' + esc(att.name) + '</span><a href="' + esc(imgUrl) + '" target="_blank" rel="noopener noreferrer" class="mt-2 text-xs font-semibold text-[#742B90] hover:underline">เปิดไฟล์ PDF</a></div>';
            return '<div class="overflow-hidden rounded-lg border border-[#D5B9E1] bg-white">' + prev +
              '<div class="flex items-start justify-between gap-2 p-3">' +
                '<div class="min-w-0"><div class="truncate text-xs font-bold text-[#2A0F35]">' + esc(att.name) + '</div><div class="mt-0.5 line-clamp-2 text-[11px] text-zinc-600">' + esc(att.caption || att.uploadedAt) + '</div></div>' +
                (!readOnly ? '<button type="button" data-del-att="' + esc(att.id) + '" aria-label="ลบภาพ ' + esc(att.name) + '" class="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 shrink-0">' + svgIcon('trash-2', 'h-3.5 w-3.5') + '</button>' : '') +
              '</div>' +
            '</div>';
          }).join('') + '</div>';

      var metrics = topic.studentMetrics || [];
      var metricsHtml = metrics.length > 0
        ? '<div class="grid gap-4 sm:grid-cols-3">' + metrics.map(function (m) {
            return '<div class="rounded-xl border border-[#D5B9E1] bg-[#F4ECF7]/75 px-4 py-3"><div class="text-xs font-medium text-[#431853]">' + esc(m.label) + '</div><div class="mt-1 text-xl font-bold text-[#742B90] tabular-nums">' + esc(m.value) + '</div></div>';
          }).join('') + '</div>'
        : '';

      var bodyHtml = specialHtml
        ? specialHtml +
          '<div id="topic-drive-docs-images-section" class="space-y-6"></div>' +
          '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7D8EF] bg-[#FAF6FB] px-5 py-3">' +
              '<div class="flex min-w-0 items-center gap-2">' + svgIcon('sparkles', 'h-4 w-4 text-[#742B90]') + '<h3 class="text-sm font-bold text-[#431853]">บันทึกสะท้อนผลและแนวทางต่อยอดของครู</h3></div>' +
              (!readOnly ? '<button type="button" data-topic-edit="true" class="rounded-lg border border-[#D5B9E1] bg-white px-3 py-1 text-xs font-semibold text-[#742B90] hover:bg-[#F4ECF7]">แก้ไขบันทึก</button>' : '') +
            '</div>' +
            '<div class="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4 p-5">' +
              '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB]/60 p-4"><h4 class="m-0 text-xs font-bold text-[#065f46]">จุดเด่นและผลลัพธ์เชิงประจักษ์</h4><p class="mt-2 text-xs leading-relaxed whitespace-pre-line ' + (String(topic.reflection || '').trim() ? 'text-slate-700' : 'text-slate-400') + '">' + esc(String(topic.reflection || '').trim() || 'ยังไม่มีข้อมูลบันทึกจุดเด่นในส่วนนี้...') + '</p></div>' +
              '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB]/60 p-4"><h4 class="m-0 text-xs font-bold text-[#92400e]">สิ่งที่ควรพัฒนาเพิ่มเติม</h4><p class="mt-2 text-xs leading-relaxed whitespace-pre-line ' + (String(topic.improvementNotes || '').trim() ? 'text-slate-700' : 'text-slate-400') + '">' + esc(String(topic.improvementNotes || '').trim() || 'ยังไม่มีบันทึกประเด็นที่ควรพัฒนาเพิ่มเติม...') + '</p></div>' +
              '<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB]/60 p-4"><h4 class="m-0 text-xs font-bold text-[#431853]">แนวทางต่อยอดภาคเรียน 2/2569</h4><p class="mt-2 text-xs leading-relaxed whitespace-pre-line ' + (String(topic.nextSteps || '').trim() ? 'text-slate-700' : 'text-slate-400') + '">' + esc(String(topic.nextSteps || '').trim() || 'ยังไม่มีบันทึกแนวทางพัฒนาต่อยอด...') + '</p></div>' +
            '</div>' +
          '</section>'
        : '<section class="overflow-hidden rounded-xl border border-[#B98CCA] bg-[#F4ECF7]/75 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 bg-[#814297] px-5 py-3 text-white">' +
              '<div class="flex min-w-0 items-center gap-2.5">' +
                '<span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-[#FDE68A] ring-1 ring-white/25">' + (topicEmoji ? '<span class="text-base leading-none" aria-hidden="true">' + topicEmoji + '</span>' : svgIcon(topicIcon, 'h-4 w-4')) + '</span>' +
                '<div class="min-w-0"><h3 class="text-sm font-bold leading-tight text-white sm:text-base">คำอธิบายและวัตถุประสงค์ · ' + esc(topic.menuTitle) + '</h3><div class="text-[11px] font-medium text-white/85">เกณฑ์ระบบ KM โรงเรียนนครสวรรค์ (' + esc(topic.indicatorCode) + ')</div></div>' +
              '</div>' +
              '<span class="rounded-md border border-white/30 bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FDE68A] tabular-nums">' + (topic.objectives || []).length + ' วัตถุประสงค์</span>' +
            '</div>' +
            '<div class="border-t border-[#D5B9E1] bg-white p-6">' +
              '<p class="text-sm leading-relaxed text-zinc-800">' + esc(topic.description) + '</p>' +
              '<div class="mt-5 rounded-xl border border-[#D5B9E1] bg-[#F4ECF7]/50 p-4"><h4 class="flex items-center gap-2 text-xs font-bold text-[#431853]">' + svgIcon('check', 'h-3.5 w-3.5 text-[#742B90]') + '<span>วัตถุประสงค์การดำเนินงาน (' + esc(topic.menuTitle) + ')</span></h4><ol class="mt-2.5 list-decimal space-y-2 pl-5 text-sm text-zinc-800">' + (topic.objectives || []).map(function (obj) { return '<li>' + esc(obj) + '</li>'; }).join('') + '</ol></div>' +
            '</div>' +
          '</section>' +

          '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-[#F4ECF7]/75 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 bg-[#9A5DAE] px-5 py-3 text-white">' +
              '<div class="flex min-w-0 items-center gap-2.5"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-[#FDE68A] ring-1 ring-white/25">' + svgIcon('file-check-2', 'h-4 w-4') + '</span><div class="min-w-0"><h3 class="text-sm font-bold leading-tight text-white sm:text-base">รายการเอกสาร' + esc(topic.menuTitle) + '</h3><p class="text-[11px] font-medium text-white/85 tabular-nums">ทั้งหมด ' + evRows.length + ' รายการ · อัปเดตล่าสุด ' + esc(topic.updatedAt) + '</p></div></div>' +
              '<div class="flex items-center gap-2"><span class="rounded-md border border-white/30 bg-white/15 px-2 py-0.5 text-[11px] font-bold text-[#FDE68A] tabular-nums">' + evRows.length + '</span>' + (!readOnly ? '<button type="button" data-topic-edit="true" class="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-[#FDE68A] ring-1 ring-white/25 hover:bg-white/25">+ เพิ่ม/แก้ไขหลักฐาน</button>' : '') + '</div>' +
            '</div>' +
            '<div class="border-t border-[#D5B9E1] bg-white">' + evidenceBodyHtml + '</div>' +
          '</section>' +

          '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-[#F4ECF7]/75 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 bg-[#9A5DAE] px-5 py-3 text-white">' +
              '<div class="flex min-w-0 items-center gap-2.5"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-[#FDE68A] ring-1 ring-white/25">' + svgIcon('camera', 'h-4 w-4') + '</span><div class="min-w-0"><h3 class="text-sm font-bold leading-tight text-white sm:text-base">ภาพกิจกรรมที่เกี่ยวข้องกับ' + esc(topic.menuTitle) + '</h3><p class="text-[11px] font-medium text-white/85">คลังภาพหลักฐาน ไฟล์ PDF และสื่อนำเสนอที่เกี่ยวข้องกับหัวข้อนี้</p></div></div>' +
              '<div class="flex items-center gap-2"><span class="rounded-md border border-white/30 bg-white/15 px-2 py-0.5 text-[11px] font-bold text-[#FDE68A] tabular-nums">' + atts.length + '</span>' + (!readOnly ? '<button type="button" data-topic-edit="true" class="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-[#FDE68A] ring-1 ring-white/25 hover:bg-white/25">อัปโหลด / เชื่อมต่อ Canva</button>' : '') + '</div>' +
            '</div>' +
            '<div class="border-t border-[#D5B9E1] bg-white p-6">' + attachmentsHtml + '</div>' +
          '</section>' +

          '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-[#F4ECF7]/75 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 bg-[#9A5DAE] px-5 py-3 text-white">' +
              '<div class="flex min-w-0 items-center gap-2.5"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-[#FDE68A] ring-1 ring-white/25">' + svgIcon('award', 'h-4 w-4') + '</span><div class="min-w-0"><h3 class="text-sm font-bold leading-tight text-white sm:text-base">ผลลัพธ์ที่เกิดกับนักเรียน</h3><div class="text-[11px] font-medium text-white/85">ตัวชี้วัดและผลสัมฤทธิ์ทางการเรียน</div></div></div>' +
              '<span class="rounded-md border border-white/30 bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FDE68A] tabular-nums">' + metrics.length + ' ตัวชี้วัด</span>' +
            '</div>' +
            '<div class="border-t border-[#D5B9E1] bg-white p-6">' + metricsHtml + '<p class="' + (metrics.length > 0 ? 'mt-4 ' : '') + 'text-sm leading-relaxed text-zinc-800">' + esc(topic.studentOutcomes) + '</p></div>' +
          '</section>' +

          '<section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-[#F4ECF7]/75 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 bg-[#9A5DAE] px-5 py-3 text-white">' +
              '<div class="flex min-w-0 items-center gap-2.5"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-[#FDE68A] ring-1 ring-white/25">' + svgIcon('sparkles', 'h-4 w-4') + '</span><div class="min-w-0"><h3 class="text-sm font-bold leading-tight text-white sm:text-base">บทเรียนและการพัฒนาต่อเนื่อง</h3><div class="text-[11px] font-medium text-white/85">การสะท้อนผลและแนวทางพัฒนาต่อยอด</div></div></div>' +
              (!readOnly ? '<button type="button" data-topic-edit="true" class="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-[#FDE68A] ring-1 ring-white/25 hover:bg-white/25">แก้ไขข้อมูลส่วนนี้</button>' : '') +
            '</div>' +
            '<div class="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4 border-t border-[#D5B9E1] bg-white p-6">' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-[#F4ECF7]/50 p-4"><h4 class="m-0 text-xs font-bold text-[#065f46]">จุดเด่นและความสำเร็จ</h4><p class="mt-2 text-sm leading-relaxed whitespace-pre-line ' + (String(topic.reflection || '').trim() ? 'text-slate-700' : 'text-slate-400') + '">' + esc(String(topic.reflection || '').trim() || 'ระบุจุดเด่นและปัจจัยความสำเร็จของการดำเนินงานในหมวดนี้...') + '</p></div>' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-[#F4ECF7]/50 p-4"><h4 class="m-0 text-xs font-bold text-[#92400e]">สิ่งที่ควรปรับปรุงพัฒนา</h4><p class="mt-2 text-sm leading-relaxed whitespace-pre-line ' + (String(topic.improvementNotes || '').trim() ? 'text-slate-700' : 'text-slate-400') + '">' + esc(String(topic.improvementNotes || '').trim() || 'ระบุประเด็นปัญหา อุปสรรค หรือสิ่งที่ควรปรับปรุงพัฒนา...') + '</p></div>' +
              '<div class="rounded-lg border border-[#D5B9E1] bg-[#F4ECF7]/50 p-4"><h4 class="m-0 text-xs font-bold text-[#431853]">แนวทางพัฒนาต่อยอด</h4><p class="mt-2 text-sm leading-relaxed whitespace-pre-line ' + (String(topic.nextSteps || '').trim() ? 'text-slate-700' : 'text-slate-400') + '">' + esc(String(topic.nextSteps || '').trim() || 'ระบุแนวทางพัฒนาต่อยอดหรือการขยายผลในภาคเรียนถัดไป...') + '</p></div>' +
            '</div>' +
          '</section>';

      host.innerHTML = '<article class="space-y-6">' +
        '<header class="overflow-hidden rounded-xl border border-[#B98CCA] bg-[#F4ECF7] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">' +
          '<div class="bg-[#814297] bg-gradient-to-r from-[#742B90] via-[#814297] to-[#9A5DAE] px-5 py-5 text-white sm:px-6">' +
            '<div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">' +
              '<div class="flex min-w-0 flex-1 items-start gap-3.5">' +
                '<span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#FDE68A] ring-1 ring-white/25 shadow-sm">' +
                  (topicEmoji ? '<span class="text-2xl leading-none" aria-hidden="true">' + topicEmoji + '</span>' : svgIcon(topicIcon, 'h-6 w-6')) +
                '</span>' +
                '<div class="min-w-0 flex-1">' +
                  '<div class="flex w-full flex-wrap items-center gap-1.5 text-xs font-medium text-white/90">' +
                    '<span class="flex w-full items-center gap-1">' + svgIcon(categoryIcon, 'h-3.5 w-3.5 shrink-0 text-[#FDE68A]') + ' ' + esc(topic.domainTitle) + ' (' + esc(formatCategoryIndicatorsLabel(topic.domainId, topic.indicatorCountLabel)) + ')</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              (!readOnly
                ? '<div class="flex flex-wrap items-center gap-2 shrink-0">' +
                    '<button type="button" data-topic-edit="true" class="inline-flex items-center gap-1.5 rounded-lg border border-[#D5B9E1] bg-white/95 px-4 py-2 text-xs font-bold text-[#431853] hover:bg-white whitespace-nowrap">' +
                      svgIcon('edit-3', 'h-3.5 w-3.5 text-[#742B90]') +
                      '<span>แก้ไขข้อมูล (edit)</span>' +
                    '</button>' +
                  '</div>'
                : '') +
            '</div>' +
          '</div>' +
        '</header>' +
        bodyHtml +
      '</article>';

      bindRealTopicSpecialView(host, function () { renderTopicDetailView(host, topic); });

      var driveSectionHost = host.querySelector('#topic-drive-docs-images-section');
      if (driveSectionHost) {
        mountDriveDocsImagesSection(driveSectionHost, topic.id);
      }

      host.querySelectorAll('[data-topic-edit]').forEach(function (btn) {
        btn.onclick = function () {
          editingTopic = true;
          renderTopicEditView(host, topic);
          window.scrollTo({ top: 0, behavior: 'auto' });
        };
      });

      host.querySelectorAll('[data-lightbox-id]').forEach(function (btn) {
        btn.onclick = function () {
          var lid = btn.getAttribute('data-lightbox-id');
          var att = (topic.attachments || []).find(function (a) { return a.id === lid; });
          if (att) openLightbox(att);
        };
      });

      host.querySelectorAll('[data-del-att]').forEach(function (btn) {
        btn.onclick = function () {
          var aid = btn.getAttribute('data-del-att');
          var att = (topic.attachments || []).find(function (a) { return a.id === aid; });
          if (!att) return;
          openConfirm({
            title: 'ยืนยันการลบไฟล์หลักฐาน',
            description: 'ต้องการลบไฟล์ "' + att.name + '" ออกจากหมวดนี้หรือไม่?',
            confirmLabel: 'ลบไฟล์',
            onConfirm: function () {
              topic.attachments = (topic.attachments || []).filter(function (a) { return a.id !== att.id; });
              topic.updatedAt = new Date().toISOString().slice(0, 10);
              persistLocal();
              renderAll();
              showToast('ลบไฟล์ "' + att.name + '" แล้ว');
            }
          });
        };
      });
    }

    function renderTopicEditView(host, topic) {
      var categories = state.categories || [];
      var existingTopicIds = (state.topics || []).map(function (t) { return t.id; });
      var draft = JSON.parse(JSON.stringify(topic));
      draft.objectives = draft.objectives || [];
      draft.evidenceRows = draft.evidenceRows || [];
      draft.attachments = draft.attachments || [];
      draft.workspaceLinks = draft.workspaceLinks || { driveFolderUrl: '', docsUrl: '', slidesUrl: '', canvaUrl: '' };
      draft.studentMetrics = draft.studentMetrics || [];

      var errors = {};
      var canvaLinkInput = '';
      var canvaTitleInput = '';
      var canvaError = '';

      function val(id) {
        var el = host.querySelector('#' + id);
        return el ? el.value : undefined;
      }

      function syncDomToDraft() {
        if (val('edit-menu-title') !== undefined) draft.menuTitle = val('edit-menu-title');
        if (val('edit-menu-id') !== undefined) draft.id = val('edit-menu-id');
        if (val('edit-category-id') !== undefined) {
          var domId = val('edit-category-id');
          var cat = categories.find(function (c) { return c.id === domId; });
          draft.domainId = domId;
          if (cat) {
            draft.domainTitle = cat.title;
            draft.indicatorCountLabel = cat.indicatorsLabel;
          }
        }
        if (val('edit-academic-year') !== undefined) draft.academicYear = val('edit-academic-year');
        if (val('edit-fiscal-year') !== undefined) draft.fiscalYear = val('edit-fiscal-year');
        if (val('edit-indicator-code') !== undefined) draft.indicatorCode = val('edit-indicator-code');
        if (val('edit-status') !== undefined) draft.status = val('edit-status');
        if (val('edit-description') !== undefined) draft.description = val('edit-description');
        if (val('edit-drive-url') !== undefined) draft.workspaceLinks.driveFolderUrl = val('edit-drive-url');
        if (val('edit-docs-url') !== undefined) draft.workspaceLinks.docsUrl = val('edit-docs-url');
        if (val('edit-slides-url') !== undefined) draft.workspaceLinks.slidesUrl = val('edit-slides-url');
        if (val('edit-canva-url') !== undefined) draft.workspaceLinks.canvaUrl = val('edit-canva-url');
        if (val('edit-outcomes') !== undefined) draft.studentOutcomes = val('edit-outcomes');
        if (val('edit-reflection') !== undefined) draft.reflection = val('edit-reflection');
        if (val('edit-improvement') !== undefined) draft.improvementNotes = val('edit-improvement');
        if (val('edit-next-steps') !== undefined) draft.nextSteps = val('edit-next-steps');
        if (val('canva-link-input') !== undefined) canvaLinkInput = val('canva-link-input');
        if (val('canva-title-input') !== undefined) canvaTitleInput = val('canva-title-input');
      }

      function paintEditForm() {
        var objRowsHtml = draft.objectives.map(function (obj, idx) {
          return '<div class="flex items-center gap-2"><span class="w-6 text-center font-mono text-xs text-zinc-500 tabular-nums">' + (idx + 1) + '.</span><input type="text" data-obj-idx="' + idx + '" value="' + esc(obj) + '" class="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black" placeholder="ระบุวัตถุประสงค์..." /><button type="button" data-del-obj="' + idx + '" aria-label="ลบวัตถุประสงค์ข้อ ' + (idx + 1) + '" class="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600">' + svgIcon('trash-2', 'h-4 w-4') + '</button></div>';
        }).join('');

        var evTypes = ['PDF', 'รูปภาพ', 'Google Docs', 'Google Slides', 'Google Drive', 'Canva', 'เอกสาร'];
        var evidenceRowsHtml = draft.evidenceRows.map(function (ev, idx) {
          return '<div class="grid gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-12">' +
            '<div class="sm:col-span-4"><label class="block text-[11px] font-medium text-zinc-600">ชื่อรายการที่ ' + (idx + 1) + '</label><input type="text" data-ev-id="' + esc(ev.id) + '" data-ev-field="title" value="' + esc(ev.title) + '" placeholder="ชื่อเอกสารหรือหลักฐาน..." class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm text-black" /></div>' +
            '<div class="sm:col-span-2"><label class="block text-[11px] font-medium text-zinc-600">ประเภท</label><select data-ev-id="' + esc(ev.id) + '" data-ev-field="fileType" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm text-black">' + evTypes.map(function (ft) { return '<option value="' + ft + '" ' + (ev.fileType === ft ? 'selected' : '') + '>' + ft + '</option>'; }).join('') + '</select></div>' +
            '<div class="sm:col-span-2"><label class="block text-[11px] font-medium text-zinc-600">วันที่บันทึก</label><input type="date" data-ev-id="' + esc(ev.id) + '" data-ev-field="recordedDate" value="' + esc(ev.recordedDate) + '" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs text-black tabular-nums" /></div>' +
            '<div class="sm:col-span-3"><label class="block text-[11px] font-medium text-zinc-600">URL ลิงก์ Drive / Docs / Canva</label><input type="url" data-ev-id="' + esc(ev.id) + '" data-ev-field="linkUrl" value="' + esc(ev.linkUrl) + '" placeholder="https://..." class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-black" /></div>' +
            '<div class="flex items-end justify-end sm:col-span-1"><button type="button" data-del-ev="' + esc(ev.id) + '" aria-label="ลบหลักฐาน" class="rounded-lg p-2 text-zinc-500 hover:bg-red-50 hover:text-red-600">' + svgIcon('trash-2', 'h-4 w-4') + '</button></div>' +
          '</div>';
        }).join('');

        var attGridHtml = draft.attachments.length === 0 ? '' : '<div class="grid gap-4 sm:grid-cols-3">' + draft.attachments.map(function (att, idx) {
          var url = safeUrl(att.url);
          var body = att.kind === 'image'
            ? '<img src="' + esc(url) + '" alt="' + esc(att.name) + '" class="aspect-[4/3] w-full rounded object-cover bg-zinc-100" />'
            : att.kind === 'canva'
              ? '<div class="flex aspect-[4/3] flex-col items-center justify-center gap-1.5 rounded bg-gradient-to-br from-[#00C4CC]/15 to-[#742B90]/15 p-3 text-center">' + svgIcon('palette', 'h-7 w-7 text-[#742B90]') + '<span class="line-clamp-2 text-xs font-bold text-black">' + esc(att.name) + '</span><a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" class="text-[11px] font-semibold text-[#742B90] hover:underline">เปิดตรวจสอบใน Canva</a></div>'
              : '<div class="flex aspect-[4/3] items-center justify-center rounded bg-[#F7F1FA] text-xs font-bold text-[#742B90]">PDF: ' + esc(att.name) + '</div>';
          return '<div class="rounded-lg border border-zinc-200 p-3 space-y-2">' + body + '<input type="text" data-att-caption-idx="' + idx + '" value="' + esc(att.caption) + '" placeholder="คำบรรยายภาพ..." class="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs text-black" /><div class="flex items-center justify-between text-[11px] text-zinc-500"><span class="truncate">' + esc(att.name) + '</span><button type="button" data-del-att-edit="' + esc(att.id) + '" class="font-semibold text-red-600 hover:underline shrink-0">ลบภาพ</button></div></div>';
        }).join('') + '</div>';

        var metricsHtml = draft.studentMetrics.map(function (m, idx) {
          return '<div class="flex gap-2 rounded-lg border border-zinc-200 p-2.5"><div class="flex-1 space-y-1.5"><input type="text" data-metric-idx="' + idx + '" data-metric-field="label" placeholder="ชื่อตัวชี้วัด" value="' + esc(m.label) + '" class="w-full rounded border border-zinc-300 px-2 py-1 text-xs text-black" /><input type="text" data-metric-idx="' + idx + '" data-metric-field="value" placeholder="ค่าผลลัพธ์ (เช่น 29 / 30 คะแนน)" value="' + esc(m.value) + '" class="w-full rounded border border-zinc-300 px-2 py-1 text-xs font-bold text-[#742B90]" /></div><button type="button" data-del-metric="' + idx + '" aria-label="ลบสถิติ" class="self-start p-1 text-zinc-400 hover:text-red-600">' + svgIcon('trash-2', 'h-3.5 w-3.5') + '</button></div>';
        }).join('');

        host.innerHTML = '<form id="topic-edit-form" class="space-y-6">' +
          '<div class="flex flex-col justify-between gap-4 rounded-xl border border-[#742B90]/30 bg-[#F7F1FA] p-5 sm:flex-row sm:items-center">' +
            '<div><div class="text-xs font-bold text-[#742B90]">โหมดแก้ไขข้อมูล (บันทึกในเบราว์เซอร์) · ' + esc(draft.domainTitle) + '</div><h2 class="mt-1 text-xl font-bold text-black">แก้ไขหมวด: ' + esc(draft.menuTitle || 'ระบุชื่อหัวข้อ') + '</h2></div>' +
            '<div class="flex items-center gap-2.5 shrink-0">' +
              '<button type="button" data-edit-cancel="true" class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-50">' + svgIcon('arrow-left', 'h-3.5 w-3.5') + '<span>ยกเลิก</span></button>' +
              '<button type="submit" class="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-5 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]">' + svgIcon('save', 'h-3.5 w-3.5') + '<span>บันทึกข้อมูล</span></button>' +
            '</div>' +
          '</div>' +

          '<section class="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">' +
            '<h3 class="text-base font-bold text-[#742B90]">1. ข้อมูลหน้าปกหัวข้อ และรหัสเมนู (menu_id)</h3>' +
            '<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">' +
              '<div class="sm:col-span-2"><label for="edit-menu-title" class="block text-xs font-semibold text-black">ชื่อหัวข้อ / เมนู *</label><input id="edit-menu-title" type="text" value="' + esc(draft.menuTitle) + '" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black focus:border-[#742B90] focus:outline-none" />' + (errors.menuTitle ? '<p class="mt-1 text-xs text-red-600">' + esc(errors.menuTitle) + '</p>' : '') + '</div>' +
              '<div class="sm:col-span-2"><label for="edit-menu-id" class="block text-xs font-semibold text-black">รหัสเมนู (menu_id) *</label><div class="mt-1 flex gap-2"><input id="edit-menu-id" type="text" value="' + esc(draft.id) + '" class="flex-1 rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs text-black focus:border-[#742B90] focus:outline-none" /><button type="button" id="edit-gen-id-btn" class="rounded-lg border border-[#742B90] bg-[#F7F1FA] px-3 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#efe3f5] whitespace-nowrap">สร้าง ID จากชื่อเมนู</button></div>' + (errors.id ? '<p class="mt-1 text-xs text-red-600">' + esc(errors.id) + '</p>' : '') + '</div>' +
              '<div class="sm:col-span-2"><label for="edit-category-id" class="block text-xs font-semibold text-black">หมวดหมู่เมนู</label><select id="edit-category-id" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black">' + categories.map(function (cat) { return '<option value="' + esc(cat.id) + '" ' + (draft.domainId === cat.id ? 'selected' : '') + '>' + esc(cat.title) + ' (' + esc(formatCategoryIndicatorsLabel(cat.id, cat.indicatorsLabel)) + ')</option>'; }).join('') + '</select></div>' +
              '<div><label for="edit-academic-year" class="block text-xs font-semibold text-black">ปีการศึกษา *</label><input id="edit-academic-year" type="text" value="' + esc(draft.academicYear) + '" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black tabular-nums" /></div>' +
              '<div><label for="edit-fiscal-year" class="block text-xs font-semibold text-black">ปีงบประมาณ *</label><input id="edit-fiscal-year" type="text" value="' + esc(draft.fiscalYear) + '" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black tabular-nums" /></div>' +
              '<div class="sm:col-span-2"><label for="edit-indicator-code" class="block text-xs font-semibold text-black">รหัสตัวชี้วัด</label><input id="edit-indicator-code" type="text" value="' + esc(draft.indicatorCode) + '" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black" /></div>' +
              '<div class="sm:col-span-2"><label for="edit-status" class="block text-xs font-semibold text-black">สถานะความสมบูรณ์</label><select id="edit-status" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black"><option value="ครบถ้วน" ' + (draft.status === 'ครบถ้วน' ? 'selected' : '') + '>ครบถ้วน</option><option value="กำลังดำเนินการ" ' + (draft.status === 'กำลังดำเนินการ' ? 'selected' : '') + '>กำลังดำเนินการ</option><option value="รอตรวจสอบ" ' + (draft.status === 'รอตรวจสอบ' ? 'selected' : '') + '>รอตรวจสอบ</option></select></div>' +
            '</div>' +
          '</section>' +

          '<section class="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">' +
            '<h3 class="text-base font-bold text-[#742B90]">2. คำอธิบายและวัตถุประสงค์</h3>' +
            '<div><label for="edit-description" class="block text-xs font-semibold text-black">คำอธิบายหัวข้อ *</label><textarea id="edit-description" rows="3" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black focus:border-[#742B90] focus:outline-none">' + esc(draft.description) + '</textarea>' + (errors.description ? '<p class="mt-1 text-xs text-red-600">' + esc(errors.description) + '</p>' : '') + '</div>' +
            '<div class="space-y-2"><div class="flex items-center justify-between"><label class="text-xs font-semibold text-black">รายการวัตถุประสงค์ *</label><button type="button" id="edit-add-obj" class="inline-flex items-center gap-1 text-xs font-semibold text-[#742B90] hover:underline">' + svgIcon('plus', 'h-3.5 w-3.5') + '<span>เพิ่มวัตถุประสงค์</span></button></div>' + objRowsHtml + (errors.objectives ? '<p class="text-xs text-red-600">' + esc(errors.objectives) + '</p>' : '') + '</div>' +
          '</section>' +

          '<section class="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">' +
            '<div class="flex items-center justify-between"><h3 class="text-base font-bold text-[#742B90]">3. ตารางสรุปรายการหลักฐาน</h3><button type="button" id="edit-add-ev" class="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#581E6E]">' + svgIcon('file-plus', 'h-3.5 w-3.5') + '<span>เพิ่มรายการหลักฐาน</span></button></div>' +
            '<div class="space-y-3">' + evidenceRowsHtml + '</div>' +
          '</section>' +

          '<section class="rounded-xl border border-zinc-200 bg-white p-6 space-y-5">' +
            '<div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">' +
              '<h3 class="text-base font-bold text-[#742B90]">4. ภาพหลักฐาน / PDF และลิงก์ Google Workspace &amp; Canva</h3>' +
              '<label class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#F7F1FA]">' + svgIcon('image', 'h-4 w-4') + '<span>อัปโหลดรูปภาพ / PDF (ในเครื่อง)</span><input id="edit-local-upload" type="file" accept="image/*,.pdf" class="sr-only" /></label>' +
            '</div>' +
            '<div class="rounded-lg border border-zinc-200 bg-zinc-50/80 p-4 space-y-2.5">' +
              '<div class="flex items-center gap-2 text-xs font-bold text-black">' + svgIcon('palette', 'h-4 w-4 text-[#00C4CC]') + '<span>เชื่อมต่องานออกแบบและภาพหลักฐานจาก Canva</span></div>' +
              '<div class="grid gap-2.5 sm:grid-cols-12">' +
                '<input id="canva-link-input" type="url" placeholder="วางลิงก์ Canva (เช่น https://www.canva.com/design/.../view)" value="' + esc(canvaLinkInput) + '" class="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black sm:col-span-6 focus:border-[#742B90] focus:outline-none" />' +
                '<input id="canva-title-input" type="text" placeholder="ชื่อภาพหลักฐาน / สื่อ Canva (ไม่บังคับ)" value="' + esc(canvaTitleInput) + '" class="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black sm:col-span-4 focus:border-[#742B90] focus:outline-none" />' +
                '<button type="button" id="edit-add-canva" class="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#742B90] px-3 py-2 text-xs font-semibold text-white hover:bg-[#581E6E] sm:col-span-2">' + svgIcon('plus', 'h-3.5 w-3.5') + '<span>เพิ่มจาก Canva</span></button>' +
              '</div>' +
              (canvaError ? '<p class="text-xs text-red-600">' + esc(canvaError) + '</p>' : '') +
            '</div>' +
            attGridHtml +
            '<div class="grid gap-3 border-t border-zinc-100 pt-4 sm:grid-cols-2">' +
              '<div><label class="block text-xs font-semibold text-black">ลิงก์โฟลเดอร์ Google Drive</label><input id="edit-drive-url" type="url" value="' + esc(draft.workspaceLinks.driveFolderUrl) + '" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black" /></div>' +
              '<div><label class="block text-xs font-semibold text-black">ลิงก์ Google Docs</label><input id="edit-docs-url" type="url" value="' + esc(draft.workspaceLinks.docsUrl) + '" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black" /></div>' +
              '<div><label class="block text-xs font-semibold text-black">ลิงก์ Google Slides</label><input id="edit-slides-url" type="url" value="' + esc(draft.workspaceLinks.slidesUrl) + '" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black" /></div>' +
              '<div><label class="block text-xs font-semibold text-black">ลิงก์ Canva</label><input id="edit-canva-url" type="url" placeholder="https://www.canva.com/design/..." value="' + esc(draft.workspaceLinks.canvaUrl || '') + '" class="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-black" /></div>' +
            '</div>' +
          '</section>' +

          '<section class="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">' +
            '<div class="flex items-center justify-between"><h3 class="text-base font-bold text-[#742B90]">5. ผลลัพธ์ที่เกิดกับนักเรียน</h3><button type="button" id="edit-add-metric" class="text-xs font-semibold text-[#742B90] hover:underline">+ เพิ่มตัวเลขสถิติ</button></div>' +
            '<div class="grid gap-3 sm:grid-cols-3">' + metricsHtml + '</div>' +
            '<textarea id="edit-outcomes" rows="3" placeholder="สรุปผลลัพธ์เชิงคุณภาพและเชิงปริมาณที่เกิดกับผู้เรียน..." class="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-black">' + esc(draft.studentOutcomes) + '</textarea>' +
          '</section>' +

          '<section class="rounded-xl border border-slate-200 bg-white p-6 text-slate-900">' +
            '<div class="border-b border-slate-200 pb-4"><span class="block text-xs font-medium text-slate-500">06. บทเรียนและการพัฒนาต่อเนื่อง</span><h2 class="mt-1 text-lg font-semibold text-slate-900">การสะท้อนผลและแนวทางพัฒนาต่อยอด</h2></div>' +
            '<div class="mt-4 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">' +
              '<div class="rounded-lg border border-slate-200 bg-slate-50/70 p-4"><h3 class="m-0 text-xs font-semibold text-[#065f46]">จุดเด่นและความสำเร็จ</h3><textarea id="edit-reflection" rows="4" class="mt-2 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-sm leading-relaxed text-slate-700 focus:border-[#742B90] focus:outline-none">' + esc(draft.reflection) + '</textarea></div>' +
              '<div class="rounded-lg border border-slate-200 bg-slate-50/70 p-4"><h3 class="m-0 text-xs font-semibold text-[#92400e]">สิ่งที่ควรปรับปรุงพัฒนา</h3><textarea id="edit-improvement" rows="4" class="mt-2 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-sm leading-relaxed text-slate-700 focus:border-[#742B90] focus:outline-none">' + esc(draft.improvementNotes || '') + '</textarea></div>' +
              '<div class="rounded-lg border border-slate-200 bg-slate-50/70 p-4"><h3 class="m-0 text-xs font-semibold text-[#1e3a8a]">แนวทางพัฒนาต่อยอด</h3><textarea id="edit-next-steps" rows="4" class="mt-2 w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-sm leading-relaxed text-slate-700 focus:border-[#742B90] focus:outline-none">' + esc(draft.nextSteps) + '</textarea></div>' +
            '</div>' +
          '</section>' +

          '<div class="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">' +
            '<button type="button" data-edit-cancel="true" class="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-zinc-50">ยกเลิก</button>' +
            '<button type="submit" class="inline-flex items-center gap-2 rounded-lg bg-[#742B90] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#581E6E]">' + svgIcon('save', 'h-4 w-4') + '<span>บันทึกการเปลี่ยนแปลง</span></button>' +
          '</div>' +
        '</form>';

        host.querySelectorAll('[data-obj-idx]').forEach(function (inp) {
          inp.oninput = function () { draft.objectives[Number(inp.getAttribute('data-obj-idx'))] = inp.value; };
        });
        host.querySelectorAll('[data-ev-id]').forEach(function (el) {
          var evId = el.getAttribute('data-ev-id');
          var field = el.getAttribute('data-ev-field');
          el.oninput = function () {
            var row = draft.evidenceRows.find(function (r) { return r.id === evId; });
            if (row && field) row[field] = el.value;
          };
        });
        host.querySelectorAll('[data-att-caption-idx]').forEach(function (inp) {
          inp.oninput = function () {
            var idx = Number(inp.getAttribute('data-att-caption-idx'));
            if (draft.attachments[idx]) draft.attachments[idx].caption = inp.value;
          };
        });
        host.querySelectorAll('[data-metric-idx]').forEach(function (inp) {
          inp.oninput = function () {
            var idx = Number(inp.getAttribute('data-metric-idx'));
            var field = inp.getAttribute('data-metric-field');
            if (draft.studentMetrics[idx] && field) draft.studentMetrics[idx][field] = inp.value;
          };
        });

        host.querySelectorAll('[data-edit-cancel]').forEach(function (btn) {
          btn.onclick = function () {
            editingTopic = false;
            renderTopicDetailView(host, topic);
            window.scrollTo({ top: 0, behavior: 'auto' });
          };
        });

        var genBtn = host.querySelector('#edit-gen-id-btn');
        if (genBtn) {
          genBtn.onclick = function () {
            syncDomToDraft();
            var otherIds = existingTopicIds.filter(function (id) { return id !== topic.id; });
            draft.id = generateMenuIdFromTitle(draft.menuTitle, otherIds);
            paintEditForm();
          };
        }

        var addObjBtn = host.querySelector('#edit-add-obj');
        if (addObjBtn) {
          addObjBtn.onclick = function () {
            syncDomToDraft();
            draft.objectives.push('');
            paintEditForm();
          };
        }
        host.querySelectorAll('[data-del-obj]').forEach(function (btn) {
          btn.onclick = function () {
            syncDomToDraft();
            var idx = Number(btn.getAttribute('data-del-obj'));
            draft.objectives = draft.objectives.filter(function (_, i) { return i !== idx; });
            paintEditForm();
          };
        });

        var addEvBtn = host.querySelector('#edit-add-ev');
        if (addEvBtn) {
          addEvBtn.onclick = function () {
            syncDomToDraft();
            draft.evidenceRows.push({
              id: 'ev-' + Date.now(),
              title: '',
              fileType: 'PDF',
              recordedDate: new Date().toISOString().slice(0, 10),
              linkUrl: '',
              status: 'ครบถ้วน',
              note: ''
            });
            paintEditForm();
          };
        }
        host.querySelectorAll('[data-del-ev]').forEach(function (btn) {
          btn.onclick = function () {
            syncDomToDraft();
            var evId = btn.getAttribute('data-del-ev');
            draft.evidenceRows = draft.evidenceRows.filter(function (r) { return r.id !== evId; });
            paintEditForm();
          };
        });

        var localUpload = host.querySelector('#edit-local-upload');
        if (localUpload) {
          localUpload.onchange = function () {
            var file = localUpload.files && localUpload.files[0];
            if (!file) return;
            syncDomToDraft();
            var isPdf = file.type === 'application/pdf' || file.name.toLowerCase().slice(-4) === '.pdf';
            var reader = new FileReader();
            reader.onload = function () {
              draft.attachments.push({
                id: 'att-' + Date.now(),
                name: file.name,
                kind: isPdf ? 'pdf' : 'image',
                url: String(reader.result || ''),
                uploadedAt: new Date().toISOString().slice(0, 10),
                caption: isPdf ? 'เอกสาร PDF หลักฐาน' : 'ภาพถ่ายหลักฐานประกอบการประเมิน'
              });
              paintEditForm();
            };
            reader.readAsDataURL(file);
          };
        }

        var addCanvaBtn = host.querySelector('#edit-add-canva');
        if (addCanvaBtn) {
          addCanvaBtn.onclick = function () {
            syncDomToDraft();
            var norm = normalizeCanvaUrls(canvaLinkInput);
            if (!norm.valid) {
              canvaError = norm.error || 'ลิงก์ Canva ไม่ถูกต้อง';
              paintEditForm();
              return;
            }
            canvaError = '';
            draft.attachments.push({
              id: 'att-canva-' + Date.now(),
              name: canvaTitleInput.trim() || 'งานออกแบบหลักฐานจาก Canva',
              kind: 'canva',
              url: norm.viewUrl,
              embedUrl: norm.embedUrl,
              uploadedAt: new Date().toISOString().slice(0, 10),
              caption: 'เชื่อมต่องานออกแบบและภาพหลักฐานจาก Canva'
            });
            if (!String(draft.workspaceLinks.canvaUrl || '').trim()) {
              draft.workspaceLinks.canvaUrl = norm.viewUrl;
            }
            canvaLinkInput = '';
            canvaTitleInput = '';
            paintEditForm();
          };
        }

        host.querySelectorAll('[data-del-att-edit]').forEach(function (btn) {
          btn.onclick = function () {
            syncDomToDraft();
            var aid = btn.getAttribute('data-del-att-edit');
            draft.attachments = draft.attachments.filter(function (a) { return a.id !== aid; });
            paintEditForm();
          };
        });

        var addMetricBtn = host.querySelector('#edit-add-metric');
        if (addMetricBtn) {
          addMetricBtn.onclick = function () {
            syncDomToDraft();
            draft.studentMetrics.push({ label: '', value: '' });
            paintEditForm();
          };
        }
        host.querySelectorAll('[data-del-metric]').forEach(function (btn) {
          btn.onclick = function () {
            syncDomToDraft();
            var idx = Number(btn.getAttribute('data-del-metric'));
            draft.studentMetrics = draft.studentMetrics.filter(function (_, i) { return i !== idx; });
            paintEditForm();
          };
        });

        var form = host.querySelector('#topic-edit-form');
        if (form) {
          form.onsubmit = function (e) {
            e.preventDefault();
            syncDomToDraft();
            var nextErrors = {};
            var trimmedId = String(draft.id || '').trim();
            if (!trimmedId) nextErrors.id = 'กรุณาระบุรหัสเมนู (menu_id)';
            if (!String(draft.menuTitle || '').trim()) nextErrors.menuTitle = 'กรุณาระบุชื่อหัวข้อ / เมนู';
            if (!String(draft.description || '').trim()) nextErrors.description = 'กรุณากรอกคำอธิบายหัวข้อ';
            var cleanObj = draft.objectives.map(function (o) { return String(o || '').trim(); }).filter(Boolean);
            if (cleanObj.length === 0) nextErrors.objectives = 'กรุณาระบุวัตถุประสงค์อย่างน้อย 1 ข้อ';
            var otherIds = existingTopicIds.filter(function (id) { return id !== topic.id; });
            if (trimmedId && otherIds.indexOf(trimmedId) >= 0) nextErrors.id = 'รหัสเมนู (menu_id) นี้ถูกใช้งานในเมนูอื่นแล้ว';
            if (Object.keys(nextErrors).length > 0) {
              errors = nextErrors;
              paintEditForm();
              return;
            }
            errors = {};
            var selectedCat = categories.find(function (c) { return c.id === draft.domainId; });
            draft.id = trimmedId;
            draft.objectives = cleanObj;
            draft.domainTitle = selectedCat ? selectedCat.title : draft.domainTitle;
            draft.indicatorCountLabel = selectedCat ? selectedCat.indicatorsLabel : draft.indicatorCountLabel;
            draft.updatedAt = new Date().toISOString().slice(0, 10);
            state.topics = (state.topics || []).map(function (t) { return t.id === topic.id ? draft : t; });
            if (activeTopicId === topic.id) activeTopicId = draft.id;
            editingTopic = false;
            persistLocal();
            renderAll();
            showToast('บันทึกข้อมูล "' + draft.menuTitle + '" เรียบร้อยแล้ว');
          };
        }
      }

      paintEditForm();
    }
`;
}
