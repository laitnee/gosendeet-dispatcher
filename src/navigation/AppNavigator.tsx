import React from 'react';
import { View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { RootStackParamList, MainTabParamList } from '../types';

import TripsListScreen from '../screens/TripsListScreen';
import MapOverviewScreen from '../screens/MapOverviewScreen';
import ArchiveScreen from '../screens/ArchiveScreen';
import TripDetailScreen from '../screens/TripDetailScreen';
import ParcelTrackingDemoScreen from '../screens/ParcelTrackingDemoScreen';
import GlobalActionButton from '../components/GlobalActionButton';

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator screenOptions={{
        tabBarActiveTintColor: '#000',
        tabBarInactiveTintColor: '#999',
        tabBarStyle: {
          borderTopWidth: 1,
          borderTopColor: '#f0f0f0',
          backgroundColor: '#fff',
          height: 60,
          paddingTop: 8,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginTop: 4,
        },
        headerShown: false,
      }}>
      <Tab.Screen 
        name="Trips" 
        component={TripsListScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center', width: 24, height: 24 }}>
              <View style={{
                width: 18,
                height: 14,
                borderWidth: 1.5,
                borderColor: color,
                borderRadius: 2,
                marginBottom: 2,
              }} />
              <View style={{
                width: 12,
                height: 2,
                backgroundColor: color,
                borderRadius: 1,
              }} />
            </View>
          ),
        }}
      />
      <Tab.Screen 
        name="Map" 
        component={MapOverviewScreen}
        options={{
          title: 'Overview',
          tabBarIcon: ({ color }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center', width: 24, height: 24 }}>
              <View style={{
                width: 20,
                height: 20,
                borderWidth: 1.5,
                borderColor: color,
                borderRadius: 10,
              }}>
                <View style={{
                  width: 4,
                  height: 4,
                  backgroundColor: color,
                  borderRadius: 2,
                  position: 'absolute',
                  top: 6,
                  left: 6,
                }} />
              </View>
            </View>
          ),
        }}
      />
      <Tab.Screen 
        name="Archive" 
        component={ArchiveScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center', width: 24, height: 24 }}>
              <View style={{
                width: 16,
                height: 20,
                borderWidth: 1.5,
                borderColor: color,
                borderRadius: 1,
              }}>
                <View style={{
                  width: 8,
                  height: 1,
                  backgroundColor: color,
                  marginTop: 4,
                  marginLeft: 3,
                }} />
                <View style={{
                  width: 10,
                  height: 1,
                  backgroundColor: color,
                  marginTop: 2,
                  marginLeft: 2,
                }} />
                <View style={{
                  width: 6,
                  height: 1,
                  backgroundColor: color,
                  marginTop: 2,
                  marginLeft: 4,
                }} />
              </View>
            </View>
          ),
        }}
      />
      <Tab.Screen 
        name="Demo" 
        component={ParcelTrackingDemoScreen}
        options={{
          title: 'Demo',
          tabBarIcon: ({ color }) => (
            <View style={{ alignItems: 'center', justifyContent: 'center', width: 24, height: 24 }}>
              <View style={{
                width: 18,
                height: 18,
                borderWidth: 1.5,
                borderColor: color,
                borderRadius: 9,
                borderStyle: 'dashed',
              }}>
                <View style={{
                  width: 6,
                  height: 6,
                  backgroundColor: color,
                  borderRadius: 3,
                  position: 'absolute',
                  top: 4,
                  left: 4,
                }} />
              </View>
            </View>
          ),
        }}
      />
      </Tab.Navigator>
      <GlobalActionButton />
    </View>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen 
          name="MainTabs" 
          component={MainTabs} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="TripDetail" 
          component={TripDetailScreen}
          options={{ title: 'Trip Details' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}