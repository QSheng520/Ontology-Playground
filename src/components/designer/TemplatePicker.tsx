import { designerTemplates } from '../../data/designerTemplates';
import { useDesignerStore } from '../../store/designerStore';
import { useTranslation } from '../../i18n';

interface TemplatePickerProps {
  onTemplateSelected?: () => void;
}

export function TemplatePicker({
  onTemplateSelected,
}: TemplatePickerProps = {}) {
  const loadDraft = useDesignerStore((s) => s.loadDraft);
  const { t } = useTranslation();

  return (
    <div className="template-picker">
      <div className="template-picker-header">
        <h3>{t('designer.template.title')}</h3>
        <p>{t('designer.template.subtitle')}</p>
      </div>
      <div className="template-picker-grid">
        {designerTemplates.map((template) => (
          <button
            key={template.id}
            className="template-card"
            onClick={() => {
              loadDraft(template.ontology);
              onTemplateSelected?.();
            }}
          >
            <span className="template-card-icon">{template.icon}</span>
            <span className="template-card-label">{template.label}</span>
            <span className="template-card-desc">{template.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
