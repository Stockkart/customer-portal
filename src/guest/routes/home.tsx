import { Box, Stack, Text } from '@inventory-platform/ui-kit';

export function meta() {
  return [{ title: 'Order from your table' }, { name: 'robots', content: 'noindex' }];
}

/** Nothing to browse here: guests arrive from the QR code on their table. */
export default function Home() {
  return (
    <Box padding="lg">
      <Stack gap="sm">
        <Text weight="semibold">Scan the QR code on your table to order.</Text>
      </Stack>
    </Box>
  );
}
