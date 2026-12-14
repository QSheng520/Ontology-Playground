import { translate } from '../i18n/translate';
import type { LanguageId } from '../i18n/types';

export const LARGE_GRAPH_ELEMENT_THRESHOLD = 1_000;
export const LARGE_ONTOLOGY_LIST_LIMIT = 100;

interface OntologyGraph {
  entityTypes: readonly unknown[];
  relationships: readonly unknown[];
}

export function ontologyGraphElementCount(ontology: OntologyGraph): number {
  return ontology.entityTypes.length + ontology.relationships.length;
}

export function isLargeOntologyGraph(ontology: OntologyGraph): boolean {
  return ontologyGraphElementCount(ontology) >= LARGE_GRAPH_ELEMENT_THRESHOLD;
}

export function getDesignerScaleError(
  elementCount: number,
  displayName?: string,
  language: LanguageId = 'en',
): string | null {
  if (elementCount < LARGE_GRAPH_ELEMENT_THRESHOLD) return null;
  return translate(language, 'designer.scaleError', {
    name: displayName ?? translate(language, 'designer.scaleDefaultName'),
    count: elementCount.toLocaleString(language === 'zh' ? 'zh-CN' : 'en'),
  });
}

export function getOntologyDesignerScaleError(
  ontology: OntologyGraph,
  displayName?: string,
  language: LanguageId = 'en',
): string | null {
  return getDesignerScaleError(
    ontologyGraphElementCount(ontology),
    displayName,
    language,
  );
}

export function limitOntologyList<T>(
  items: readonly T[],
  limit = LARGE_ONTOLOGY_LIST_LIMIT,
): { items: readonly T[]; hiddenCount: number } {
  return {
    items: items.slice(0, limit),
    hiddenCount: Math.max(0, items.length - limit),
  };
}
