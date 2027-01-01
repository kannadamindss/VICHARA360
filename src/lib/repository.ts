import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  type Advertisement,
  type Article,
  type ArticleCategorySlug,
  type BackupLog,
  type BreakingNewsItem,
  type CategoryRecord,
  type MediaAsset,
  type SiteSettings,
  articleInputSchema,
  slugifyLatin,
} from './types';
import {
  DEFAULT_SETTINGS,
  INITIAL_ADS,
  INITIAL_ARTICLES,
  INITIAL_BREAKING_NEWS,
  INITIAL_CATEGORIES,
  INITIAL_MEDIA,
} from './seedData';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('ದಯವಿಟ್ಟು ಮೊದಲು ಗೂಗಲ್ ಖಾತೆಯ ಮೂಲಕ ಲಾಗಿನ್ ಮಾಡಿ.');
  return uid;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '');
}

// Public queries (strictly enforcing status == 'published' / active == true for security rule parity)
export async function fetchPublishedArticles(): Promise<Article[]> {
  try {
    const q = query(
      collection(db, 'articles'),
      where('status', '==', 'published'),
      limit(60)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Article, 'id'>) }));
    return rows.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  } catch (error) {
    console.warn('Public article read fell back to starter edition:', error);
    return [];
  }
}

export async function fetchAllArticlesAdmin(): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Article, 'id'>) }));
    return rows.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchActiveBreakingNews(): Promise<BreakingNewsItem[]> {
  try {
    const q = query(
      collection(db, 'breakingNews'),
      where('active', '==', true),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<BreakingNewsItem, 'id'>) }))
      .sort((a, b) => a.priority - b.priority);
  } catch (error) {
    console.warn('Breaking news read fell back:', error);
    return [];
  }
}

export async function fetchAllBreakingNewsAdmin(): Promise<BreakingNewsItem[]> {
  const path = 'breakingNews';
  try {
    const q = query(collection(db, path), orderBy('priority', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BreakingNewsItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchActiveCategories(): Promise<CategoryRecord[]> {
  try {
    const q = query(collection(db, 'categories'), where('active', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryRecord, 'id'>) }))
      .sort((a, b) => a.order - b.order);
  } catch {
    return [];
  }
}

export async function fetchAllCategoriesAdmin(): Promise<CategoryRecord[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), limit(20));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryRecord, 'id'>) }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchActiveAds(): Promise<Advertisement[]> {
  try {
    const q = query(collection(db, 'ads'), where('active', '==', true), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Advertisement, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchAllAdsAdmin(): Promise<Advertisement[]> {
  const path = 'ads';
  try {
    const q = query(collection(db, path), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Advertisement, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMediaAdmin(): Promise<MediaAsset[]> {
  const path = 'media';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MediaAsset, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicSettings(): Promise<SiteSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'public'));
    if (!snap.exists()) return null;
    return snap.data() as SiteSettings;
  } catch {
    return null;
  }
}

export async function fetchBackupLogsAdmin(): Promise<BackupLog[]> {
  const path = 'backups';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BackupLog, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// Mutations (admin-only, validated strictly against schema)
export type ArticleFormPayload = Omit<Article, 'id' | 'authorId' | 'views' | 'createdAt' | 'updatedAt' | 'updatedAtDisplay'> & {
  id?: string;
  views?: number;
};

export async function saveArticle(payload: ArticleFormPayload): Promise<string> {
  const uid = requireUid();
  const normalizedSlug = payload.slug.trim() ? slugifyLatin(payload.slug) : slugifyLatin(payload.title, 'news');
  const validated = articleInputSchema.parse({
    ...payload,
    slug: normalizedSlug,
    tags: payload.tags.slice(0, 10),
    seoTitle: payload.seoTitle.slice(0, 160),
    seoDescription: payload.seoDescription.slice(0, 320),
    publishedAt:
      payload.status === 'published'
        ? payload.publishedAt || new Date().toISOString()
        : payload.publishedAt || '',
    scheduledFor: payload.status === 'scheduled' ? payload.scheduledFor : '',
  });

  const isUpdate = Boolean(payload.id);
  const articleId = payload.id || makeDocId('art');
  const docRef = doc(db, 'articles', articleId);

  try {
    if (isUpdate) {
      const existing = await getDoc(docRef);
      if (existing.exists()) {
        await updateDoc(docRef, {
          ...validated,
          views: typeof payload.views === 'number' ? Math.max(0, Math.round(payload.views)) : existing.data().views ?? 0,
          updatedAt: serverTimestamp(),
        });
        return articleId;
      }
    }

    await setDoc(docRef, {
      ...validated,
      authorId: uid,
      views: typeof payload.views === 'number' ? Math.max(0, Math.round(payload.views)) : 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return articleId;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, `articles/${articleId}`);
  }
}

export async function removeArticle(articleId: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'articles', articleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `articles/${articleId}`);
  }
}

export async function saveBreakingNews(item: {
  id?: string;
  title: string;
  articleSlug: string;
  priority: number;
  active: boolean;
}): Promise<string> {
  const uid = requireUid();
  const id = item.id || makeDocId('brk');
  const ref = doc(db, 'breakingNews', id);
  const cleanTitle = item.title.trim().slice(0, 200);
  const cleanSlug = item.articleSlug.trim().slice(0, 180);
  const cleanPriority = Math.min(10, Math.max(1, Math.round(item.priority)));

  try {
    if (item.id) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          title: cleanTitle,
          articleSlug: cleanSlug,
          priority: cleanPriority,
          active: item.active,
          updatedAt: serverTimestamp(),
        });
        return id;
      }
    }
    await setDoc(ref, {
      title: cleanTitle,
      articleSlug: cleanSlug,
      priority: cleanPriority,
      active: item.active,
      authorId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, item.id ? OperationType.UPDATE : OperationType.CREATE, `breakingNews/${id}`);
  }
}

