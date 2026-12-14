import type {
  RdfNamedNode,
  RdfPatch,
  RdfProjectionLiteral,
  RdfProjectionMap,
  RdfProjectionResource,
  RdfQuad,
  ReadyRdfDocument,
} from '../../types/rdfDocument';
import {
  cloneRdfQuad,
  materializeRdfPatches,
  rdfQuadKey,
} from './dataset';
import { translate } from '../../i18n/translate';
import type { LanguageId } from '../../i18n/types';

const RDFS_SUBCLASS_OF =
  'http://www.w3.org/2000/01/rdf-schema#subClassOf';

function xmlForbiddenCodePoint(value: string): number | null {
  for (const character of value) {
    const codePoint = character.codePointAt(0)!;
    const isAllowed =
      codePoint === 0x09
      || codePoint === 0x0a
      || codePoint === 0x0d
      || (codePoint >= 0x20 && codePoint <= 0xd7ff)
      || (codePoint >= 0xe000 && codePoint <= 0xfffd)
      || (codePoint >= 0x10000 && codePoint <= 0x10ffff);
    if (!isAllowed) return codePoint;
  }
  return null;
}

function appendPatch(
  document: ReadyRdfDocument,
  patch: RdfPatch,
  projection = document.projection,
): ReadyRdfDocument {
  return {
    ...document,
    revision: document.revision + 1,
    projection,
    patches: [...document.patches, patch],
  };
}

function mappedLiteralQuad(
  target: RdfProjectionResource,
  predicateIri: string,
  mapping: RdfProjectionLiteral,
): RdfQuad {
  return {
    subject: { ...target.term },
    predicate: { termType: 'NamedNode', value: predicateIri },
    object: {
      ...mapping.object,
      datatype: { ...mapping.object.datatype },
    },
    graph: { ...mapping.graph },
  };
}

function updateLiteralProjection(
  projection: RdfProjectionMap,
  removal: RdfQuad,
  addition: RdfQuad,
): RdfProjectionMap {
  if (addition.object.termType !== 'Literal') return projection;
  const literalAddition = addition.object;
  const predicate = addition.predicate.value;
  const updateResource = (
    resource: RdfProjectionResource,
  ): RdfProjectionResource => {
    const mapping = resource.literals?.[predicate];
    if (
      !mapping
      || rdfQuadKey(mappedLiteralQuad(resource, predicate, mapping))
        !== rdfQuadKey(removal)
    ) {
      return resource;
    }
    return {
      ...resource,
      literals: {
        ...resource.literals,
        [predicate]: {
          object: {
            ...literalAddition,
            datatype: { ...literalAddition.datatype },
          },
          graph: { ...addition.graph },
        },
      },
    };
  };
  return {
    ...(projection.ontology
      ? { ontology: updateResource(projection.ontology) }
      : {}),
    entities: Object.fromEntries(
      Object.entries(projection.entities).map(([id, resource]) => [
        id,
        updateResource(resource),
      ]),
    ),
    relationships: Object.fromEntries(
      Object.entries(projection.relationships).map(
        ([id, relationship]) => {
          if (!relationship.term) return [id, relationship];
          const updated = updateResource({
            term: relationship.term,
            literals: relationship.literals,
          });
          return [
            id,
            {
              ...relationship,
              ...(updated.literals
                ? { literals: updated.literals }
                : {}),
            },
          ];
        },
      ),
    ),
  };
}

function patchId(document: ReadyRdfDocument): string {
  return `${document.id}:patch:${document.revision + 1}`;
}

