import { Loader2, Type, Ruler, EyeOff, Palette } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';

interface ScanViewProps {
  onScan: (scope: 'selection' | 'page' | 'document') => void;
  isScanning: boolean;
}

export function ScanView({ onScan, isScanning }: ScanViewProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        <div className="space-y-6">
          {/* Description */}
          <div className="space-y-2">
            <h2 className="font-semibold font-[Satoshi] text-[36px] font-bold"><span className=""><span className="font-bold">Scan your design</span></span></h2>
            <p className="text-gray-600 text-[16px]">
              Automatically check for design system compliance issues:
            </p>
            <ul className="text-sm text-gray-600 space-y-1 ml-4">
              <li className="flex items-start gap-2">
                <Type className="w-4 h-4 text-purple-600 mt-0.5" />
                <span className="text-[16px]">Unlinked text styles</span>
              </li>
              <li className="flex items-start gap-2">
                <Ruler className="w-4 h-4 text-purple-600 mt-0.5" />
                <span className="text-[15px] text-[16px]">Spacing not using tokens</span>
              </li>
              <li className="flex items-start gap-2">
                <Palette className="w-4 h-4 text-purple-600 mt-0.5" />
                <span className="text-[16px]">Colors not bound to variables</span>
              </li>
              <li className="flex items-start gap-2">
                <EyeOff className="w-4 h-4 text-purple-600 mt-0.5" />
                <span className="text-[15px] text-[16px]">Hidden layers</span>
              </li>
            </ul>
          </div>

          {/* Scan Options */}
          <div className="space-y-3">
            <h3 className="font-medium text-sm text-gray-700"></h3>
            
            <Card className="p-4 hover:border-purple-300 transition-colors cursor-pointer group">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h4 className="font-medium mb-1 text-[16px] font-bold">Scan selected frame</h4>
                  <p className="text-gray-500 text-[16px]">Audit the selected frame for design system compliance.</p>
                </div>
              </div>
              <Button 
                onClick={() => onScan('selection')}
                disabled={isScanning}
                className="w-full bg-purple-600 hover:bg-purple-700 rounded-full h-11"
              >
                {isScanning ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  'Scan frame'
                )}
              </Button>
            </Card>
          </div>

          {/* Tips */}
          <div className="bg-purple-50 rounded-lg p-3 border border-purple-100">
            <p className="text-purple-800 text-[12px]">💡 Run audits regularly to catch design system issues early</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 px-4 py-3 bg-white">
        <p className="text-center text-xs text-gray-500">
          Made with ❤️ and 🍺 by{' '}
          <a
            href="https://www.linkedin.com/in/reuben-mathew/"
            target="_blank"
            rel="noreferrer"
            className="text-purple-600 hover:underline"
          >
            Reuben Mathew
          </a>
        </p>
      </div>
    </div>
  );
}