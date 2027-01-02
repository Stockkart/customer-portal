import { useState } from 'react';
import { Box } from '@inventory-platform/ui-kit';
import { guestPhotoSrc } from '../api/cafe-guest.api';

interface ShopLogoProps {
  /** The menu's `logoUrl`; nothing is drawn without one. */
  url?: string | null;
  shopName: string;
  className?: string;
}

/** The shop's logo beside its name (cafe menu logo); gone quietly if the picture fails to load. */
export function ShopLogo({ url, shopName, className }: ShopLogoProps) {
  const [failed, setFailed] = useState(false);
  const src = url && !failed ? guestPhotoSrc(url) : null;
  if (!src) return null;
  return (
    <Box as="span" className={`guest-logo${className ? ` ${className}` : ''}`}>
      <img
        src={src}
        alt={`${shopName} logo`}
        width={40}
        height={40}
        onError={() => setFailed(true)}
      />
    </Box>
  );
}
