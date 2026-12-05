import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConfirmDialog, Toast } from './src/components/overlays';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useStore } from './src/store/useStore';
import { APP_MAX_WIDTH, colors } from './src/theme';

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.bg, text: colors.text, primary: colors.primary, border: colors.border } };

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const hydrated = useStore((s) => s.hydrated);
  const ready = hydrated && (fontsLoaded || !!fontError);

  return (
    <SafeAreaProvider>
      <View style={styles.page}>
        <View style={styles.app}>
          {ready ? (
            <NavigationContainer theme={theme} documentTitle={{ formatter: () => 'TripKaro' }}>
              <RootNavigator />
            </NavigationContainer>
          ) : (
            <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />
          )}
          <Toast />
          <ConfirmDialog />
        </View>
      </View>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Platform.OS === 'web' ? '#E9E9E5' : colors.bg },
  // On the web the app is shown at phone width, centred.
  app: { flex: 1, backgroundColor: colors.bg, width: '100%', maxWidth: Platform.OS === 'web' ? APP_MAX_WIDTH : undefined, alignSelf: 'center', overflow: 'hidden' },
});
