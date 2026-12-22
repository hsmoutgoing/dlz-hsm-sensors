import zh from '../i18n/messages/zh.json';
import { createTranslator, type Locale } from '../i18n/shared';
import { catalogueDrawingAlt, type CatalogueContent, type CatalogueRevision, type CatalogueRevisionContent, type CatalogueState } from './types';
import { withCatalogueSpecIds, withoutCatalogueSpecIds } from './spec-identities';

const t = createTranslator(zh);
const legacyDrawingAlt = 'Manufacturer’s catalogue drawing of the HWS10 flange-mounted configuration';

export function chineseCatalogueContent(content: CatalogueContent): CatalogueContent {
  return {
    name: t(content.name),
    summary: t(content.summary),
    image: content.image,
    imageAlt: content.imageAlt === legacyDrawingAlt ? catalogueDrawingAlt : t(content.imageAlt),
    specs: content.specs.map(group => ({
      ...group, title: t(group.title), rows: group.rows.map(row => ({ ...row, label: t(row.label), value: t(row.value) })),
    })),
  };
}

export function catalogueForEditing(state: CatalogueState): CatalogueState {
  const actorLabels: Record<string, string> = {
    'catalogue-seed': '目录导入', 'catalogue-local-editor': '本地编辑', 'catalogue-local-publisher': '本地管理员',
  };
  const localizeActor = <T extends { id: string; label: string }>(actor: T): T => ({
    ...actor, label: Object.hasOwn(actorLabels, actor.id) ? actorLabels[actor.id] : actor.label,
  });
  const localize = (revision: CatalogueRevision) => ({
    ...revision, actor: localizeActor(revision.actor), content: {
      ...withCatalogueSpecIds(chineseCatalogueContent(revision.content)),
      ...((state.imported || revision.content.english) && { english: catalogueEnglishSource(revision.content) }),
    },
  });
  return {
    ...state, published: state.published && localize(state.published),
    draft: state.draft && localize(state.draft),
    submitted: state.submitted && localize(state.submitted),
    history: state.history.map(localize),
    events: state.events.map(event => ({ ...event, actor: localizeActor(event.actor) })),
  };
}

export function catalogueEnglishSource(content: CatalogueRevisionContent): CatalogueContent {
  if (content.english) return content.english;
  const { name, summary, specs, image, imageAlt } = content;
  return { name, summary, specs, image, imageAlt };
}

export function catalogueContentForLocale(content: CatalogueRevisionContent, locale: Locale): CatalogueContent {
  if (locale === 'zh') return chineseCatalogueContent(content);
  if (!content.english) return content; // Pre-existing revisions use English source strings.
  return {
    ...content.english,
    image: content.image,
    imageAlt: content.image === content.english.image ? content.english.imageAlt : 'HWS10',
  };
}
