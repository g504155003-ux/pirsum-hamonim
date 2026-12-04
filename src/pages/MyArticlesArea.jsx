import React from 'react';
import { useSearchParams } from 'react-router-dom';
import BusinessAreaNav from '@/components/dashboard/BusinessAreaNav';
import MyArticles from './MyArticles';

export default function MyArticlesArea() {
  const [params] = useSearchParams();
  const businessId = params.get('businessId');
  return (
    <div>
      {businessId && <BusinessAreaNav businessId={businessId} active="articles" className="mx-auto max-w-6xl px-4" />}
      <MyArticles key={businessId || 'all'} />
    </div>
  );
}
