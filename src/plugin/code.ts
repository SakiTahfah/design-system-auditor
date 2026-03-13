/// <reference types="@figma/plugin-typings" />

figma.showUI(__html__, { width: 380, height: 600, themeColors: true });

type IssueType = 'text-style' | 'spacing' | 'color' | 'hidden';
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
    colorIssues: number;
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
  if (typeof styleId === 'symbol') return true;
  if (styleId === '') return true;
  return false;
}

function getNodeBoundVariables(node: SceneNode): Record<string, unknown> {
  try {
    const bv = (node as GeometryMixin).boundVariables;
    return (bv as Record<string, unknown>) || {};
  } catch {
    return {};
  }
}

function rgbToHex(r: number, g: number, b: number): string {
  function toHex(n: number) {
    return Math.round(n * 255).toString(16).padStart(2, '0');
  }
  return '#' + toHex(r) + toHex(g) + toHex(b);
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
      const boundVars = getNodeBoundVariables(frame);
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

  // Color token check — fills and strokes not bound to variables
  if ('fills' in node || 'strokes' in node) {
    try {
      const boundVars = getNodeBoundVariables(node);
      const boundFills = (boundVars['fills'] as Array<{ color?: unknown }> | undefined) || [];
      const boundStrokes = (boundVars['strokes'] as Array<{ color?: unknown }> | undefined) || [];
      const unbound: string[] = [];

      if ('fills' in node) {
        const fills = node.fills as Paint[];
        if (Array.isArray(fills)) {
          fills.forEach(function(fill, i) {
            if (fill.type === 'SOLID' && fill.visible !== false) {
              const bound = boundFills[i];
              if (!bound || !(bound as any).color) {
                const hex = rgbToHex(fill.color.r, fill.color.g, fill.color.b);
                unbound.push('fill ' + hex);
              }
            }
          });
        }
      }

      if ('strokes' in node) {
        const strokes = node.strokes as Paint[];
        if (Array.isArray(strokes) && strokes.length > 0) {
          strokes.forEach(function(stroke, i) {
            if (stroke.type === 'SOLID' && stroke.visible !== false) {
              const bound = boundStrokes[i];
              if (!bound || !(bound as any).color) {
                const hex = rgbToHex(stroke.color.r, stroke.color.g, stroke.color.b);
                unbound.push('stroke ' + hex);
              }
            }
          });
        }
      }

      if (unbound.length > 0) {
        issues.push({
          id: `issue-${++issueCounter}`,
          type: 'color',
          severity: 'warning',
          layerName: node.name,
          layerPath: getLayerPath(node),
          layerId: node.id,
          description: `Colors not bound to variables: ${unbound.join(', ')}`,
          suggestedFix: 'Bind colors to color variables from your design system',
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

  const textStyleIssues = issues.filter(function(i) { return i.type === 'text-style'; }).length;
  const spacingIssues = issues.filter(function(i) { return i.type === 'spacing'; }).length;
  const colorIssues = issues.filter(function(i) { return i.type === 'color'; }).length;
  const hiddenLayers = issues.filter(function(i) { return i.type === 'hidden'; }).length;

  return {
    scope,
    totalLayers: layerCount.value,
    scannedAt: new Date().toISOString(),
    issues,
    summary: { textStyleIssues, spacingIssues, colorIssues, hiddenLayers, totalIssues: issues.length },
  };
}

figma.ui.onmessage = async function(msg: {
  type: string;
  scope?: 'selection' | 'page' | 'document';
  layerId?: string;
}) {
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
    figma.notify('Plugin error: ' + message, { error: true });
    figma.ui.postMessage({ type: 'error', message });
  }
};
