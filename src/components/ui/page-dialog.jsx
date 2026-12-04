import React, { createContext, useContext } from 'react';
import * as Base from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

// Same API as ui/dialog. Inside <PageMode> the outermost dialog renders as part of the page.
const PageModeContext = createContext(false);
const InPageContext = createContext(false);

export const PageMode = ({ children }) => (
  <PageModeContext.Provider value={true}>{children}</PageModeContext.Provider>
);
export const usePageMode = () => useContext(PageModeContext);

export function Dialog(props) {
  const asPage = useContext(PageModeContext);
  if (!asPage) {
    return (
      <InPageContext.Provider value={false}>
        <Base.Dialog {...props} />
      </InPageContext.Provider>
    );
  }
  return (
    <PageModeContext.Provider value={false}>
      <InPageContext.Provider value={true}>{props.open === false ? null : props.children}</InPageContext.Provider>
    </PageModeContext.Provider>
  );
}

export function DialogContent({ className, children, ...props }) {
  if (!useContext(InPageContext)) {
    return <Base.DialogContent className={className} {...props}>{children}</Base.DialogContent>;
  }
  return (
    <div
      {...props}
      className={cn('grid w-full gap-4 mx-auto rounded-2xl border border-slate-100 bg-white p-5 sm:p-8 [&>*]:min-w-0', className, 'max-h-none overflow-visible')}>
      {children}
    </div>
  );
}

export function DialogHeader(props) {
  return <Base.DialogHeader {...props} />;
}

export function DialogTitle({ className, ...props }) {
  if (!useContext(InPageContext)) return <Base.DialogTitle className={className} {...props} />;
  return <h1 className={cn('text-xl font-bold', className)} {...props} />;
}

export function DialogDescription({ className, ...props }) {
  if (!useContext(InPageContext)) return <Base.DialogDescription className={className} {...props} />;
  return <p className={cn('text-sm text-muted-foreground', className)} {...props} />;
}
