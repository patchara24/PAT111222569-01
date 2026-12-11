import { INITIAL_CATEGORIES, INITIAL_KM_STATE } from './data/seedData';
import {
  AnnouncementItem,
  KmCategory,
  KmDatabaseState,
  KmTopic,
  MediaAttachment,
  NavSection,
  ScheduleSlot,
  TeacherProfile,
  WorkloadItem,
} from './types/km';
import {
  createKmGoogleDoc,
  deleteDriveFile,
} from './utils/googleWorkspace';
import {
  AppActions,
  ConfirmDialogOptions,
  escapeHtml,
  renderConfirmModalHtml,
  renderLightboxModalHtml,
  schoolLogoFallbackSvg,
} from './html/dom';
import {
  bindSidebarEvents,
  renderFooterHtml,
  renderHeaderHtml,
  renderSidebarHtml,
} from './html/sidebarHtml';
import { mountDashboardView } from './html/dashboardHtml';
import { mountDashboard2View } from './html/dashboard2Html';
import {
  mountHomeMainView,
  mountScheduleView,
  mountWorkloadView,
} from './html/homeHtml';
import { mountProfileView } from './html/profileHtml';
import { mountTopicDetailView, mountTopicEditView } from './html/topicHtml';
import { mountGoogleWorkspaceSyncView } from './html/databaseSyncHtml';
import { mountDriveDocsImagesView } from './html/driveDocsImagesHtml';
import { mountGoogleSitesExportView } from './html/googleSitesHtml';
import { renderSearchDrawer } from './html/searchDrawerHtml';

const STORAGE_KEY = 'nssc-km-k3-patchara-v1';

function migrateLegacyStructure(
  categories: KmCategory[],
  topics: KmTopic[]
): { categories: KmCategory[]; topics: KmTopic[]; upgradedFromOldSeed: boolean } {
  const realCatIds = new Set(['cat-curriculum', 'cat-learners', 'cat-professional']);
  const hasAllRealCats = [...realCatIds].every((id) => categories.some((c) => c.id === id));
  const hasSyllabusTopic = topics.some((t) => t.id === 'syllabus-s22107-s23105');
  const hasFakePlaceholderLinks = topics.some((t) =>
    t.evidenceRows?.some((ev) => ev.linkUrl === 'https://docs.google.com' || ev.linkUrl === 'https://sheets.google.com')
  );

  if (hasAllRealCats && hasSyllabusTopic && !hasFakePlaceholderLinks) {
    return { categories, topics, upgradedFromOldSeed: false };
  }

  const legacyKnownIds = new Set([
    'domain1',
    'domain2',
    'domain3',
    'domain4',
    'workload-12',
    ...realCatIds,
  ]);
  const customCats = categories.filter((c) => !legacyKnownIds.has(c.id));
  const nextCategories: KmCategory[] = [
    ...INITIAL_CATEGORIES,
    ...customCats.map((c, idx) => ({ ...c, sortOrder: INITIAL_CATEGORIES.length + idx + 1 })),
  ];

  const oldCoreIds = new Set([
    'syllabus-s22107-s23105',
    'd1-lesson-plan',
    'd1-supervision',
    'd1-research',
    'd1-media',
    'd1-learning',
    'd1-outcomes',
    'd1-character',
    'd2-student-works',
    'd2-character',
    'd2-competency',
    'd2-care',
    'd2-curriculum',
    'd2-tsar',
    'd3-pa',
    'd3-plc',
    'd3-tsar',
    'd3-supervision',
    'd3-prof-innovation',
    'd4-curriculum',
    'd4-care',
  ]);

  const customTopics = topics
    .filter((t) => !oldCoreIds.has(t.id))
    .map((t) => {
      const matched = nextCategories.find((c) => c.id === t.domainId) ?? INITIAL_CATEGORIES[0];
      return {
        ...t,
        domainId: matched.id,
        domainTitle: matched.title,
        indicatorCountLabel: matched.indicatorsLabel,
      };
    });

  return {
    categories: nextCategories,
    topics: [...INITIAL_KM_STATE.topics, ...customTopics],
    upgradedFromOldSeed: true,
  };
}