export function applyLiteralEdit(
  document: ReadyRdfDocument,
  target: RdfProjectionResource,
  predicateIri: string,
  oldValue: string,
  newValue: string,
  description: string,
  language: LanguageId = 'en',
): ReadyRdfDocument {
  if (oldValue === newValue) return document;
  const forbidden = xmlForbiddenCodePoint(newValue);
  if (forbidden !== null) {
    throw new Error(translate(language, 'rdf.xmlForbidden', {
      context: translate(language, 'rdf.editedLiteral'),
      code: forbidden.toString(16).toUpperCase().padStart(4, '0'),
    }));
  }
  const current = materializeRdfPatches(
    document.originalQuads,
    document.patches,
  );
  const mapping = target.literals?.[predicateIri];
  if (!mapping) {
    const lexicalMatches = current.filter((quad) =>
      quad.subject.termType === 'NamedNode'
      && quad.subject.value === target.term.value
      && quad.predicate.value === predicateIri
      && quad.object.termType === 'Literal'
      && quad.object.value === oldValue
    );
    if (lexicalMatches.length > 1) {
      throw new Error(translate(language, 'rdf.patch.ambiguousLiteral'));
    }
    throw new Error(translate(language, 'rdf.patch.notOneLiteral'));
  }
  if (mapping.object.value !== oldValue) {
    throw new Error(translate(language, 'rdf.patch.notOneLiteral'));
  }
  const currentByKey = new Map(
    current.map((quad) => [rdfQuadKey(quad), quad]),
  );
  const expected = mappedLiteralQuad(target, predicateIri, mapping);
  const matched = currentByKey.get(rdfQuadKey(expected));
  if (!matched) {
    throw new Error(translate(language, 'rdf.patch.literalMissing'));
  }
  const removal = cloneRdfQuad(matched);
  const addition = cloneRdfQuad(removal);
  if (addition.object.termType !== 'Literal') {
    throw new Error(translate(language, 'rdf.patch.notLiteral'));
  }
  addition.object.value = newValue;

  return appendPatch(
    document,
    {
      id: patchId(document),
      description,
      removals: [removal],
      additions: [addition],
    },
    updateLiteralProjection(document.projection, removal, addition),
  );
}

function subclassQuad(
  child: RdfNamedNode,
  parent: RdfNamedNode,
): RdfQuad {
  return {
    subject: { ...child },
    predicate: {
      termType: 'NamedNode',
      value: RDFS_SUBCLASS_OF,
    },
    object: { ...parent },
    graph: { termType: 'DefaultGraph', value: '' },
  };
}

export function applySubclassEdit(
  document: ReadyRdfDocument,
  oldChild: RdfNamedNode,
  oldParent: RdfNamedNode,
  newChild: RdfNamedNode,
  newParent: RdfNamedNode,
  description: string,
  language: LanguageId = 'en',
): ReadyRdfDocument {
  const current = new Map(
    materializeRdfPatches(
      document.originalQuads,
      document.patches,
    ).map((quad) => [rdfQuadKey(quad), quad]),
  );
  const oldQuad = subclassQuad(oldChild, oldParent);
  const existing = current.get(rdfQuadKey(oldQuad));
  if (!existing) {
    throw new Error(translate(language, 'rdf.patch.subclassMissing'));
  }
  const newQuad = subclassQuad(newChild, newParent);
  if (rdfQuadKey(oldQuad) === rdfQuadKey(newQuad)) return document;
  if (current.has(rdfQuadKey(newQuad))) {
    throw new Error(translate(language, 'rdf.patch.subclassExists'));
  }

  return appendPatch(document, {
    id: patchId(document),
    description,
    removals: [cloneRdfQuad(existing)],
    additions: [newQuad],
  });
}

export function applySubclassRemoval(
  document: ReadyRdfDocument,
  child: RdfNamedNode,
  parent: RdfNamedNode,
  description: string,
  language: LanguageId = 'en',
): ReadyRdfDocument {
  const current = new Map(
    materializeRdfPatches(
      document.originalQuads,
      document.patches,
    ).map((quad) => [rdfQuadKey(quad), quad]),
  );
  const expected = subclassQuad(child, parent);
  const existing = current.get(rdfQuadKey(expected));
  if (!existing) {
    throw new Error(translate(language, 'rdf.patch.subclassMissing'));
  }
  return appendPatch(document, {
    id: patchId(document),
    description,
    removals: [cloneRdfQuad(existing)],
    additions: [],
  });
}
