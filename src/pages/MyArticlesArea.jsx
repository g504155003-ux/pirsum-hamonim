import React from 'react';
import { useSearchParams } from 'react-router-dom';
import BusinessAreaNav from '@/components/dashboard/BusinessAreaNav';
import MyArticles from './MyArticles';

export default function MyArticlesArea() {
  const [params] = useSearchParams();
  const businessId = params.get('businessId');
  return (
    <>
      {businessId && (
        <div className="max-w-6xl mx-auto px-4 pt-8">
          <BusinessAreaNav businessId={businessId} active="articles" />
        </div>
      )}
      <MyArticles key={businessId || 'all'} />
    </>
  );
}
