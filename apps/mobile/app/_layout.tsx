import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="chat/[id]"
        options={{ headerShown: true, title: '' }}
      />
      <Stack.Screen
        name="agent/[id]"
        options={{ headerShown: true, title: '老师详情' }}
      />
    </Stack>
  );
}
