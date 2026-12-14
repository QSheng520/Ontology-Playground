import { useState, useEffect, useRef } from 'react';
import { Download, AlertTriangle, CheckCircle, Upload, Github, FilePlus, Undo2, Redo2 } from 'lucide-react';
import { useDesignerStore } from '../../store/designerStore';
import type { ValidationError } from '../../store/designerStore';
import { useAppStore } from '../../store/appStore';
import {
  serializeToRDF,
  type RdfExportProfile,
} from '../../lib/rdf/serializer';
import { navigate } from '../../lib/router';
import { SubmitCatalogueModal } from './SubmitCatalogueModal';
import type { CatalogueEntry } from '../../types/catalogue';
import type { RdfExportResult } from '../../types/rdfDocument';
import {
  exportRdfDocument,
  isRdfDocumentDirty,
  isSameRdfDocumentRevision,
} from '../../lib/rdf/document';
import { useTranslation } from '../../i18n';

interface DesignerToolbarProps {
  catalogueEntry?: CatalogueEntry | null;
  onNewOntology?: () => void;
}

/**
 * Toolbar buttons — rendered in the designer topbar.
 */
export function DesignerToolbar({
  catalogueEntry,
  onNewOntology,
}: DesignerToolbarProps = {}) {
  const { t, language } = useTranslation();
  const {
    ontology,
    rdfDocument,
    validate,
    resetDraft,
    undo,
    redo,
    _past,
    _future,
  } = useDesignerStore();
  const loadOntology = useAppStore((s) => s.loadOntology);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [rdfExportProfile, setRdfExportProfile] = useState<RdfExportProfile>('playground');
  const [exportError, setExportError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [includeDerivationMetadata, setIncludeDerivationMetadata] =
    useState(false);
  const [lastRdfExport, setLastRdfExport] =
    useState<RdfExportResult | null>(null);
  const exportRequestId = useRef(0);
  const mounted = useRef(true);
  const canUndo = _past.length > 0;
  const canRedo = _future.length > 0;

  const handleValidate = () => {
    validate();
  };

  const handleExportRDF = async () => {
    const errors = validate();
    const requestId = ++exportRequestId.current;
    const ontologyAtStart = ontology;
    const documentAtStart = rdfDocument;
    const isCurrentRequest = () => {
      const activeState = useDesignerStore.getState();
      return mounted.current
        && requestId === exportRequestId.current
        && activeState.ontology === ontologyAtStart
        && isSameRdfDocumentRevision(
          activeState.rdfDocument,
          documentAtStart,
        );
    };
    setExportError(null);
    setIsExporting(true);
    try {
      const sourceExport = rdfDocument
        ? await exportRdfDocument(rdfDocument, {
            includeDerivationMetadata,
          })
        : null;
      if (!isCurrentRequest()) return;
      const content = sourceExport
        ? sourceExport.bytes
        : serializeToRDF(ontology, [], { profile: rdfExportProfile });
      setLastRdfExport(sourceExport);
      const blobPart = typeof content === 'string'
        ? content
        : content.slice().buffer;
      const blob = new Blob([blobPart], { type: 'application/rdf+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const draftSuffix = errors.length > 0 ? '-draft' : '';
      const profileSuffix = rdfExportProfile === 'standards' ? '-owl-shacl' : '';
      const sourceSuffix =
        sourceExport?.kind === 'modified' ? '-derived' : '';
      a.download = `${ontology.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'ontology'}${draftSuffix}${profileSuffix}${sourceSuffix}.rdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      if (!isCurrentRequest()) return;
      setExportError(
        error instanceof Error ? error.message : t('designer.actions.exportFailed'),
      );
    } finally {
      if (isCurrentRequest()) setIsExporting(false);
    }
  };

  useEffect(() => () => {
    mounted.current = false;
    exportRequestId.current += 1;
  }, []);

  useEffect(() => {
    exportRequestId.current += 1;
    setIsExporting(false);
  }, [ontology, rdfDocument?.id, rdfDocument?.revision]);

  const handleLoadInPlayground = () => {
    const errors = validate();
    if (errors.length > 0) return;
    loadOntology(
      ontology,
      [],
      catalogueEntry ?? null,
      rdfDocument,
    );
    navigate({ page: 'home' });
  };

  const handleNewOntology = () => {
    resetDraft();
    onNewOntology?.();
  };

  const handleSubmitToCatalogue = () => {
    if (rdfDocument) {
      setExportError(
        t('designer.actions.submitProjectionOnlyError'),
      );
      return;
    }
    const errors = validate();
    if (errors.length > 0) return;
    setShowSubmitModal(true);
  };

  return (
    <>
      <div className="designer-toolbar">
        <button className="designer-toolbar-btn" onClick={undo} disabled={!canUndo} title={t('designer.actions.undo')}>
          <Undo2 size={14} />
        </button>
        <button className="designer-toolbar-btn" onClick={redo} disabled={!canRedo} title={t('designer.actions.redo')}>
          <Redo2 size={14} />
        </button>
        <div className="designer-toolbar-sep" />
        <button className="designer-toolbar-btn" onClick={handleNewOntology} title={t('designer.actions.newTooltip')}>
          <FilePlus size={14} /> {t('designer.actions.new')}
        </button>
        <button className="designer-toolbar-btn" onClick={handleValidate} title={t('designer.actions.validateTooltip')}>
          <CheckCircle size={14} /> {t('designer.actions.validate')}
        </button>
        <div className="designer-toolbar-sep" />
        {!rdfDocument && (
          <select
            aria-label={t('designer.actions.exportProfile')}
            className="designer-toolbar-select"
            title={t('designer.actions.exportProfile')}
            value={rdfExportProfile}
            onChange={(event) => {
              const profile = event.target.value;
              if (profile === 'playground' || profile === 'standards') {
                setRdfExportProfile(profile);
              }
            }}
          >
            <option value="playground">{t('designer.actions.profilePlayground')}</option>
            <option value="standards">{t('designer.actions.profileStandards')}</option>
          </select>
        )}
        {rdfDocument && (
          <label
            title={t('designer.actions.provenanceTooltip')}
            style={{ alignItems: 'center', display: 'flex', fontSize: 11, gap: 4 }}
          >
            <input
              type="checkbox"
              checked={includeDerivationMetadata}
              onChange={(event) =>
                setIncludeDerivationMetadata(event.target.checked)}
            />
            {t('designer.actions.addProvenance')}
          </label>
        )}
        <button
          className="designer-toolbar-btn"
          onClick={() => void handleExportRDF()}
          disabled={isExporting}
          title={rdfDocument
            ? t('designer.actions.exportCompleteTooltip')
            : t('designer.actions.exportRdfTooltip')}
        >
          <Download size={14} />
          {isExporting
            ? t('designer.actions.preparing')
            : rdfDocument
              ? includeDerivationMetadata
                ? t('designer.actions.exportDerived')
                : isRdfDocumentDirty(rdfDocument)
                ? t('designer.actions.exportModified')
                : t('designer.actions.exportOriginal')
              : t('designer.actions.exportRdf')}
        </button>
        <button className="designer-toolbar-btn" onClick={handleLoadInPlayground} title={t('designer.actions.loadInPlayground')}>
          <Upload size={14} /> {t('designer.actions.loadInPlayground')}
        </button>
        <button
          className="designer-toolbar-btn submit"
          onClick={handleSubmitToCatalogue}
          disabled={Boolean(rdfDocument)}
          title={rdfDocument
            ? t('designer.actions.submitUnsupportedTooltip')
            : t('designer.actions.submitTooltip')}
        >
          <Github size={14} /> {t('designer.actions.submit')}
        </button>
      </div>

      {exportError && (
        <div role="alert" className="designer-import-error">
          {exportError}
        </div>
      )}
      {lastRdfExport && (
        <div className="designer-import-error" role="status">
          {t('designer.actions.exportSummary', {
            kind: t(lastRdfExport.kind === 'modified'
              ? 'designer.actions.kind.modified'
              : 'designer.actions.kind.original'),
            source: lastRdfExport.sourceTripleCount.toLocaleString(
              language === 'zh' ? 'zh-CN' : 'en',
            ),
            exported: lastRdfExport.exportedTripleCount.toLocaleString(
              language === 'zh' ? 'zh-CN' : 'en',
            ),
            patches: lastRdfExport.patchCount.toLocaleString(
              language === 'zh' ? 'zh-CN' : 'en',
            ),
            provenance: t(lastRdfExport.derivationMetadataIncluded
              ? 'designer.actions.provenanceIncluded'
              : 'designer.actions.provenanceNotIncluded'),
          })}
        </div>
      )}

      {showSubmitModal && (
        <SubmitCatalogueModal onClose={() => setShowSubmitModal(false)} />
      )}
    </>
  );
}

/**
 * Validation feedback — rendered in the sidebar.
 */
export function DesignerValidation() {
  const { t, language } = useTranslation();
  const validationErrors = useDesignerStore((s) => s.validationErrors);
  const lastValidatedAt = useDesignerStore((s) => s._lastValidatedAt);
  const [showSuccess, setShowSuccess] = useState(false);

  // Re-localize existing validation messages when the UI language changes.
  useEffect(() => {
    if (useDesignerStore.getState().validationErrors.length > 0) {
      useDesignerStore.getState().refreshValidation();
    }
  }, [language]);

  // Show success banner for 3 seconds when validation runs with 0 errors
  useEffect(() => {
    if (lastValidatedAt > 0 && validationErrors.length === 0) {
      setShowSuccess(true);
      const timer = setTimeout(() => setShowSuccess(false), 3000);
      return () => clearTimeout(timer);
    }
    setShowSuccess(false);
  }, [lastValidatedAt, validationErrors.length]);

  if (validationErrors.length === 0) {
    if (!showSuccess) return null;
    return (
      <div className="designer-validation-success">
        <div className="designer-validation-header" style={{ color: 'var(--ms-green, #16c60c)' }}>
          <CheckCircle size={14} /> {t('designer.actions.validationSuccess')}
        </div>
      </div>
    );
  }

  return (
    <div className="designer-validation-errors">
      <div className="designer-validation-header">
        <AlertTriangle size={14} /> {t(
          validationErrors.length === 1
            ? 'designer.actions.issuesOne'
            : 'designer.actions.issuesOther',
          { count: validationErrors.length },
        )}
      </div>
      <ul>
        {validationErrors.map((err, i) => (
          <li key={i}>
            <ErrorItem error={err} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ErrorItem({ error }: { error: ValidationError }) {
  const selectEntity = useDesignerStore((s) => s.selectEntity);
  const selectRelationship = useDesignerStore((s) => s.selectRelationship);

  const handleClick = () => {
    if (error.entityId) {
      selectEntity(error.entityId);
    } else if (error.relationshipId) {
      selectRelationship(error.relationshipId);
    }
  };

  const isClickable = error.entityId || error.relationshipId;

  return (
    <span
      className={isClickable ? 'designer-error-link' : ''}
      onClick={isClickable ? handleClick : undefined}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={isClickable ? (e) => { if (e.key === 'Enter') handleClick(); } : undefined}
    >
      {error.message}
    </span>
  );
}
