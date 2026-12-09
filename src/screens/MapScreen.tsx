import { Ref, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Pressable, ScrollView, TextInput, View } from 'react-native';
import MapView, { MapPressEvent, Marker, Region } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chunky } from '../components/Chunky';
import { CloseIcon, FilterIcon, LocateIcon } from '../components/Icons';
import { JoinButton } from '../components/JoinButton';
import { Eyebrow, Light, Txt } from '../components/Txt';
import { AREA, AreaKey, EventKind, eventKind, Game, METRO, MetroKey, REGIONS, RegionKey, Sport, SPORT } from '../data';
import { useApp } from '../store';
import { C, font } from '../theme';

export type MapHandle = { showGame: (id: string) => void };

const W = Dimensions.get('window').width;
// Matches the design's "zoom < 7" switch between region pills and individual pins.
const PILL_LNG_DELTA = 4.3;
const ME = { latitude: 34.0, longitude: -118.44 };
const US = AREA.US.b;
const INITIAL: Region = {
  latitude: (US[0][0] + US[1][0]) / 2,
  longitude: (US[0][1] + US[1][1]) / 2,
  latitudeDelta: US[1][0] - US[0][0],
  longitudeDelta: US[1][1] - US[0][1],
};

type LL = { latitude: number; longitude: number };

