import type {
  EntityType,
  Ontology,
  OntologyRdfMetadata,
  PreservedSourceFeature,
  Property,
  Relationship,
  RelationshipAttribute,
} from '../data/ontology';
import { translate } from '../i18n/translate';
import type { LanguageId, TranslationParams } from '../i18n/types';

const PROPERTY_TYPES: readonly Property['type'][] = [
  'string',
  'integer',
  'decimal',
  'double',
  'date',
  'datetime',
  'boolean',
  'enum',
];

const CARDINALITIES: readonly Relationship['cardinality'][] = [
  'one-to-one',
  'one-to-many',
  'many-to-one',
  'many-to-many',
];

const RELATIONSHIP_KINDS: readonly NonNullable<Relationship['kind']>[] = [
  'association',
  'subclass',
];

const PRESERVED_SOURCE_FEATURES: readonly PreservedSourceFeature[] = [
  'owlImports',
  'shacl',
];

export interface OntologySchemaIssue {
  path: string;
  message: string;
}

export interface OntologySchemaOptions {
  defaultEntityColors?: readonly string[];
  language?: LanguageId;
}

export interface OntologySchemaResult {
  ontology: Ontology | null;
  issues: OntologySchemaIssue[];
}

type SchemaExpectationKey =
  | 'schema.issue.string'
  | 'schema.issue.optionalString'
  | 'schema.issue.array'
  | 'schema.issue.optionalArray'
  | 'schema.issue.object'
  | 'schema.issue.optionalObject'
  | 'schema.issue.optionalBoolean'
  | 'schema.issue.nonEmptyString'
  | 'schema.issue.optionalStringArray'
  | 'schema.issue.oneOf'
  | 'schema.issue.optionalOneOf'
  | 'schema.issue.arrayOf';

type PendingSchemaIssue = {
  path: string;
  expectationKey: SchemaExpectationKey;
  params?: TranslationParams;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function addIssue(
  issues: PendingSchemaIssue[],
  path: string,
  expectationKey: SchemaExpectationKey,
  params?: TranslationParams,
): void {
  issues.push({ path, expectationKey, params });
}

function finalizeIssues(
  issues: readonly PendingSchemaIssue[],
  language: LanguageId,
): OntologySchemaIssue[] {
  return issues.map(({ path, expectationKey, params }) => ({
    path,
    message: translate(language, 'schema.issue.message', {
      path,
      expectation: translate(language, expectationKey, params),
    }),
  }));
}

function readString(
  record: Record<string, unknown>,
  key: string,
  path: string,
  issues: PendingSchemaIssue[],
  defaultValue?: string,
): string {
  const value = record[key];
  if (value === undefined && defaultValue !== undefined) {
    return defaultValue;
  }
  if (typeof value !== 'string') {
    addIssue(issues, path, 'schema.issue.string');
    return defaultValue ?? '';
  }
  return value;
}

function readOptionalString(
  record: Record<string, unknown>,
  key: string,
  path: string,
  issues: PendingSchemaIssue[],
): string | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    addIssue(issues, path, 'schema.issue.optionalString');
    return undefined;
  }
  return value;
}

function readStringArray(
  record: Record<string, unknown>,
  key: string,
  path: string,
  issues: PendingSchemaIssue[],
): string[] {
  const value = record[key];
  if (!Array.isArray(value)) {
    addIssue(issues, path, 'schema.issue.array');
    return [];
  }
  return value.map((item, index) => {
    if (typeof item !== 'string') {
      addIssue(issues, `${path}[${index}]`, 'schema.issue.string');
      return '';
    }
    return item;
  });
}

function isAllowedValue<T extends string>(
  value: unknown,
  allowedValues: readonly T[],
): value is T {
  return typeof value === 'string'
    && allowedValues.some((allowedValue) => allowedValue === value);
}

function readEnum<T extends string>(
  record: Record<string, unknown>,
  key: string,
  path: string,
  allowedValues: readonly T[],
  fallback: T,
  issues: PendingSchemaIssue[],
): T {
  const value = record[key];
  if (!isAllowedValue(value, allowedValues)) {
    addIssue(issues, path, 'schema.issue.oneOf', {
      values: allowedValues.join(', '),
    });
    return fallback;
  }
  return value;
}

