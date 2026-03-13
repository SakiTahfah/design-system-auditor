import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  Type,
  Ruler,
  Palette,
  EyeOff,
  CheckCircle2,
  Locate,
  ArrowLeft
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { ScanResults, AuditIssue, IssueType } from './types';

interface ResultsViewProps {
  results: ScanResults;
  onReset: () => void;
}

export function ResultsView({ results, onReset }: ResultsViewProps) {
  const [selectedFilter, setSelectedFilter] = useState<IssueType | 'all'>('all');

  const filteredIssues = selectedFilter === 'all' 
    ? results.issues 
    : results.issues.filter(issue => issue.type === selectedFilter);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-gray-200 pl-3 pr-4 py-3 bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onReset} className="p-0 h-auto hover:bg-transparent">
              <ArrowLeft className="w-5 h-5 text-purple-600" />
            </Button>
            <h1 className="font-semibold text-sm">Audit results</h1>
          </div>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        {/* Summary Cards */}
        <div className="border-b border-gray-200 bg-gray-50 p-4">
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="bg-white rounded-lg p-3 border border-gray-200">
              <div className="text-xs text-gray-500 mb-1">Total layers</div>
              <div className="text-2xl font-semibold">{results.totalLayers}</div>
            </div>
            <div className="bg-white rounded-lg p-3 border border-gray-200">
              <div className="text-xs text-gray-500 mb-1">Issues found</div>
              <div className="text-2xl font-semibold text-red-600">{results.summary.totalIssues}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white rounded-lg p-2 border border-gray-200 text-center">
              <Type className="w-4 h-4 mx-auto mb-1 text-red-600" />
              <div className="text-lg font-semibold">{results.summary.textStyleIssues}</div>
              <div className="text-xs text-gray-500">Text styles missing</div>
            </div>
            <div className="bg-white rounded-lg p-2 border border-gray-200 text-center">
              <Ruler className="w-4 h-4 mx-auto mb-1 text-orange-600" />
              <div className="text-lg font-semibold">{results.summary.spacingIssues}</div>
              <div className="text-xs text-gray-500">Spacing tokens missing</div>
            </div>
            <div className="bg-white rounded-lg p-2 border border-gray-200 text-center">
              <Palette className="w-4 h-4 mx-auto mb-1 text-purple-600" />
              <div className="text-lg font-semibold">{results.summary.colorIssues}</div>
              <div className="text-xs text-gray-500">Colors not tokenized</div>
            </div>
            <div className="bg-white rounded-lg p-2 border border-gray-200 text-center">
              <EyeOff className="w-4 h-4 mx-auto mb-1 text-blue-600" />
              <div className="text-lg font-semibold">{results.summary.hiddenLayers}</div>
              <div className="text-xs text-gray-500">Hidden layers detected</div>
            </div>
          </div>
        </div>

        {/* Tabs — sticky below header */}
        <div className="sticky top-0 z-10 border-b border-gray-200 bg-white overflow-x-auto">
          <Tabs defaultValue="all" className="w-full" onValueChange={(v) => setSelectedFilter(v as any)}>
            <TabsList className="flex w-max min-w-full justify-start border-b-0 bg-transparent h-auto p-0">
              <TabsTrigger
                value="all"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-purple-600 data-[state=active]:bg-transparent px-3 py-2 text-xs whitespace-nowrap"
              >
                All
                <Badge variant="secondary" className="ml-1.5 bg-gray-100 text-xs px-1.5">
                  {results.summary.totalIssues}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="text-style"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-purple-600 data-[state=active]:bg-transparent px-3 py-2 text-xs whitespace-nowrap"
              >
                Text styles
                <Badge variant="secondary" className="ml-1.5 bg-gray-100 text-xs px-1.5">
                  {results.summary.textStyleIssues}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="spacing"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-purple-600 data-[state=active]:bg-transparent px-3 py-2 text-xs whitespace-nowrap"
              >
                Spacing
                <Badge variant="secondary" className="ml-1.5 bg-gray-100 text-xs px-1.5">
                  {results.summary.spacingIssues}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="color"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-purple-600 data-[state=active]:bg-transparent px-3 py-2 text-xs whitespace-nowrap"
              >
                Colors
                <Badge variant="secondary" className="ml-1.5 bg-gray-100 text-xs px-1.5">
                  {results.summary.colorIssues}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="hidden"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-purple-600 data-[state=active]:bg-transparent px-3 py-2 text-xs whitespace-nowrap"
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
        <div className="p-4 space-y-2">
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
                onToggle={() => {}}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

interface IssueCardProps {
  issue: AuditIssue;
  onToggle: () => void;
}

function IssueCard({ issue, onToggle }: IssueCardProps) {
  const getIcon = () => {
    switch (issue.type) {
      case 'text-style':
        return <Type className="w-4 h-4 text-red-600" />;
      case 'spacing':
        return <Ruler className="w-4 h-4 text-orange-600" />;
      case 'color':
        return <Palette className="w-4 h-4 text-purple-600" />;
      case 'hidden':
        return <EyeOff className="w-4 h-4 text-blue-600" />;
    }
  };

  const getSeverityIcon = () => {
    switch (issue.severity) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-orange-600" />;
      case 'info':
        return <Info className="w-4 h-4 text-blue-600" />;
    }
  };

  const getSeverityColor = () => {
    switch (issue.severity) {
      case 'error':
        return 'border-red-200 bg-red-50';
      case 'warning':
        return 'border-orange-200 bg-orange-50';
      case 'info':
        return 'border-blue-200 bg-blue-50';
    }
  };

  const handleSelectLayer = (e: React.MouseEvent) => {
    e.stopPropagation();
    parent.postMessage({ pluginMessage: { type: 'select-layer', layerId: issue.layerId } }, '*');
  };

  return (
    <div className="border border-gray-200 bg-white rounded-lg overflow-hidden">
      <div className="p-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 min-w-0">
              <span className="shrink-0">{getIcon()}</span>
              <h4 className="font-medium truncate text-[16px]">{issue.layerName}</h4>
            </div>
            <p className="text-gray-500 truncate text-[14px]">{issue.layerPath}</p>
            <p className="text-gray-700 mt-1 text-[14px] break-words">{issue.description}</p>
          </div>
          <button
            onClick={handleSelectLayer}
            className="shrink-0 flex items-center gap-1.5 px-2 py-1 hover:bg-gray-100 rounded transition-colors text-xs font-medium text-purple-600"
            aria-label="Select layer"
          >
            <Locate className="w-4 h-4" />
            Select layer
          </button>
        </div>
      </div>
    </div>
  );
}