import { MaterialIcons } from "@expo/vector-icons";
import { PropsWithChildren, ReactNode } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";

import { APP_COLORS, SocialLink, categoryForLink, domainFromUrl, formatSavedDate, SocialFileData } from "@/lib/socialfile-store";

export const palette = {
  ink: "#F6F4FF",
  muted: "#A4A3BC",
  dim: "#77768F",
  background: "#0D0D1B",
  panel: "rgba(30, 29, 55, 0.78)",
  panelStrong: "rgba(39, 36, 72, 0.92)",
  border: "rgba(255, 255, 255, 0.12)",
  violet: "#8B7CFF",
  violetSoft: "rgba(139, 124, 255, 0.18)",
  aqua: "#59DFD0",
  aquaSoft: "rgba(89, 223, 208, 0.14)",
  coral: "#F58C9A",
};

export function GlassCard({ children, style, strong = false }: PropsWithChildren<{ style?: StyleProp<ViewStyle>; strong?: boolean }>) {
  return <View style={[styles.glassCard, strong && styles.glassCardStrong, style]}>{children}</View>;
}

export function SectionHeading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={10}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function AppBadge({ app, compact = false }: { app: string; compact?: boolean }) {
  const color = APP_COLORS[app] ?? APP_COLORS.Other;
  const icon = app === "YouTube" ? "play-arrow" : app === "Instagram" ? "camera-alt" : app === "TikTok" ? "music-note" : app === "LinkedIn" ? "business" : app === "Facebook" ? "thumb-up" : app === "X" ? "close" : "public";
  return (
    <View style={[styles.appBadge, compact && styles.appBadgeCompact, { backgroundColor: `${color}18`, borderColor: `${color}42` }]}>
      <MaterialIcons name={icon as never} size={compact ? 12 : 14} color={color} />
      {!compact ? <Text style={[styles.appBadgeText, { color }]}>{app}</Text> : null}
    </View>
  );
}

export function CategoryPill({ label, color = palette.violet, active = false, onPress }: { label: string; color?: string; active?: boolean; onPress?: () => void }) {
  const content = (
    <View style={[styles.categoryPill, active && { backgroundColor: `${color}34`, borderColor: `${color}75` }]}>
      <View style={[styles.categoryDot, { backgroundColor: color }]} />
      <Text style={[styles.categoryPillText, active && styles.categoryPillTextActive]}>{label}</Text>
    </View>
  );
  return onPress ? <Pressable accessibilityRole="button" hitSlop={8} onPress={onPress}>{content}</Pressable> : content;
}

export function PrimaryButton({ label, onPress, icon = "add", style, variant = "primary" }: { label: string; onPress: () => void; icon?: string; style?: StyleProp<ViewStyle>; variant?: "primary" | "soft" }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.primaryButton, variant === "soft" && styles.softButton, style, pressed && styles.pressed]}>
      <MaterialIcons name={icon as never} size={18} color={variant === "soft" ? palette.ink : "#111022"} />
      <Text style={[styles.primaryButtonText, variant === "soft" && styles.softButtonText]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, tint = palette.ink, style }: { icon: string; onPress: () => void; label?: string; tint?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => [styles.iconButton, style, pressed && styles.pressed]}>
      <MaterialIcons name={icon as never} size={20} color={tint} />
    </Pressable>
  );
}

export function LinkCard({ link, data, onPress, onDelete, onOpen }: { link: SocialLink; data: SocialFileData; onPress: () => void; onDelete: () => void; onOpen?: () => void }) {
  return (
    <View style={styles.linkCard}>
      <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.pressed]}>
        <View style={styles.linkCardTop}>
          <AppBadge app={link.app} compact />
          <Text style={styles.linkDate}>{formatSavedDate(link.savedAt)}</Text>
          <IconButton icon="more-horiz" label="More actions" onPress={onDelete} tint={palette.muted} style={styles.cardMore} />
        </View>
        <Text style={styles.linkTitle} numberOfLines={2}>{link.title}</Text>
        <Text style={styles.linkDescription} numberOfLines={2}>{link.description || "No description added yet."}</Text>
      </Pressable>
      <View style={styles.linkMetaRow}>
        <CategoryPill label={categoryForLink(data, link.categoryId)} color={data.categories.find((c) => c.id === link.categoryId)?.color ?? palette.violet} />
        <Text style={styles.linkDomain} numberOfLines={1}>{domainFromUrl(link.url)}</Text>
        {onOpen ? <Pressable onPress={onOpen} style={({ pressed }) => [styles.openButton, pressed && styles.pressed]}><MaterialIcons name="open-in-new" size={14} color={palette.aqua} /><Text style={styles.openButtonText}>Open</Text></Pressable> : null}
      </View>
    </View>
  );
}

