export type IssueType = 'text-style' | 'spacing' | 'radius' | 'hidden';
export type IssueSeverity = 'error' | 'warning' | 'info';

export interface AuditIssue {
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

export interface ScanResults {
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
