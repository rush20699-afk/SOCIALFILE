import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassCard, GlassSheet, IconButton, palette, PrimaryButton, TextField } from "@/components/socialfile-ui";
import { Category, loadSocialFile, makeId, persistSocialFile, SocialFileData } from "@/lib/socialfile-store";

const EMPTY: SocialFileData = { categories: [], links: [] };
const CATEGORY_COLORS = ["#8B7CFF", "#52D7C5", "#F0B86E", "#6C8BFF", "#F58C9A", "#B7A8FF"];

export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [data, setData] = useState<SocialFileData>(EMPTY);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editing, setEditing] = useState<Category | undefined>();
  const [name, setName] = useState("");
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const [deleteTarget, setDeleteTarget] = useState<Category | undefined>();

  const refresh = useCallback(() => { loadSocialFile().then(setData); }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const totalUnsorted = useMemo(() => data.links.filter((link) => !data.categories.some((category) => category.id === link.categoryId)).length, [data]);

  function openCategory(category?: Category) {
    setEditing(category);
    setName(category?.name ?? "");
    setColor(category?.color ?? CATEGORY_COLORS[data.categories.length % CATEGORY_COLORS.length]);
    setSheetVisible(true);
  }

  async function saveCategory() {
    const trimmed = name.trim();
    if (!trimmed) return;
    const nextCategories = editing ? data.categories.map((category) => category.id === editing.id ? { ...category, name: trimmed, color } : category) : [...data.categories, { id: makeId("cat"), name: trimmed, color }];
    const next = { ...data, categories: nextCategories };
    setData(next);
    setSheetVisible(false);
    setEditing(undefined);
    await persistSocialFile(next);
  }

  async function deleteCategory() {
    if (!deleteTarget || data.categories.length <= 1) return;
    const fallback = data.categories.find((category) => category.id !== deleteTarget.id);
    const next = { categories: data.categories.filter((category) => category.id !== deleteTarget.id), links: data.links.map((link) => link.categoryId === deleteTarget.id ? { ...link, categoryId: fallback?.id ?? link.categoryId } : link) };
    setData(next);
    setDeleteTarget(undefined);
    await persistSocialFile(next);
  }

  return (
    <View style={styles.root}>
      <View style={[styles.glow, { top: -80, left: -120 }]} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(insets.top, 18), paddingBottom: 120 }}>
        <View style={styles.pagePadding}>
          <View style={styles.header}><View><Text style={styles.eyebrow}>MAKE IT YOURS</Text><Text style={styles.title}>Shelves</Text></View><IconButton icon="add" onPress={() => openCategory()} label="Create category" tint={palette.aqua} style={styles.addButton} /></View>
          <Text style={styles.intro}>Group links by the way you think about them, not just where they came from.</Text>
          <GlassCard strong style={styles.summary}><View style={styles.summaryIcon}><MaterialIcons name="auto-stories" size={22} color={palette.violet} /></View><View style={{ flex: 1 }}><Text style={styles.summaryTitle}>{data.categories.length} shelves, {data.links.length} saved links</Text><Text style={styles.summaryCopy}>{totalUnsorted ? `${totalUnsorted} links need a home.` : "Everything has a home for now."}</Text></View><MaterialIcons name="arrow-forward" size={18} color={palette.muted} /></GlassCard>
          {data.categories.map((category) => {
            const count = data.links.filter((link) => link.categoryId === category.id).length;
            return <Pressable key={category.id} onPress={() => router.push({ pathname: "/library", params: { category: category.id } })} style={({ pressed }) => [styles.categoryCard, pressed && { opacity: 0.7 }]}>
              <View style={[styles.categoryIcon, { backgroundColor: `${category.color}20`, borderColor: `${category.color}45` }]}><MaterialIcons name="folder" size={21} color={category.color} /></View>
              <View style={{ flex: 1 }}><Text style={styles.categoryName}>{category.name}</Text><Text style={styles.categoryCount}>{count} {count === 1 ? "saved link" : "saved links"}</Text></View>
              <IconButton icon="edit" onPress={() => openCategory(category)} label={`Edit ${category.name}`} tint={palette.muted} style={styles.inlineButton} />
              <IconButton icon="delete-outline" onPress={() => setDeleteTarget(category)} label={`Delete ${category.name}`} tint={palette.muted} style={styles.inlineButton} />
            </Pressable>;
          })}
          <Pressable onPress={() => openCategory()} style={styles.createCard}><View style={styles.createIcon}><MaterialIcons name="add" size={20} color={palette.aqua} /></View><View><Text style={styles.createTitle}>Create a new shelf</Text><Text style={styles.createCopy}>Give a group of links a place to land.</Text></View></Pressable>
        </View>
      </ScrollView>
      <GlassSheet visible={sheetVisible} onClose={() => setSheetVisible(false)} title={editing ? "Rename shelf" : "New shelf"} subtitle="Make the library feel like yours." footer={<PrimaryButton label={editing ? "Save changes" : "Create shelf"} onPress={saveCategory} icon={editing ? "check" : "add"} />}>
        <TextField label="Shelf name" value={name} onChangeText={setName} placeholder="e.g. Weekend reads" autoFocus />
        <Text style={styles.colorLabel}>Color</Text>
        <View style={styles.colorGrid}>{CATEGORY_COLORS.map((option) => <Pressable key={option} onPress={() => setColor(option)} style={[styles.colorOption, { backgroundColor: `${option}24`, borderColor: option }, color !== option && styles.colorOptionOff]}><View style={[styles.colorDot, { backgroundColor: option }]} />{color === option ? <MaterialIcons name="check" size={15} color={option} /> : null}</Pressable>)}</View>
      </GlassSheet>
      <GlassSheet visible={Boolean(deleteTarget)} onClose={() => setDeleteTarget(undefined)} title="Delete shelf?" subtitle="Links will move to another shelf so nothing is lost." footer={<View style={{ flexDirection: "row", gap: 10 }}><PrimaryButton label="Keep it" onPress={() => setDeleteTarget(undefined)} icon="arrow-back" variant="soft" style={{ flex: 1 }} /><PrimaryButton label="Delete" onPress={deleteCategory} icon="delete-outline" style={{ flex: 1, backgroundColor: palette.coral }} /></View>}>
        <View style={styles.deleteBox}><MaterialIcons name="folder" size={20} color={deleteTarget?.color ?? palette.violet} /><Text style={styles.deleteText}>{deleteTarget?.name}</Text></View>
      </GlassSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.background },
  pagePadding: { paddingHorizontal: 20 },
  glow: { position: "absolute", width: 280, height: 280, borderRadius: 180, backgroundColor: "rgba(89,223,208,0.08)" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  eyebrow: { color: palette.muted, fontSize: 10, fontWeight: "800", letterSpacing: 2.1 },
  title: { color: palette.ink, fontSize: 32, lineHeight: 38, fontWeight: "800", letterSpacing: -1, marginTop: 4 },
  addButton: { backgroundColor: palette.aquaSoft, borderWidth: 1, borderColor: "rgba(89,223,208,0.28)" },
  intro: { color: palette.muted, fontSize: 13, lineHeight: 19, marginBottom: 18, maxWidth: 315 },
  summary: { padding: 15, flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 },
  summaryIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: palette.violetSoft, alignItems: "center", justifyContent: "center" },
  summaryTitle: { color: palette.ink, fontSize: 14, fontWeight: "800" },
  summaryCopy: { color: palette.muted, fontSize: 12, marginTop: 3 },
  categoryCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 13, marginBottom: 10, borderRadius: 20, borderWidth: 1, borderColor: palette.border, backgroundColor: "rgba(255,255,255,0.055)" },
  categoryIcon: { width: 42, height: 42, borderRadius: 15, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  categoryName: { color: palette.ink, fontSize: 15, fontWeight: "800" },
  categoryCount: { color: palette.muted, fontSize: 12, marginTop: 3 },
  inlineButton: { backgroundColor: "rgba(255,255,255,0.04)", width: 32, height: 32 },
  createCard: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 20, borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(255,255,255,0.18)", padding: 14, marginTop: 3 },
  createIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: palette.aquaSoft, alignItems: "center", justifyContent: "center" },
  createTitle: { color: palette.ink, fontSize: 14, fontWeight: "800" },
  createCopy: { color: palette.muted, fontSize: 12, marginTop: 3 },
  colorLabel: { color: palette.muted, fontSize: 12, fontWeight: "700", marginBottom: 9 },
  colorGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  colorOption: { width: 54, height: 43, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 5 },
  colorOptionOff: { opacity: 0.35 },
  colorDot: { width: 11, height: 11, borderRadius: 6 },
  deleteBox: { flexDirection: "row", alignItems: "center", gap: 10, padding: 16, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 17 },
  deleteText: { color: palette.ink, fontSize: 15, fontWeight: "800" },
});
