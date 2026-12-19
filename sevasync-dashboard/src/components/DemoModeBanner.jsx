import React from 'react';
import { Info } from 'lucide-react';

const DemoModeBanner = () => (
  <div className="flex items-start gap-2 border-b border-blue-100 bg-blue-50 px-4 py-2.5 text-xs text-blue-900 sm:items-center">
    <Info size={15} className="mt-0.5 shrink-0 sm:mt-0" aria-hidden="true" />
    <p>
      <strong>Public demo:</strong> sample data only. Changes are temporary and stay in this browser; nothing is sent to production.
    </p>
  </div>
);

export default DemoModeBanner;