export function MapScreen({ ref }: { ref?: Ref<MapHandle> }) {
  const { s, act } = useApp();
  const insets = useSafeAreaInsets();
  const map = useRef<MapView>(null);
  const lastMarkerTap = useRef(0);
  const [region, setRegion] = useState<Region>(INITIAL);
  const [q, setQ] = useState('');
  const [area, setArea] = useState<AreaKey | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [me, setMe] = useState(false);

  const fitArea = (k: AreaKey, animated = true) => {
    const [[s0, w0], [n0, e0]] = AREA[k].b;
    map.current?.fitToCoordinates(
      [
        { latitude: s0, longitude: w0 },
        { latitude: n0, longitude: e0 },
      ],
      { edgePadding: { top: insets.top + 130, right: 20, bottom: 130, left: 20 }, animated },
    );
  };
  const flyArea = (k: AreaKey) => {
    setArea(k);
    setSel(null);
    fitArea(k);
  };
  const flyTo = (ll: LL, delta: number) => map.current?.animateToRegion({ ...ll, latitudeDelta: delta, longitudeDelta: delta }, 1100);

  useImperativeHandle(ref, () => ({
    showGame: (id: string) => {
      const g = s.games.find((x) => x.id === id);
      if (!g) return;
      setSel(id);
      setArea(METRO[g.m][1]);
      setTimeout(() => flyTo({ latitude: g.lat, longitude: g.lng }, 0.08), 120);
    },
  }));

  // Map filters: empty means show everything.
  const [sports, setSports] = useState<Set<Sport>>(new Set());
  const [kinds, setKinds] = useState<Set<EventKind>>(new Set());
  const toggle = <T,>(set: Set<T>, v: T) => {
    const n = new Set(set);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    return n;
  };
  const sportList = useMemo(() => (Object.keys(SPORT) as Sport[]).filter((sp) => s.games.some((g) => g.sport === sp)), [s.games]);
  const filtered = sports.size + kinds.size > 0;
  const [filterOpen, setFilterOpen] = useState(false);

  const visible = useMemo(() => {
    const t = q.toLowerCase().trim();
    return s.games.filter(
      (g) =>
        (!t || [g.title, g.place, g.sport, METRO[g.m][0]].join(' ').toLowerCase().includes(t)) &&
        (!sports.size || sports.has(g.sport)) &&
        (!kinds.size || kinds.has(eventKind(g))),
    );
  }, [q, s.games, sports, kinds]);

  const legendSports = useMemo(() => (Object.keys(SPORT) as Sport[]).filter((sp) => visible.some((g) => g.sport === sp)), [visible]);
  const zoomedOut = region.longitudeDelta > PILL_LNG_DELTA;
  const ppd = W / region.longitudeDelta; // screen points per degree of longitude

  // Pin positions. Pins sit at their real venue. Only pins that would overlap on screen are grouped:
  // a small group fans out around its spot, and a big group shows as one count bubble until you zoom in.
  const layout = useMemo(() => {
    const pos: Record<string, LL> = {};
    const labels: { k: MetroKey; at: LL }[] = [];
    const clusters: { key: string; n: number; at: LL; ids: string[] }[] = [];
    if (zoomedOut) return { pos, labels, clusters };
    const deep = region.longitudeDelta < 0.03; // street level: always fan out
    (Object.keys(METRO) as MetroKey[]).forEach((k) => {
      const gs = visible.filter((g) => g.m === k);
      if (!gs.length) return;
      const cos = Math.cos((gs[0].lat * Math.PI) / 180);
      const toLL = (x: number, y: number): LL => ({ latitude: (-y * cos) / ppd, longitude: x / ppd });
      // Greedy grouping in screen points: a pin joins the first group whose center is within one pin width.
      const groups: { x: number; y: number; gs: Game[] }[] = [];
      gs.forEach((g) => {
        const x = g.lng * ppd;
        const y = (-g.lat * ppd) / cos;
        const grp = groups.find((o) => Math.hypot(o.x - x, o.y - y) < 40);
        if (!grp) return groups.push({ x, y, gs: [g] });
        grp.x = (grp.x * grp.gs.length + x) / (grp.gs.length + 1);
        grp.y = (grp.y * grp.gs.length + y) / (grp.gs.length + 1);
        grp.gs.push(g);
      });
      groups.forEach((grp, gi) => {
        const n = grp.gs.length;
        if (n === 1) {
          const g = grp.gs[0];
          pos[g.id] = { latitude: g.lat, longitude: g.lng };
        } else if (n <= 4 || deep) {
          // Spiral out from the shared spot so pins don't overlap (a ring for small groups).
          grp.gs.forEach((g, i) => {
            const r = n <= 4 ? Math.max(30, (n * 52) / (2 * Math.PI)) : 30 * Math.sqrt(i + 0.5);
            const t = n <= 4 ? (i / n) * 2 * Math.PI - Math.PI / 2 : i * 2.4;
            pos[g.id] = toLL(grp.x + r * Math.cos(t), grp.y + r * Math.sin(t));
          });
        } else clusters.push({ key: `${k}-${gi}`, n, at: toLL(grp.x, grp.y), ids: grp.gs.map((g) => g.id) });
      });
      const top = Math.max(...gs.map((g) => pos[g.id]?.latitude ?? g.lat));
      const cx = gs.reduce((a, g) => a + g.lng, 0) / gs.length;
      labels.push({ k, at: { latitude: top + (26 * cos) / ppd, longitude: cx } });
    });
    return { pos, labels, clusters };
  }, [visible, zoomedOut, ppd, region.longitudeDelta]);

  const pills = useMemo(
    () =>
      REGIONS.map((a) => {
        const gs = visible.filter((g) => METRO[g.m][1] === a);
        if (!gs.length) return null;
        return {
          a,
          n: gs.length,
          at: { latitude: gs.reduce((x, g) => x + g.lat, 0) / gs.length, longitude: gs.reduce((x, g) => x + g.lng, 0) / gs.length },
        };
      }).filter(Boolean) as { a: RegionKey; n: number; at: LL }[],
    [visible],
  );

  const onMapPress = (e: MapPressEvent) => {
    if (e.nativeEvent.action === 'marker-press' || Date.now() - lastMarkerTap.current < 400) return;
    setSel(null);
  };

  const selGame = sel ? s.games.find((g) => g.id === sel) ?? null : null;

  return (
    <View style={{ flex: 1, backgroundColor: '#d1e1e9' }}>
      <MapView
        ref={map}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        initialRegion={INITIAL}
        mapType="mutedStandard"
        showsPointsOfInterests={false}
        showsCompass={false}
        pitchEnabled={false}
        rotateEnabled={false}
        onMapReady={() => fitArea('US', false)}
        onRegionChangeComplete={setRegion}
        onPress={onMapPress}
      ><Light>
        {zoomedOut
          ? pills.map(({ a, n, at }) => (
              <Marker
                key={'pill-' + a}
                coordinate={at}
                anchor={a === 'NorCal' ? { x: 0.3, y: 1.15 } : a === 'SoCal' ? { x: 0.3, y: -0.15 } : { x: 0.5, y: 0.5 }}
                onPress={() => {
                  lastMarkerTap.current = Date.now();
                  flyArea(a);
                }}
              >
                <View style={{ backgroundColor: C.ink, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center', shadowColor: C.g, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 0 }}>
                  <Txt w={800} size={14} color={C.white}>{AREA[a].name}</Txt>
                  <Txt mono w={600} size={11} color={C.g}>{n} RUNS</Txt>
                </View>
              </Marker>
            ))
          : [
              ...layout.labels.map(({ k, at }) => (
                <Marker key={'lbl-' + k} coordinate={at} anchor={{ x: 0.5, y: 1 }} tappable={false}>
                  <View style={{ backgroundColor: 'rgba(27,25,21,0.85)', paddingVertical: 2, paddingHorizontal: 6, borderRadius: 4 }}>
                    <Txt mono w={700} size={11} color={C.mute} style={{ letterSpacing: 1.1, textTransform: 'uppercase' }}>{METRO[k][0]}</Txt>
                  </View>
                </Marker>
              )),
              ...layout.clusters.map((c) => (
                <Marker
                  key={'cl-' + c.key}
                  coordinate={c.at}
                  anchor={{ x: 0.5, y: 0.5 }}
                  zIndex={20}
                  onPress={() => {
                    lastMarkerTap.current = Date.now();
                    const pts = s.games.filter((g) => c.ids.includes(g.id)).map((g) => ({ latitude: g.lat, longitude: g.lng }));
                    const lat = pts.map((p) => p.latitude);
                    const lng = pts.map((p) => p.longitude);
                    const span = Math.max(Math.max(...lat) - Math.min(...lat), Math.max(...lng) - Math.min(...lng));
                    // Zoom in on the group; if its games share one spot, go to street level so they fan out.
                    flyTo({ latitude: (Math.max(...lat) + Math.min(...lat)) / 2, longitude: (Math.max(...lng) + Math.min(...lng)) / 2 }, Math.max(0.02, span * 2.5));
                  }}
                >
                  <View style={{ padding: 6 }}>
                    <View style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, borderWidth: 2, borderColor: C.ink, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center', shadowColor: C.ink, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 1, shadowRadius: 0 }}>
                      <Txt w={800} size={14} color={C.ink}>{c.n} games</Txt>
                    </View>
                  </View>
                </Marker>
              )),
              ...visible.filter((g) => layout.pos[g.id] || g.id === sel).map((g) => {
                const isSel = sel === g.id;
                const mine = s.joined.has(g.id);
                return (
                  <Marker
                    key={`pin-${g.id}-${isSel}-${mine}`}
                    coordinate={layout.pos[g.id] ?? { latitude: g.lat, longitude: g.lng }}
                    anchor={{ x: 0.5, y: 0.5 }}
                    zIndex={isSel ? 10 : 1}
                    onPress={() => {
                      lastMarkerTap.current = Date.now();
                      setSel(g.id);
                      map.current?.animateCamera({ center: { latitude: g.lat, longitude: g.lng } }, { duration: 400 });
                    }}
                  >
                    <View style={{ padding: 6 }}>
                      <View
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 19,
                          borderWidth: isSel ? 3 : 2,
                          borderColor: isSel || mine ? C.g : C.ink,
                          backgroundColor: SPORT[g.sport][0],
                          alignItems: 'center',
                          justifyContent: 'center',
                          transform: [{ scale: isSel ? 1.2 : 1 }],
                          shadowColor: C.ink,
                          shadowOffset: { width: 0, height: 3 },
                          shadowOpacity: 1,
                          shadowRadius: 0,
                        }}
                      >
                        {g.cap ? <Txt mono w={700} size={14} color={C.ink}>{g.cap - g.have}</Txt> : null}
                      </View>
                    </View>
                  </Marker>
                );
              }),
            ]}
        {me ? (
          <Marker coordinate={ME} anchor={{ x: 0.5, y: 0.5 }} tappable={false}>
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(47,107,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#2f6bff', borderWidth: 3, borderColor: C.card }} />
            </View>
          </Marker>
        ) : null}
      </Light></MapView>

      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 6, left: 14, right: 14, gap: 10 }}>
        <View style={{ paddingBottom: 4 }}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 4, bottom: 0, backgroundColor: C.ink, borderRadius: 16 }} />
          <View style={{ height: 50, backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 }}>
            <View style={{ width: 14, height: 14, borderWidth: 2, borderColor: '#8a8984', borderRadius: 7 }} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search sport, park, or city"
              placeholderTextColor="#8a8984"
              returnKeyType="search"
              clearButtonMode="while-editing"
              style={{ flex: 1, fontFamily: font(500), fontSize: 15, color: C.paper }}
            />
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
          <Chunky depth={3} radius={999} height={34} bg={filtered || filterOpen ? C.g : C.card} shadow={filtered || filterOpen ? C.gd : C.screen} border={!(filtered || filterOpen)} onPress={() => setFilterOpen((o) => !o)} faceStyle={{ paddingHorizontal: 13, gap: 6 }}>
            <FilterIcon color={filtered || filterOpen ? C.ink : C.paper} />
            <Txt w={800} size={13}>{filtered ? `Filter · ${sports.size + kinds.size}` : 'Filter'}</Txt>
          </Chunky>
          {(Object.keys(AREA) as AreaKey[]).map((k) => {
            const on = area === k;
            return (
              <Chunky key={k} depth={3} radius={999} height={34} bg={on ? C.g : C.card} shadow={on ? C.gd : C.screen} border={!on} onPress={() => flyArea(k)} faceStyle={{ paddingHorizontal: 13 }}>
                <Txt w={800} size={13}>{AREA[k].name}</Txt>
              </Chunky>
            );
          })}
        </ScrollView>
        {filterOpen ? (
          <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 22, padding: 16, gap: 14 }}>
            <View style={{ gap: 8 }}>
              <Eyebrow color={C.mute}>Sport</Eyebrow>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {sportList.map((sp) => (
                  <FilterChip key={sp} label={sp} on={sports.has(sp)} color={SPORT[sp][0]} onPress={() => setSports((x) => toggle(x, sp))} />
                ))}
              </View>
            </View>
            <View style={{ gap: 8 }}>
              <Eyebrow color={C.mute}>Type</Eyebrow>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {(['pickup', 'league', 'tournament'] as const).map((k) => (
                  <FilterChip key={k} label={KIND_LABEL[k]} on={kinds.has(k)} onPress={() => setKinds((x) => toggle(x, k))} />
                ))}
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Pressable onPress={() => { setSports(new Set()); setKinds(new Set()); }} hitSlop={8}>
                <Txt w={700} size={14} color={filtered ? C.paper : C.mute}>Clear all</Txt>
              </Pressable>
              <Chunky depth={3} radius={999} height={36} bg={C.g} shadow={C.gd} border={false} onPress={() => setFilterOpen(false)} faceStyle={{ paddingHorizontal: 18 }}>
                <Txt w={800} size={14}>Show {visible.length} {visible.length === 1 ? 'game' : 'games'}</Txt>
              </Chunky>
            </View>
          </View>
        ) : null}
      </View>

      <Chunky
        style={{ position: 'absolute', right: 16, bottom: 116 + Math.max(0, insets.bottom - 34) }}
        depth={4}
        radius={14}
        height={48}
        faceStyle={{ width: 48 }}
        onPress={() => {
          setMe(true);
          setArea('SoCal');
          flyTo(ME, 0.15);
        }}
      >
        <LocateIcon color={C.paper} />
      </Chunky>

      {!zoomedOut && !sel && !filterOpen && visible.length ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 14, bottom: 116 + Math.max(0, insets.bottom - 34), right: 76, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 6, backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 18, paddingVertical: 9, paddingHorizontal: 14 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: C.paper, alignItems: 'center', justifyContent: 'center' }}>
              <Txt mono w={700} size={11}>12</Txt>
            </View>
            <Txt size={12} w={600}>= spots left</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: C.paper }} />
            <Txt size={12} w={600}>= see sign-up page</Txt>
          </View>
          {legendSports.map((sp) => (
            <View key={sp} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: SPORT[sp][0] }} />
              <Txt size={12} w={600}>{sp}</Txt>
            </View>
          ))}
        </View>
      ) : null}

      {s.games.length ? null : (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 14, right: 80, bottom: 116 + Math.max(0, insets.bottom - 34), backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 16, padding: 14, gap: 2 }}
        >
          <Txt w={700}>No games on the map yet</Txt>
          <Txt size={13} color={C.mute}>Pickup games will appear here as they're posted.</Txt>
        </View>
      )}

      <MapCard g={selGame} bottom={110 + Math.max(0, insets.bottom - 34)} onClose={() => setSel(null)} />
    </View>
  );
}