function readOptionalEnum<T extends string>(
  record: Record<string, unknown>,
  key: string,
  path: string,
  allowedValues: readonly T[],
  issues: PendingSchemaIssue[],
): T | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (!isAllowedValue(value, allowedValues)) {
    addIssue(issues, path, 'schema.issue.optionalOneOf', {
      values: allowedValues.join(', '),
    });
    return undefined;
  }
  return value;
}

function parseProperty(
  value: unknown,
  path: string,
  issues: PendingSchemaIssue[],
): Property {
  if (!isRecord(value)) {
    addIssue(issues, path, 'schema.issue.object');
    return { name: '', type: 'string' };
  }

  const property: Property = {
    name: readString(value, 'name', `${path}.name`, issues),
    type: readEnum(
      value,
      'type',
      `${path}.type`,
      PROPERTY_TYPES,
      'string',
      issues,
    ),
  };

  if (value.isIdentifier !== undefined) {
    if (typeof value.isIdentifier === 'boolean') {
      property.isIdentifier = value.isIdentifier;
    } else {
      addIssue(issues, `${path}.isIdentifier`, 'schema.issue.optionalBoolean');
    }
  }

  const unit = readOptionalString(value, 'unit', `${path}.unit`, issues);
  if (unit !== undefined) property.unit = unit;

  const description = readOptionalString(
    value,
    'description',
    `${path}.description`,
    issues,
  );
  if (description !== undefined) property.description = description;

  if (value.values !== undefined) {
    if (!Array.isArray(value.values)) {
      addIssue(issues, `${path}.values`, 'schema.issue.optionalStringArray');
    } else {
      const enumValues: string[] = [];
      value.values.forEach((enumValue, index) => {
        if (typeof enumValue === 'string') {
          enumValues.push(enumValue);
        } else {
          addIssue(issues, `${path}.values[${index}]`, 'schema.issue.string');
        }
      });
      property.values = enumValues;
    }
  }

  return property;
}

function parseEntity(
  value: unknown,
  index: number,
  defaultColors: readonly string[],
  issues: PendingSchemaIssue[],
): EntityType {
  const path = `entityTypes[${index}]`;
  if (!isRecord(value)) {
    addIssue(issues, path, 'schema.issue.object');
    return {
      id: '',
      name: '',
      description: '',
      properties: [],
      icon: '📦',
      color: defaultColors[index % defaultColors.length] ?? '',
    };
  }

  let properties: Property[] = [];
  if (!Array.isArray(value.properties)) {
    addIssue(issues, `${path}.properties`, 'schema.issue.array');
  } else {
    properties = value.properties.map((property, propertyIndex) =>
      parseProperty(property, `${path}.properties[${propertyIndex}]`, issues)
    );
  }

  let color: string;
  if (value.color === undefined || value.color === '') {
    color = defaultColors[index % defaultColors.length] ?? '';
    if (!color) {
      addIssue(issues, `${path}.color`, 'schema.issue.nonEmptyString');
    }
  } else if (typeof value.color === 'string') {
    color = value.color;
  } else {
    addIssue(issues, `${path}.color`, 'schema.issue.optionalString');
    color = defaultColors[index % defaultColors.length] ?? '';
  }

  return {
    id: readString(value, 'id', `${path}.id`, issues),
    name: readString(value, 'name', `${path}.name`, issues),
    description: readString(
      value,
      'description',
      `${path}.description`,
      issues,
      '',
    ),
    properties,
    icon: readString(value, 'icon', `${path}.icon`, issues, '📦'),
    color,
  };
}

function parseRelationshipAttribute(
  value: unknown,
  path: string,
  issues: PendingSchemaIssue[],
): RelationshipAttribute {
  if (!isRecord(value)) {
    addIssue(issues, path, 'schema.issue.object');
    return { name: '', type: '' };
  }

  return {
    name: readString(value, 'name', `${path}.name`, issues),
    type: readString(value, 'type', `${path}.type`, issues),
  };
}

