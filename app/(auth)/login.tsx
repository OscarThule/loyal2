import ParallaxScrollView from '@/components/ParallaxScrollView';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useEffect, useState, useRef } from 'react';
import { Animated, Alert, StyleSheet, TouchableOpacity, View, Easing } from 'react-native';
import ThemedTextInput from '@/components/ThemedTextInput';
import { useAuth } from '../context/Authcontext';
import * as LocalAuthentication from 'expo-local-authentication';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [biometricType, setBiometricType] = useState<'fingerprint' | 'face' | null>(null);
  const { login, biometricAuth } = useAuth();
  const router = useRouter();

  // Animation for spinner
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const checkBiometrics = async () => {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      
      if (hasHardware && isEnrolled) {
        const supported = await LocalAuthentication.supportedAuthenticationTypesAsync();
        if (supported.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          setBiometricType('fingerprint');
        } else if (supported.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setBiometricType('face');
        }
      }
    };
    checkBiometrics();
  }, []);

  useEffect(() => {
    if (isLoading) {
      Animated.loop(
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 1200,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      spinValue.setValue(0);
    }
  }, [isLoading]);

  const handleLogin = async () => {
    try {
      if (!email.trim() || !password.trim()) {
        throw new Error('Please fill all fields');
      }

      setIsLoading(true);
      await login(email, password);
      router.replace('/(tabs)/home');
    } catch (error: any) {
      Alert.alert('Login Failed', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    try {
      setIsLoading(true);
      await biometricAuth();
      router.replace('/(tabs)/home');
    } catch (error: any) {
      Alert.alert('Biometric Login Failed', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#A1CEDC', dark: '#1D3D47' }}
      headerImage={
        <Image
          source={require('@/assets/images/partial-react-logo.png')}
          style={styles.headerImage}
          contentFit="cover"
        />
      }
    >
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={styles.title}>Welcome Back</ThemedText>

        {isLoading ? (
          <ThemedView style={styles.loadingContainer}>
            <Animated.View style={[styles.spinner, { transform: [{ rotate: spin }] }]}>
              <View style={styles.spinnerInner} />
            </Animated.View>
            <ThemedText style={styles.loadingText}>Fetching posts...</ThemedText>
          </ThemedView>
        ) : (
          <>
            <ThemedTextInput
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              inputMode="email"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              editable={!isLoading}
            />

            <View style={styles.inputContainer}>
              <ThemedTextInput
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                returnKeyType="go"
                onSubmitEditing={handleLogin}
                style={styles.textInput}
                editable={!isLoading}
              />
              <TouchableOpacity
                style={styles.toggleButton}
                onPress={() => setShowPassword(!showPassword)}
                disabled={isLoading}
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={24}
                  color={isLoading ? '#A0A0A0' : '#007AFF'}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.button, isLoading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              <ThemedText style={styles.buttonText}>Log In</ThemedText>
            </TouchableOpacity>

            {biometricType && (
              <TouchableOpacity
                style={[styles.biometricButton, isLoading && styles.buttonDisabled]}
                onPress={handleBiometricLogin}
                disabled={isLoading}
              >
                {biometricType === 'fingerprint' ? (
                  <Ionicons name="finger-print" size={24} color={isLoading ? '#A0A0A0' : '#007AFF'} />
                ) : (
                  <MaterialIcons name="face" size={24} color={isLoading ? '#A0A0A0' : '#007AFF'} />
                )}
                <ThemedText style={[styles.biometricText, isLoading && styles.textDisabled]}>
                  Use {biometricType === 'fingerprint' ? 'Fingerprint' : 'Face ID'}
                </ThemedText>
              </TouchableOpacity>
            )}

            <View style={styles.footer}>
              <ThemedText style={styles.footerText}>Don't have an account?</ThemedText>
              <TouchableOpacity onPress={() => router.push('/(auth)/register')} disabled={isLoading}>
                <ThemedText style={[styles.footerLink, isLoading && styles.textDisabled]}>
                  Sign Up
                </ThemedText>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 15, // Further reduced to move content up
  },
  headerImage: {
    height: 180, // Increased height to show more of the image
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: 'transparent',
  },
  title: {
    marginBottom: 15, // Further reduced to align with content moving up
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  textInput: {
    flex: 1,
  },
  toggleButton: {
    padding: 10,
  },
  button: {
    marginTop: 20,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#007AFF',
  },
  buttonDisabled: {
    backgroundColor: '#A0A0A0',
    opacity: 0.6,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginTop: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  biometricText: {
    marginLeft: 10,
    color: '#007AFF',
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 30,
  },
  footerText: {
    color: '#666',
  },
  footerLink: {
    color: '#007AFF',
    fontWeight: '500',
  },
  textDisabled: {
    color: '#A0A0A0',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.95)', // Slightly more opaque for clarity
    borderRadius: 16,
    padding: 24,
    shadowColor: '#007AFF', // Blue glow effect
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8, // Enhanced for Android
  },
  spinner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: '#007AFF',
    borderTopColor: '#4DA8FF', // Lighter blue for gradient effect
    backgroundColor: 'transparent',
  },
  spinnerInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 122, 255, 0.1)', // Subtle inner fill
    alignSelf: 'center',
    marginTop: 8,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 20,
    fontWeight: '600',
    color: '#007AFF',
    letterSpacing: 0.5,
    opacity: 0.9,
  },
});