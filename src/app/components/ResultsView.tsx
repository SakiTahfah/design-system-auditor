import { useState } from 'react';
import {
  Type,
  Ruler,
  EyeOff,
  CheckCircle2,
  Locate,
  ArrowLeft,
  Squircle
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { ScanResults, AuditIssue, IssueType, IssueSeverity } from './types';

interface ResultsViewProps {
  results: ScanResults;
  onReset: () => void;
  isRestored: boolean;
}

export function ResultsView({ results, onReset, isRestored }: ResultsViewProps) {
  const [selectedFilter, setSelectedFilter] = useState<IssueType | 'all'>('all');
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set());

  const filteredIssues = (selectedFilter === 'all'
    ? results.issues
    : results.issues.filter(issue => issue.type === selectedFilter)
  ).filter(issue => !doneIds.has(issue.id));

  const markDone = (id: string) => setDoneIds(prev => new Set([...prev, id]));

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-gray-200 pl-3 pr-4 py-3 bg-white">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onReset} className="p-0 h-auto hover:bg-transparent">
            <ArrowLeft className="w-5 h-5 text-[#0c8ce9]" />
          </Button>
          <div>
            <h1 className="font-semibold text-sm truncate">{results.frameName || 'Audit results'}</h1>
            {isRestored && (
              <p className="text-xs text-gray-400">
                Restored · {new Date(results.scannedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <Minimap results={results} doneIds={doneIds} filter={selectedFilter} />

        {/* Tabs — sticky below header */}
        <div className="sticky top-0 z-10 border-b border-gray-200 bg-white overflow-x-auto">
          <Tabs defaultValue="all" className="w-full" onValueChange={(v) => setSelectedFilter(v as any)}>
            <TabsList className="flex w-max min-w-full justify-start border-b-0 bg-transparent h-auto p-0">
              <TabsTrigger
                value="all"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#0c8ce9] data-[state=active]:bg-transparent px-3 py-2 text-xs whitespace-nowrap"
              >
                All
                <Badge variant="secondary" className="ml-1.5 bg-gray-100 text-xs px-1.5">
                  {results.summary.totalIssues}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="text-style"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#0c8ce9] data-[state=active]:bg-transparent px-3 py-2 text-xs whitespace-nowrap"
              >
                Text styles
                <Badge variant="secondary" className="ml-1.5 bg-gray-100 text-xs px-1.5">
                  {results.summary.textStyleIssues}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="spacing"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#0c8ce9] data-[state=active]:bg-transparent px-3 py-2 text-xs whitespace-nowrap"
              >
                Spacing
                <Badge variant="secondary" className="ml-1.5 bg-gray-100 text-xs px-1.5">
                  {results.summary.spacingIssues}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="radius"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#0c8ce9] data-[state=active]:bg-transparent px-3 py-2 text-xs whitespace-nowrap"
              >
                Radius
                <Badge variant="secondary" className="ml-1.5 bg-gray-100 text-xs px-1.5">
                  {results.summary.radiusIssues}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="hidden"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-[#0c8ce9] data-[state=active]:bg-transparent px-3 py-2 text-xs whitespace-nowrap"
              >
                Hidden
                <Badge variant="secondary" className="ml-1.5 bg-gray-100 text-xs px-1.5">
                  {results.summary.hiddenLayers}
                </Badge>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Issues List */}
        <div className="bg-[#f4f4f4] flex flex-col gap-2 p-4 min-h-full">
          {filteredIssues.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-3" />
              <h3 className="font-medium text-sm mb-1">No issues found!</h3>
              <p className="text-xs text-gray-500">
                All layers are properly configured for this category.
              </p>
            </div>
          ) : (
            filteredIssues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                onMarkDone={() => markDone(issue.id)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Minimap ────────────────────────────────────────────────────────────────

function severityDotColor(severity: IssueSeverity): string {
  if (severity === 'error')   return '#e7000b';
  if (severity === 'warning') return '#f54900';
  return '#155dfc';
}

interface MinimapProps {
  results: ScanResults;
  doneIds: Set<string>;
  filter: IssueType | 'all';
}

function Minimap({ results, doneIds, filter }: MinimapProps) {
  if (!results.frameWidth || !results.frameHeight) return null;

  const containerW = 340;
  const containerH = 192;
  const scale = Math.min(containerW / results.frameWidth, containerH / results.frameHeight);
  const mapW = results.frameWidth * scale;
  const mapH = results.frameHeight * scale;
  const offsetX = (containerW - mapW) / 2;
  const offsetY = (containerH - mapH) / 2;

  const visibleIssues = results.issues
    .filter(i => !doneIds.has(i.id))
    .filter(i => filter === 'all' || i.type === filter);

  const handleDotClick = (layerId: string) => {
    parent.postMessage({ pluginMessage: { type: 'select-layer', layerId } }, '*');
  };

  return (
    <div className="px-4 py-4 bg-white border-b border-gray-200">
      <div
        className="relative bg-[#e8e8e8] rounded-xl overflow-hidden"
        style={{ width: containerW, height: containerH }}
      >
        {/* Frame rectangle / thumbnail */}
        {results.thumbnailBase64 ? (
          <img
            src={results.thumbnailBase64}
            alt="Frame preview"
            className="absolute rounded"
            style={{ left: offsetX, top: offsetY, width: mapW, height: mapH, objectFit: 'fill' }}
          />
        ) : (
          <div
            className="absolute bg-white rounded border border-gray-200"
            style={{ left: offsetX, top: offsetY, width: mapW, height: mapH }}
          />
        )}

        {/* Issue dots */}
        {visibleIssues.map(issue => (
          <button
            key={issue.id}
            title={issue.layerName}
            onClick={() => handleDotClick(issue.layerId)}
            className="absolute w-2.5 h-2.5 rounded-full border-2 border-white shadow hover:scale-150 transition-transform z-10"
            style={{
              backgroundColor: severityDotColor(issue.severity),
              left: offsetX + issue.relX * mapW - 5,
              top: offsetY + issue.relY * mapH - 5,
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Issue Card ──────────────────────────────────────────────────────────────

interface IssueCardProps {
  issue: AuditIssue;
  onMarkDone: () => void;
}

function IssueCard({ issue, onMarkDone }: IssueCardProps) {
  const getSeverityDotColor = () => {
    switch (issue.severity) {
      case 'error':   return '#e7000b';
      case 'warning': return '#f54900';
      case 'info':    return '#155dfc';
    }
  };

  const getTypeIcon = () => {
    switch (issue.type) {
      case 'text-style': return <Type className="w-2 h-2 text-white" />;
      case 'spacing':    return <Ruler className="w-2 h-2 text-white" />;
      case 'radius':     return <Squircle className="w-2 h-2 text-white" />;
      case 'hidden':     return <EyeOff className="w-2 h-2 text-white" />;
    }
  };

  const handleSelectLayer = (e: React.MouseEvent) => {
    e.stopPropagation();
    parent.postMessage({ pluginMessage: { type: 'select-layer', layerId: issue.layerId } }, '*');
  };

  return (
    <div className="bg-white rounded-[20px] pt-3 pb-3 w-full overflow-hidden">
      {/* Name + description */}
      <div className="flex flex-col gap-1 px-4 mb-3 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="shrink-0 w-4 h-4 rounded-full flex items-center justify-center"
            style={{ backgroundColor: getSeverityDotColor() }}
          >
            {getTypeIcon()}
          </div>
          <p className="font-semibold text-[14px] leading-6 text-black truncate">{issue.layerName}</p>
        </div>
        <p className="text-[14px] leading-4 text-black/60 break-words">{issue.description}</p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 px-4">
        <button
          onClick={handleSelectLayer}
          className="flex items-center gap-1 py-1 text-[#0c8ce9] text-xs font-medium hover:opacity-70 transition-opacity"
        >
          <Locate className="w-4 h-4" />
          Select layer
        </button>
        <button
          onClick={onMarkDone}
          className="flex items-center gap-1 py-1 text-[#0c8ce9] text-xs font-medium hover:opacity-70 transition-opacity"
        >
          <CheckCircle2 className="w-4 h-4" />
          Mark done
        </button>
      </div>
    </div>
  );
}