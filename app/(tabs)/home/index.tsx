import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Platform, StatusBar, StyleSheet } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import ParallaxScrollView from '@/components/ParallaxScrollView';
import { Image } from 'expo-image';
import React from 'react';
import { useNavigationContainerRef } from '@react-navigation/native';
import { Stack } from 'expo-router';

const TopTab = createMaterialTopTabNavigator();

export default function HomeScreen() {
  return (
  

      <ThemedView style={styles.tabContainer}>
        <TopTab.Navigator
          screenOptions={{
            tabBarLabelStyle: styles.tabLabel,
            tabBarIndicatorStyle: styles.tabIndicator,
            tabBarStyle: styles.tabBar,
          }}
        >
          <TopTab.Screen
            name="posts"
            options={{ title: 'Posts' }}
            getComponent={() => require('./posts').default}
          />
          <TopTab.Screen
            name="maps"
            options={{ title: 'Maps' }}
            getComponent={() => require('./maps').default}
          />
          <TopTab.Screen
            name="calls"
            options={{ title: 'Calls' }}
            getComponent={() => require('./calls').default}
          />
        </TopTab.Navigator>
      </ThemedView>

    
    
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingBottom: 20,
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  contentContainer: {
    gap: 16,
    marginTop: 20,
  },
  paragraph: {
    marginBottom: 16,
    lineHeight: 20,
  },
  reactLogo: {
    height: 178,
    width: 290,
    bottom: 0,
    left: 0,
    position: 'absolute',
  },
  tabContainer: {
    flex: 1,
    minHeight: 300,
    backgroundColor: 'transparent',
  },
  tabBar: {
    backgroundColor: 'transparent',
    elevation: 0,
    shadowOpacity: 0,
    borderBottomWidth: 0,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 24 : 50, // 👈 pushed down from system bar
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  tabIndicator: {
    backgroundColor: '#007AFF',
    height: 3,
  },
});