function loadInitialState(): KmDatabaseState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return INITIAL_KM_STATE;
    const parsed = JSON.parse(saved) as Partial<KmDatabaseState>;
    const rawCategories =
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : INITIAL_CATEGORIES;
    const rawTopics =
      Array.isArray(parsed.topics) && parsed.topics.length > 0
        ? parsed.topics
        : INITIAL_KM_STATE.topics;
    const migrated = migrateLegacyStructure(rawCategories, rawTopics);

    const isLegacyScienceSeed =
      parsed.profile?.subjectGroup === 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี' ||
      (Array.isArray(parsed.schedule) &&
        parsed.schedule.some(
          (s) => s.subjectCode === 'ว31103' || s.subjectCode === 'ว32281'
        ));

    const rawAvatarUrl = parsed.profile?.avatarUrl?.trim() || '';
    const resolvedAvatarUrl =
      !rawAvatarUrl ||
      rawAvatarUrl.startsWith('/src/assets/images/')
        ? INITIAL_KM_STATE.profile.avatarUrl
        : rawAvatarUrl;

    const rawBannerUrl = parsed.headerBannerUrl?.trim() || '';
    const resolvedBannerUrl =
      !rawBannerUrl || rawBannerUrl.startsWith('/src/assets/images/')
        ? INITIAL_KM_STATE.headerBannerUrl
        : rawBannerUrl;

    const cleanTopics = migrated.topics.map((t) => {
      const seedMatch = INITIAL_KM_STATE.topics.find((s) => s.id === t.id);
      if (t.id === 'd1-research' && t.reflection.includes('Google Sheets') && seedMatch) {
        return { ...t, reflection: seedMatch.reflection };
      }
      if (t.id === 'd3-pa' && (t.indicatorCode.includes('คศ.3') || t.menuTitle.includes('คศ.3') || t.description.includes('คศ.3')) && seedMatch) {
        return {
          ...t,
          indicatorCode: seedMatch.indicatorCode,
          menuTitle: seedMatch.menuTitle,
          description: seedMatch.description,
        };
      }
      return t;
    });

    const mergedProfile: TeacherProfile = {
      ...INITIAL_KM_STATE.profile,
      ...(parsed.profile ?? {}),
      avatarUrl: resolvedAvatarUrl,
      academicStanding: parsed.profile?.academicStanding?.includes('คศ.3')
        ? ''
        : (parsed.profile?.academicStanding ?? INITIAL_KM_STATE.profile.academicStanding),
      phone: parsed.profile?.phone === '056-221-155'
        ? ''
        : (parsed.profile?.phone ?? INITIAL_KM_STATE.profile.phone),
      education:
        Array.isArray(parsed.profile?.education) &&
        !parsed.profile.education.some((e) => e.includes('นเรศวร'))
          ? parsed.profile.education
          : INITIAL_KM_STATE.profile.education,
      careerHistory:
        Array.isArray(parsed.profile?.careerHistory) &&
        !parsed.profile.careerHistory.some((c) => /คศ\.[123]/.test(c.position))
          ? parsed.profile.careerHistory
          : INITIAL_KM_STATE.profile.careerHistory,
    };

    if (isLegacyScienceSeed || migrated.upgradedFromOldSeed) {
      return {
        ...INITIAL_KM_STATE,
        headerBannerUrl: resolvedBannerUrl,
        scheduleReferenceUrl:
          parsed.scheduleReferenceUrl && !parsed.scheduleReferenceUrl.startsWith('/src/assets/')
            ? parsed.scheduleReferenceUrl
            : INITIAL_KM_STATE.scheduleReferenceUrl,
        categories: migrated.categories,
        profile: {
          ...INITIAL_KM_STATE.profile,
          fullName: parsed.profile?.fullName || INITIAL_KM_STATE.profile.fullName,
          email: parsed.profile?.email || INITIAL_KM_STATE.profile.email,
          phone: mergedProfile.phone,
          avatarUrl: resolvedAvatarUrl,
        },
        topics: cleanTopics,
        sync: {
          driveFolderId:
            parsed.sync?.driveFolderId?.trim() || INITIAL_KM_STATE.sync.driveFolderId,
          appsScriptUrl:
            parsed.sync?.appsScriptUrl?.trim() || INITIAL_KM_STATE.sync.appsScriptUrl,
          lastSyncedAt: parsed.sync?.lastSyncedAt || INITIAL_KM_STATE.sync.lastSyncedAt,
        },
      };
    }

    return {
      ...INITIAL_KM_STATE,
      ...parsed,
      headerBannerUrl: resolvedBannerUrl,
      categories: migrated.categories,
      profile: mergedProfile,
      sync: {
        driveFolderId:
          parsed.sync?.driveFolderId?.trim() || INITIAL_KM_STATE.sync.driveFolderId,
        appsScriptUrl:
          parsed.sync?.appsScriptUrl?.trim() || INITIAL_KM_STATE.sync.appsScriptUrl,
        lastSyncedAt: parsed.sync?.lastSyncedAt || INITIAL_KM_STATE.sync.lastSyncedAt,
      },
      topics: cleanTopics,
      schedule: Array.isArray(parsed.schedule)
        ? parsed.schedule
        : INITIAL_KM_STATE.schedule,
      workload: Array.isArray(parsed.workload)
        ? parsed.workload
        : INITIAL_KM_STATE.workload,
      announcements: Array.isArray(parsed.announcements)
        ? parsed.announcements
        : INITIAL_KM_STATE.announcements,
    };
  } catch {
    return INITIAL_KM_STATE;
  }
}