export async function removeBreakingNews(id: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'breakingNews', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `breakingNews/${id}`);
  }
}

export async function saveCategory(record: {
  slug: ArticleCategorySlug;
  nameKn: string;
  descriptionKn: string;
  order: number;
  active: boolean;
}): Promise<void> {
  requireUid();
  const ref = doc(db, 'categories', record.slug);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        nameKn: record.nameKn.trim().slice(0, 60),
        descriptionKn: record.descriptionKn.trim().slice(0, 240),
        order: Math.min(20, Math.max(1, Math.round(record.order))),
        active: record.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        slug: record.slug,
        nameKn: record.nameKn.trim().slice(0, 60),
        descriptionKn: record.descriptionKn.trim().slice(0, 240),
        order: Math.min(20, Math.max(1, Math.round(record.order))),
        active: record.active,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${record.slug}`);
  }
}

export async function saveAd(ad: Omit<Advertisement, 'id' | 'authorId' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<string> {
  const uid = requireUid();
  const id = ad.id || makeDocId('ad');
  const ref = doc(db, 'ads', id);
  const clean = {
    title: ad.title.trim().slice(0, 120),
    placement: ad.placement,
    advertiser: ad.advertiser.trim().slice(0, 100),
    headline: ad.headline.trim().slice(0, 160),
    description: ad.description.trim().slice(0, 260),
    imageUrl: ad.imageUrl.trim().slice(0, 500),
    targetUrl: ad.targetUrl.trim().slice(0, 500),
    adCodeType: ad.adCodeType,
    active: ad.active,
    impressions: Math.max(0, Math.round(ad.impressions || 0)),
    clicks: Math.max(0, Math.round(ad.clicks || 0)),
  };
  try {
    if (ad.id) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, { ...clean, updatedAt: serverTimestamp() });
        return id;
      }
    }
    await setDoc(ref, {
      ...clean,
      authorId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, ad.id ? OperationType.UPDATE : OperationType.CREATE, `ads/${id}`);
  }
}

export async function removeAd(id: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'ads', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ads/${id}`);
  }
}

export async function saveMediaAsset(asset: Omit<MediaAsset, 'id' | 'authorId' | 'createdAt'>): Promise<string> {
  const uid = requireUid();
  const id = makeDocId('med');
  try {
    await setDoc(doc(db, 'media', id), {
      title: asset.title.trim().slice(0, 150),
      url: asset.url.trim().slice(0, 500),
      altText: asset.altText.trim().slice(0, 220),
      caption: asset.caption.trim().slice(0, 300),
      credit: asset.credit.trim().slice(0, 150),
      category: asset.category.trim().slice(0, 40),
      authorId: uid,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media/${id}`);
  }
}

export async function removeMediaAsset(id: string): Promise<void> {
  requireUid();
  try {
    await deleteDoc(doc(db, 'media', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media/${id}`);
  }
}

export async function savePublicSettings(settings: Omit<SiteSettings, 'updatedBy' | 'updatedAt'>): Promise<void> {
  const uid = requireUid();
  const ref = doc(db, 'siteSettings', 'public');
  const clean = {
    siteName: settings.siteName.trim().slice(0, 80),
    tagline: settings.tagline.trim().slice(0, 180),
    contactEmail: settings.contactEmail.trim().slice(0, 120),
    officeAddress: settings.officeAddress.trim().slice(0, 240),
    ga4MeasurementId: settings.ga4MeasurementId.trim().slice(0, 40),
    adsensePublisherId: settings.adsensePublisherId.trim().slice(0, 50),
    socialTwitter: settings.socialTwitter.trim().slice(0, 200),
    socialFacebook: settings.socialFacebook.trim().slice(0, 200),
    socialInstagram: settings.socialInstagram.trim().slice(0, 200),
    socialYoutube: settings.socialYoutube.trim().slice(0, 200),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, clean);
    } else {
      await setDoc(ref, clean);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/public');
  }
}

export async function logBackupAction(params: {
  label: string;
  action: 'export' | 'restore';
  articleCount: number;
  categoryCount: number;
  adCount: number;
}): Promise<void> {
  const uid = requireUid();
  const id = makeDocId('bkp');
  try {
    await setDoc(doc(db, 'backups', id), {
      label: params.label.slice(0, 120),
      action: params.action,
      articleCount: params.articleCount,
      categoryCount: params.categoryCount,
      adCount: params.adCount,
      createdBy: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `backups/${id}`);
  }
}

export async function syncUserProfile(): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !user.email) return;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: user.email,
        displayName: (user.displayName || 'ವಿಚಾರ360 ಸಂಪಾದಕರು').slice(0, 100),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.warn('User profile sync skipped:', error);
  }
}