function MapCard({ g, bottom, onClose }: { g: Game | null; bottom: number; onClose: () => void }) {
  const { s, act } = useApp();
  const [shown, setShown] = useState<Game | null>(g);
  const a = useRef(new Animated.Value(g ? 1 : 0)).current;
  useEffect(() => {
    if (g) setShown(g);
    Animated.timing(a, { toValue: g ? 1 : 0, duration: 250, easing: Easing.bezier(0.3, 1.3, 0.5, 1), useNativeDriver: true }).start();
  }, [g, a]);
  const cur = g ?? shown;
  if (!cur) return null;
  const live = s.games.find((x) => x.id === cur.id) ?? cur;
  return (
    <Animated.View
      pointerEvents={g ? 'auto' : 'none'}
      style={{
        position: 'absolute',
        left: 14,
        right: 14,
        bottom,
        opacity: a,
        transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
      }}
    >
      <View style={{ position: 'absolute', left: 0, right: 0, top: 5, bottom: -5, backgroundColor: C.ink, borderRadius: 20 }} />
      <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.edge, borderRadius: 20, padding: 16, gap: 10 }}>
        <Pressable onPress={onClose} style={{ position: 'absolute', top: 10, right: 12, width: 28, height: 28, borderRadius: 14, backgroundColor: C.line, alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
          <CloseIcon color={C.paper} />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', paddingRight: 30 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: SPORT[live.sport][0], borderWidth: 2, borderColor: C.edge }} />
          <Eyebrow color={C.mute} numberOfLines={1} style={{ flexShrink: 1 }}>
            {KIND_LABEL[eventKind(live)]} · {live.sport} · {live.day} {live.time} · {METRO[live.m][0]}
          </Eyebrow>
        </View>
        <View style={{ gap: 2 }}>
          <Txt w={800} size={20}>{live.title}</Txt>
          <Txt size={14} color={C.mute}>{[live.place, live.level, live.url && live.cap ? `${live.price} on ${live.source}` : null].filter(Boolean).join(' · ')}</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {live.cap ? (
            <>
              <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' }}>
                <View style={{ height: '100%', width: `${(live.have / live.cap) * 100}%`, backgroundColor: C.g }} />
              </View>
              <Txt mono w={600} size={13}>{live.cap - live.have} spots left</Txt>
            </>
          ) : (
            <Txt size={13} color={C.mute} style={{ flex: 1 }} numberOfLines={2}>
              {[live.price, `Sign up on ${live.source}`].filter(Boolean).join(' · ')}
            </Txt>
          )}
          <JoinButton g={live} joined={s.joined.has(live.id)} onJoin={act.openJoin} onLeave={act.openLeave} />
        </View>
      </View>
    </Animated.View>
  );
}

const KIND_LABEL: Record<EventKind, string> = { pickup: 'Pickup', league: 'League', tournament: 'Tournament' };



// Small toggle chip for the map filters. A sport chip fills with its sport's color when on.
function FilterChip({ label, on, color, onPress }: { label: string; on: boolean; color?: string; onPress: () => void }) {
  const fg = on ? C.ink : C.paper;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={{ height: 34, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: on ? color ?? C.g : C.edge, backgroundColor: on ? color ?? C.g : C.card, flexDirection: 'row', alignItems: 'center', gap: 6 }}
    >
      {color && !on ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} /> : null}
      <Txt w={700} size={13} color={fg}>{label}</Txt>
    </Pressable>
  );
}
