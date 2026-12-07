import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Linking as NativeLinking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddLinkSheet, LinkDraft } from "@/components/add-link-sheet";
import { AppBadge, CategoryPill, GlassCard, GlassSheet, IconButton, LinkCard, palette, PrimaryButton } from "@/components/socialfile-ui";
import { APP_OPTIONS, categoryForLink, loadSocialFile, persistSocialFile, SocialFileData, SocialLink } from "@/lib/socialfile-store";
import { searchLinks } from "@/lib/ai";

const EMPTY: SocialFileData = { categories: [], links: [] };

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ category?: string }>();
  const [data, setData] = useState<SocialFileData>(EMPTY);
  const [search, setSearch] = useState("");
  const [appFilter, setAppFilter] = useState("All apps");
  const [categoryFilter, setCategoryFilter] = useState(params.category ?? "all");
  const [sheetVisible, setSheetVisible] = useState(false);
  const [draft, setDraft] = useState<LinkDraft | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<SocialLink | undefined>();
  const [aiMode, setAiMode] = useState(false);
  const [aiRankedIds, setAiRankedIds] = useState<string[]>([]);
  const [aiSummary, setAiSummary] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiSearching, setAiSearching] = useState(false);

  const refresh = useCallback(() => { loadSocialFile().then((next) => { setData(next); if (params.category) setCategoryFilter(params.category); }); }, [params.category]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const baseFilteredLinks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.links
      .filter((link) => categoryFilter === "all" || link.categoryId === categoryFilter)
      .filter((link) => appFilter === "All apps" || link.app === appFilter)
      .filter((link) => !query || [link.title, link.description, link.url, link.app].some((value) => value.toLowerCase().includes(query)))
      .sort((a, b) => +new Date(b.savedAt) - +new Date(a.savedAt));
  }, [appFilter, categoryFilter, data.links, search]);

  const filteredLinks = useMemo(() => {
    if (!aiMode) return baseFilteredLinks;
    const byId = new Map(baseFilteredLinks.map((link) => [link.id, link]));
    return aiRankedIds.map((id) => byId.get(id)).filter((link): link is SocialLink => Boolean(link));
  }, [aiMode, aiRankedIds, baseFilteredLinks]);

  async function runAiSearch() {
    const query = search.trim();
    if (!query) {
      setAiError("Ask AI something like “find my design inspiration” or “show videos to watch later”.");
      return;
    }
    setAiError("");
    setAiSearching(true);
    try {
      const result = await searchLinks({
        query,
        links: data.links.map((link) => ({
          id: link.id,
          title: link.title,
          description: link.description,
          url: link.url,
          app: link.app,
          category: categoryForLink(data, link.categoryId),
        })),
      });
      setAiRankedIds(result.rankedIds);
      setAiSummary(result.summary);
      setAiMode(true);
    } catch {
      setAiMode(false);
      setAiError("AI search is unavailable right now. Showing regular keyword matches instead.");
    } finally {
      setAiSearching(false);
    }
  }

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
      <View style={[styles.glow, { top: -110, right: -120 }]} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(insets.top, 18), paddingBottom: 120 }}>
        <View style={styles.pagePadding}>
          <View style={styles.header}>
            <View><Text style={styles.eyebrow}>YOUR ARCHIVE</Text><Text style={styles.title}>Library</Text></View>
            <IconButton icon="add-link" onPress={() => { setDraft(undefined); setSheetVisible(true); }} label="Save a link" tint={palette.aqua} style={styles.addButton} />
          </View>
          <View style={styles.searchBox}><MaterialIcons name="search" size={20} color={palette.muted} /><TextInput value={search} onChangeText={(value) => { setSearch(value); setAiMode(false); setAiSummary(""); }} placeholder="Search saved links" placeholderTextColor={palette.dim} style={styles.searchInput} /><Text style={styles.resultCount}>{filteredLinks.length}</Text><Pressable onPress={runAiSearch} style={({ pressed }) => [styles.aiSearchButton, pressed && { opacity: 0.7 }]}><MaterialIcons name={aiSearching ? "hourglass-top" : "auto-awesome"} size={17} color={palette.aqua} /></Pressable></View>
          {aiSearching ? <View style={styles.aiStatus}><ActivityIndicator size="small" color={palette.aqua} /><Text style={styles.aiStatusText}>AI is finding the closest matches…</Text></View> : null}
          {aiMode && aiSummary ? <Pressable onPress={() => { setAiMode(false); setAiRankedIds([]); }} style={styles.aiSummary}><MaterialIcons name="auto-awesome" size={15} color={palette.violet} /><Text style={styles.aiSummaryText}>{aiSummary}</Text><MaterialIcons name="close" size={15} color={palette.muted} /></Pressable> : null}
          {aiError ? <Text style={styles.aiError}>{aiError}</Text> : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRail}>
            <CategoryPill label="All apps" color={palette.aqua} active={appFilter === "All apps"} onPress={() => setAppFilter("All apps")} />
            {APP_OPTIONS.map((app) => <View key={app} style={{ marginRight: 8 }}><Pressable accessibilityRole="button" hitSlop={8} onPress={() => setAppFilter(app)}><AppBadge app={app} /></Pressable></View>)}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRail}>
            <CategoryPill label="All shelves" color={palette.violet} active={categoryFilter === "all"} onPress={() => setCategoryFilter("all")} />
            {data.categories.map((category) => <CategoryPill key={category.id} label={category.name} color={category.color} active={categoryFilter === category.id} onPress={() => setCategoryFilter(category.id)} />)}
          </ScrollView>

          <View style={styles.librarySummary}><Text style={styles.summaryText}>{filteredLinks.length} {filteredLinks.length === 1 ? "link" : "links"} in your view</Text><Text style={styles.summaryHint}>{appFilter === "All apps" ? "Everywhere" : appFilter}</Text></View>
          {filteredLinks.length ? filteredLinks.map((link) => <LinkCard key={link.id} link={link} data={data} onPress={() => { setDraft(link); setSheetVisible(true); }} onDelete={() => setDeleteTarget(link)} onOpen={() => NativeLinking.openURL(link.url)} />) : (
            <GlassCard style={styles.emptyCard}><View style={styles.emptyIcon}><MaterialIcons name="filter-alt-off" size={23} color={palette.aqua} /></View><Text style={styles.emptyTitle}>Nothing here yet.</Text><Text style={styles.emptyCopy}>{search ? "Try a different search or clear the filters." : "Save a link and it will land here, ready when you are."}</Text><PrimaryButton label="Save a link" onPress={() => { setDraft(undefined); setSheetVisible(true); }} icon="add-link" style={{ marginTop: 16, alignSelf: "stretch" }} /></GlassCard>
          )}
        </View>
      </ScrollView>
      <AddLinkSheet visible={sheetVisible} onClose={() => { setSheetVisible(false); setDraft(undefined); }} categories={data.categories} initial={draft} onSaved={saveLink} />
      <GlassSheet visible={Boolean(deleteTarget)} onClose={() => setDeleteTarget(undefined)} title="Remove this link?" subtitle="It will be removed from your local library." footer={<View style={{ flexDirection: "row", gap: 10 }}><PrimaryButton label="Keep it" onPress={() => setDeleteTarget(undefined)} icon="arrow-back" variant="soft" style={{ flex: 1 }} /><PrimaryButton label="Remove" onPress={deleteLink} icon="delete-outline" style={{ flex: 1, backgroundColor: palette.coral }} /></View>}>
        <View style={styles.deletePreview}><MaterialIcons name="bookmark" size={18} color={palette.violet} /><Text style={styles.deleteTitle} numberOfLines={2}>{deleteTarget?.title}</Text></View>
        <Text style={styles.deleteCopy}>This action cannot be undone.</Text>
      </GlassSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.background },
  pagePadding: { paddingHorizontal: 20 },
  glow: { position: "absolute", width: 270, height: 270, borderRadius: 180, backgroundColor: "rgba(139,124,255,0.14)" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 },
  eyebrow: { color: palette.muted, fontSize: 10, fontWeight: "800", letterSpacing: 2.1 },
  title: { color: palette.ink, fontSize: 32, lineHeight: 38, fontWeight: "800", letterSpacing: -1, marginTop: 4 },
  addButton: { backgroundColor: palette.aquaSoft, borderWidth: 1, borderColor: "rgba(89,223,208,0.28)" },
  searchBox: { height: 49, borderRadius: 16, borderWidth: 1, borderColor: palette.border, backgroundColor: "rgba(255,255,255,0.065)", flexDirection: "row", alignItems: "center", paddingHorizontal: 13, gap: 9, marginBottom: 14 },
  searchInput: { flex: 1, color: palette.ink, fontSize: 16 },
  resultCount: { color: palette.dim, fontSize: 11, fontWeight: "700" },
  aiSearchButton: { width: 31, height: 31, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: palette.aquaSoft, borderWidth: 1, borderColor: "rgba(89,223,208,0.25)" },
  aiStatus: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: -7, marginBottom: 10, paddingLeft: 4 },
  aiStatusText: { color: palette.muted, fontSize: 11 },
  aiSummary: { flexDirection: "row", alignItems: "center", gap: 7, padding: 10, borderRadius: 14, backgroundColor: palette.violetSoft, borderWidth: 1, borderColor: "rgba(139,124,255,0.28)", marginBottom: 10 },
  aiSummaryText: { color: palette.ink, fontSize: 11, lineHeight: 16, flex: 1 },
  aiError: { color: palette.coral, fontSize: 11, lineHeight: 16, marginTop: -4, marginBottom: 10 },
  filterRail: { gap: 8, paddingRight: 10, paddingBottom: 9 },
  librarySummary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 18, paddingBottom: 12 },
  summaryText: { color: palette.ink, fontSize: 13, fontWeight: "800" },
  summaryHint: { color: palette.dim, fontSize: 11 },
  emptyCard: { alignItems: "center", padding: 25, marginTop: 12 },
  emptyIcon: { width: 48, height: 48, borderRadius: 17, backgroundColor: palette.aquaSoft, alignItems: "center", justifyContent: "center" },
  emptyTitle: { color: palette.ink, fontSize: 17, fontWeight: "800", marginTop: 12 },
  emptyCopy: { color: palette.muted, fontSize: 13, lineHeight: 19, textAlign: "center", marginTop: 6 },
  deletePreview: { flexDirection: "row", gap: 10, alignItems: "center", padding: 14, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.06)" },
  deleteTitle: { color: palette.ink, fontSize: 14, lineHeight: 19, fontWeight: "700", flex: 1 },
  deleteCopy: { color: palette.muted, fontSize: 12, marginTop: 10 },
});