export function TextField({ label, multiline = false, style, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor={palette.dim}
        multiline={multiline}
        style={[styles.textField, multiline && styles.textArea, style]}
        {...props}
      />
    </View>
  );
}

export function ChoiceRow({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.choiceRow, pressed && styles.pressed]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.choiceValue}>
        <Text style={styles.choiceText}>{value}</Text>
        <MaterialIcons name="unfold-more" size={17} color={palette.muted} />
      </View>
    </Pressable>
  );
}

export function GlassSheet({ visible, onClose, title, subtitle, children, footer }: { visible: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sheetTitle}>{title}</Text>
              {subtitle ? <Text style={styles.sheetSubtitle}>{subtitle}</Text> : null}
            </View>
            <IconButton icon="close" onPress={onClose} label="Close" tint={palette.muted} />
          </View>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent}>
            {children}
          </ScrollView>
          {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  glassCard: { backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.border, borderRadius: 26, shadowColor: "#000", shadowOpacity: 0.22, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  glassCardStrong: { backgroundColor: palette.panelStrong },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sectionTitle: { color: palette.ink, fontSize: 18, fontWeight: "700", letterSpacing: -0.2 },
  sectionAction: { color: palette.aqua, fontSize: 13, fontWeight: "700" },
  appBadge: { minHeight: 36, flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 6 },
  appBadgeCompact: { width: 29, height: 29, minHeight: 29, borderRadius: 10, paddingHorizontal: 0, paddingVertical: 0, justifyContent: "center" },
  appBadgeText: { fontSize: 12, fontWeight: "700" },
  categoryPill: { minHeight: 36, flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", backgroundColor: "rgba(255,255,255,0.05)", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999 },
  categoryDot: { width: 6, height: 6, borderRadius: 3 },
  categoryPillText: { color: palette.muted, fontSize: 11, fontWeight: "600" },
  categoryPillTextActive: { color: palette.ink },
  primaryButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: palette.aqua, minHeight: 48, paddingHorizontal: 18, borderRadius: 17 },
  primaryButtonText: { color: "#111022", fontSize: 14, fontWeight: "800" },
  softButton: { backgroundColor: palette.violetSoft, borderWidth: 1, borderColor: "rgba(139,124,255,0.32)" },
  softButtonText: { color: palette.ink },
  iconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: "rgba(255,255,255,0.06)" },
  pressed: { opacity: 0.68 },
  linkCard: { backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.border, borderRadius: 22, padding: 15, marginBottom: 12 },
  linkCardTop: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 10 },
  cardMore: { marginLeft: "auto", backgroundColor: "transparent", width: 44, height: 44 },
  linkDate: { color: palette.dim, fontSize: 11, fontWeight: "600" },
  linkTitle: { color: palette.ink, fontSize: 16, lineHeight: 21, fontWeight: "700", letterSpacing: -0.15 },
  linkDescription: { color: palette.muted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  linkMetaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 13 },
  linkDomain: { color: palette.dim, fontSize: 11, flex: 1 },
  openButton: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 10, backgroundColor: palette.aquaSoft, borderWidth: 1, borderColor: "rgba(89,223,208,0.25)" },
  openButtonText: { color: palette.aqua, fontSize: 11, fontWeight: "800" },
  fieldWrap: { marginBottom: 14 },
  fieldLabel: { color: palette.muted, fontSize: 12, fontWeight: "700", marginBottom: 7, letterSpacing: 0.2 },
  textField: { minHeight: 48, borderRadius: 15, paddingHorizontal: 14, color: palette.ink, backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(255,255,255,0.10)", fontSize: 16 },
  textArea: { minHeight: 82, paddingTop: 13, textAlignVertical: "top" },
  choiceRow: { marginBottom: 14 },
  choiceValue: { minHeight: 48, borderRadius: 15, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(255,255,255,0.10)" },
  choiceText: { color: palette.ink, fontSize: 15, fontWeight: "600" },
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(5, 5, 15, 0.72)" },
  sheet: { maxHeight: "88%", backgroundColor: "#17162B", borderTopLeftRadius: 30, borderTopRightRadius: 30, borderTopWidth: 1, borderColor: "rgba(255,255,255,0.16)", paddingTop: 10 },
  sheetHandle: { alignSelf: "center", width: 42, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.22)", marginBottom: 15 },
  sheetHeader: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 4 },
  sheetTitle: { color: palette.ink, fontSize: 22, fontWeight: "800", letterSpacing: -0.35 },
  sheetSubtitle: { color: palette.muted, fontSize: 12, marginTop: 4 },
  sheetContent: { padding: 20, paddingTop: 16, paddingBottom: 30 },
  sheetFooter: { padding: 16, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
});