function parseRelationship(
  value: unknown,
  index: number,
  issues: PendingSchemaIssue[],
): Relationship {
  const path = `relationships[${index}]`;
  if (!isRecord(value)) {
    addIssue(issues, path, 'schema.issue.object');
    return {
      id: '',
      name: '',
      from: '',
      to: '',
      cardinality: 'one-to-many',
    };
  }

  const relationship: Relationship = {
    id: readString(value, 'id', `${path}.id`, issues),
    name: readString(value, 'name', `${path}.name`, issues),
    from: readString(value, 'from', `${path}.from`, issues),
    to: readString(value, 'to', `${path}.to`, issues),
    cardinality: readEnum(
      value,
      'cardinality',
      `${path}.cardinality`,
      CARDINALITIES,
      'one-to-many',
      issues,
    ),
  };

  const kind = readOptionalEnum(
    value,
    'kind',
    `${path}.kind`,
    RELATIONSHIP_KINDS,
    issues,
  );
  if (kind !== undefined) relationship.kind = kind;

  const description = readOptionalString(
    value,
    'description',
    `${path}.description`,
    issues,
  );
  if (description !== undefined) relationship.description = description;

  if (value.attributes !== undefined) {
    if (!Array.isArray(value.attributes)) {
      addIssue(issues, `${path}.attributes`, 'schema.issue.optionalArray');
    } else {
      relationship.attributes = value.attributes.map((attribute, attributeIndex) =>
        parseRelationshipAttribute(
          attribute,
          `${path}.attributes[${attributeIndex}]`,
          issues,
        )
      );
    }
  }

  return relationship;
}

function parseRdfMetadata(
  value: unknown,
  issues: PendingSchemaIssue[],
): OntologyRdfMetadata | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) {
    addIssue(issues, 'rdfMetadata', 'schema.issue.optionalObject');
    return undefined;
  }

  const preservedSourceFeatures = readStringArray(
    value,
    'preservedSourceFeatures',
    'rdfMetadata.preservedSourceFeatures',
    issues,
  ).filter((feature): feature is PreservedSourceFeature => {
    if (isAllowedValue(feature, PRESERVED_SOURCE_FEATURES)) return true;
    addIssue(
      issues,
      'rdfMetadata.preservedSourceFeatures',
      'schema.issue.arrayOf',
      { values: PRESERVED_SOURCE_FEATURES.join(', ') },
    );
    return false;
  });

  const metadata: OntologyRdfMetadata = {
    imports: readStringArray(
      value,
      'imports',
      'rdfMetadata.imports',
      issues,
    ),
    preservedSourceFeatures,
  };
  const optionalFields = [
    'ontologyIri',
    'versionIri',
    'versionInfo',
    'license',
  ] as const;
  for (const field of optionalFields) {
    const fieldValue = readOptionalString(
      value,
      field,
      `rdfMetadata.${field}`,
      issues,
    );
    if (fieldValue !== undefined) metadata[field] = fieldValue;
  }
  return metadata;
}

export function parseOntologyValue(
  value: unknown,
  options: OntologySchemaOptions = {},
): OntologySchemaResult {
  const language = options.language ?? 'en';
  const issues: PendingSchemaIssue[] = [];
  if (!isRecord(value)) {
    addIssue(issues, 'ontology', 'schema.issue.object');
    return { ontology: null, issues: finalizeIssues(issues, language) };
  }

  const defaultColors = options.defaultEntityColors ?? [];

  let entityTypes: EntityType[] = [];
  if (!Array.isArray(value.entityTypes)) {
    addIssue(issues, 'entityTypes', 'schema.issue.array');
  } else {
    entityTypes = value.entityTypes.map((entity, index) =>
      parseEntity(entity, index, defaultColors, issues)
    );
  }

  let relationships: Relationship[] = [];
  if (!Array.isArray(value.relationships)) {
    addIssue(issues, 'relationships', 'schema.issue.array');
  } else {
    relationships = value.relationships.map((relationship, index) =>
      parseRelationship(relationship, index, issues)
    );
  }

  const ontology: Ontology = {
    name: readString(value, 'name', 'name', issues),
    description: readString(
      value,
      'description',
      'description',
      issues,
      '',
    ),
    entityTypes,
    relationships,
  };
  const rdfMetadata = parseRdfMetadata(value.rdfMetadata, issues);
  if (rdfMetadata) ontology.rdfMetadata = rdfMetadata;

  return {
    ontology: issues.length === 0 ? ontology : null,
    issues: finalizeIssues(issues, language),
  };
}
