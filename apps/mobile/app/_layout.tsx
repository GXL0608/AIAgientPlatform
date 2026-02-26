import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import Providers, { useAuth, useAppReady } from './providers';

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const ready = useAppReady();

  useEffect(() => {
    if (!ready) return;
    const onLogin = segments[0] === 'login';
    if (!isAuthenticated && !onLogin) {
      router.replace('/login');
    } else if (isAuthenticated && onLogin) {
      router.replace('/(tabs)');
    }
  }, [ready, isAuthenticated, segments]);

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <Providers>
      <AuthGate>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="chat/[id]" options={{ headerShown: true, title: '' }} />
          <Stack.Screen name="agent/[id]" options={{ headerShown: true, title: '老师详情' }} />
          <Stack.Screen name="login" />
        </Stack>
      </AuthGate>
    </Providers>
  );
}
