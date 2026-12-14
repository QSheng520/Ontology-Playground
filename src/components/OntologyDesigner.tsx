import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useDesignerStore } from '../store/designerStore';
import { useAppStore, themeClass } from '../store/appStore';
import { navigate } from '../lib/router';
import { loadCatalogueEntry } from '../lib/catalogue';
import {
  canEditLiteral,
  createCatalogueRdfDocumentReference,
  ensureRdfDocumentReady,
  rdfDocumentStatementCount,
} from '../lib/rdf/document';
import { EntityForm, RelationshipForm, DesignerPreview, DesignerToolbar, DesignerValidation, TemplatePicker } from './designer';
import type { Route } from '../lib/router';
import type { CatalogueEntry } from '../types/catalogue';
import {
  getOntologyDesignerScaleError,
} from '../lib/ontologyScale';
import { SourceFidelityNote } from './SourceFidelityNote';
import { translate, useTranslation } from '../i18n';

interface OntologyDesignerProps {
  route: Route & { page: 'designer' };
}

export function OntologyDesigner({ route }: OntologyDesignerProps) {
  const { t, language } = useTranslation();
  const {
    ontology,
    rdfDocument,
    mutationError,
    clearMutationError,
    setOntologyName,
    setOntologyDescription,
    loadDraft,
    undo,
    redo,
  } = useDesignerStore();
  const theme = useAppStore((s) => s.theme);
  const currentCatalogueEntry = useAppStore(
    (s) => s.currentCatalogueEntry,
  );
  const isEmpty = ontology.entityTypes.length === 0 && ontology.relationships.length === 0;
  const canEditOntologyName = !rdfDocument || canEditLiteral(
    rdfDocument,
    rdfDocument.projection.ontology,
    'http://www.w3.org/2000/01/rdf-schema#label',
    ontology.name,
  );
  const canEditOntologyDescription = !rdfDocument || canEditLiteral(
    rdfDocument,
    rdfDocument.projection.ontology,
    'http://www.w3.org/2000/01/rdf-schema#comment',
    ontology.description,
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [routeCatalogueEntry, setRouteCatalogueEntry] =
    useState<CatalogueEntry | null>(null);
  const [designerContextCleared, setDesignerContextCleared] =
    useState(false);
  const routeLoadGeneration = useRef(0);
  const editingCatalogueEntry = route.ontologyId
    ? routeCatalogueEntry
    : designerContextCleared
      ? null
      : currentCatalogueEntry;
  const clearDesignerCatalogueContext = () => {
    routeLoadGeneration.current += 1;
    setRouteCatalogueEntry(null);
    setDesignerContextCleared(true);
  };

  // Keyboard shortcuts: Cmd/Ctrl+Z → undo, Cmd/Ctrl+Shift+Z → redo
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod || e.key !== 'z') return;
      e.preventDefault();
      if (e.shiftKey) {
        redo();
      } else {
        undo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  // Load existing ontology into the designer when editing via /#/designer/<id>
  useEffect(() => {
    const generation = routeLoadGeneration.current + 1;
    routeLoadGeneration.current = generation;
    if (!route.ontologyId) {
      setRouteCatalogueEntry(null);
      setDesignerContextCleared(false);
      return;
    }
    const id = route.ontologyId;
    const draftAtStart = useDesignerStore.getState().ontology;
    let cancelled = false;
    const isCurrentLoad = () =>
      !cancelled
      && routeLoadGeneration.current === generation
      && useDesignerStore.getState().ontology === draftAtStart;
    setRouteCatalogueEntry(null);
    setLoadError(null);

    void (async () => {
      try {
        const entry = await loadCatalogueEntry(id);
        if (!isCurrentLoad()) return;
        const scaleError = getOntologyDesignerScaleError(
          entry.ontology,
          entry.name,
          useAppStore.getState().language,
        );
        if (scaleError) {
          setLoadError(scaleError);
          return;
        }
        const reference = createCatalogueRdfDocumentReference(entry);
        const document = reference
          ? await ensureRdfDocumentReady(reference)
          : null;
        if (!isCurrentLoad()) return;
        setRouteCatalogueEntry(entry);
        loadDraft(entry.ontology, document);
      } catch (error) {
        if (isCurrentLoad()) {
          setLoadError(
            error instanceof Error
              ? error.message
              : translate(
                useAppStore.getState().language,
                'designer.loadFailed',
              ),
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [route.ontologyId, loadDraft]);

  return (
    <div className={`designer-page ${themeClass(theme)}`}>
      {/* Top bar */}
      <div className="designer-topbar">
        <button className="designer-back-btn" onClick={() => navigate({ page: 'home' })}>
          <ArrowLeft size={16} /> {t('common.back')}
        </button>
        <div className="designer-meta-fields">
          <input
            className="designer-meta-name"
            type="text"
            value={ontology.name}
            onChange={(e) => setOntologyName(e.target.value)}
            placeholder={t('designer.namePlaceholder')}
            disabled={!canEditOntologyName}
            title={!canEditOntologyName
              ? t('designer.nameLockedTitle')
              : undefined}
          />
          <input
            className="designer-meta-desc"
            type="text"
            value={ontology.description}
            onChange={(e) => setOntologyDescription(e.target.value)}
            placeholder={t('common.description')}
            disabled={!canEditOntologyDescription}
            title={!canEditOntologyDescription
              ? t('designer.descriptionLockedTitle')
              : undefined}
          />
        </div>
        <DesignerToolbar
          catalogueEntry={editingCatalogueEntry}
          onNewOntology={clearDesignerCatalogueContext}
        />
      </div>
      {loadError && <div role="alert" className="designer-import-error">{loadError}</div>}
      {mutationError && (
        <div role="alert" className="designer-import-error">
          {mutationError}{' '}
          <button type="button" onClick={clearMutationError}>{t('designer.dismiss')}</button>
        </div>
      )}
      {rdfDocument && (
        <SourceFidelityNote className="designer-source-fidelity-note">
          <strong>{t('designer.completeMode')}</strong>{' '}
          {t('designer.completeMode.a')}
          {editingCatalogueEntry?.name ?? ontology.name}
          {t('designer.completeMode.b')}
          {' '}{t('designer.sourceHash')} <code>{rdfDocument.source.hash}</code>
          {t('designer.sourceStats', {
            source: rdfDocument.originalQuads.length.toLocaleString(
              language === 'zh' ? 'zh-CN' : 'en',
            ),
            current: rdfDocumentStatementCount(rdfDocument).toLocaleString(
              language === 'zh' ? 'zh-CN' : 'en',
            ),
            patches: rdfDocument.patches.length.toLocaleString(
              language === 'zh' ? 'zh-CN' : 'en',
            ),
          })}
        </SourceFidelityNote>
      )}

      {/* Split pane */}
      <div className="designer-split">
        {/* Left: editor forms */}
        <div className="designer-sidebar">
          {isEmpty && !rdfDocument && (
            <TemplatePicker
              onTemplateSelected={clearDesignerCatalogueContext}
            />
          )}
          <DesignerValidation />
          <EntityForm />
          <RelationshipForm />
        </div>

        {/* Right: live preview */}
        <DesignerPreview
          onOntologyReplaced={clearDesignerCatalogueContext}
        />
      </div>
    </div>
  );
}
