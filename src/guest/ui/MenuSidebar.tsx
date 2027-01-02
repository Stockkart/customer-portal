import {
  Box,
  Button,
  IconButton,
  Input,
  Text,
  navItemClassName,
  navItemLabelClassName,
  shellChrome,
} from '@inventory-platform/ui-kit';
import { Menu, Search } from 'lucide-react';
import type { DishFilter } from '../lib/dishFilter';
import type { GuestMenu } from '../types/guest';
import { toneClass } from '../lib/guestView';
import { ShopLogo } from './ShopLogo';

interface MenuSidebarProps {
  menu: GuestMenu;
  /** Dishes shown per section under the current search and filters; a section with none is left out. */
  counts: number[];
  /** The section being read; null while the Order tab is open. */
  active: number | null;
  onPick: (index: number) => void;
  query: string;
  onQuery: (query: string) => void;
  filter: DishFilter;
  available: DishFilter;
  onToggleBestseller: () => void;
  /** Set on a phone, where the sidebar is a drawer. */
  onClose?: () => void;
}

/** The whole menu at a glance, in the shop app's sidebar: search, bestsellers and every section. */
export function MenuSidebar({
  menu,
  counts,
  active,
  onPick,
  query,
  onQuery,
  filter,
  available,
  onToggleBestseller,
  onClose,
}: MenuSidebarProps) {
  return (
    <>
      <Box className={shellChrome.sidebarHeader} display="flex" justify="between" gap="sm">
        <ShopLogo url={menu.logoUrl} shopName={menu.shopName} className="guest-logo-rail" />
        <Box minWidth="0" flex="1">
          <Text truncate weight="semibold" className="guest-rail-title">
            {menu.shopName}
          </Text>
          <Text as="p" truncate variant="caption" className="guest-rail-note">
            {menu.shopQr ? 'Order at counter' : menu.tableName}
          </Text>
        </Box>
        {onClose ? (
          <IconButton
            autoFocus
            label="Close sidebar"
            className={shellChrome.sidebarToggle}
            onClick={onClose}
          >
            <Menu size={18} aria-hidden="true" />
          </IconButton>
        ) : null}
      </Box>
      <Box className={shellChrome.sidebarSearchWrap}>
        <Box className={shellChrome.sidebarSearch}>
          <Search size={15} className={shellChrome.sidebarSearchIcon} aria-hidden="true" />
          <Input
            type="search"
            aria-label="Find a dish"
            placeholder="Find a dish"
            className={shellChrome.sidebarSearchInput}
            value={query}
            maxLength={40}
            onChange={(e) => onQuery(e.target.value)}
          />
        </Box>
        {available.bestseller || filter.bestseller ? (
          <Button
            variant="outline"
            size="sm"
            className="guest-filter"
            aria-pressed={filter.bestseller}
            onClick={onToggleBestseller}
          >
            Bestseller
          </Button>
        ) : null}
      </Box>
      <Box as="nav" aria-label="Menu sections" className={`${shellChrome.sidebarNav} guest-nav`}>
        {menu.sections.map((section, index) =>
          counts[index] > 0 ? (
            <Button
              key={section.title}
              fullWidth
              align="start"
              variant="ghost"
              aria-current={index === active ? 'true' : undefined}
              className={`${navItemClassName(index === active)} guest-nav-item ${toneClass(index)}`}
              onClick={() => onPick(index)}
            >
              <Text as="span" truncate className={`guest-title ${navItemLabelClassName}`}>
                {section.title}
              </Text>
              <Text as="span" className="guest-nav-count">
                {counts[index]}
              </Text>
            </Button>
          ) : null,
        )}
        {counts.every((count) => count === 0) ? (
          <Text variant="caption" className={shellChrome.sidebarSearchEmpty}>
            No dishes found
          </Text>
        ) : null}
      </Box>
      <Box className={`${shellChrome.sidebarFooter} guest-rail-foot`}>
        <Text as="p" variant="caption" className="guest-rail-note">
          {menu.pricesIncludeGst ? 'Prices include GST' : 'GST is added to these prices'}
        </Text>
        <Text as="p" variant="caption" className="guest-rail-note">
          Ordering by stockkart.co.in
        </Text>
      </Box>
    </>
  );
}
