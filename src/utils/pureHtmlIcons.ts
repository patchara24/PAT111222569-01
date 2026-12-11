export function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function resolveAssetUrl(rawUrl: string | undefined, assetBaseUrl: string): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const cleanBase = assetBaseUrl.trim().replace(/\/+$/, '');
  if (cleanBase && trimmed.startsWith('/')) {
    return `${cleanBase}${trimmed}`;
  }
  return trimmed;
}

export function safeJsonForHtmlScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildPureHtmlShellDocument(
  pageTitle: string,
  pageDescription: string,
  seedJson: string,
  clientScript: string
): string {
  return `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtmlAttr(pageTitle)}</title>
  <meta name="description" content="${escapeHtmlAttr(pageDescription)}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Prompt:wght@500;600;700&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            display: ['Prompt', 'Sarabun', 'sans-serif'],
            sans: ['Sarabun', 'IBM Plex Sans Thai', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace']
          }
        }
      }
    };
  </script>
  <style>
    html {
      font-family: 'Sarabun', 'IBM Plex Sans Thai', -apple-system, BlinkMacSystemFont, sans-serif;
      color: #1F2937;
      background-color: #ffffff;
      scroll-behavior: smooth;
    }
    body {
      margin: 0;
      padding: 0;
      background-color: #ffffff;
    }
    h1, h2, h3, h4, .font-display, .font-heading {
      font-family: 'Prompt', 'Sarabun', sans-serif;
    }
    .tabular-nums {
      font-variant-numeric: tabular-nums;
    }
    @media print {
      .no-print { display: none !important; }
    }
  </style>
  <script>
    window.addEventListener('error', function (e) {
      var m = e && e.message ? String(e.message) : '';
      if (m.indexOf('ResizeObserver loop completed') !== -1 || m.indexOf('ResizeObserver loop limit exceeded') !== -1) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    }, true);
  </script>
</head>
<body class="bg-white text-black antialiased selection:bg-[#742B90] selection:text-white">
  <div id="app-shell" class="flex min-h-screen flex-col bg-white text-black">
    <header id="top-header" class="sticky top-0 z-30 border-b border-zinc-200 bg-white no-print"></header>

    <div class="mx-auto flex w-full max-w-[1440px] flex-1">
      <aside id="desktop-sidebar" aria-label="แถบนำทางด้านซ้าย" class="hidden w-[296px] shrink-0 border-r border-zinc-200 bg-[#FAF6FB] lg:block no-print">
        <div id="desktop-sidebar-scroll" class="sticky top-16 h-[calc(100vh-4rem)]"></div>
      </aside>

      <div id="mobile-drawer" class="fixed inset-0 z-40 hidden lg:hidden" role="dialog" aria-modal="true" aria-label="เมนูนำทาง">
        <div id="mobile-drawer-backdrop" class="fixed inset-0 bg-black/40"></div>
        <aside id="mobile-sidebar-host" class="relative z-10 h-full w-72 bg-white shadow-xl"></aside>
      </div>

      <main id="main-viewport" class="min-w-0 flex-1 bg-white p-3 pb-6 sm:pb-8"></main>
    </div>

    <footer id="app-footer" class="border-t border-zinc-200 bg-zinc-50 px-6 py-4 text-xs text-zinc-600 no-print"></footer>
  </div>

  <div id="modal-root"></div>
  <div id="toast-root" role="status" aria-live="polite" class="hidden fixed bottom-5 right-5 z-50 rounded-lg bg-black px-4 py-3 text-xs font-semibold text-white shadow-lg"></div>

  <script id="km-seed-json" type="application/json">${seedJson}</script>

  <script>
${clientScript}
  </script>
</body>
</html>`;
}