const PROFILE_MENU_ITEMS: Array<{
  section: NavSection;
  href: string;
  label: string;
}> = [
  { section: 'profile-personal', href: '#profile-personal', label: 'ประวัติส่วนตัว' },
  { section: 'profile-career', href: '#profile-career', label: 'ประวัติการทำงาน' },
  { section: 'profile-subjects', href: '#profile-subjects', label: 'รายวิชาที่สอน' },
  { section: 'home-schedule', href: '#profile-schedule', label: 'ตารางสอน' },
  { section: 'home-workload', href: '#profile-workload', label: 'ภาระงาน' },
];

const HASH_TO_SECTION: Record<string, NavSection> = {
  '#home': 'home',
  '#dashboard': 'dashboard',
  '#dashboard2': 'dashboard2',
  '#profile-personal': 'profile-personal',
  '#profile-career': 'profile-career',
  '#profile-subjects': 'profile-subjects',
  '#profile-schedule': 'home-schedule',
  '#profile-workload': 'home-workload',
  '#drive-docs-images': 'drive-docs-images',
};

let appState: KmDatabaseState = loadInitialState();
let activeSection: NavSection =
  typeof window !== 'undefined' && window.location.hash in HASH_TO_SECTION
    ? HASH_TO_SECTION[window.location.hash]
    : 'home';
let activeTopicId: string = appState.topics[0]?.id ?? INITIAL_KM_STATE.topics[0].id;
let editingTopic = false;
let mobileMenuOpen = false;
let searchDrawerOpen = false;
let searchContextOverride: string | undefined;
const urlParams =
  typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
const urlReadOnly = urlParams?.get('mode') === 'readonly';
const urlScriptUrl = urlParams?.get('scriptUrl')?.trim() || '';
if (urlScriptUrl) {
  appState.sync.appsScriptUrl = urlScriptUrl;
}

const collapsedGroups: Record<string, boolean> = {};
let activeConfirm: ConfirmDialogOptions | null = null;
let activeLightbox: MediaAttachment | null = null;
let toastTimeout: number | undefined;

