export type IssueType = 'text-style' | 'spacing' | 'color' | 'hidden';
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
}

export interface ScanResults {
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
