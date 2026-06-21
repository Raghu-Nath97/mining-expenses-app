import { useEffect } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";

export default function useUnsavedChangesWarning(isDirty: boolean) {
  const navigation = useNavigation<any>();

  useEffect(() => {
    const unsub = navigation.addListener("beforeRemove", (e: any) => {
      if (!isDirty) return;

      // Block default back behavior
      e.preventDefault();

      Alert.alert(
        "Discard changes?",
        "You have unsaved changes. Do you want to leave this screen?",
        [
          { text: "Stay", style: "cancel" },
          {
            text: "Leave",
            style: "destructive",
            onPress: () => navigation.dispatch(e.data.action),
          },
        ]
      );
    });

    return unsub;
  }, [navigation, isDirty]);
}
