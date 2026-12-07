import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import * as Linking from "expo-linking";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Linking as NativeLinking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddLinkSheet, LinkDraft } from "@/components/add-link-sheet";
import { ShareIntentReceiver } from "@/components/share-intent-receiver";
import { GlassCard, GlassSheet, LinkCard, palette, PrimaryButton, SectionHeading } from "@/components/socialfile-ui";
import { Category, detectAppFromUrl, loadSocialFile, persistSocialFile, SocialFileData, SocialLink } from "@/lib/socialfile-store";

const EMPTY: SocialFileData = { categories: [], links: [] };

function decodeSharedValue(value: string) {
  try {
    return decodeURIComponent(value.replace(/\+/g, " ")).trim();
  } catch {
    return value.trim();
  }
}

function parseIncomingUrl(value: string, includeRawValue = false) {
  const parsed = Linking.parse(value);
  const params = parsed.queryParams ?? {};
  const possibleValues = [includeRawValue ? value : null, params.url, params.text, params.sharedText, params.link, parsed.path]
    .filter((item): item is string => typeof item === "string")
    .map(decodeSharedValue);
  const candidate = possibleValues
    .flatMap((item) => item.match(/https?:\/\/[^\s<>{}"']+/gi) ?? [])
    .map((item) => item.replace(/[),.;!?]+$/, ""))[0] ?? "";
  if (!candidate || !/^https?:\/\//i.test(candidate)) return null;
  return {
    url: candidate,
    title: typeof params.title === "string" ? decodeSharedValue(params.title) : typeof params.subject === "string" ? decodeSharedValue(params.subject) : "",
    sharedText: possibleValues.find((item) => item !== candidate) ?? "",
    app: detectAppFromUrl(candidate),
  } satisfies LinkDraft;
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<SocialFileData>(EMPTY);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [draft, setDraft] = useState<LinkDraft | undefined>();
  const [shareNotice, setShareNotice] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SocialLink | undefined>();

  const refresh = useCallback(() => {
    loadSocialFile().then(setData);
  }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const openDraft = useCallback((incoming?: LinkDraft) => {
    setDraft(incoming);
    setSheetVisible(true);
  }, []);

  const handleSharedText = useCallback((value: string) => {
    const incoming = parseIncomingUrl(value, true);
    if (incoming) { openDraft({ ...incoming, shared: true }); setShareNotice(true); }
  }, [openDraft]);

  useEffect(() => {
    if (Platform.OS === "web") return;
    Linking.getInitialURL().then((url) => {
      if (!url) return;
      const incoming = parseIncomingUrl(url);
      if (incoming) { openDraft({ ...incoming, shared: true }); setShareNotice(true); }
    });
    const subscription = Linking.addEventListener("url", ({ url }) => {
      const incoming = parseIncomingUrl(url);
      if (incoming) { openDraft({ ...incoming, shared: true }); setShareNotice(true); }
    });
    return () => subscription.remove();
  }, [openDraft]);

  const recentLinks = useMemo(() => data.links.slice().sort((a, b) => +new Date(b.savedAt) - +new Date(a.savedAt)).slice(0, 3), [data.links]);
  const appCount = useMemo(() => new Set(data.links.map((link) => link.app)).size, [data.links]);

  async function saveLink(link: SocialLink) {
    const exists = data.links.some((item) => item.id === link.id);
    const next = { ...data, links: exists ? data.links.map((item) => item.id === link.id ? link : item) : [link, ...data.links] };
    setData(next);
    await persistSocialFile(next);
  }

  async function deleteLink() {
    if (!deleteTarget) return;
    const next = { ...data, links: data.links.filter((link) => link.id !== deleteTarget.id) };
    setData(next);
    setDeleteTarget(undefined);
    await persistSocialFile(next);
  }

  return (
    <View style={styles.root}>
      <ShareIntentReceiver onShareText={handleSharedText} />
      <View style={[styles.glow, { top: -100, right: -80 }]} />
      <View style={[styles.glow, styles.glowAqua, { top: 260, left: -150 }]} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(insets.top, 18), paddingBottom: 120 }}>
        <View style={styles.pagePadding}>
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>YOUR LINK SPACE</Text>
              <Text style={styles.wordmark}>SOCIAL<Text style={styles.wordmarkAccent}>FILE</Text></Text>
            </View>
            <View style={styles.avatar}><Text style={styles.avatarText}>F</Text></View>
          </View>

          <View style={styles.introRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heading}>Keep the good{`\n`}stuff close.</Text>
              <Text style={styles.subheading}>Your small, calm corner of the internet.</Text>
            </View>
            <View style={styles.prismMark}><MaterialIcons name="bookmark-border" size={30} color={palette.ink} /></View>
          </View>

          <GlassCard strong style={styles.saveCard}>
            <View style={styles.cardEyebrowRow}><View style={styles.liveDot} /><Text style={styles.cardEyebrow}>QUICK CAPTURE</Text><Text style={styles.cardHint}>01</Text></View>
            <Text style={styles.saveTitle}>Found something worth{`\n`}returning to?</Text>
            <Text style={styles.saveCopy}>Save it with a little context, so future you knows why it mattered.</Text>
            <PrimaryButton label="Save a link" onPress={() => openDraft()} icon="add-link" />
          </GlassCard>

          {shareNotice ? (
            <Pressable onPress={() => setShareNotice(false)} style={styles.shareNotice}>
              <View style={styles.shareIcon}><MaterialIcons name="south-west" size={17} color={palette.aqua} /></View>
              <View style={{ flex: 1 }}><Text style={styles.shareTitle}>Shared link ready</Text><Text style={styles.shareCopy}>Add a title and file it where it belongs.</Text></View>
              <MaterialIcons name="close" size={17} color={palette.muted} />
            </Pressable>
          ) : null}

          <View style={styles.statRow}>
            <GlassCard style={styles.statCard}><Text style={styles.statValue}>{data.links.length}</Text><Text style={styles.statLabel}>saved links</Text><MaterialIcons name="bookmark" size={18} color={palette.violet} style={styles.statIcon} /></GlassCard>
            <GlassCard style={styles.statCard}><Text style={styles.statValue}>{data.categories.length}</Text><Text style={styles.statLabel}>categories</Text><MaterialIcons name="sell" size={18} color={palette.aqua} style={styles.statIcon} /></GlassCard>
            <GlassCard style={styles.statCard}><Text style={styles.statValue}>{appCount}</Text><Text style={styles.statLabel}>apps</Text><MaterialIcons name="apps" size={18} color="#F0B86E" style={styles.statIcon} /></GlassCard>
          </View>

          <SectionHeading title="Your shelves" action="Manage" onAction={() => router.push("/categories")} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelfRail}>
            {data.categories.map((category: Category) => (
              <Pressable key={category.id} onPress={() => router.push({ pathname: "/library", params: { category: category.id } })} style={({ pressed }) => [styles.shelfCard, pressed && { opacity: 0.7 }]}>
                <View style={[styles.shelfIcon, { backgroundColor: `${category.color}22` }]}><MaterialIcons name="folder-open" size={18} color={category.color} /></View>
                <Text style={styles.shelfName} numberOfLines={1}>{category.name}</Text>
                <Text style={styles.shelfCount}>{data.links.filter((link) => link.categoryId === category.id).length} links</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => router.push("/categories")} style={styles.addShelf}><MaterialIcons name="add" size={20} color={palette.muted} /><Text style={styles.addShelfText}>New shelf</Text></Pressable>
          </ScrollView>

          <SectionHeading title="Recently saved" action="View library" onAction={() => router.push("/library")} />
          {recentLinks.length ? recentLinks.map((link) => <LinkCard key={link.id} link={link} data={data} onPress={() => openDraft(link)} onDelete={() => setDeleteTarget(link)} onOpen={() => NativeLinking.openURL(link.url)} />) : (
            <GlassCard style={styles.emptyCard}><MaterialIcons name="auto-awesome" size={24} color={palette.violet} /><Text style={styles.emptyTitle}>Your library is ready.</Text><Text style={styles.emptyCopy}>Start with a link you already know you want to find again.</Text></GlassCard>
          )}
          <Pressable onPress={() => router.push("/library")} style={styles.libraryLink}><Text style={styles.libraryLinkText}>Open full library</Text><MaterialIcons name="arrow-forward" size={16} color={palette.aqua} /></Pressable>
        </View>
      </ScrollView>
      <AddLinkSheet visible={sheetVisible} onClose={() => { setSheetVisible(false); setDraft(undefined); }} categories={data.categories} initial={draft} onSaved={saveLink} />
      <GlassSheet visible={Boolean(deleteTarget)} onClose={() => setDeleteTarget(undefined)} title="Remove this link?" subtitle="It will be removed from your local library." footer={<View style={{ flexDirection: "row", gap: 10 }}><PrimaryButton label="Keep it" onPress={() => setDeleteTarget(undefined)} icon="arrow-back" variant="soft" style={{ flex: 1 }} /><PrimaryButton label="Remove" onPress={deleteLink} icon="delete-outline" style={{ flex: 1, backgroundColor: palette.coral }} /></View>}>
        <View style={styles.deletePreview}><MaterialIcons name="bookmark" size={18} color={palette.violet} /><Text style={styles.deleteTitle} numberOfLines={2}>{deleteTarget?.title}</Text></View>
        <Text style={styles.deleteCopy}>This saved link will no longer appear in SOCIALFILE.</Text>
      </GlassSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.background },
  pagePadding: { paddingHorizontal: 20 },
  glow: { position: "absolute", width: 280, height: 280, borderRadius: 180, backgroundColor: "rgba(139,124,255,0.16)" },
  glowAqua: { backgroundColor: "rgba(89,223,208,0.08)" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 30 },
  eyebrow: { color: palette.muted, fontSize: 10, fontWeight: "800", letterSpacing: 2.1 },
  wordmark: { color: palette.ink, fontSize: 20, fontWeight: "900", letterSpacing: 2.2, marginTop: 4 },
  wordmarkAccent: { color: palette.violet },
  avatar: { width: 38, height: 38, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.18)", backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" },
  avatarText: { color: palette.ink, fontWeight: "800", fontSize: 15 },
  introRow: { flexDirection: "row", alignItems: "flex-end", marginBottom: 20 },
  heading: { color: palette.ink, fontSize: 32, lineHeight: 36, fontWeight: "800", letterSpacing: -1 },
  subheading: { color: palette.muted, fontSize: 13, lineHeight: 19, marginTop: 9 },
  prismMark: { width: 64, height: 64, borderRadius: 22, backgroundColor: palette.violetSoft, borderWidth: 1, borderColor: "rgba(139,124,255,0.38)", alignItems: "center", justifyContent: "center", transform: [{ rotate: "8deg" }] },
  saveCard: { padding: 20, marginBottom: 14, overflow: "hidden" },
  cardEyebrowRow: { flexDirection: "row", alignItems: "center", marginBottom: 15 },
  liveDot: { width: 7, height: 7, backgroundColor: palette.aqua, borderRadius: 4, marginRight: 7 },
  cardEyebrow: { color: palette.aqua, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  cardHint: { color: palette.dim, fontSize: 11, marginLeft: "auto", fontWeight: "700" },
  saveTitle: { color: palette.ink, fontSize: 23, lineHeight: 27, fontWeight: "800", letterSpacing: -0.5 },
  saveCopy: { color: palette.muted, fontSize: 13, lineHeight: 19, marginTop: 9, marginBottom: 18, maxWidth: 280 },
  shareNotice: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 18, borderWidth: 1, borderColor: "rgba(89,223,208,0.25)", backgroundColor: "rgba(89,223,208,0.08)", padding: 12, marginBottom: 14 },
  shareIcon: { width: 31, height: 31, borderRadius: 11, backgroundColor: "rgba(89,223,208,0.12)", alignItems: "center", justifyContent: "center" },
  shareTitle: { color: palette.ink, fontSize: 13, fontWeight: "800" },
  shareCopy: { color: palette.muted, fontSize: 11, marginTop: 2 },
  statRow: { flexDirection: "row", gap: 9, marginBottom: 28 },
  statCard: { flex: 1, minHeight: 87, padding: 12, borderRadius: 19 },
  statValue: { color: palette.ink, fontSize: 22, fontWeight: "800" },
  statLabel: { color: palette.muted, fontSize: 11, marginTop: 2 },
  statIcon: { position: "absolute", right: 12, bottom: 12 },
  shelfRail: { gap: 10, paddingRight: 8, paddingBottom: 28 },
  shelfCard: { width: 121, minHeight: 104, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: palette.border, backgroundColor: "rgba(255,255,255,0.055)" },
  shelfIcon: { width: 31, height: 31, borderRadius: 11, alignItems: "center", justifyContent: "center", marginBottom: 11 },
  shelfName: { color: palette.ink, fontSize: 12, fontWeight: "700" },
  shelfCount: { color: palette.dim, fontSize: 11, marginTop: 4 },
  addShelf: { width: 92, minHeight: 104, borderRadius: 20, borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center", gap: 6 },
  addShelfText: { color: palette.muted, fontSize: 11, fontWeight: "700" },
  emptyCard: { alignItems: "center", padding: 24, marginBottom: 10 },
  emptyTitle: { color: palette.ink, fontWeight: "800", fontSize: 15, marginTop: 10 },
  emptyCopy: { color: palette.muted, fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 5 },
  libraryLink: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 7, paddingVertical: 13 },
  libraryLinkText: { color: palette.aqua, fontSize: 13, fontWeight: "800" },
  deletePreview: { flexDirection: "row", gap: 10, alignItems: "center", padding: 14, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)" },
  deleteTitle: { color: palette.ink, fontSize: 14, lineHeight: 19, fontWeight: "700", flex: 1 },
  deleteCopy: { color: palette.muted, fontSize: 12, marginTop: 10 },
});
