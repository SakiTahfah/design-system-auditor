/// <reference types="@figma/plugin-typings" />

figma.showUI(__html__, { width: 380, height: 600, themeColors: true });

var autoScanTimer: number | null = null;
var scanVersion = 0;

function isScannableNode(node: SceneNode): boolean {
  return node.type === 'FRAME' ||
         node.type === 'COMPONENT' ||
         node.type === 'INSTANCE' ||
         node.type === 'COMPONENT_SET' ||
         node.type === 'SECTION';
}

function sendSelectionState() {
  const selection = figma.currentPage.selection;
  figma.ui.postMessage({ type: 'selection-change', hasSelection: selection.length > 0 });

  if (autoScanTimer !== null) {
    clearTimeout(autoScanTimer);
    autoScanTimer = null;
  }

  if (selection.length === 1 && isScannableNode(selection[0])) {
    figma.ui.postMessage({ type: 'auto-scan-start' });
    autoScanTimer = setTimeout(function() {
      runScan('selection').catch(function() {});
      autoScanTimer = null;
    }, 400) as unknown as number;
  }
}

sendSelectionState();
figma.on('selectionchange', sendSelectionState);

// Restore last scan results if available
figma.clientStorage.getAsync('lastResults').then(function(saved) {
  if (saved) {
    figma.ui.postMessage({ type: 'restore-results', results: saved });
  }
}).catch(function() {});

type IssueType = 'text-style' | 'spacing' | 'radius' | 'hidden';
type IssueSeverity = 'error' | 'warning' | 'info';

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface AuditIssue {
  id: string;
  type: IssueType;
  severity: IssueSeverity;
  layerName: string;
  layerPath: string;
  layerId: string;
  description: string;
  suggestedFix: string;
  relX: number;
  relY: number;
}

interface ScanResults {
  scope: string;
  totalLayers: number;
  scannedAt: string;
  issues: AuditIssue[];
  summary: {
    textStyleIssues: number;
    spacingIssues: number;
    radiusIssues: number;
    hiddenLayers: number;
    totalIssues: number;
  };
  frameWidth?: number;
  frameHeight?: number;
  frameName?: string;
  thumbnailBase64?: string;
}

function getLayerPath(node: SceneNode): string {
  const parts: string[] = [];
  let current = node.parent;
  while (current && current.type !== 'PAGE' && current.type !== 'DOCUMENT') {
    parts.unshift(current.name);
    current = current.parent as (BaseNode & ChildrenMixin) | null;
  }
  return parts.join(' / ');
}

function getRelPos(node: SceneNode, rootBounds: Rect | null): { relX: number; relY: number } {
  if (!rootBounds) return { relX: 0.5, relY: 0.5 };
  try {
    const bb = (node as any).absoluteBoundingBox;
    if (bb) {
      const relX = Math.max(0, Math.min(1, (bb.x + bb.width / 2 - rootBounds.x) / rootBounds.width));
      const relY = Math.max(0, Math.min(1, (bb.y + bb.height / 2 - rootBounds.y) / rootBounds.height));
      return { relX, relY };
    }
  } catch (e) {}
  return { relX: 0.5, relY: 0.5 };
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
    const bv = (node as any).boundVariables;
    return (bv as Record<string, unknown>) || {};
  } catch {
    return {};
  }
}

