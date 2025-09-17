import { StyleSheet } from 'react-native';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import React from 'react';

export default function MapsScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title">Nearby Locations</ThemedText>
      <ThemedText style={styles.text}>
        Map content will display here  ,
         GPS and military grade APP is still under developmenet as microservice , i will make it available soon as is done and perfect
      </ThemedText>
      <ThemedView style={styles.mapPlaceholder}>
        <ThemedText>Map View</ThemedText>
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  text: {
    marginVertical: 10,
  },
  mapPlaceholder: {
    height: 200,
    marginTop: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,122,255,0.1)',
    borderRadius: 8,
  }
});