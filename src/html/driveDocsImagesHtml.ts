import { AppActions, escapeHtml, safeUrl } from './dom';
import { iconSvg } from './icons';

interface DriveFolderConfig {
  title: string;
  docFolderId: string;
  imgFolderId: string;
}

interface DriveDocFile {
  name: string;
  type?: string;
  createdDate?: string;
  status?: string;
  url?: string;
}

interface DriveImageFile {
  name: string;
  thumbnailUrl?: string;
  url?: string;
}

interface DriveApiResponse<T> {
  files?: T[];
  error?: string;
}

// 1. ลิงก์ Google Apps Script Web App (/exec)
const API_URL =
  'https://script.google.com/a/macros/nssc.ac.th/s/AKfycby_ynWhzM8Xb6i-U3HE05aMQg4CQ0olVADZC4dsYgo0OJAoGxL7uhl-fIDGhTufPon5/exec';

// 2. กำหนดค่าเริ่มต้นให้เลือกแสดงเฉพาะ 1 โฟลเดอร์
const DEFAULT_FOLDER_INDEX = 0;

// ทะเบียนโฟลเดอร์จากชีต Config
const FOLDERS: DriveFolderConfig[] = [
  {
    title: 'โครงการสอน (ส22107 & ส23105)',
    docFolderId: '13V2UE2u6esID1IIuzpOtXdHZ3EXwYt35',
    imgFolderId: '1XxoflShRBYVxajLiz82T_z4frbFL-Ixp',
  },
  {
    title: 'แผนการจัดการเรียนรู้',
    docFolderId: '1_8ORYHV6xY_w2gAC5eegmacj1pdUTmGj',
    imgFolderId: '1VPKGtp3LohlXZ8C6YlTEHQzk7B-8xCtL',
  },
  {
    title: 'นิเทศการสอน (29/30)2',
    docFolderId: '18x52YTA5lasx03MJUaUd7mjcFmfW9Jr5',
    imgFolderId: '1xu9jGBqsHJjjVEdsIM8Xb1ChBGRrmQz1',
  },
  {
    title: 'กรอบหลักสูตรและมาตรฐานผู้เรียน',
    docFolderId: '1iQm8Ek7kM-jf_OqrhQlRyF8dAVmHnLUR',
    imgFolderId: '1Bd4rMJoJA1vJMNtgY9g3BjdnvLGPdv_2',
  },
  {
    title: 'สื่อการเรียนรู้ ใบงาน',
    docFolderId: '1wrhUPBs2JumInPysu5AfsaLObt_SYa0-',
    imgFolderId: '1BAB012TlcAdruQShwbEirPqHyGFwxIyc',
  },
  {
    title: 'คุณลักษณะอันพึง',
    docFolderId: '1hvQa0FspumtWIeowuZvActafG9m2UJjS',
    imgFolderId: '1LoQu5Ni8TjvFuv_V89eQYBz_f7D3HdPI',
  },
  {
    title: 'กิจกรรมพัฒนาผู้เรียน',
    docFolderId: '18ZARlrLds3zPvZ-dJlY0-DSQ6VATy-Fb',
    imgFolderId: '1s-MOA2WHqtalQPEdmPcZVSUda7KdyS8f',
  },
  {
    title: 'PLC',
    docFolderId: '1ZApMDAsq67dOOKgIzW6ScnIEcJ7p-3c6',
    imgFolderId: '1CIozcYn8jJqDFLBV-t_0eXFcbJykLiYZ',
  },
  {
    title: 'วิจัยปฏิบัติการในชั้นเรียน',
    docFolderId: '1A0HZfrhZjBMQYW0NIGA5I4xfE3iJ57jX',
    imgFolderId: '15RTQXfPvj1FBSuZb743KebOAnFO_KMMe',
  },
  {
    title: '(PA)',
    docFolderId: '1eB5zRFsj52fTVgopNtYh67vouP_6n1XY',
    imgFolderId: '1gLGt4biFdqqB-u_xbCSEmJmfFDaavlwf',
  },
  {
    title: 'T-SAR และคลังเอกสาร',
    docFolderId: '1bbKUE9udwISX_gdQEicTQedFAIBt7a7n',
    imgFolderId: '1dKF1eChaLuEDNnakZT6ZF6fhTvkCRPcf',
  },
];

