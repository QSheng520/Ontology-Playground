import { useState, type FormEvent } from 'react';
import type { GraphView } from '../lib/graphView';
import { useTranslation } from '../i18n/useTranslation';
import { SemanticDepthSlider } from './SemanticDepthSlider';

interface LargeGraphControlsProps {
  graphView: GraphView;
  totalNodeCount: number;
  totalEdgeCount: number;
  searchInput: string;
  appliedSearch: string;
  depth: number;
  maxDepth: number;
  canReset: boolean;
  selectedEntity: {
    name: string;
    hiddenNeighborCount: number;
    isExpanded: boolean;
    canExpand: boolean;
  } | null;
  onSearchInputChange: (value: string) => void;
  onSearch: () => void;
  onDepthChange: (depth: number) => void;
  onExpandSelectedEntity: () => void;
  onCollapseSelectedEntity: () => void;
  onShowOverview: () => void;
}

export function LargeGraphControls({
  graphView,
  totalNodeCount,
  totalEdgeCount,
  searchInput,
  appliedSearch,
  depth,
  maxDepth,
  canReset,
  selectedEntity,
  onSearchInputChange,
  onSearch,
  onDepthChange,
  onExpandSelectedEntity,
  onCollapseSelectedEntity,
  onShowOverview,
}: LargeGraphControlsProps) {
  const { t, language } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const locale = language === 'zh' ? 'zh-CN' : 'en';
  const hopUnit = (count: number) =>
    t(count === 1 ? 'largeGraph.hopOne' : 'largeGraph.hopOther');
  const neighborUnit = (count: number) =>
    t(count === 1 ? 'largeGraph.neighborOne' : 'largeGraph.neighborOther');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSearch();
  };

  return (
    <section
      className={`large-graph-panel${collapsed ? ' large-graph-panel--collapsed' : ''}`}
      aria-label={t('largeGraph.label')}
    >
      <div className="large-graph-header">
        <div>
          <div className="large-graph-title">{t('largeGraph.title')}</div>
          <div className="large-graph-tier">{t('largeGraph.subtitle')}</div>
        </div>
        <button
          type="button"
          className="large-graph-collapse"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((value) => !value)}
        >
          {collapsed ? t('largeGraph.open') : t('largeGraph.hide')}
        </button>
      </div>

      {!collapsed && (
        <>
          <p className="large-graph-counts" aria-live="polite">
            {t('largeGraph.counts', {
              visibleNodes: graphView.visibleNodeCount.toLocaleString(locale),
              totalNodes: totalNodeCount.toLocaleString(locale),
              visibleEdges: graphView.visibleEdgeCount.toLocaleString(locale),
              totalEdges: totalEdgeCount.toLocaleString(locale),
            })}
          </p>

          <form className="large-graph-search" onSubmit={handleSubmit}>
            <label htmlFor="large-graph-search">{t('largeGraph.jumpLabel')}</label>
            <div>
              <input
                id="large-graph-search"
                type="search"
                value={searchInput}
                onChange={(event) => onSearchInputChange(event.target.value)}
                placeholder={t('largeGraph.placeholder')}
              />
              <button type="submit">{t('largeGraph.find')}</button>
            </div>
          </form>

          <div className="large-graph-options">
            <div className="large-graph-detail-header">
              <label htmlFor="large-graph-depth">
                {t('largeGraph.detailPrefix')} <strong>{depth} {hopUnit(depth)}</strong>
                <span className="large-graph-depth-max">
                  {' '}· {t('largeGraph.max', { max: maxDepth })}
                </span>
              </label>
              <button
                type="button"
                disabled={!canReset}
                onClick={onShowOverview}
              >
                {t('largeGraph.resetView')}
              </button>
            </div>
            <SemanticDepthSlider
              id="large-graph-depth"
              max={maxDepth}
              value={depth}
              disabled={maxDepth <= 1}
              onDepthChange={onDepthChange}
              aria-label={t('largeGraph.detail', { count: depth, unit: hopUnit(depth) })}
              aria-valuetext={t('largeGraph.depthValue', { count: depth, unit: hopUnit(depth) })}
            />
          </div>

          <div className="large-graph-selection-action">
            {selectedEntity?.isExpanded ? (
              <button
                type="button"
                aria-label={t('largeGraph.hideNeighborsAria', { name: selectedEntity.name })}
                onClick={onCollapseSelectedEntity}
              >
                {t('largeGraph.hideNeighbors')}
              </button>
            ) : selectedEntity
              && selectedEntity.hiddenNeighborCount > 0
              ? (
                <button
                  type="button"
                  disabled={!selectedEntity.canExpand}
                  aria-label={t('largeGraph.showHiddenAria', {
                    count: selectedEntity.hiddenNeighborCount,
                    unit: neighborUnit(selectedEntity.hiddenNeighborCount),
                    name: selectedEntity.name,
                  })}
                  onClick={onExpandSelectedEntity}
                >
                  {t('largeGraph.showHidden', {
                    count: selectedEntity.hiddenNeighborCount.toLocaleString(locale),
                    unit: neighborUnit(selectedEntity.hiddenNeighborCount),
                  })}
                </button>
              ) : (
                <button type="button" disabled>
                  {!selectedEntity
                    ? t('largeGraph.selectPrompt')
                    : t('largeGraph.noHidden')}
                </button>
              )}
          </div>
          <div className="large-graph-status" aria-live="polite">
            {selectedEntity
              && selectedEntity.hiddenNeighborCount > 0
              && !selectedEntity.canExpand ? (
                <p className="large-graph-warning" role="status">
                  {t(
                    selectedEntity.hiddenNeighborCount === 1
                      ? 'largeGraph.warningOne'
                      : 'largeGraph.warningOther',
                    {
                      count: selectedEntity.hiddenNeighborCount.toLocaleString(locale),
                      visible: graphView.visibleNodeCount.toLocaleString(locale),
                    },
                  )}
                </p>
              ) : appliedSearch && graphView.searchMatchCount > 0 ? (
                <p className="large-graph-result">
                  {t(
                    graphView.searchMatchCount === 1
                      ? 'largeGraph.matchOne'
                      : 'largeGraph.matchOther',
                    { count: graphView.searchMatchCount.toLocaleString(locale) },
                  )}
                </p>
              ) : appliedSearch ? (
                <p className="large-graph-warning" role="alert">
                  {t('largeGraph.noMatch')}
                </p>
              ) : null}
          </div>
          <p className="large-graph-hint">
            {t('largeGraph.hint')}
          </p>
        </>
      )}
    </section>
  );
}
