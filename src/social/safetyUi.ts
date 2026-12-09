import { Alert } from 'react-native';
import { friendlyError } from './api';
import { blockUser, report, REPORT_REASONS, ReportKind } from './safety';
import { Person } from './types';

type Toast = (msg: string) => void;
const say = (toast: Toast | undefined, msg: string) => (toast ? toast(msg) : Alert.alert(msg));

// Asks why, then files the report.
export function askReport(by: string, what: string, r: { kind: ReportKind; gameId?: string; groupId?: string; messageId?: string; userId?: string; text?: string }, toast?: Toast) {
  Alert.alert(`Report ${what}`, 'What’s wrong? GoodGame reviews every report within 24 hours.', [
    ...REPORT_REASONS.map((reason) => ({
      text: reason,
      onPress: () =>
        report(by, { ...r, reason }).then(
          () => say(toast, 'Thanks for reporting. We’ll take a look.'),
          (e) => say(toast, friendlyError(e)),
        ),
    })),
    { text: 'Cancel', style: 'cancel' as const },
  ]);
}

export function askBlock(myUid: string, them: Person, toast?: Toast, after?: () => void) {
  Alert.alert(`Block ${them.name}?`, 'You won’t see their messages, games or profile, and they’ll be removed from your friends. They aren’t told. You can unblock them in Profile > Settings.', [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Block',
      style: 'destructive',
      onPress: () =>
        blockUser(myUid, them).then(
          () => {
            say(toast, `${them.name} is blocked`);
            after?.();
          },
          (e) => say(toast, friendlyError(e)),
        ),
    },
  ]);
}

// Report or block a player, with optional extra actions first (like "Remove friend").
export function personActions(myUid: string, them: Person, toast?: Toast, extra: { text: string; onPress: () => void; style?: 'destructive' }[] = []) {
  Alert.alert(them.name, them.username ? `@${them.username}` : undefined, [
    ...extra,
    { text: `Report ${them.name}`, onPress: () => askReport(myUid, 'player', { kind: 'user', userId: them.uid }, toast) },
    { text: `Block ${them.name}`, style: 'destructive', onPress: () => askBlock(myUid, them, toast) },
    { text: 'Cancel', style: 'cancel' },
  ]);
}
