import type { Ontology } from '../data/ontology';
import { translate } from '../i18n/translate';
import type { LanguageId } from '../i18n/types';

export interface ValidationError {
  message: string;
  entityId?: string;
  relationshipId?: string;
}

const FABRIC_IQ_NAME_RE = /^[A-Za-z0-9]([A-Za-z0-9_-]{0,24}[A-Za-z0-9])?$/;

export function isValidFabricIQName(name: string): boolean {
  return FABRIC_IQ_NAME_RE.test(name);
}

export function fabricIQNameError(
  kind: string,
  name: string,
  language: LanguageId = 'en',
): string | null {
  if (!name) return null;
  const kindLabel = language === 'en'
    ? kind
    : translate(
        language,
        kind === 'Entity type' ? 'validation.entityKind' : 'validation.propertyKind',
      );
  if (name.length > 26) {
    return translate(language, 'validation.nameTooLong', { kind: kindLabel, name });
  }
  if (!/^[A-Za-z0-9]/.test(name)) {
    return translate(language, 'validation.nameMustStart', { kind: kindLabel, name });
  }
  if (!/[A-Za-z0-9]$/.test(name)) {
    return translate(language, 'validation.nameMustEnd', { kind: kindLabel, name });
  }
  if (!FABRIC_IQ_NAME_RE.test(name)) {
    return translate(language, 'validation.nameChars', { kind: kindLabel, name });
  }
  return null;
}

export function validateOntology(
  ontology: Ontology,
  language: LanguageId = 'en',
): ValidationError[] {
  const errors: ValidationError[] = [];
  if (ontology.entityTypes.length === 0) {
    errors.push({ message: translate(language, 'validation.noEntities') });
  }
  const entityIds = new Set<string>();
  const propNameTypeMap = new Map<string, { type: string; entityName: string }>();
  for (const e of ontology.entityTypes) {
    const label = e.name || translate(language, 'validation.unnamedEntity');
    if (!e.id) {
      errors.push({
        message: translate(language, 'validation.missingId', { label }),
        entityId: e.id,
      });
    } else if (entityIds.has(e.id)) {
      errors.push({
        message: translate(language, 'validation.duplicateEntityId', { id: e.id }),
        entityId: e.id,
      });
    } else {
      entityIds.add(e.id);
    }
    if (!e.name) {
      errors.push({
        message: translate(language, 'validation.noEntityName'),
        entityId: e.id,
      });
    }
    const nameErr = fabricIQNameError('Entity type', e.name, language);
    if (nameErr) errors.push({ message: nameErr, entityId: e.id });
    if (!e.properties.some((p) => p.isIdentifier)) {
      errors.push({
        message: translate(language, 'validation.noIdentifier', { label }),
        entityId: e.id,
      });
    }
    for (const p of e.properties) {
      if (p.isIdentifier && p.type !== 'string' && p.type !== 'integer') {
        errors.push({
          message: translate(language, 'validation.identifierType', {
            property: p.name,
            label,
          }),
          entityId: e.id,
        });
      }
      if (p.name) {
        const propNameErr = fabricIQNameError('Property', p.name, language);
        if (propNameErr) errors.push({ message: propNameErr, entityId: e.id });
        const existing = propNameTypeMap.get(p.name);
        if (existing && existing.type !== p.type) {
          errors.push({
            message: translate(language, 'validation.propertyTypeMismatch', {
              property: p.name,
              type: p.type,
              label,
              existingType: existing.type,
              existingEntity: existing.entityName,
            }),
            entityId: e.id,
          });
        } else if (!existing) {
          propNameTypeMap.set(p.name, { type: p.type, entityName: label });
        }
      }
    }
  }
  const graphElementIds = new Set(entityIds);
  for (const r of ontology.relationships) {
    const label = r.name || translate(language, 'validation.unnamedRelationship');
    if (!r.id) {
      errors.push({
        message: translate(language, 'validation.missingId', { label }),
        relationshipId: r.id,
      });
    } else if (graphElementIds.has(r.id)) {
      const message = entityIds.has(r.id)
        ? translate(language, 'validation.entityRelationshipIdConflict', { id: r.id })
        : translate(language, 'validation.duplicateRelationshipId', { id: r.id });
      errors.push({ message, relationshipId: r.id });
    } else {
      graphElementIds.add(r.id);
    }
    if (!entityIds.has(r.from)) {
      errors.push({
        message: translate(language, 'validation.missingSource', {
          label,
          from: r.from || translate(language, 'validation.noneValue'),
        }),
        relationshipId: r.id,
      });
    }
    if (!entityIds.has(r.to)) {
      errors.push({
        message: translate(language, 'validation.missingTarget', {
          label,
          to: r.to || translate(language, 'validation.noneValue'),
        }),
        relationshipId: r.id,
      });
    }
  }
  return errors;
}

// Designer drafts allow unnamed properties while editing; generated definitions do not.
export function validateGeneratedOntology(
  ontology: Ontology,
  language: LanguageId = 'en',
): ValidationError[] {
  const errors = validateOntology(ontology, language);
  for (const entity of ontology.entityTypes) {
    const propertyNames = new Set<string>();
    for (const property of entity.properties) {
      if (!property.name) {
        errors.push({
          message: translate(language, 'validation.generated.emptyProperty', {
            entity: entity.name,
          }),
          entityId: entity.id,
        });
      } else if (propertyNames.has(property.name)) {
        errors.push({
          message: translate(language, 'validation.generated.duplicateProperty', {
            property: property.name,
            entity: entity.name,
          }),
          entityId: entity.id,
        });
      }
      propertyNames.add(property.name);
    }
  }
  return errors;
}
