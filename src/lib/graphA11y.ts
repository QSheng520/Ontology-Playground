import type { Ontology } from '../data/ontology';
import type { GraphView } from './graphView';
import { translate } from '../i18n/translate';
import type { LanguageId } from '../i18n/types';

function pluralize(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/**
 * Accessible name for the graph canvas.
 *
 * Cytoscape paints the ontology into `<canvas>` elements, which expose nothing
 * to assistive technology — without this the graph is an unlabelled region and
 * a screen reader announces nothing at all for the app's central feature. The
 * container carries `role="img"` and this summary as its label. Controls and
 * the legend remain siblings so they are not hidden by the image role.
 */
export function describeOntologyGraph(
  ontology: Ontology,
  view?: Pick<GraphView, 'mode' | 'visibleNodeCount' | 'visibleEdgeCount'>,
  language: LanguageId = 'en',
): string {
  const name = ontology.name?.trim();
  if (language !== 'en') {
    const translatedSubject = name
      ? translate(language, 'graph.a11y.subjectNamed', { name })
      : translate(language, 'graph.a11y.subject');
    const translateCount = (
      count: number,
      manyKey: 'graph.a11y.entityTypes' | 'graph.a11y.relationships',
      oneKey: 'graph.a11y.entityTypeOne' | 'graph.a11y.relationshipOne',
    ) => translate(language, count === 1 ? oneKey : manyKey, { count });
    const overview = view?.mode === 'bounded'
      ? translate(language, 'graph.a11y.overview', {
          nodes: translateCount(
            view.visibleNodeCount,
            'graph.a11y.entityTypes',
            'graph.a11y.entityTypeOne',
          ),
          edges: translateCount(
            view.visibleEdgeCount,
            'graph.a11y.relationships',
            'graph.a11y.relationshipOne',
          ),
        })
      : '';
    return translate(language, 'graph.a11y.summary', {
      subject: translatedSubject,
      entities: translateCount(
        ontology.entityTypes.length,
        'graph.a11y.entityTypes',
        'graph.a11y.entityTypeOne',
      ),
      relationships: translateCount(
        ontology.relationships.length,
        'graph.a11y.relationships',
        'graph.a11y.relationshipOne',
      ),
      overview,
    });
  }
  const subject = name ? `${name} ontology graph` : 'Ontology graph';
  const entityTypes = pluralize(ontology.entityTypes.length, 'entity type');
  const relationships = pluralize(ontology.relationships.length, 'relationship');
  const overview = view?.mode === 'bounded'
    ? ` Semantic overview showing ${pluralize(view.visibleNodeCount, 'entity type')} and ${pluralize(view.visibleEdgeCount, 'relationship')}.`
    : '';
  return `${subject}: ${entityTypes}, ${relationships}.${overview} Interactive diagram.`;
}
