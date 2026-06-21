import React from "react";
import { Platform, View, useWindowDimensions } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import StackNavigator from "./src/navigation/StackNavigator";

function WebFrame({ children }: { children: React.ReactNode }) {
  const { height } = useWindowDimensions();

  if (Platform.OS !== "web") return <>{children}</>;

  return (
    <View style={{ flex: 1, backgroundColor: "#f1f5f9", alignItems: "center" }}>
      <View
        style={{
          width: "100%",
          maxWidth: 430,
          minHeight: height, // ✅ number, not "100vh"
          backgroundColor: "#ffffff",
        }}
      >
        {children}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <WebFrame>
        <NavigationContainer>
          <StackNavigator />
        </NavigationContainer>
      </WebFrame>
    </SafeAreaProvider>
  );
}
