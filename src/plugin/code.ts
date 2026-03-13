/// <reference types="@figma/plugin-typings" />

figma.showUI(__html__, { width: 380, height: 600, themeColors: true });

type IssueType = 'text-style' | 'spacing' | 'hidden';
type IssueSeverity = 'error' | 'warning' | 'info';

interface AuditIssue {
  id: string;
  type: IssueType;
  severity: IssueSeverity;
  layerName: string;
  layerPath: string;
  layerId: string;
  description: string;
  suggestedFix: string;
}

interface ScanResults {
  scope: string;
  totalLayers: number;
  scannedAt: string;
  issues: AuditIssue[];
  summary: {
    textStyleIssues: number;
    spacingIssues: number;
    hiddenLayers: number;
    totalIssues: number;
  };
}

function getLayerPath(node: SceneNode): string {
  const parts: string[] = [];
  let current = node.parent;
  while (current && current.type !== 'PAGE' && current.type !== 'DOCUMENT') {
    parts.unshift(current.name);
    current = current.parent as BaseNode;
  }
  return parts.join(' / ');
}

let issueCounter = 0;

function isUnlinkedTextStyle(styleId: string | symbol | null | undefined): boolean {
  if (!styleId) return true;
  // figma.mixed is a Symbol — use typeof to check rather than === figma.mixed
  if (typeof styleId === 'symbol') return true;
  if (styleId === '') return true;
  return false;
}

function getBoundVariables(node: FrameNode): Record<string, unknown> {
  try {
    const bv = node.boundVariables;
    return (bv as Record<string, unknown>) || {};
  } catch {
    return {};
  }
}

function scanNode(
  node: SceneNode,
  issues: AuditIssue[],
  layerCount: { value: number }
) {
  layerCount.value++;

  // Hidden layer — flag and stop recursing
  if ('visible' in node && !node.visible) {
    issues.push({
      id: `issue-${++issueCounter}`,
      type: 'hidden',
      severity: 'info',
      layerName: node.name,
      layerPath: getLayerPath(node),
      layerId: node.id,
      description: 'Layer is hidden',
      suggestedFix: 'Consider removing unused hidden layers to keep the file clean',
    });
    return;
  }

  // Text style check
  if (node.type === 'TEXT') {
    try {
      if (isUnlinkedTextStyle(node.textStyleId)) {
        issues.push({
          id: `issue-${++issueCounter}`,
          type: 'text-style',
          severity: 'error',
          layerName: node.name,
          layerPath: getLayerPath(node),
          layerId: node.id,
          description: 'Text not linked to a text style',
          suggestedFix: 'Apply a text style from your design system',
        });
      }
    } catch {
      // Skip nodes we can't inspect
    }
  }

  // Spacing token check — only for auto-layout frames/components
  if ('layoutMode' in node && node.layoutMode !== 'NONE') {
    try {
      const frame = node as FrameNode;
      const boundVars = getBoundVariables(frame);
      const unbound: string[] = [];

      const paddingProps: Array<{ key: keyof FrameNode; label: string }> = [
        { key: 'paddingTop', label: 'top padding' },
        { key: 'paddingBottom', label: 'bottom padding' },
        { key: 'paddingLeft', label: 'left padding' },
        { key: 'paddingRight', label: 'right padding' },
      ];

      for (const { key, label } of paddingProps) {
        const value = frame[key] as number;
        if (value > 0 && !boundVars[key as string]) {
          unbound.push(`${label} (${value}px)`);
        }
      }

      const itemSpacing = frame.itemSpacing;
      if (itemSpacing > 0 && !boundVars['itemSpacing']) {
        unbound.push(`gap (${itemSpacing}px)`);
      }

      if (unbound.length > 0) {
        issues.push({
          id: `issue-${++issueCounter}`,
          type: 'spacing',
          severity: 'warning',
          layerName: node.name,
          layerPath: getLayerPath(node),
          layerId: node.id,
          description: `Spacing not bound to variables: ${unbound.join(', ')}`,
          suggestedFix: 'Bind spacing values to variables from your design system',
        });
      }
    } catch {
      // Skip nodes we can't inspect
    }
  }

  // Recurse into children
  if ('children' in node) {
    for (const child of node.children) {
      scanNode(child as SceneNode, issues, layerCount);
    }
  }
}

function performScan(scope: 'selection' | 'page' | 'document'): ScanResults | null {
  issueCounter = 0;
  const issues: AuditIssue[] = [];
  const layerCount = { value: 0 };

  let nodesToScan: readonly SceneNode[];

  if (scope === 'selection') {
    nodesToScan = figma.currentPage.selection;
    if (nodesToScan.length === 0) {
      figma.notify('Select at least one layer to scan', { error: true });
      return null;
    }
  } else if (scope === 'page') {
    nodesToScan = figma.currentPage.children;
  } else {
    const all: SceneNode[] = [];
    for (const page of figma.root.children) {
      all.push(...(page.children as SceneNode[]));
    }
    nodesToScan = all;
  }

  for (const node of nodesToScan) {
    scanNode(node, issues, layerCount);
  }

  const textStyleIssues = issues.filter(i => i.type === 'text-style').length;
  const spacingIssues = issues.filter(i => i.type === 'spacing').length;
  const hiddenLayers = issues.filter(i => i.type === 'hidden').length;

  return {
    scope,
    totalLayers: layerCount.value,
    scannedAt: new Date().toISOString(),
    issues,
    summary: { textStyleIssues, spacingIssues, hiddenLayers, totalIssues: issues.length },
  };
}

figma.ui.onmessage = async (msg: {
  type: string;
  scope?: 'selection' | 'page' | 'document';
  layerId?: string;
}) => {
  try {
    if (msg.type === 'scan') {
      const results = performScan(msg.scope || 'selection');
      if (results) {
        figma.ui.postMessage({ type: 'scan-complete', results });
      } else {
        figma.ui.postMessage({ type: 'scan-cancelled' });
      }
    }

    if (msg.type === 'select-layer' && msg.layerId) {
      const node = await figma.getNodeByIdAsync(msg.layerId);
      if (node && 'type' in node) {
        figma.currentPage.selection = [node as SceneNode];
        figma.viewport.scrollAndZoomIntoView([node as SceneNode]);
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    figma.notify(`Plugin error: ${message}`, { error: true });
    figma.ui.postMessage({ type: 'error', message });
  }
};
