import { useIncomingShare } from "expo-sharing";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";

type ShareIntentReceiverProps = {
  onShareText: (value: string) => void;
};

/**
 * The web implementation of expo-sharing intentionally throws for incoming
 * payload reads, so keep the native hook behind a platform-only child.
 */
export function ShareIntentReceiver({ onShareText }: ShareIntentReceiverProps) {
  if (Platform.OS === "web") return null;
  return <NativeShareIntentReceiver onShareText={onShareText} />;
}

function NativeShareIntentReceiver({ onShareText }: ShareIntentReceiverProps) {
  const { sharedPayloads, clearSharedPayloads } = useIncomingShare();
  const handledPayload = useRef("");

  useEffect(() => {
    const values = sharedPayloads.map((payload) => payload.value?.trim()).filter(Boolean) as string[];
    if (!values.length) {
      handledPayload.current = "";
      return;
    }

    const signature = values.join("\u001f");
    if (signature === handledPayload.current) return;

    handledPayload.current = signature;
    onShareText(values.join("\n"));
    clearSharedPayloads();
  }, [clearSharedPayloads, onShareText, sharedPayloads]);

  return null;
}
