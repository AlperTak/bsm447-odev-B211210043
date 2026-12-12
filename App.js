import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AgentDetailScreen from './screens/AgentDetailScreen';
import AgentsScreen from './screens/AgentsScreen';
import SavedScreen from './screens/SavedScreen';
import { SavedAgentsProvider, useSavedAgents } from './SavedAgentsContext';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#ff4655',
    background: '#0f1923',
    card: '#0f1923',
    text: '#ece8e1',
    border: '#2a3643',
    notification: '#ff4655',
  },
};

const tabIcon = (emoji) => ({ focused }) => (
  <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.6 }}>{emoji}</Text>
);

function Tabs() {
  const { savedAgents } = useSavedAgents();

  return (
        <Tab.Navigator
          screenOptions={{
            headerTitleAlign: 'left',
            headerTitleStyle: { fontSize: 22, fontWeight: '800' },
            headerShadowVisible: false,
            tabBarActiveTintColor: '#ff4655',
            tabBarInactiveTintColor: '#6b7c8c',
            tabBarStyle: {
              backgroundColor: '#0f1923',
              borderTopColor: '#2a3643',
            },
          }}
        >
          <Tab.Screen
            name="Ajanlar"
            component={AgentsScreen}
            options={{
              title: 'Ajanlar',
              headerTitle: 'Valorant Ajanları',
              tabBarIcon: tabIcon('🎯'),
            }}
          />
          <Tab.Screen
            name="Kaydedilenler"
            component={SavedScreen}
            options={{
              title: 'Kaydedilenler',
              headerTitle: 'Kaydedilenler',
              tabBarIcon: tabIcon('🔖'),
              tabBarBadge:
                savedAgents.length > 0 ? savedAgents.length : undefined,
              tabBarBadgeStyle: {
                backgroundColor: '#ff4655',
                color: '#ffffff',
              },
            }}
          />
        </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SavedAgentsProvider>
      <NavigationContainer theme={navTheme}>
        <StatusBar style="light" />
        <Stack.Navigator>
          <Stack.Screen
            name="Sekmeler"
            component={Tabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="AjanDetay"
            component={AgentDetailScreen}
            options={({ route }) => ({
              title: route.params?.agent?.displayName ?? 'Ajan',
              headerShadowVisible: false,
              headerBackButtonDisplayMode: 'minimal',
              headerTintColor: '#ff4655',
              headerTitleStyle: { fontSize: 20, fontWeight: '800', color: '#ece8e1' },
            })}
          />
        </Stack.Navigator>
      </NavigationContainer>
      </SavedAgentsProvider>
    </SafeAreaProvider>
  );
}