function persistState(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch {
    // Ignore quota exceeded on large local attachments
  }
}

function isReadOnlyMode(): boolean {
  return urlReadOnly;
}

function getActiveTopic(): KmTopic {
  return appState.topics.find((t) => t.id === activeTopicId) ?? appState.topics[0];
}

function renderToast(message: string): void {
  const toastRoot = document.getElementById('toast-root');
  if (!toastRoot) return;
  if (toastTimeout) {
    window.clearTimeout(toastTimeout);
    toastTimeout = undefined;
  }
  if (!message) {
    toastRoot.textContent = '';
    toastRoot.classList.add('hidden');
    return;
  }
  toastRoot.textContent = message;
  toastRoot.classList.remove('hidden');
  toastTimeout = window.setTimeout(() => {
    toastRoot.classList.add('hidden');
    toastRoot.textContent = '';
  }, 3500);
}

function renderModal(): void {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  if (activeConfirm) {
    modalRoot.innerHTML = renderConfirmModalHtml(activeConfirm);
    const confirmOpts = activeConfirm;
    modalRoot.querySelectorAll('[data-confirm-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeConfirm = null;
        renderModal();
      });
    });
    modalRoot.querySelector('#confirm-dialog-overlay')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement)?.id === 'confirm-dialog-overlay') {
        activeConfirm = null;
        renderModal();
      }
    });
    modalRoot.querySelector('[data-confirm-ok]')?.addEventListener('click', () => {
      activeConfirm = null;
      renderModal();
      void confirmOpts.onConfirm();
    });
    return;
  }

  if (activeLightbox) {
    modalRoot.innerHTML = renderLightboxModalHtml(activeLightbox);
    modalRoot.querySelector('[data-lightbox-close]')?.addEventListener('click', () => {
      activeLightbox = null;
      renderModal();
    });
    modalRoot.querySelector('#lightbox-overlay')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement)?.id === 'lightbox-overlay') {
        activeLightbox = null;
        renderModal();
      }
    });
    return;
  }

  modalRoot.innerHTML = '';
}

function renderSearchDrawerRoot(): void {
  const host = document.getElementById('search-drawer-root');
  if (!host) return;
  const ctx =
    searchContextOverride ??
    (activeSection === 'topic-view' ? getActiveTopic()?.menuTitle : undefined);
  renderSearchDrawer(host, searchDrawerOpen, ctx, actions);
}

function renderChrome(): void {
  const headerEl = document.getElementById('top-header');
  if (headerEl) {
    headerEl.innerHTML = renderHeaderHtml(
      appState,
      activeSection,
      activeTopicId,
      mobileMenuOpen
    );
  }

  const sidebarHtml = renderSidebarHtml(
    appState,
    activeSection,
    activeTopicId,
    isReadOnlyMode(),
    collapsedGroups
  );

  const toggleGroup = (groupId: string) => {
    collapsedGroups[groupId] = !collapsedGroups[groupId];
    renderChrome();
  };

  const desktopSidebarEl = document.getElementById('desktop-sidebar-scroll');
  if (desktopSidebarEl) {
    desktopSidebarEl.innerHTML = sidebarHtml;
    bindSidebarEvents(desktopSidebarEl, actions, collapsedGroups, toggleGroup);
  }

  const mobileDrawerEl = document.getElementById('mobile-drawer');
  const mobileHostEl = document.getElementById('mobile-sidebar-host');
  if (mobileDrawerEl && mobileHostEl) {
    if (mobileMenuOpen) {
      mobileDrawerEl.classList.remove('hidden');
      mobileDrawerEl.classList.add('flex');
      mobileHostEl.innerHTML = sidebarHtml;
      bindSidebarEvents(mobileHostEl, actions, collapsedGroups, toggleGroup);
    } else {
      mobileDrawerEl.classList.add('hidden');
      mobileDrawerEl.classList.remove('flex');
      mobileHostEl.innerHTML = '';
    }
  }

  const footerEl = document.getElementById('app-footer');
  if (footerEl) {
    footerEl.innerHTML = renderFooterHtml(appState);
  }
}