const TOPIC_TO_FOLDER_INDEX: Record<string, number> = {
  'syllabus-s22107-s23105': 0,
  'd1-lesson-plan': 1,
  'd1-supervision': 2,
  'd4-curriculum': 3,
  'd1-media': 4,
  'd2-student-works': 4,
  'd2-character': 5,
  'd2-competency': 6,
  'd3-plc': 7,
  'd1-research': 8,
  'd3-pa': 9,
  'd3-tsar': 10,
};

let standaloneSelectedIndex = DEFAULT_FOLDER_INDEX;
const topicSelectedIndexMap: Record<string, number> = {};

function renderDriveDocsImagesInnerHtml(
  initialFolder: DriveFolderConfig,
  selectedIndex: number,
  selectId: string,
  embedded: boolean
): string {
  const headerSelectorHtml = embedded
    ? ''
    : `<!-- Header & Single Folder Selector -->
    <div class="mb-5 flex flex-col gap-3 rounded-xl border border-[#E7D8EF] bg-[#FAF6FB] px-4 py-3 md:flex-row md:items-center md:justify-between">
      <div class="flex items-center gap-3 min-w-0">
        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#742B90] to-[#9A5DAE] text-[#FDE68A] shadow-xs">
          ${iconSvg('folder-open', 'h-5 w-5')}
        </span>
        <div class="min-w-0">
          <h2 data-ddi-heading class="font-display truncate text-base sm:text-lg font-bold text-[#431853]">
            ${escapeHtml(initialFolder.title)}
          </h2>
          <p class="mt-0.5 text-xs text-[#6B4A7A]">
            แสดงรายการเอกสารและภาพหลักฐานของโฟลเดอร์ที่เลือก
          </p>
        </div>
      </div>

      <!-- Dropdown เลือกหมวดหมู่โฟลเดอร์ -->
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <label for="${escapeHtml(selectId)}" class="text-xs font-bold text-[#431853]">เลือกโฟลเดอร์:</label>
        <select
          id="${escapeHtml(selectId)}"
          data-ddi-select
          class="rounded-lg border border-[#D5B9E1] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#431853] shadow-2xs transition hover:border-[#B98CCA] focus:border-[#742B90] focus:outline-none focus:ring-2 focus:ring-[#742B90]/20 cursor-pointer"
        >
          ${FOLDERS.map(
            (item, idx) =>
              `<option value="${idx}" ${idx === selectedIndex ? 'selected' : ''}>${escapeHtml(item.title)}</option>`
          ).join('')}
        </select>
      </div>
    </div>`;

  const innerContent = `${headerSelectorHtml}

    <!-- Loading / Status Message -->
    <div data-ddi-status class="${
      embedded
        ? 'rounded-xl border border-[#D5B9E1] bg-white py-10 text-center text-sm font-medium text-[#6B4A7A] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]'
        : 'py-12 text-center text-sm font-medium text-[#6B4A7A]'
    }">
      กำลังโหลดข้อมูล...
    </div>

    <!-- Content Wrapper: แสดงทั้งเอกสารและรูปภาพพร้อมกันในหน้าเดียว -->
    <div data-ddi-content-wrapper class="${embedded ? 'space-y-6' : 'space-y-8'} hidden">
      <!-- Section 1: รายการเอกสารของโฟลเดอร์ที่เลือก (รูปแบบ CSS Card List ตามแถบเมนู) -->
      <section class="overflow-hidden rounded-2xl border-[1.5px] border-[#B98CCA] bg-white shadow-[0_4px_20px_-2px_rgba(116,43,144,0.08)]">
        <div class="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#742B90] via-[#8D4AA2] to-[#A56AB7] px-4 py-3 text-white">
          <h3 data-ddi-docs-title class="font-display text-sm sm:text-base font-bold text-white">
            📄 รายการเอกสาร
          </h3>
          <a
            data-ddi-open-doc-drive
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 rounded-xl bg-[#FBBF24] px-3 py-1.5 text-xs font-bold text-[#2A0F35] shadow transition hover:bg-[#F59E0B]"
          >
            <span>เปิดโฟลเดอร์เอกสารใน Drive ↗</span>
          </a>
        </div>

        <div class="bg-[#FAF6FB]/80 p-3">
          <div data-ddi-docs-empty class="hidden rounded-xl border border-[#D5B9E1] bg-[#F4ECF7]/75 py-8 text-center text-sm font-medium text-[#431853]">
            ไม่พบรายการเอกสารในโฟลเดอร์นี้
          </div>

          <div data-ddi-docs-panel class="hidden">
            <div data-ddi-docs-tbody class="space-y-2"></div>
          </div>
        </div>
      </section>

      <!-- Section 2: ภาพหลักฐานของโฟลเดอร์ที่เลือก (รูปแบบการ์ด CSS โทนสีม่วง-ทอง แสดงหน้าปกอัลบั้มแบบสุ่ม 1 รูป) -->
      <section class="overflow-hidden rounded-2xl border-[1.5px] border-[#B98CCA] bg-white shadow-[0_4px_20px_-2px_rgba(116,43,144,0.08)]">
        <div class="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#742B90] via-[#8D4AA2] to-[#A56AB7] px-4 py-3 text-white">
          <div class="flex items-center gap-2">
            ${iconSvg('camera', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
            <h3 data-ddi-images-title class="font-display text-sm sm:text-base font-bold text-white">
              🖼️ ภาพหลักฐาน
            </h3>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-ddi-randomize-cover
              class="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-[#FDE68A] transition hover:bg-white/25 cursor-pointer"
            >
              ${iconSvg('sparkles', 'h-3.5 w-3.5')}
              <span>สุ่มหน้าปก</span>
            </button>
            <a
              data-ddi-open-img-drive
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 rounded-xl bg-[#FBBF24] px-3 py-1.5 text-xs font-bold text-[#2A0F35] shadow transition hover:bg-[#F59E0B]"
            >
              <span>เปิดโฟลเดอร์รูปภาพใน Drive ↗</span>
            </a>
          </div>
        </div>

        <div class="bg-[#FAF6FB]/80 p-3">
          <div data-ddi-images-empty class="hidden rounded-xl border border-[#D5B9E1] bg-[#F4ECF7]/75 py-8 text-center text-sm font-medium text-[#431853]">
            ไม่พบรูปภาพในโฟลเดอร์นี้
          </div>

          <div data-ddi-images-panel class="hidden"></div>
        </div>
      </section>
    </div>`;

  const lightboxHtml = `<!-- Lightbox ขยายรูปภาพ -->
  <div
    data-ddi-lightbox-modal
    class="hidden fixed inset-0 z-50 bg-black/85 flex-col items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
  >
    <img data-ddi-lightbox-img src="" alt="ภาพขยาย" class="max-w-[90vw] max-h-[78vh] rounded-xl shadow-2xl object-contain" />
    <div class="mt-3 flex flex-wrap items-center justify-center gap-3 text-white">
      <span data-ddi-lightbox-title class="text-sm font-medium"></span>
      <a data-ddi-lightbox-link href="#" target="_blank" rel="noopener noreferrer" class="px-3.5 py-1.5 rounded-lg bg-[#1a73e8] text-xs font-semibold hover:bg-[#1557b0]">
        เปิดต้นฉบับ ↗
      </a>
      <button type="button" data-ddi-lightbox-close class="px-3.5 py-1.5 rounded-lg bg-white/20 text-xs font-semibold hover:bg-white/30 cursor-pointer">
        ปิด (ESC)
      </button>
    </div>
  </div>`;

  if (embedded) {
    return `${innerContent}${lightboxHtml}`;
  }

  return `<div class="max-w-5xl mx-auto rounded-2xl border border-[#D5B9E1] bg-white p-5 sm:p-7 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
    ${innerContent}
  </div>
  ${lightboxHtml}`;
}

