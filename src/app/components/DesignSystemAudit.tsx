import { useEffect, useState } from 'react';
import { ScanView } from './ScanView';
import { ResultsView } from './ResultsView';
import { ScanResults } from './types';

export function DesignSystemAudit() {
  const [isScanning, setIsScanning] = useState(false);
  const [hasSelection, setHasSelection] = useState(false);
  const [results, setResults] = useState<ScanResults | null>(null);
  const [isRestored, setIsRestored] = useState(false);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const msg = event.data?.pluginMessage;
      if (!msg) return;

      if (msg.type === 'selection-change') {
        setHasSelection(msg.hasSelection);
      }

      if (msg.type === 'restore-results') {
        setResults(msg.results);
        setIsRestored(true);
      }

      if (msg.type === 'auto-scan-start') {
        setIsScanning(true);
      }

      if (msg.type === 'scan-complete') {
        setResults(msg.results);
        setIsRestored(false);
        setIsScanning(false);
      }

      if (msg.type === 'scan-cancelled') {
        setIsScanning(false);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleScan = (scope: 'selection' | 'page' | 'document') => {
    setIsScanning(true);
    parent.postMessage({ pluginMessage: { type: 'scan', scope } }, '*');
  };

  const handleReset = () => {
    setResults(null);
  };

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {!results ? (
        <ScanView onScan={handleScan} isScanning={isScanning} hasSelection={hasSelection} />
      ) : (
        <ResultsView results={results} onReset={handleReset} isRestored={isRestored} />
      )}
    </div>
  );
}