function renderProfileSubNavHtml(): string {
  if (!PROFILE_MENU_ITEMS.some((item) => item.section === activeSection)) {
    return '';
  }
  const linksHtml = PROFILE_MENU_ITEMS.map((item) => {
    const active = activeSection === item.section;
    return `<a
      href="${escapeHtml(item.href)}"
      data-nav="${escapeHtml(item.section)}"
      class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
        active
          ? 'bg-[#742B90] text-white'
          : 'bg-white text-black border border-zinc-200 hover:border-[#742B90] hover:text-[#742B90]'
      }"
    >${escapeHtml(item.label)}</a>`;
  }).join('');

  return `<div class="mb-6 rounded-xl border border-zinc-200 bg-zinc-50/80 p-3">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <span class="px-2 text-xs font-bold tracking-wider text-[#742B90]">PROFILE</span>
      <nav aria-label="แถบเมนู PROFILE" class="flex flex-wrap items-center gap-1.5">
        ${linksHtml}
      </nav>
    </div>
  </div>`;
}

function renderMainViewport(): void {
  const mainEl = document.getElementById('main-viewport');
  if (!mainEl) return;

  mainEl.innerHTML = `${renderProfileSubNavHtml()}<div id="page-content-host"></div>`;
  const host = mainEl.querySelector<HTMLElement>('#page-content-host');
  if (!host) return;

  const activeTopic = getActiveTopic();

  if (activeSection === 'home') {
    mountHomeMainView(host, actions);
  } else if (activeSection === 'dashboard') {
    mountDashboardView(host, actions);
  } else if (activeSection === 'dashboard2') {
    mountDashboard2View(host, actions);
  } else if (activeSection === 'home-schedule') {
    mountScheduleView(host, actions);
  } else if (activeSection === 'home-workload') {
    mountWorkloadView(host, actions);
  } else if (activeSection === 'profile-personal') {
    mountProfileView(host, 'personal', actions);
  } else if (activeSection === 'profile-career') {
    mountProfileView(host, 'career', actions);
  } else if (activeSection === 'profile-subjects') {
    mountProfileView(host, 'subjects', actions);
  } else if (activeSection === 'topic-view' && activeTopic) {
    if (!isReadOnlyMode() && editingTopic) {
      mountTopicEditView(host, activeTopic, actions);
    } else {
      mountTopicDetailView(host, activeTopic, actions);
    }
  } else if (activeSection === 'workspace-sync') {
    mountGoogleWorkspaceSyncView(host, actions);
  } else if (activeSection === 'drive-docs-images') {
    mountDriveDocsImagesView(host, actions);
  } else if (activeSection === 'google-sites') {
    mountGoogleSitesExportView(host, actions);
  }
}

function renderAll(): void {
  renderChrome();
  renderMainViewport();
}