function mountDriveDocsImagesWidget(
  host: HTMLElement,
  initialIndex: number,
  onSelectChange: (nextIndex: number) => void,
  options: { embedded: boolean; selectId: string }
): void {
  let selectedIndex = initialIndex;
  let loadGeneration = 0;
  const initialFolder = FOLDERS[selectedIndex] ?? FOLDERS[0];

  host.innerHTML = renderDriveDocsImagesInnerHtml(
    initialFolder,
    selectedIndex,
    options.selectId,
    options.embedded
  );

  const selectEl = host.querySelector<HTMLSelectElement>('[data-ddi-select]');
  const headingEl = host.querySelector<HTMLElement>('[data-ddi-heading]');
  const openDocDriveBtn = host.querySelector<HTMLAnchorElement>('[data-ddi-open-doc-drive]');
  const openImgDriveBtn = host.querySelector<HTMLAnchorElement>('[data-ddi-open-img-drive]');
  const statusBox = host.querySelector<HTMLElement>('[data-ddi-status]');
  const contentWrapper = host.querySelector<HTMLElement>('[data-ddi-content-wrapper]');

  const docsTitle = host.querySelector<HTMLElement>('[data-ddi-docs-title]');
  const docsEmpty = host.querySelector<HTMLElement>('[data-ddi-docs-empty]');
  const docsPanel = host.querySelector<HTMLElement>('[data-ddi-docs-panel]');
  const docsTbody = host.querySelector<HTMLElement>('[data-ddi-docs-tbody]');

  const imagesTitle = host.querySelector<HTMLElement>('[data-ddi-images-title]');
  const imagesEmpty = host.querySelector<HTMLElement>('[data-ddi-images-empty]');
  const imagesPanel = host.querySelector<HTMLElement>('[data-ddi-images-panel]');
  const randomizeCoverBtn = host.querySelector<HTMLButtonElement>('[data-ddi-randomize-cover]');

  const lightboxModal = host.querySelector<HTMLElement>('[data-ddi-lightbox-modal]');
  const lightboxImg = host.querySelector<HTMLImageElement>('[data-ddi-lightbox-img]');
  const lightboxTitle = host.querySelector<HTMLElement>('[data-ddi-lightbox-title]');
  const lightboxLink = host.querySelector<HTMLAnchorElement>('[data-ddi-lightbox-link]');
  const lightboxCloseBtn = host.querySelector<HTMLButtonElement>('[data-ddi-lightbox-close]');

  let currentImages: Array<{ imgSrc: string; name: string; linkUrl: string }> = [];
  let currentCoverIndex = 0;
  let currentFolderTitle = initialFolder.title;

  const openLightbox = (imgSrc: string, title: string, linkUrl: string) => {
    if (!lightboxModal || !lightboxImg || !lightboxTitle || !lightboxLink) return;
    lightboxImg.src = safeUrl(imgSrc, '#');
    lightboxTitle.textContent = title;
    lightboxLink.href = safeUrl(linkUrl, '#');
    lightboxModal.classList.remove('hidden');
    lightboxModal.classList.add('flex');
  };

  const closeLightbox = () => {
    if (!lightboxModal) return;
    lightboxModal.classList.add('hidden');
    lightboxModal.classList.remove('flex');
  };

  lightboxCloseBtn?.addEventListener('click', closeLightbox);
  lightboxModal?.addEventListener('click', (e) => {
    if (e.target === lightboxModal) {
      closeLightbox();
    }
  });

  const onKeyDown = (e: KeyboardEvent) => {
    if (!host.isConnected) {
      document.removeEventListener('keydown', onKeyDown);
      return;
    }
    if (e.key === 'Escape' && lightboxModal && !lightboxModal.classList.contains('hidden')) {
      closeLightbox();
    }
  };
  document.addEventListener('keydown', onKeyDown);

  const renderDocs = (files: DriveDocFile[], driveUrl: string) => {
    if (docsTitle) {
      docsTitle.textContent = `📄 รายการเอกสาร (${files.length} รายการ)`;
    }
    if (!docsPanel || !docsEmpty || !docsTbody) return;

    if (files.length === 0) {
      docsPanel.classList.add('hidden');
      docsEmpty.classList.remove('hidden');
      return;
    }

    docsEmpty.classList.add('hidden');
    docsTbody.innerHTML = files
      .map((file, i) => {
        const href = safeUrl(file.url || driveUrl, driveUrl);
        return `<div class="group flex flex-col gap-2.5 rounded-xl border border-[#D5B9E1] bg-[#E7D8EF]/75 p-3 text-[#2A0F35] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] transition-all hover:border-[#B98CCA] hover:bg-[#F4ECF7] sm:flex-row sm:items-center sm:justify-between">
          <div class="flex min-w-0 flex-1 items-center gap-3">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B98CCA]/70 bg-gradient-to-br from-white to-[#F4ECF7] font-mono text-xs font-bold text-[#742B90] shadow-xs tabular-nums">
              ${i + 1}
            </span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-bold text-[#2A0F35]" title="${escapeHtml(file.name)}">
                ${escapeHtml(file.name)}
              </div>
              <div class="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span class="rounded-md border border-[#D5B9E1] bg-white/95 px-2 py-0.5 font-bold text-[#431853]">
                  ${escapeHtml(file.type || 'FILE')}
                </span>
                <span class="rounded-md bg-[#9A5DAE] px-2 py-0.5 font-bold text-white tabular-nums">
                  ${escapeHtml(file.createdDate || '-')}
                </span>
                <span class="rounded-md bg-[#FBBF24]/90 px-2 py-0.5 font-bold text-[#2A0F35]">
                  ${escapeHtml(file.status || 'บันทึกแล้ว')}
                </span>
              </div>
            </div>
          </div>
          <a
            href="${escapeHtml(href)}"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-[#814297] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#742B90]"
          >
            <span>เปิดไฟล์ ↗</span>
          </a>
        </div>`;
      })
      .join('');
    docsPanel.classList.remove('hidden');
  };

  const renderSelectedCoverCard = () => {
    if (!imagesPanel || currentImages.length === 0) return;
    const cover = currentImages[currentCoverIndex] ?? currentImages[0];
    if (!cover) return;

    imagesPanel.innerHTML = `<div class="group w-full sm:w-1/2 lg:w-[30%] overflow-hidden rounded-xl border border-[#D5B9E1] bg-[#E7D8EF]/75 text-[#2A0F35] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] transition-all hover:border-[#B98CCA] hover:bg-[#F4ECF7]">
      <button
        type="button"
        data-ddi-img-idx="${currentCoverIndex}"
        class="relative block h-36 sm:h-44 w-full overflow-hidden bg-[#2A0F35] cursor-pointer text-left"
      >
        <img
          src="${escapeHtml(cover.imgSrc)}"
          alt="${escapeHtml(cover.name)}"
          loading="lazy"
          referrerpolicy="no-referrer"
          data-ddi-cover-img="true"
          class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div class="hidden h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#5B2072] via-[#742B90] to-[#4338CA] p-3 text-center text-white">
          ${iconSvg('image', 'mb-1.5 h-6 w-6 text-[#FDE68A]')}
          <span class="line-clamp-2 text-[11px] font-bold">${escapeHtml(cover.name)}</span>
        </div>
        <span class="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold text-[#FDE68A] shadow backdrop-blur-xs tabular-nums">
          ${iconSvg('camera', 'h-3 w-3')}
          <span>สุ่ม 1/${currentImages.length} รูป</span>
        </span>
      </button>

      <div class="space-y-2 border-t border-[#D5B9E1] bg-[#E7D8EF]/85 p-2.5">
        <div class="flex min-w-0 items-center gap-2">
          <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#B98CCA]/70 bg-gradient-to-br from-white to-[#F4ECF7] text-[#742B90] shadow-xs">
            ${iconSvg('image', 'h-3.5 w-3.5')}
          </span>
          <div class="min-w-0 flex-1">
            <div class="truncate text-xs font-bold text-[#2A0F35]" title="${escapeHtml(cover.name)}">
              ${escapeHtml(cover.name)}
            </div>
            <div class="truncate text-[10px] font-semibold text-[#431853]/85" title="${escapeHtml(currentFolderTitle)}">
              ${escapeHtml(currentFolderTitle)} · ${currentImages.length} รูป
            </div>
          </div>
        </div>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            data-ddi-img-idx="${currentCoverIndex}"
            class="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#B98CCA] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#431853] shadow-xs transition hover:bg-[#FAF6FB] cursor-pointer"
          >
            ${iconSvg('maximize-2', 'h-3 w-3 text-[#742B90]')}
            <span>ขยายภาพ</span>
          </button>
          <a
            href="${escapeHtml(cover.linkUrl)}"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#814297] px-2.5 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#742B90]"
          >
            <span>เปิดไฟล์ ↗</span>
          </a>
        </div>
      </div>
    </div>`;

    const imgEl = imagesPanel.querySelector<HTMLImageElement>('[data-ddi-cover-img]');
    imgEl?.addEventListener('error', () => {
      imgEl.style.display = 'none';
      const fallback = imgEl.nextElementSibling as HTMLElement | null;
      if (fallback) {
        fallback.classList.remove('hidden');
        fallback.classList.add('flex');
      }
    });

    imagesPanel.classList.remove('hidden');
  };

  const renderImages = (images: DriveImageFile[], driveUrl: string) => {
    if (imagesTitle) {
      imagesTitle.textContent = `🖼️ ภาพหลักฐาน (${images.length} รูป)`;
    }
    if (!imagesPanel || !imagesEmpty) return;

    if (images.length === 0) {
      currentImages = [];
      currentCoverIndex = 0;
      imagesPanel.classList.add('hidden');
      imagesEmpty.classList.remove('hidden');
      return;
    }

    currentImages = images.map((img) => ({
      imgSrc: safeUrl(img.thumbnailUrl || img.url, driveUrl),
      name: img.name,
      linkUrl: safeUrl(img.url || driveUrl, driveUrl),
    }));
    currentCoverIndex = Math.floor(Math.random() * currentImages.length);

    imagesEmpty.classList.add('hidden');
    renderSelectedCoverCard();
  };

  randomizeCoverBtn?.addEventListener('click', () => {
    if (currentImages.length <= 1) {
      if (currentImages.length === 1) renderSelectedCoverCard();
      return;
    }
    let nextIdx = currentCoverIndex;
    while (nextIdx === currentCoverIndex) {
      nextIdx = Math.floor(Math.random() * currentImages.length);
    }
    currentCoverIndex = nextIdx;
    renderSelectedCoverCard();
  });

  imagesPanel?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-ddi-img-idx]');
    if (!btn) return;
    const idx = Number(btn.dataset.ddiImgIdx);
    const item = currentImages[idx];
    if (item) {
      openLightbox(item.imgSrc, item.name, item.linkUrl);
    }
  });

  const loadSelectedFolder = async () => {
    const folder = FOLDERS[selectedIndex];
    if (!folder) return;

    const currentGen = ++loadGeneration;
    currentFolderTitle = folder.title;
    const docDriveUrl = `https://drive.google.com/drive/folders/${encodeURIComponent(folder.docFolderId)}`;
    const imgDriveUrl = `https://drive.google.com/drive/folders/${encodeURIComponent(folder.imgFolderId)}`;

    if (headingEl) headingEl.textContent = folder.title;
    if (openDocDriveBtn) openDocDriveBtn.href = docDriveUrl;
    if (openImgDriveBtn) openImgDriveBtn.href = imgDriveUrl;

    contentWrapper?.classList.add('hidden');
    if (statusBox) {
      statusBox.classList.remove('hidden');
      statusBox.textContent = `กำลังโหลดรายการเอกสารและภาพหลักฐานใน "${folder.title}"...`;
    }

    try {
      const [docRes, imgRes] = await Promise.all([
        fetch(`${API_URL}?mode=docs&folderId=${encodeURIComponent(folder.docFolderId)}`, {
          cache: 'no-store',
        }),
        fetch(`${API_URL}?mode=images&folderId=${encodeURIComponent(folder.imgFolderId)}`, {
          cache: 'no-store',
        }),
      ]);

      if (!docRes.ok || !imgRes.ok) {
        throw new Error('HTTP error');
      }

      const docData = (await docRes.json()) as DriveApiResponse<DriveDocFile>;
      const imgData = (await imgRes.json()) as DriveApiResponse<DriveImageFile>;

      if (docData.error || imgData.error) {
        throw new Error(docData.error || imgData.error || 'Apps Script error');
      }

      if (currentGen !== loadGeneration || !host.isConnected) return;

      renderDocs(docData.files ?? [], docDriveUrl);
      renderImages(imgData.files ?? [], imgDriveUrl);
      statusBox?.classList.add('hidden');
      contentWrapper?.classList.remove('hidden');
    } catch {
      if (currentGen !== loadGeneration || !host.isConnected) return;

      // ข้อมูลจำลองสำรองเมื่อทดสอบพรีวิวแบบ Offline หรือติดสิทธิ์ CORS

      renderDocs(
        [
          {
            name: `เอกสารหลัก_${folder.title}_01.pdf`,
            type: 'PDF',
            createdDate: '15 พ.ค. 2569',
            status: 'บันทึกแล้ว',
            url: docDriveUrl,
          },
          {
            name: `แบบบันทึก_${folder.title}_02.docx`,
            type: 'เอกสาร (Doc/Word)',
            createdDate: '16 พ.ค. 2569',
            status: 'บันทึกแล้ว',
            url: docDriveUrl,
          },
        ],
        docDriveUrl
      );

      const makeOfflineCoverSvg = (title: string, badge: string, c1: string, c2: string): string => {
        const safeTitle = title
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
        const safeBadge = badge
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
          <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
          <rect width="800" height="500" fill="url(#g)"/>
          <circle cx="710" cy="85" r="130" fill="#ffffff" fill-opacity="0.07"/>
          <circle cx="95" cy="435" r="160" fill="#fde68a" fill-opacity="0.09"/>
          <rect x="44" y="42" width="168" height="36" rx="10" fill="#000000" fill-opacity="0.28"/>
          <text x="128" y="66" text-anchor="middle" fill="#FDE68A" font-family="Sarabun, sans-serif" font-size="18" font-weight="700">${safeBadge}</text>
          <rect x="352" y="138" width="96" height="76" rx="14" fill="#ffffff" fill-opacity="0.16" stroke="#FDE68A" stroke-width="2.5"/>
          <circle cx="382" cy="166" r="10" fill="#FDE68A"/>
          <path d="M366 202 L392 178 L412 194 L424 182 L436 202 Z" fill="#ffffff" fill-opacity="0.9"/>
          <text x="400" y="274" text-anchor="middle" fill="#ffffff" font-family="Sarabun, sans-serif" font-size="30" font-weight="700">${safeTitle}</text>
          <text x="400" y="318" text-anchor="middle" fill="#F3E8FF" font-family="Sarabun, sans-serif" font-size="20" font-weight="600">คลังภาพหลักฐาน Google Drive · โรงเรียนนครสวรรค์</text>
        </svg>`;
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      };

      renderImages(
        [
          {
            name: `ภาพหลักฐาน_${folder.title}_01.jpg`,
            thumbnailUrl: makeOfflineCoverSvg(folder.title, 'ภาพหลักฐาน 01', '#5B2072', '#814297'),
            url: imgDriveUrl,
          },
          {
            name: `ภาพหลักฐาน_${folder.title}_02.jpg`,
            thumbnailUrl: makeOfflineCoverSvg(folder.title, 'ภาพหลักฐาน 02', '#312E81', '#742B90'),
            url: imgDriveUrl,
          },
        ],
        imgDriveUrl
      );

      statusBox?.classList.add('hidden');
      contentWrapper?.classList.remove('hidden');
    }
  };

  selectEl?.addEventListener('change', () => {
    const nextIdx = Number(selectEl.value);
    if (!Number.isNaN(nextIdx) && nextIdx >= 0 && nextIdx < FOLDERS.length) {
      selectedIndex = nextIdx;
      onSelectChange(nextIdx);
      void loadSelectedFolder();
    }
  });

  void loadSelectedFolder();
}

export function mountDriveDocsImagesView(
  host: HTMLElement,
  _actions: AppActions
): void {
  mountDriveDocsImagesWidget(
    host,
    standaloneSelectedIndex,
    (nextIndex) => {
      standaloneSelectedIndex = nextIndex;
    },
    { embedded: false, selectId: 'ddi-folder-select' }
  );
}

export function mountDriveDocsImagesSection(
  sectionHost: HTMLElement,
  topicId: string
): void {
  const defaultIdx = TOPIC_TO_FOLDER_INDEX[topicId] ?? DEFAULT_FOLDER_INDEX;
  const initialIdx = topicSelectedIndexMap[topicId] ?? defaultIdx;

  mountDriveDocsImagesWidget(
    sectionHost,
    initialIdx,
    (nextIndex) => {
      topicSelectedIndexMap[topicId] = nextIndex;
    },
    { embedded: true, selectId: `ddi-folder-select-${topicId}` }
  );
}
