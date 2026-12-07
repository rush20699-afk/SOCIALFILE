import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

import { CategoryPill, GlassSheet, palette, PrimaryButton, TextField } from "@/components/socialfile-ui";
import { enrichLink } from "@/lib/ai";
import {
  APP_OPTIONS,
  Category,
  detectAppFromUrl,
  domainFromUrl,
  makeId,
  SocialLink,
} from "@/lib/socialfile-store";

export type LinkDraft = Partial<SocialLink> & { shared?: boolean; sharedText?: string };

export function AddLinkSheet({
  visible,
  onClose,
  categories,
  initial,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  categories: Category[];
  initial?: LinkDraft;
  onSaved: (link: SocialLink) => void;
}) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [app, setApp] = useState("Instagram");
  const [categoryId, setCategoryId] = useState("");
  const [error, setError] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiEnhanced, setAiEnhanced] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const firstCategory = categories[0]?.id ?? "";
  const editing = Boolean(initial?.id);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!visible) return;
    const nextUrl = initial?.url ?? "";
    setUrl(nextUrl);
    setTitle(initial?.title ?? (nextUrl ? domainFromUrl(nextUrl) : ""));
    setDescription(initial?.description ?? "");
    setApp(initial?.app ?? (nextUrl ? detectAppFromUrl(nextUrl) : "Instagram"));
    setCategoryId(initial?.categoryId ?? firstCategory);
    setError("");
    setAiError("");
    setAiEnhanced(false);
  }, [visible, initial, firstCategory]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const selectedCategory = useMemo(() => categories.find((category) => category.id === categoryId), [categories, categoryId]);

  async function autoOrganize() {
    const normalizedUrl = url.trim();
    if (!normalizedUrl || !/^https?:\/\//i.test(normalizedUrl)) {
      setError("Add a full link first so AI can organize it.");
      return;
    }
    setError("");
    setAiError("");
    setAiLoading(true);
    try {
      const result = await enrichLink({
        url: normalizedUrl,
        titleHint: title.trim() || undefined,
        sharedText: initial?.sharedText || description.trim() || undefined,
        categories: categories.map((category) => ({ id: category.id, name: category.name })),
      });
      setTitle(result.title);
      setDescription(result.description);
      setApp(APP_OPTIONS.includes(result.platform) ? result.platform : "Other");
      if (result.categoryId) setCategoryId(result.categoryId);
      setAiEnhanced(true);
    } catch {
      setAiError("AI could not organize this link right now. You can still fill it in manually.");
    } finally {
      setAiLoading(false);
    }
  }

  function save() {
    const normalizedUrl = url.trim();
    if (!normalizedUrl || !/^https?:\/\//i.test(normalizedUrl)) {
      setError("Add a full link starting with https://");
      return;
    }
    if (!title.trim()) {
      setError("Give this link a short title so it is easy to find later.");
      return;
    }
    if (!categoryId) {
      setError("Choose a category before saving.");
      return;
    }
    onSaved({
      id: initial?.id ?? makeId("link"),
      title: title.trim(),
      description: description.trim(),
      url: normalizedUrl,
      app,
      categoryId,
      savedAt: initial?.savedAt ?? new Date().toISOString(),
    });
    onClose();
  }

  return (
    <GlassSheet
      visible={visible}
      onClose={onClose}
      title={editing ? "Edit saved link" : initial?.shared ? "Save shared link" : "Save a link"}
      subtitle={initial?.shared ? "A link arrived from another app. Add a little context." : "Keep the good stuff close."}
      footer={<PrimaryButton label={editing ? "Update link" : "Save to library"} onPress={save} icon={editing ? "check" : "bookmark-add"} />}
    >
      <TextField label="Link" value={url} onChangeText={(value) => { setUrl(value); if (!title) setTitle(domainFromUrl(value)); }} placeholder="https://..." autoCapitalize="none" keyboardType="url" />
      <PrimaryButton label={aiLoading ? "Organizing…" : "Auto-organize with AI"} onPress={autoOrganize} icon={aiLoading ? "hourglass-top" : "auto-awesome"} variant="soft" style={{ marginBottom: 14 }} />
      {aiLoading ? <View style={{ flexDirection: "row", alignItems: "center", gap: 7, marginTop: -7, marginBottom: 10 }}><ActivityIndicator size="small" color={palette.aqua} /><Text style={{ color: palette.muted, fontSize: 11 }}>Finding the best title, description, app, and shelf…</Text></View> : null}
      {aiEnhanced ? <Text style={{ color: palette.aqua, fontSize: 11, fontWeight: "700", marginTop: -5, marginBottom: 10 }}>AI suggestions applied — review anything you want to change.</Text> : null}
      {aiError ? <Text style={{ color: palette.coral, fontSize: 12, fontWeight: "600", marginTop: -5, marginBottom: 10 }}>{aiError}</Text> : null}
      <TextField label="Title" value={title} onChangeText={setTitle} placeholder="What should you remember?" />
      <TextField label="Description" value={description} onChangeText={setDescription} placeholder="Why is this worth coming back to?" multiline />

      <Text style={{ color: palette.muted, fontSize: 12, fontWeight: "700", marginBottom: 8 }}>Source app</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 15 }}>
        {APP_OPTIONS.map((option) => <CategoryPill key={option} label={option} active={option === app} color={option === app ? palette.aqua : palette.violet} onPress={() => setApp(option)} />)}
      </ScrollView>

      <Text style={{ color: palette.muted, fontSize: 12, fontWeight: "700", marginBottom: 8 }}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
        {categories.map((category) => <CategoryPill key={category.id} label={category.name} color={category.color} active={category.id === categoryId} onPress={() => setCategoryId(category.id)} />)}
      </ScrollView>
      {selectedCategory ? <Text style={{ color: palette.dim, fontSize: 11, marginTop: 3, marginBottom: 8 }}>Filed in {selectedCategory.name}</Text> : null}
      {error ? <Text style={{ color: palette.coral, fontSize: 12, fontWeight: "600", marginTop: 3 }}>{error}</Text> : null}
    </GlassSheet>
  );
}
