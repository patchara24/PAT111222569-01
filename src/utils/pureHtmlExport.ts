import {
  ALL_SYLLABUS_ASSIGNMENTS,
  LESSON_PLANS_S22107,
  NSSC_CURRICULUM_FRAMEWORKS,
  OFFICIAL_APPROVAL_MEMO,
  REAL_PDF_DOCUMENTS,
  SUPERVISION_EVALUATION,
  SYLLABUS_S22107,
  SYLLABUS_S23105,
} from '../data/realCurriculumData';
import { SCHOOL_LOGO_URL } from '../data/seedData';
import { KmDatabaseState } from '../types/km';
import { buildPureHtmlClientRuntimeJs } from './pureHtmlClientRuntime';
import {
  buildPureHtmlShellDocument,
  resolveAssetUrl,
  safeJsonForHtmlScript,
} from './pureHtmlIcons';

export interface PureHtmlExportOptions {
  appsScriptUrl?: string;
  assetBaseUrl?: string;
  bannerUrlOverride?: string;
  avatarUrlOverride?: string;
  defaultReadOnly?: boolean;
  embedMode?: 'google-sites' | 'apps-script';
}

const DRIVE_FOLDERS_DATA = {
  apiUrl:
    'https://script.google.com/a/macros/nssc.ac.th/s/AKfycby_ynWhzM8Xb6i-U3HE05aMQg4CQ0olVADZC4dsYgo0OJAoGxL7uhl-fIDGhTufPon5/exec',
  folders: [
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
  ],
  topicToFolderIndex: {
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
  },
};

export function generatePureHtmlGoogleSitesPage(
  sourceState: KmDatabaseState,
  options: PureHtmlExportOptions = {}
): string {
  const assetBaseUrl = (options.assetBaseUrl ?? '').trim();
  const appsScriptUrl = (options.appsScriptUrl ?? sourceState.sync.appsScriptUrl ?? '').trim();
  const defaultReadOnly = options.defaultReadOnly ?? true;

  const homeBannerUrl =
    (options.bannerUrlOverride ?? '').trim() ||
    resolveAssetUrl('/assets/aistudio/Nakhonsawan_Teacher_Banner_29300ee6.png', assetBaseUrl) ||
    resolveAssetUrl(sourceState.headerBannerUrl, assetBaseUrl);

  const dashboardBannerUrl =
    (options.bannerUrlOverride ?? '').trim() ||
    resolveAssetUrl(sourceState.headerBannerUrl, assetBaseUrl);

  const avatarUrl =
    (options.avatarUrlOverride ?? '').trim() ||
    resolveAssetUrl(sourceState.profile.avatarUrl, assetBaseUrl);

  const schoolLogoUrl = resolveAssetUrl(SCHOOL_LOGO_URL, assetBaseUrl);

  const normalizedTopics = sourceState.topics.map((topic) => ({
    ...topic,
    attachments: topic.attachments.map((att) => ({
      ...att,
      url: resolveAssetUrl(att.url, assetBaseUrl),
      embedUrl: att.embedUrl ? resolveAssetUrl(att.embedUrl, assetBaseUrl) : undefined,
    })),
  }));

  const resolvedPdfDocuments = REAL_PDF_DOCUMENTS.map((doc) => ({
    ...doc,
    url: resolveAssetUrl(doc.url, assetBaseUrl),
  }));

  const cleanSeedState: KmDatabaseState & {
    homeBannerUrl?: string;
    schoolLogoUrl?: string;
    pdfDocuments?: typeof resolvedPdfDocuments;
  } = {
    ...sourceState,
    headerBannerUrl: dashboardBannerUrl,
    homeBannerUrl,
    schoolLogoUrl,
    pdfDocuments: resolvedPdfDocuments,
    scheduleReferenceUrl: resolveAssetUrl(sourceState.scheduleReferenceUrl, assetBaseUrl),
    profile: {
      ...sourceState.profile,
      avatarUrl,
    },
    topics: normalizedTopics,
    sync: {
      ...sourceState.sync,
      appsScriptUrl,
    },
  };

  const curriculumBundle = {
    pdfDocuments: resolvedPdfDocuments,
    syllabusS22107: {
      ...SYLLABUS_S22107,
      pdfUrl: resolveAssetUrl(SYLLABUS_S22107.pdfUrl, assetBaseUrl),
    },
    syllabusS23105: {
      ...SYLLABUS_S23105,
      pdfUrl: resolveAssetUrl(SYLLABUS_S23105.pdfUrl, assetBaseUrl),
    },
    lessonPlansS22107: LESSON_PLANS_S22107,
    supervision: SUPERVISION_EVALUATION,
    frameworks: NSSC_CURRICULUM_FRAMEWORKS,
    officialMemo: OFFICIAL_APPROVAL_MEMO,
    allAssignments: ALL_SYLLABUS_ASSIGNMENTS,
  };

  const pageTitle = `KM ${sourceState.profile.fullName} · ${sourceState.profile.schoolName}`;
  const pageDescription = `ระบบจัดการความรู้ (KM) ${sourceState.profile.fullName} ${sourceState.profile.schoolName} ภาคเรียนที่ 2 ปีการศึกษา 2569`;

  const seedJson = safeJsonForHtmlScript({
    state: cleanSeedState,
    config: {
      appsScriptUrl,
      defaultReadOnly,
      embedMode: options.embedMode ?? 'google-sites',
    },
    curriculum: curriculumBundle,
    driveFolders: DRIVE_FOLDERS_DATA,
  });

  const clientScript = buildPureHtmlClientRuntimeJs();
  return buildPureHtmlShellDocument(pageTitle, pageDescription, seedJson, clientScript);
}
