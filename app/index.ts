// Entry point. The background push handler must be registered before the app
// itself loads, so it also works when the app is closed.
import './src/features/notifications/background';
import 'expo-router/entry';
