import { useState } from 'react';
import { INSTITUTE_LOGO_URL } from '../utils/format';

interface BrandLogoProps {
  size?: 'sm' | 'md';
  onClick?: () => void;
}

export function BrandLogo({ size = 'md', onClick }: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);
  const iconSize = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-9 h-9 text-sm';
  const textClass = size === 'sm' ? 'text-title-md' : 'text-headline-md';

  const content = (
    <>
      {!imgError ? (
        <img
          src={INSTITUTE_LOGO_URL}
          alt="Логотип Taylor Institute"
          width={256}
          height={256}
          onError={() => setImgError(true)}
          className={`${iconSize} rounded-full object-cover shrink-0 border border-light-outline-variant/60`}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`${iconSize} rounded-full bg-light-primary text-light-secondary-container font-headline font-bold inline-flex items-center justify-center shrink-0`}
        >
          TI
        </span>
      )}
      <span className={`font-headline ${textClass} text-light-primary whitespace-nowrap shrink-0`}>
        Taylor Institute
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-2.5 tracking-tight hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 rounded-sm"
      >
        {content}
      </button>
    );
  }

  return <div className="inline-flex items-center gap-2.5 tracking-tight">{content}</div>;
}
