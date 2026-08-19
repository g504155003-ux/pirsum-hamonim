import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Monitor, Smartphone } from 'lucide-react';

export default function PreviewDialog({ open, onClose, html }) {
  const [device, setDevice] = useState('desktop');

  const srcDoc = useMemo(() => html || '', [html]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">תצוגה מקדימה</DialogTitle>
        </DialogHeader>
        <div className="flex items-center gap-2 mb-3">
          <Button
            size="sm"
            variant={device === 'desktop' ? 'default' : 'outline'}
            onClick={() => setDevice('desktop')}
            className="gap-2"
          >
            <Monitor className="w-4 h-4" /> מחשב
          </Button>
          <Button
            size="sm"
            variant={device === 'mobile' ? 'default' : 'outline'}
            onClick={() => setDevice('mobile')}
            className="gap-2"
          >
            <Smartphone className="w-4 h-4" /> נייד
          </Button>
        </div>
        <div className="flex justify-center bg-slate-100 rounded-lg p-3 overflow-auto" style={{ maxHeight: '65vh' }}>
          <iframe
            title="preview"
            srcDoc={srcDoc}
            className="bg-white rounded shadow-lg"
            style={{
              width: device === 'mobile' ? '375px' : '100%',
              maxWidth: device === 'mobile' ? '375px' : '600px',
              height: '70vh',
              border: '1px solid #e2e8f0',
              direction: 'rtl',
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}