export function buildPureHtmlIconHelpersJs(): string {
  return `
    function schoolCrestSvg(cls) {
      return '<svg viewBox="0 0 64 64" class="' + esc(cls || 'w-10 h-10') + ' shrink-0" role="img" aria-label="ตราประจำโรงเรียนนครสวรรค์">' +
        '<rect width="64" height="64" rx="12" fill="#742B90"/>' +
        '<circle cx="32" cy="32" r="23" fill="none" stroke="#FFFFFF" stroke-width="2.5"/>' +
        '<path d="M32 14 L38 24 L46 24 L40 31 L43 42 L32 36 L21 42 L24 31 L18 24 L26 24 Z" fill="#FFFFFF"/>' +
        '<text x="32" y="53" text-anchor="middle" fill="#FFFFFF" font-size="8" font-weight="700" font-family="sans-serif">นว</text>' +
      '</svg>';
    }

    function schoolLogoHtml(cls) {
      var c = cls || 'w-10 h-10';
      var logoUrl = safeUrl(state.schoolLogoUrl);
      if (!logoUrl) return schoolCrestSvg(c);
      return '<img src="' + esc(logoUrl) + '" alt="ตราประจำโรงเรียนนครสวรรค์" referrerpolicy="no-referrer" data-school-logo="true" data-logo-cls="' + esc(c) + '" class="' + esc(c) + ' object-contain shrink-0 rounded-md bg-white" />';
    }

    var ICON_PATHS = {
      'alert-triangle': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
      'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
      'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
      'award': '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
      'book-open': '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
      'briefcase': '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
      'calendar': '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
      'camera': '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
      'check': '<path d="M20 6 9 17l-5-5"/>',
      'chevron-down': '<path d="m6 9 6 6 6-6"/>',
      'classroom-research': '<path d="M9 3h6"/><path d="M10 3v5.2l-4.6 7.9A2 2 0 0 0 7.1 19h9.8a2 2 0 0 0 1.7-2.9L14 8.2V3"/><path d="M8.5 14h7"/><circle cx="17.5" cy="6.5" r="2"/><path d="m19 8 1.5 1.5"/>',
      'clipboard-list': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
      'clock': '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
      'curriculum-report': '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v17H4.5A2.5 2.5 0 0 0 2 22V5.5Z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v17h6.5a2.5 2.5 0 0 1 2.5 2V5.5Z"/><path d="M5.5 8.5h3"/><path d="M5.5 12h3"/><path d="m15.5 10.5 1.3 1.3 2.4-2.6"/>',
      'desirable-traits': '<path d="M12 21s-7-4.5-8.8-9.2C2 8.7 3.8 5 7.4 5c2 0 3.5 1.1 4.6 2.6C13.1 6.1 14.6 5 16.6 5 20.2 5 22 8.7 20.8 11.8 19 16.5 12 21 12 21Z"/><path d="m9.5 12.2 1.8 1.8 3.4-3.6"/>',
      'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
      'edit-3': '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
      'external-link': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
      'file-check-2': '<path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m3 15 2 2 4-4"/>',
      'file-plus': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M9 15h6"/><path d="M12 18v-6"/>',
      'file-text': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
      'folder-open': '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
      'home': '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
      'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
      'layers': '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
      'layout-dashboard': '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
      'learning-mgmt': '<path d="M22 8.5 12 4 2 8.5l10 4.5 10-4.5Z"/><path d="M6 10.5v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/><path d="M20 9.5v6"/><circle cx="20" cy="17" r="1"/>',
      'lesson-plan': '<rect width="14" height="18" x="5" y="3" rx="2"/><path d="M9 7h6"/><path d="m9 11.5 1.5 1.5L13 10"/><path d="M9 16h4"/><path d="m16.5 14.5 2-2 2 2-2 2z"/>',
      'list': '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
      'lock': '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
      'mail': '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
      'maximize-2': '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/>',
      'menu': '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
      'menu-pa': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h4"/><path d="M8 17h3"/><circle cx="15.5" cy="15.5" r="2"/><path d="m14.5 17.5-.5 2.5 1.5-.9 1.5.9-.5-2.5"/>',
      'menu-plc': '<circle cx="12" cy="6" r="2.2"/><circle cx="6.5" cy="16" r="2.2"/><circle cx="17.5" cy="16" r="2.2"/><path d="M10.4 7.8 7.8 13.8"/><path d="M13.6 7.8 16.2 13.8"/><path d="M8.8 16h6.4"/>',
      'menu-tsar': '<rect width="16" height="18" x="4" y="3" rx="2"/><path d="M8 7h8"/><path d="M8 16v-3"/><path d="M12 16v-6"/><path d="M16 16v-4"/>',
      'palette': '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
      'phone': '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
      'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
      'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
      'save': '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
      'search': '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
      'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
      'sparkles': '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
      'student-competency': '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
      'student-dev': '<circle cx="9.5" cy="9.5" r="3"/><path d="M3.5 20a6 6 0 0 1 12 0"/><path d="m18.5 3.5 1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1Z"/>',
      'student-support-sys': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><circle cx="12" cy="9.5" r="2"/><path d="M8.5 15.5a3.8 3.8 0 0 1 7 0"/>',
      'student-works': '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
      'supervision': '<path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/><path d="m17 5 1.5-1.5"/><path d="M12 3v1.5"/><path d="M7 5 5.5 3.5"/>',
      'teacher-prof-dev': '<path d="M12 2 14.8 4.8h4v4L21.6 12l-2.8 3.2v4h-4L12 22l-2.8-2.8h-4v-4L2.4 12l2.8-3.2v-4h4L12 2Z"/><path d="m9 12.2 2 2 4-4.2"/>',
      'teaching-media': '<rect width="20" height="14" x="2" y="3" rx="2.5"/><path d="M8 21h8"/><path d="M12 17v4"/><polygon points="10 7.5 15.5 10 10 12.5 10 7.5" fill="currentColor" stroke="none"/>',
      'trash-2': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
      'unlock': '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
      'user': '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
      'users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
    };

    function svgIcon(name, cls, styleAttr) {
      var st = styleAttr ? ' style="' + styleAttr + '"' : '';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="' + esc(cls || 'h-4 w-4') + '"' + st + '>' + (ICON_PATHS[name] || ICON_PATHS['file-text']) + '</svg>';
    }

    function getCategoryIcon(domainId, index) {
      if (domainId === 'cat-curriculum') return 'learning-mgmt';
      if (domainId === 'cat-learners') return 'student-dev';
      if (domainId === 'cat-professional') return 'teacher-prof-dev';
      if (index === 0) return 'learning-mgmt';
      if (index === 1) return 'student-dev';
      if (index === 2) return 'teacher-prof-dev';
      return 'file-check-2';
    }

    function getTopicEmoji(topicId, menuTitle) {
      var title = String(menuTitle || '').trim();
      if (topicId === 'syllabus-s22107-s23105' || title.indexOf('โครงการสอน') >= 0) return '📑';
      if (topicId === 'd4-curriculum' || title.indexOf('กรอบหลักสูตร') >= 0 || title.indexOf('รายงานการใช้หลักสูตร') >= 0) return '📘';
      if (topicId === 'd1-lesson-plan' || title.indexOf('แผนการจัดการเรียนรู้') >= 0 || title === 'แผนการสอน') return '📚';
      if (topicId === 'd1-media' || title.indexOf('สื่อการเรียนรู้') >= 0 || title === 'สื่อการสอน') return '🎓';
      if (topicId === 'd1-supervision' || title.indexOf('นิเทศการสอน') >= 0 || title.indexOf('ผลตรวจแผน') >= 0) return '👩‍🏫';
      if (topicId === 'd1-research' || title.indexOf('วิจัย') >= 0) return '🔬';
      if (topicId === 'd2-competency' || title.indexOf('กิจกรรมพัฒนาผู้เรียน') >= 0 || title.indexOf('กิจกรรมเสริมสร้างสมรรถนะ') >= 0) return '🌱';
      if (topicId === 'd2-character' || title.indexOf('คุณลักษณะอันพึงประสงค์') >= 0) return '⭐';
      if (topicId === 'd2-student-works' || title.indexOf('ภาระงานและชิ้นงาน') >= 0 || title.indexOf('ผลงานนักเรียน') >= 0) return '🏆';
      if (topicId === 'd3-plc' || title.indexOf('PLC') === 0) return '🧩';
      if (topicId === 'd3-pa' || title.indexOf('PA') >= 0) return '📋';
      if (topicId === 'd3-tsar' || title.indexOf('T-SAR') >= 0) return '📊';
      return null;
    }

    function getTopicIcon(topicId, menuTitle) {
      var title = String(menuTitle || '').trim();
      if (topicId === 'syllabus-s22107-s23105' || title.indexOf('โครงการสอน') >= 0) return 'curriculum-report';
      if (topicId === 'd1-lesson-plan' || title.indexOf('แผนการจัดการเรียนรู้') >= 0) return 'lesson-plan';
      if (topicId === 'd1-supervision' || title.indexOf('นิเทศการสอน') >= 0) return 'supervision';
      if (topicId === 'd1-research' || title.indexOf('วิจัย') >= 0) return 'classroom-research';
      if (topicId === 'd1-media' || title.indexOf('สื่อการเรียนรู้') >= 0) return 'teaching-media';
      if (topicId === 'd2-student-works' || title.indexOf('ภาระงานและชิ้นงาน') >= 0) return 'student-works';
      if (topicId === 'd2-character' || title.indexOf('คุณลักษณะอันพึงประสงค์') >= 0) return 'desirable-traits';
      if (topicId === 'd2-competency' || title.indexOf('กิจกรรมพัฒนาผู้เรียน') >= 0) return 'student-competency';
      if (topicId === 'd3-pa' || title.indexOf('PA') >= 0) return 'menu-pa';
      if (topicId === 'd3-plc' || title.indexOf('PLC') === 0) return 'menu-plc';
      if (topicId === 'd3-tsar' || title.indexOf('T-SAR') >= 0) return 'menu-tsar';
      if (topicId === 'd4-curriculum' || title.indexOf('กรอบหลักสูตร') >= 0) return 'curriculum-report';
      return 'file-text';
    }
`;
}
