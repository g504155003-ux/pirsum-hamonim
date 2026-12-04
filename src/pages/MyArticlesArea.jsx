import React from 'react';
import { useSearchParams } from 'react-router-dom';
import AreaHeader from '@/components/dashboard/AreaHeader';
import BusinessAreaNav from '@/components/dashboard/BusinessAreaNav';
import MyArticles from './MyArticles';

export default function MyArticlesArea() {
  const [params] = useSearchParams();
  const businessId = params.get('businessId');
  return (
    <div>
      {businessId && (
        <>
          <div className="container mx-auto px-4 pt-8"><AreaHeader scrollPast className="mb-12" /></div>
          <BusinessAreaNav businessId={businessId} active="articles" className="container mx-auto px-4" />
        </>
      )}
      <MyArticles key={businessId || 'all'} />
    </div>
  );
}