function scanNode(
  node: SceneNode,
  issues: AuditIssue[],
  layerCount: { value: number },
  rootBounds: Rect | null
) {
  layerCount.value++;

  const { relX, relY } = getRelPos(node, rootBounds);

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
      relX,
      relY,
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
          relX,
          relY,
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
          relX,
          relY,
        });
      }
    } catch {
      // Skip nodes we can't inspect
    }
  }

  // Corner radius token check — skip instances (bindings live on the master)
  if ('cornerRadius' in node && node.type !== 'INSTANCE') {
    try {
      const n = node as any;
      const bv = n.boundVariables || {};

      const unbound: string[] = [];

      // Figma always stores radius bindings on individual corner keys,
      // never on 'cornerRadius' directly — so always check the four keys.
      const cr = n.cornerRadius;
      const hasSomeRadius = (typeof cr === 'number' && cr > 0) || typeof cr === 'symbol';

      if (hasSomeRadius) {
        const corners: Array<{ key: string; label: string }> = [
          { key: 'topLeftRadius',     label: 'top-left' },
          { key: 'topRightRadius',    label: 'top-right' },
          { key: 'bottomRightRadius', label: 'bottom-right' },
          { key: 'bottomLeftRadius',  label: 'bottom-left' },
        ];
        const unboundCorners: Array<{ label: string; val: number }> = [];
        for (let ci = 0; ci < corners.length; ci++) {
          const c = corners[ci];
          const val = n[c.key];
          if (typeof val === 'number' && val > 0 && !bv[c.key]) {
            unboundCorners.push({ label: c.label, val: val });
          }
        }
        if (unboundCorners.length === 4 &&
            unboundCorners[0].val === unboundCorners[1].val &&
            unboundCorners[1].val === unboundCorners[2].val &&
            unboundCorners[2].val === unboundCorners[3].val) {
          // All four corners unbound with same value — report as one
          unbound.push(unboundCorners[0].val + 'px');
        } else {
          for (let ui = 0; ui < unboundCorners.length; ui++) {
            unbound.push(unboundCorners[ui].label + ' (' + unboundCorners[ui].val + 'px)');
          }
        }
      }

      if (unbound.length > 0) {
        issues.push({
          id: 'issue-' + (++issueCounter),
          type: 'radius',
          severity: 'warning',
          layerName: node.name,
          layerPath: getLayerPath(node),
          layerId: node.id,
          description: 'Corner radius not bound to variables: ' + unbound.join(', '),
          suggestedFix: 'Bind corner radius to a variable from your design system',
          relX: relX,
          relY: relY,
        });
      }
    } catch (e) {}
  }

  // Recurse into children
  if ('children' in node) {
    for (const child of node.children) {
      scanNode(child as SceneNode, issues, layerCount, rootBounds);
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

  // Get root frame bounds for minimap positioning
  let rootBounds: Rect | null = null;
  let frameWidth: number | undefined;
  let frameHeight: number | undefined;
  let frameName: string | undefined;

  if (scope === 'selection' && nodesToScan.length === 1) {
    const rootNode = nodesToScan[0];
    try {
      const bb = (rootNode as any).absoluteBoundingBox;
      if (bb) {
        rootBounds = { x: bb.x, y: bb.y, width: bb.width, height: bb.height };
        frameWidth = bb.width;
        frameHeight = bb.height;
      }
    } catch (e) {}
    frameName = rootNode.name;
  }

  for (const node of nodesToScan) {
    scanNode(node, issues, layerCount, rootBounds);
  }

  const textStyleIssues = issues.filter(function(i) { return i.type === 'text-style'; }).length;
  const spacingIssues = issues.filter(function(i) { return i.type === 'spacing'; }).length;
  const radiusIssues = issues.filter(function(i) { return i.type === 'radius'; }).length;
  const hiddenLayers = issues.filter(function(i) { return i.type === 'hidden'; }).length;

  return {
    scope,
    totalLayers: layerCount.value,
    scannedAt: new Date().toISOString(),
    issues,
    summary: { textStyleIssues, spacingIssues, radiusIssues, hiddenLayers, totalIssues: issues.length },
    frameWidth,
    frameHeight,
    frameName,
  };
}

async function runScan(scope: 'selection' | 'page' | 'document') {
  scanVersion++;
  const currentVersion = scanVersion;

  const results = performScan(scope);
  if (!results) {
    figma.ui.postMessage({ type: 'scan-cancelled' });
    return;
  }

  // Export thumbnail for single-frame selection scans
  if (scope === 'selection' && figma.currentPage.selection.length === 1) {
    const node = figma.currentPage.selection[0];
    try {
      const bytes = await node.exportAsync({
        format: 'PNG',
        constraint: { type: 'WIDTH', value: 340 },
      });
      if (currentVersion === scanVersion) {
        results.thumbnailBase64 = 'data:image/png;base64,' + figma.base64Encode(bytes);
      }
    } catch (e) {}
  }

  if (currentVersion !== scanVersion) return;

  // Persist without thumbnail to save clientStorage space
  const toStore = Object.assign({}, results, { thumbnailBase64: undefined });
  figma.clientStorage.setAsync('lastResults', toStore).catch(function() {});
  figma.ui.postMessage({ type: 'scan-complete', results });
}

figma.ui.onmessage = async function(msg: {
  type: string;
  scope?: 'selection' | 'page' | 'document';
  layerId?: string;
}) {
  try {
    if (msg.type === 'scan') {
      await runScan(msg.scope || 'selection');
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
