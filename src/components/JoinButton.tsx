import { Linking } from 'react-native';
import { Game } from '../data';
import { useSocial } from '../social/SocialProvider';
import { C } from '../theme';
import { Chunky } from './Chunky';
import { Txt } from './Txt';

// Opens a real listing's sign-up page in the browser.
export function openSignup(g: Game) {
  if (g.url) Linking.openURL(g.url).catch(() => {});
}

export function JoinButton({ g, joined, onJoin, onLeave }: { g: Game; joined: boolean; onJoin: (id: string) => void; onLeave: (id: string) => void }) {
  const { user } = useSocial();
  const hosting = !!g.hosted && g.hosted.host === user?.uid;
  if (g.url) {
    return (
      <Chunky
        depth={0}
        radius={999}
        height={38}
        bg={C.card}
        onPress={() => openSignup(g)}
        faceStyle={{ paddingHorizontal: 12 }}
      >
        <Txt w={800} size={14}>Sign up ↗</Txt>
      </Chunky>
    );
  }
  return (
    <Chunky
      depth={joined ? 3 : 0}
      radius={999}
      height={38}
      bg={joined ? C.g : C.card}
      shadow={C.gd}
      border={!joined}
      onPress={() => (joined ? onLeave(g.id) : onJoin(g.id))}
      faceStyle={{ paddingHorizontal: 14 }}
    >
      <Txt w={800} size={14}>
        {hosting ? 'Hosting' : joined ? 'In ✓' : g.hosted && g.have >= g.cap ? 'Full' : 'Join'}
      </Txt>
    </Chunky>
  );
}

// Short line under a game's title: where, plus price and source for real listings, or the host.
export function gameSubtitle(g: Game) {
  if (g.hosted) return `${g.place} · hosted by ${g.hosted.hostName}`;
  if (g.url) return [g.place, g.price, `via ${g.source}`].filter(Boolean).join(' · ');
  return g.place;
}
