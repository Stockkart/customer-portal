import {
  Alert,
  Badge,
  Box,
  Button,
  Inline,
  Stack,
  Text,
  type BadgeVariant,
} from '@inventory-platform/ui-kit';
import { STATUS_LABEL, rupees, orderTime } from '../lib/guestView';
import type { GuestMenu, GuestOrder, GuestOrderStatus } from '../types/guest';

function statusVariant(status: GuestOrderStatus): BadgeVariant {
  if (status === 'REJECTED') return 'danger';
  if (status === 'SENT') return 'success';
  if (status === 'AWAITING_PAYMENT') return 'warning';
  return 'info';
}

interface OrderCardProps {
  order: GuestOrder;
  menu: GuestMenu;
  claiming: boolean;
  claimFailed: boolean;
  onPaid: () => void;
}

export function OrderCard({ order, menu, claiming, claimFailed, onPaid }: OrderCardProps) {
  const owes = order.balance > 0 && order.status !== 'REJECTED';
  const showUpi = owes && Boolean(menu.upiId || menu.upiQrImageUrl);
  return (
    <Box
      as="article"
      aria-label={`Order ${order.orderNo}`}
      bg="surface"
      border
      rounded="lg"
      padding="md"
    >
      <Stack gap="xs">
        <Inline gap="sm" justify="between" align="start">
          <Stack gap="none">
            <Text weight="semibold" style={{ whiteSpace: 'nowrap' }}>
              Order #{order.orderNo}
            </Text>
            {order.createdAt ? (
              <Text variant="caption" color="muted">
                Placed {orderTime(order.createdAt)}
              </Text>
            ) : null}
          </Stack>
          <Stack gap="xs" align="end">
            <Badge variant={statusVariant(order.status)}>{STATUS_LABEL[order.status]}</Badge>
            {showUpi && menu.upiId ? (
              <Box
                px="sm"
                py="xs"
                style={{
                  borderRadius: 'var(--sk-radius-md)',
                  border: '1px solid var(--sk-color-accent)',
                  background: 'var(--sk-color-accent-soft)',
                }}
              >
                <Text variant="micro" color="muted" align="right">
                  Pay by UPI to
                </Text>
                <Text
                  weight="bold"
                  align="right"
                  style={{ color: 'var(--sk-color-accent-text)', wordBreak: 'break-all' }}
                >
                  {menu.upiId}
                </Text>
              </Box>
            ) : null}
          </Stack>
        </Inline>
        {order.lines.map((line, index) => (
          <Stack key={index} gap="none">
            <Text variant="caption">
              {line.quantity} × {line.name} · {rupees(line.lineTotal)}
            </Text>
            {line.extras?.length ? (
              <Text variant="micro" color="muted">
                {line.extras.map((e) => e.name).join(', ')}
              </Text>
            ) : null}
          </Stack>
        ))}
        {order.voucherCode ? (
          <Text variant="caption">
            Voucher {order.voucherCode}: {rupees(order.voucherDiscount ?? 0)} off
          </Text>
        ) : null}
        <Text>Total {rupees(order.amount)}</Text>
        {order.paid > 0 ? <Text variant="caption">Paid {rupees(order.paid)}</Text> : null}
        {order.soldOut && order.status !== 'REJECTED' ? (
          <Alert variant="warning">
            An item sold out after you paid. The cashier will refund {rupees(order.paid)}.
          </Alert>
        ) : null}
        {owes ? (
          <Text weight="bold" variant="heading4">
            Pay {rupees(order.payAmount)} for this order
          </Text>
        ) : null}
        {order.status !== 'REJECTED' && !owes && order.balance < 0 ? (
          <Text weight="semibold">Return {rupees(-order.balance)}</Text>
        ) : null}
        {order.status !== 'REJECTED' && !owes && order.balance === 0 ? (
          <Text weight="semibold">Settled</Text>
        ) : null}
        {order.status === 'REJECTED' && order.paid > 0 ? (
          <Text variant="caption">Ask the staff for your {rupees(order.paid)} back.</Text>
        ) : null}
        {showUpi ? (
          <Stack gap="xs">
            {menu.upiQrImageUrl ? (
              <img
                src={menu.upiQrImageUrl}
                alt="Shop UPI scanner"
                width={220}
                height={220}
                style={{ alignSelf: 'center', maxWidth: '100%', height: 'auto' }}
              />
            ) : null}
            {order.status === 'AWAITING_PAYMENT' ? (
              <Button size="lg" fullWidth loading={claiming} onClick={onPaid}>
                I have paid
              </Button>
            ) : null}
            {claimFailed ? (
              <Alert variant="danger">
                We could not tell the cafe you paid. Check your connection and tap again.
              </Alert>
            ) : null}
          </Stack>
        ) : null}
        {order.status === 'CUSTOMER_SAYS_PAID' ? (
          <Text variant="caption">Thanks. The cafe is checking your payment.</Text>
        ) : null}
      </Stack>
    </Box>
  );
}