const actions: AppActions = {
  getState: () => appState,
  getActiveSection: () => activeSection,
  getActiveTopicId: () => activeTopicId,
  isEditingTopic: () => editingTopic,
  isReadOnlyMode,
  isUrlReadOnly: () => urlReadOnly,

  navigateToSection: (section: NavSection) => {
    if (
      isReadOnlyMode() &&
      (section === 'workspace-sync' || section === 'google-sites')
    ) {
      return;
    }
    activeSection = section;
    editingTopic = false;
    mobileMenuOpen = false;
    const matchedProfile = PROFILE_MENU_ITEMS.find((item) => item.section === section);
    if (matchedProfile) {
      window.history.replaceState(null, '', matchedProfile.href);
    } else if (section === 'home') {
      window.history.replaceState(null, '', '#home');
    } else if (section === 'dashboard') {
      window.history.replaceState(null, '', '#dashboard');
    } else if (section === 'dashboard2') {
      window.history.replaceState(null, '', '#dashboard2');
    } else if (section === 'drive-docs-images') {
      window.history.replaceState(null, '', '#drive-docs-images');
    } else if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    renderAll();
    window.scrollTo({ top: 0, behavior: 'auto' });
  },

  openTopic: (topicId: string, editMode = false) => {
    activeTopicId = topicId;
    activeSection = 'topic-view';
    editingTopic = isReadOnlyMode() ? false : editMode;
    mobileMenuOpen = false;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'auto' });
  },

  setEditingTopic: (editing: boolean) => {
    editingTopic = isReadOnlyMode() ? false : editing;
    renderMainViewport();
    window.scrollTo({ top: 0, behavior: 'auto' });
  },

  openSearchDrawer: (contextTitle?: string) => {
    searchContextOverride = contextTitle;
    searchDrawerOpen = true;
    renderSearchDrawerRoot();
  },

  closeSearchDrawer: () => {
    searchDrawerOpen = false;
    searchContextOverride = undefined;
    renderSearchDrawerRoot();
  },

  showToast: (msg: string) => {
    renderToast(msg);
  },

  openConfirm: (options: ConfirmDialogOptions) => {
    activeConfirm = options;
    renderModal();
  },

  openLightbox: (att: MediaAttachment) => {
    activeLightbox = att;
    renderModal();
  },

  saveTopic: (updated: KmTopic, previousId?: string) => {
    const targetId = previousId ?? updated.id;
    appState = {
      ...appState,
      topics: appState.topics.map((t) => (t.id === targetId ? updated : t)),
    };
    if (activeTopicId === targetId) {
      activeTopicId = updated.id;
    }
    editingTopic = false;
    persistState();
    renderAll();
    renderToast(`บันทึกข้อมูล "${updated.menuTitle}" (ID: ${updated.id}) เรียบร้อยแล้ว`);
  },

  updateAnnouncements: (items: AnnouncementItem[]) => {
    appState = { ...appState, announcements: items };
    persistState();
    renderChrome();
    renderMainViewport();
    renderToast('อัปเดตข่าวสารและกิจกรรมเรียบร้อยแล้ว');
  },

  updateBanner: (dataUrl: string) => {
    appState = { ...appState, headerBannerUrl: dataUrl };
    persistState();
    renderMainViewport();
    renderToast('อัปเดตภาพหัวเว็บเรียบร้อยแล้ว');
  },

  updateSchedule: (slots: ScheduleSlot[]) => {
    appState = { ...appState, schedule: slots };
    persistState();
    renderMainViewport();
    renderToast('อัปเดตตารางสอนเรียบร้อยแล้ว');
  },

  updateScheduleImage: (url: string) => {
    appState = { ...appState, scheduleReferenceUrl: url };
    persistState();
    renderMainViewport();
  },

  updateWorkload: (items: WorkloadItem[]) => {
    appState = { ...appState, workload: items };
    persistState();
    renderMainViewport();
    renderToast('อัปเดตภาระงานเรียบร้อยแล้ว');
  },

  updateProfile: (profile: TeacherProfile) => {
    appState = { ...appState, profile };
    persistState();
    renderChrome();
    renderMainViewport();
    renderToast('บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
  },

  deleteAttachment: async (topicId: string, att: MediaAttachment) => {
    const appsScriptUrl = appState.sync.appsScriptUrl.trim();
    if (att.driveFileId && appsScriptUrl) {
      try {
        await deleteDriveFile(appsScriptUrl, att.driveFileId);
      } catch (err) {
        renderToast(
          err instanceof Error ? err.message : 'ไม่สามารถลบไฟล์บน Google Drive ได้'
        );
      }
    }
    appState = {
      ...appState,
      topics: appState.topics.map((t) =>
        t.id === topicId
          ? {
              ...t,
              attachments: t.attachments.filter((a) => a.id !== att.id),
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : t
      ),
    };
    persistState();
    renderAll();
    renderToast(`ลบไฟล์ "${att.name}" แล้ว`);
  },

  createGoogleDoc: async (topic: KmTopic) => {
    const appsScriptUrl = appState.sync.appsScriptUrl.trim();
    try {
      const created = await createKmGoogleDoc(
        appsScriptUrl,
        topic,
        appState.profile.fullName,
        appState.sync.driveFolderId
      );
      appState = {
        ...appState,
        topics: appState.topics.map((t) =>
          t.id === topic.id
            ? {
                ...t,
                workspaceLinks: {
                  ...t.workspaceLinks,
                  docsUrl: created.documentUrl,
                },
              }
            : t
        ),
      };
      persistState();
      renderMainViewport();
      renderToast('สร้างเอกสารรายงานใน Google Docs ผ่าน Apps Script เรียบร้อยแล้ว');
    } catch (err) {
      renderToast(err instanceof Error ? err.message : 'สร้าง Google Docs ไม่สำเร็จ');
    }
  },

  updateSyncMeta: (
    driveFolderId: string,
    appsScriptUrlNext: string,
    lastSyncedAt?: string
  ) => {
    appState = {
      ...appState,
      sync: {
        ...appState.sync,
        driveFolderId,
        appsScriptUrl: appsScriptUrlNext,
        lastSyncedAt: lastSyncedAt ?? appState.sync.lastSyncedAt,
      },
    };
    persistState();
    renderAll();
  },
};

function bindGlobalDelegation(): void {
  const headerEl = document.getElementById('top-header');
  headerEl?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('#mobile-menu-toggle')) {
      mobileMenuOpen = !mobileMenuOpen;
      renderChrome();
      return;
    }
    const catBtn = target.closest<HTMLElement>('[data-header-cat]');
    if (catBtn) {
      const firstTopicId = catBtn.dataset.firstTopic;
      if (firstTopicId) {
        actions.openTopic(firstTopicId, false);
      } else {
        actions.navigateToSection('home');
      }
      return;
    }
    const navBtn = target.closest<HTMLElement>('[data-nav]');
    if (navBtn) {
      e.preventDefault();
      const sec = navBtn.dataset.nav as NavSection | undefined;
      if (sec) actions.navigateToSection(sec);
    }
  });

  const mainEl = document.getElementById('main-viewport');
  mainEl?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const topicBtn = target.closest<HTMLElement>('[data-open-topic]');
    if (topicBtn) {
      e.preventDefault();
      const tid = topicBtn.dataset.openTopic;
      if (tid) actions.openTopic(tid, false);
      return;
    }
    const navBtn = target.closest<HTMLElement>('[data-nav]');
    if (navBtn) {
      e.preventDefault();
      const sec = navBtn.dataset.nav as NavSection | undefined;
      if (sec) actions.navigateToSection(sec);
    }
  });

  document.getElementById('mobile-drawer-backdrop')?.addEventListener('click', () => {
    mobileMenuOpen = false;
    renderChrome();
  });

  // Fallback SVG when /api/school-logo fails to load
  document.addEventListener(
    'error',
    (e) => {
      const el = e.target as HTMLElement | null;
      if (el instanceof HTMLImageElement && el.dataset.schoolLogo === 'true') {
        el.outerHTML = schoolLogoFallbackSvg(el.className);
      }
    },
    true
  );

  window.addEventListener('hashchange', () => {
    const mapped = HASH_TO_SECTION[window.location.hash];
    if (mapped) {
      activeSection = mapped;
      editingTopic = false;
      renderAll();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (activeConfirm || activeLightbox) {
        activeConfirm = null;
        activeLightbox = null;
        renderModal();
        return;
      }
      if (searchDrawerOpen) {
        actions.closeSearchDrawer();
        return;
      }
      if (mobileMenuOpen) {
        mobileMenuOpen = false;
        renderChrome();
      }
    }
  });
}

function bootstrap(): void {
  bindGlobalDelegation();
  renderAll();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