/**
 * Explicit admin action to import the curated Kannada starter edition into Firestore (runs once on demand).
 */
export async function seedStarterEdition(): Promise<void> {
  const uid = requireUid();
  const batch = writeBatch(db);

  for (const cat of INITIAL_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.slug), {
      slug: cat.slug,
      nameKn: cat.nameKn,
      descriptionKn: cat.descriptionKn,
      order: cat.order,
      active: cat.active,
      updatedAt: serverTimestamp(),
    });
  }

  for (const art of INITIAL_ARTICLES) {
    batch.set(doc(db, 'articles', art.id), {
      slug: art.slug,
      title: art.title,
      subtitle: art.subtitle,
      excerpt: art.excerpt,
      content: art.content,
      category: art.category,
      tags: art.tags,
      authorName: art.authorName,
      authorId: uid,
      imageUrl: art.imageUrl,
      imageAlt: art.imageAlt,
      imageCaption: art.imageCaption,
      imageCredit: art.imageCredit,
      status: art.status,
      featured: art.featured,
      leadStory: art.leadStory,
      views: art.views,
      readingTime: art.readingTime,
      seoTitle: art.seoTitle,
      seoDescription: art.seoDescription,
      publishedAt: art.publishedAt,
      scheduledFor: art.scheduledFor,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const brk of INITIAL_BREAKING_NEWS) {
    batch.set(doc(db, 'breakingNews', brk.id), {
      title: brk.title,
      articleSlug: brk.articleSlug,
      priority: brk.priority,
      active: brk.active,
      authorId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const ad of INITIAL_ADS) {
    batch.set(doc(db, 'ads', ad.id), {
      title: ad.title,
      placement: ad.placement,
      advertiser: ad.advertiser,
      headline: ad.headline,
      description: ad.description,
      imageUrl: ad.imageUrl,
      targetUrl: ad.targetUrl,
      adCodeType: ad.adCodeType,
      active: ad.active,
      impressions: ad.impressions,
      clicks: ad.clicks,
      authorId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const med of INITIAL_MEDIA) {
    batch.set(doc(db, 'media', med.id), {
      title: med.title,
      url: med.url,
      altText: med.altText,
      caption: med.caption,
      credit: med.credit,
      category: med.category,
      authorId: uid,
      createdAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'siteSettings', 'public'), {
    siteName: DEFAULT_SETTINGS.siteName,
    tagline: DEFAULT_SETTINGS.tagline,
    contactEmail: DEFAULT_SETTINGS.contactEmail,
    officeAddress: DEFAULT_SETTINGS.officeAddress,
    ga4MeasurementId: DEFAULT_SETTINGS.ga4MeasurementId,
    adsensePublisherId: DEFAULT_SETTINGS.adsensePublisherId,
    socialTwitter: DEFAULT_SETTINGS.socialTwitter,
    socialFacebook: DEFAULT_SETTINGS.socialFacebook,
    socialInstagram: DEFAULT_SETTINGS.socialInstagram,
    socialYoutube: DEFAULT_SETTINGS.socialYoutube,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}

export async function restoreArticlesFromBackup(items: Article[]): Promise<number> {
  const uid = requireUid();
  let restored = 0;
  for (const art of items.slice(0, 100)) {
    const validated = articleInputSchema.safeParse({
      slug: slugifyLatin(art.slug || art.title, 'restored'),
      title: art.title,
      subtitle: art.subtitle || '',
      excerpt: art.excerpt || '',
      content: art.content,
      category: art.category,
      tags: Array.isArray(art.tags) ? art.tags.slice(0, 10) : [],
      authorName: art.authorName || 'ವಿಚಾರ360 ಡೆಸ್ಕ್',
      imageUrl: art.imageUrl || '',
      imageAlt: art.imageAlt || '',
      imageCaption: art.imageCaption || '',
      imageCredit: art.imageCredit || '',
      status: art.status || 'draft',
      featured: Boolean(art.featured),
      leadStory: Boolean(art.leadStory),
      readingTime: Number.isInteger(art.readingTime) && art.readingTime >= 1 ? Math.min(60, art.readingTime) : 3,
      seoTitle: (art.seoTitle || '').slice(0, 160),
      seoDescription: (art.seoDescription || '').slice(0, 320),
      publishedAt: art.publishedAt || '',
      scheduledFor: art.scheduledFor || '',
    });
    if (!validated.success) continue;
    const id = art.id && /^[a-zA-Z0-9_\-]{1,128}$/.test(art.id) ? art.id : makeDocId('rst');
    await setDoc(doc(db, 'articles', id), {
      ...validated.data,
      authorId: uid,
      views: Math.max(0, Math.round(Number(art.views) || 0)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    restored += 1;
  }
  return restored;
}
