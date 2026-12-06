import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import ArticleImage from './ArticleImage';

/**
 * תמונת כרטיס התוכן — אם לא הועלתה תמונת שער, מוצגת התמונה הראשית של העסק.
 * כשאין גם תמונת עסק מוצג אייקון placeholder.
 */
export default function ArticleCover({ uri, businessId, alt = '', className = '' }) {
  const { data: businessImage } = useQuery({
    queryKey: ['businessPrimaryImage', businessId],
    enabled: !uri && !!businessId,
    staleTime: 1000 * 60 * 30,
    queryFn: async () => {
      const business = await base44.entities.Business.get(businessId);
      return business?.image_urls?.[0] || null;
    },
  });

  const resolved = uri || businessImage;

  if (resolved) {
    return <ArticleImage uri={resolved} alt={alt} className={className} />;
  }

  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-teal-50 to-slate-100 text-teal-500">
      <FileText className="w-10 h-10" />
    </div>
  );
}