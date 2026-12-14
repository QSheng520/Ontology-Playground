import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Sparkles, Send, Loader2, Check, AlertCircle, Edit3, Mic, MicOff } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { validateGeneratedOntology } from '../lib/ontologyValidation';
import type { ValidationError } from '../store/designerStore';
import type { Ontology } from '../data/ontology';
import { buildApiUrl } from '../lib/api';
import {
  GENERATION_TIMEOUT_MS,
  MAX_DESCRIPTION_LENGTH,
  generationRequestError,
  matchesGenerationConnector,
  parseGenerationConnector,
  type GenerationConnector,
} from '../lib/generationConnector';
import {
  parseOntologyValue,
  type OntologySchemaIssue,
} from '../lib/ontologySchema';
import { translate, useTranslation } from '../i18n';
import type { LanguageId } from '../i18n/types';

/** Errors carrying a message that is already user-facing and localized. */
class BuilderUserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BuilderUserFacingError';
  }
}

// Web Speech API types
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

interface NLBuilderModalProps {
  onClose: () => void;
}

type Step = 'input' | 'loading' | 'preview' | 'error';

const MAX_DISPLAYED_VALIDATION_ERRORS = 5;
const DEFAULT_ENTITY_COLORS = [
  '#0078D4',
  '#107C10',
  '#5C2D91',
  '#FFB900',
  '#D83B01',
  '#00A9E0',
  '#8764B8',
  '#00B294',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function formatErrors(
  prefixKey: 'nlBuilder.invalidStructure' | 'nlBuilder.validationFailed',
  errors: readonly (ValidationError | OntologySchemaIssue)[],
  language: LanguageId,
): string {
  const shown = errors.slice(0, MAX_DISPLAYED_VALIDATION_ERRORS).map((e) => `• ${e.message}`);
  const remaining = errors.length - shown.length;
  const suffix = remaining > 0
    ? `\n${translate(language, 'nlBuilder.andMore', { count: remaining })}`
    : '';
  return `${translate(language, prefixKey)}:\n${shown.join('\n')}${suffix}`;
}

function parseBuilderOntology(
  value: unknown,
  language: LanguageId,
): Ontology {
  const result = parseOntologyValue(value, {
    defaultEntityColors: DEFAULT_ENTITY_COLORS,
    language,
  });
  if (!result.ontology) {
    throw new BuilderUserFacingError(formatErrors(
      'nlBuilder.invalidStructure',
      result.issues,
      language,
    ));
  }
  return result.ontology;
}

function formatValidationErrors(
  errors: ValidationError[],
  language: LanguageId,
): string {
  return formatErrors('nlBuilder.validationFailed', errors, language);
}

export function NLBuilderModal({ onClose }: NLBuilderModalProps) {
  const { t, language } = useTranslation();
  const [description, setDescription] = useState('');
  const [step, setStep] = useState<Step>('input');
  const [generatedOntology, setGeneratedOntology] = useState<Ontology | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editedJson, setEditedJson] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const shouldKeepListeningRef = useRef(false);
  const [connector, setConnector] = useState<GenerationConnector | null>(null);
  const [connectorError, setConnectorError] = useState<string | null>(null);
  const [connectorReload, setConnectorReload] = useState(0);
  const [consent, setConsent] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const requestVersion = useRef(0);

  const cancelRequest = () => {
    requestVersion.current += 1;
    requestRef.current?.abort();
    requestRef.current = null;
  };

  useEffect(() => {
    const controller = new AbortController();
    const version = ++requestVersion.current;
    requestRef.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, GENERATION_TIMEOUT_MS);
    void (async () => {
      try {
        const response = await fetch(buildApiUrl('generation-connector'), {
          credentials: 'include',
          headers: { 'X-Ontology-Request': 'generate' },
          cache: 'no-store',
          signal: controller.signal,
        });
        if (requestVersion.current !== version) return;
        if (response.status !== 200) {
          throw new BuilderUserFacingError(
            generationRequestError(
              response.status,
              useAppStore.getState().language,
            ),
          );
        }
        const metadata = parseGenerationConnector(await response.json());
        if (requestVersion.current === version && !controller.signal.aborted) setConnector(metadata);
      } catch (err) {
        if (requestVersion.current !== version || (controller.signal.aborted && !timedOut)) return;
        const language = useAppStore.getState().language;
        setConnectorError(timedOut
          ? translate(language, 'nlBuilder.connectorTimedOut')
          : err instanceof BuilderUserFacingError
            ? err.message
            : err instanceof Error && err.message.startsWith('Generation connector configuration')
              ? translate(language, 'nlBuilder.connectorConfigInvalid')
              : translate(language, 'nlBuilder.connectorLoadFailed'));
      } finally {
        clearTimeout(timeout);
      }
    })();
    return () => {
      requestVersion.current += 1;
      requestRef.current?.abort();
      clearTimeout(timeout);
      shouldKeepListeningRef.current = false;
      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      }
      recognitionRef.current = null;
    };
  }, [connectorReload]);

  const reloadConnector = () => {
    cancelRequest();
    setConnector(null);
    setConsent(false);
    setConnectorError(null);
    setError(null);
    setStep('input');
    setConnectorReload(value => value + 1);
  };
  
  const loadOntology = useAppStore((state) => state.loadOntology);

  // Check for speech recognition support
  useEffect(() => {
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    setVoiceSupported(!!SpeechRecognitionAPI);
  }, []);

  const startRecording = () => {
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setVoiceError(t('nlBuilder.voice.notSupported'));
      return;
    }

    setVoiceError(null);
    shouldKeepListeningRef.current = true;
    setIsRecording(true);
    
    const createRecognition = () => {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = false; // Use non-continuous mode and restart manually
      recognition.interimResults = false; // Only get final results
      recognition.lang = language === 'zh' ? 'zh-CN' : 'en-US';

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        if (!shouldKeepListeningRef.current) return;
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setDescription(prev => prev + transcript + ' ');
        }
      };

      recognition.onerror = (event) => {
        if (!shouldKeepListeningRef.current) return;
        const errorEvent = event as Event & { error?: string };
        
        // Handle specific errors
        if (errorEvent.error === 'network') {
          setVoiceError(t('nlBuilder.voice.network'));
          shouldKeepListeningRef.current = false;
          setIsRecording(false);
          return;
        }
        
        if (errorEvent.error === 'service-not-allowed' || errorEvent.error === 'not-allowed') {
          setVoiceError(t('nlBuilder.voice.micDenied'));
          shouldKeepListeningRef.current = false;
          setIsRecording(false);
          return;
        }
        
        // Don't stop on no-speech, just restart
        if (errorEvent.error === 'no-speech' && shouldKeepListeningRef.current) {
          setTimeout(() => {
            if (shouldKeepListeningRef.current) {
              recognitionRef.current = createRecognition();
            }
          }, 100);
          return;
        }
        
        if (errorEvent.error !== 'aborted') {
          setVoiceError(t('nlBuilder.voice.failed'));
          shouldKeepListeningRef.current = false;
          setIsRecording(false);
        }
      };

      recognition.onend = () => {
        if (shouldKeepListeningRef.current) {
          // Restart with a fresh instance - use longer delay for Edge
          setTimeout(() => {
            if (shouldKeepListeningRef.current) {
              recognitionRef.current = createRecognition();
            }
          }, 200);
        } else {
          setIsRecording(false);
        }
      };

      try {
        recognition.start();
      } catch {
        setVoiceError(t('nlBuilder.voice.startFailed'));
        shouldKeepListeningRef.current = false;
        setIsRecording(false);
      }
      
      return recognition;
    };
    
    recognitionRef.current = createRecognition();
  };

  const stopRecording = () => {
    shouldKeepListeningRef.current = false;
    if (recognitionRef.current) {
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    setIsRecording(false);
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleGenerate = async () => {
    if (!description.trim() || description.length > MAX_DESCRIPTION_LENGTH || !connector || !consent) return;
    stopRecording();
    cancelRequest();
    const controller = new AbortController();
    const version = requestVersion.current;
    requestRef.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, GENERATION_TIMEOUT_MS);
    setStep('loading');
    setError(null);
    
    try {
      const response = await fetch(buildApiUrl('generate-ontology'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Ontology-Request': 'generate' },
        signal: controller.signal,
        body: JSON.stringify({
          description: description.trim(),
          connectorId: connector.id,
          revision: connector.revision,
        }),
      });
      if (requestVersion.current !== version || controller.signal.aborted) return;
      if (!response.ok) {
        if (response.status === 409) {
          setConnector(null);
          setConsent(false);
          throw new BuilderUserFacingError(t('nlBuilder.connectorChanged'));
        }
        if ([401, 403, 404, 503].includes(response.status)) {
          setConnector(null);
          setConsent(false);
        }
        throw new BuilderUserFacingError(
          generationRequestError(
            response.status,
            useAppStore.getState().language,
          ),
        );
      }
      
      const data: unknown = await response.json();
      if (requestVersion.current !== version || controller.signal.aborted) return;
      if (!isRecord(data) || !matchesGenerationConnector(data.connector, connector)) {
        setConnector(null);
        setConsent(false);
        throw new BuilderUserFacingError(t('nlBuilder.connectorVerifyFailed'));
      }
      const language = useAppStore.getState().language;
      const ontology = parseBuilderOntology(
        isRecord(data) ? data.ontology : undefined,
        language,
      );
      
      const validationErrors = validateGeneratedOntology(
        ontology,
        language,
      );
      if (validationErrors.length > 0) {
        throw new BuilderUserFacingError(
          formatValidationErrors(validationErrors, language),
        );
      }

      setGeneratedOntology(ontology);
      setEditedJson(JSON.stringify(ontology, null, 2));
      setStep('preview');
    } catch (err) {
      if (requestVersion.current !== version || (controller.signal.aborted && !timedOut)) return;
      setError(timedOut
        ? t('nlBuilder.timedOut')
        : err instanceof BuilderUserFacingError
          || (err instanceof Error && (err.message.startsWith('Generation')
            || err.message.startsWith('The generation')
            || err.message.startsWith('Ontology')
            || err.message.startsWith('Generated ontology')))
          ? err.message
          : t('nlBuilder.generateFailed'));
      setStep('error');
    } finally {
      clearTimeout(timeout);
    }
  };

  const handleApply = () => {
    if (!generatedOntology) return;
    
    try {
      const candidate: unknown = editMode
        ? JSON.parse(editedJson)
        : generatedOntology;
      const language = useAppStore.getState().language;
      const ontologyToApply = parseBuilderOntology(candidate, language);
      const validationErrors = validateGeneratedOntology(
        ontologyToApply,
        language,
      );
      if (validationErrors.length > 0) {
        setError(formatValidationErrors(validationErrors, language));
        return;
      }
      loadOntology(ontologyToApply);
      handleClose();
    } catch (err) {
      setError(
        err instanceof SyntaxError
          ? t('nlBuilder.invalidJson')
          : err instanceof Error
            ? err.message
            : t('nlBuilder.invalidOntology'),
      );
    }
  };

  const handleClose = () => {
    cancelRequest();
    shouldKeepListeningRef.current = false;
    stopRecording();
    setDescription('');
    setStep('input');
    setGeneratedOntology(null);
    setError(null);
    setEditMode(false);
    setConsent(false);
    onClose();
  };

  const examplePrompts = [
    t('nlBuilder.example.hospital'),
    t('nlBuilder.example.ecommerce'),
    t('nlBuilder.example.university'),
    t('nlBuilder.example.restaurant'),
  ];

  return (
    <motion.div
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={handleClose}
    >
      <motion.div
        className="modal-content nl-builder-modal"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={20} style={{ color: 'var(--accent)' }} />
            <h2>{t('nlBuilder.title')}</h2>
          </div>
          <button className="modal-close" onClick={handleClose} aria-label={t('nlBuilder.closeAria')}>
            <X size={20} />
          </button>
        </div>

            {step === 'input' && (
              <div className="nl-builder-content">
                <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                  {t('nlBuilder.intro')}
                </p>

                {connector ? (
                  <div className="generation-connector-disclosure">
                    <p>{t('nlBuilder.connectorSelected')} <strong>{connector.name}</strong></p>
                    <p>{t('nlBuilder.providerDestination')} <code>{connector.destination}</code></p>
                    <label>
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={event => setConsent(event.target.checked)}
                      />
                      {t('nlBuilder.consent', {
                        name: connector.name,
                        destination: connector.destination,
                      })}
                    </label>
                    <p>{t('nlBuilder.consentNote')}</p>
                  </div>
                ) : connectorError ? (
                  <div role="alert">
                    <p>{connectorError}</p>
                    <button onClick={reloadConnector}>{t('nlBuilder.reloadConnector')}</button>
                  </div>
                ) : (
                  <p role="status">{t('nlBuilder.loadingConnector')}</p>
                )}
                {voiceSupported && (
                  <p>{t('nlBuilder.voicePrivacy')}</p>
                )}

                <p id="generation-description-warning">{t('nlBuilder.sensitiveWarning')}</p>
                <div className="nl-input-wrapper">
                  <textarea
                    className="nl-input-textarea"
                    aria-describedby="generation-description-warning"
                    placeholder={t('nlBuilder.placeholder')}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={5}
                  />
                  {voiceSupported && (
                    <button
                      className={`voice-btn ${isRecording ? 'recording' : ''}`}
                      onClick={toggleRecording}
                      title={isRecording ? t('nlBuilder.stopRecording') : t('nlBuilder.startVoice')}
                      aria-label={isRecording ? t('nlBuilder.stopRecording') : t('nlBuilder.startVoice')}
                      type="button"
                    >
                      {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
                    </button>
                  )}
                </div>
                <p aria-live="polite">
                  {t('nlBuilder.charCount', {
                    count: description.length,
                    max: MAX_DESCRIPTION_LENGTH,
                  })}
                </p>
                {description.length > MAX_DESCRIPTION_LENGTH && (
                  <p role="alert">
                    {t('nlBuilder.tooLong', { max: MAX_DESCRIPTION_LENGTH })}
                  </p>
                )}

                {isRecording && (
                  <div className="recording-indicator">
                    <span className="recording-dot" />
                    {t('nlBuilder.listening')}
                  </div>
                )}
                
                {voiceError && (
                  <div className="voice-error" style={{ color: 'var(--accent-red)', fontSize: '13px', marginTop: '8px' }}>
                    ⚠️ {voiceError}
                  </div>
                )}

                <div className="example-prompts">
                  <span style={{ color: 'var(--text-tertiary)', fontSize: '12px' }}>{t('nlBuilder.tryExample')}</span>
                  <div className="example-chips">
                    {examplePrompts.map((prompt, i) => (
                      <button
                        key={i}
                        className="example-chip"
                        onClick={() => setDescription(prompt)}
                      >
                        {prompt.slice(0, 40)}...
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  className="nl-generate-btn"
                  onClick={handleGenerate}
                  disabled={!description.trim() || description.length > MAX_DESCRIPTION_LENGTH || !connector || !consent}
                >
                  <Sparkles size={16} />
                  {t('nlBuilder.generate')}
                  <Send size={16} />
                </button>
              </div>
            )}

            {step === 'loading' && (
              <div className="nl-builder-content nl-loading">
                <Loader2 size={48} className="spin" style={{ color: 'var(--accent)' }} />
                <p>{t('nlBuilder.analyzing')}</p>
                <p style={{ color: 'var(--text-tertiary)', fontSize: '14px' }}>
                  {t('nlBuilder.extracting')}
                </p>
                <button className="btn-secondary" onClick={() => {
                  cancelRequest();
                  setConsent(false);
                  setStep('input');
                }}>← {t('nlBuilder.backToInput')}</button>
              </div>
            )}

            {step === 'preview' && generatedOntology && (
              <div className="nl-builder-content nl-preview">
                <div className="preview-header">
                  <h3>{generatedOntology.name}</h3>
                  <button 
                    className={`edit-toggle ${editMode ? 'active' : ''}`}
                    onClick={() => setEditMode(!editMode)}
                  >
                    <Edit3 size={14} />
                    {editMode ? t('nlBuilder.preview') : t('nlBuilder.editJson')}
                  </button>
                </div>

                {editMode ? (
                  <textarea
                    className="json-editor"
                    value={editedJson}
                    onChange={(e) => setEditedJson(e.target.value)}
                    spellCheck={false}
                  />
                ) : (
                  <div className="preview-summary">
                    <div className="preview-section">
                      <h4>{t('nlBuilder.entities', { count: generatedOntology.entityTypes.length })}</h4>
                      <div className="preview-items">
                        {generatedOntology.entityTypes.map((entity) => (
                          <div key={entity.id} className="preview-item entity">
                            <span className="entity-icon">{entity.icon}</span>
                            <span className="entity-name">{entity.name}</span>
                            <span className="entity-props">{t('nlBuilder.propCount', { count: entity.properties.length })}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="preview-section">
                      <h4>{t('nlBuilder.relationships', { count: generatedOntology.relationships.length })}</h4>
                      <div className="preview-items">
                        {generatedOntology.relationships.map((rel) => (
                          <div key={rel.id} className="preview-item relationship">
                            <span className="rel-from">{rel.from}</span>
                            <span className="rel-name">→ {rel.name} →</span>
                            <span className="rel-to">{rel.to}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="preview-error">
                    <AlertCircle size={14} />
                    {error}
                  </div>
                )}

                <div className="preview-actions">
                  <button className="btn-secondary" onClick={() => setStep('input')}>
                    ← {t('nlBuilder.backToInput')}
                  </button>
                  <button className="btn-primary" onClick={handleApply}>
                    <Check size={16} />
                    {t('nlBuilder.apply')}
                  </button>
                </div>
              </div>
            )}

        {step === 'error' && (
          <div className="nl-builder-content nl-error">
            <AlertCircle size={48} style={{ color: '#FF6B6B' }} />
            <p style={{ color: '#FF6B6B' }}>{t('nlBuilder.generationFailed')}</p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              {error || t('nlBuilder.unknownError')}
            </p>
            <button className="btn-secondary" onClick={connector ? () => setStep('input') : reloadConnector}>
              {connector ? t('nlBuilder.tryAgain') : t('nlBuilder.reloadConnector')}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
