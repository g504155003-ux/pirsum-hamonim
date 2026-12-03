import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

export default function ArticleImage({ uri, alt = '', className = '' }) {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    let cancelled = false;
    if (!uri) {
      setSrc(null);
      return;
    }
    if (uri.startsWith('http')) {
      setSrc(uri);
      return;
    }
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri })
      .then((res) => {
        if (!cancelled) setSrc(res.signed_url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [uri]);

  if (!src) {
    return <div className={`bg-gradient-to-br from-teal-50 to-slate-100 ${className}`} aria-hidden="true" />;
  }
  return <img src={src} alt={alt} loading="lazy" className={className} />;
}