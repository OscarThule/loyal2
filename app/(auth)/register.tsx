import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useRouter } from 'expo-router';
import React, { useState, useRef } from 'react';
import { Animated, Alert, StyleSheet, TouchableOpacity, View, KeyboardAvoidingView, Platform, Easing } from 'react-native';
import ParallaxScrollView from '@/components/ParallaxScrollView';
import { Image } from 'expo-image';
import ThemedTextInput from '@/components/ThemedTextInput';
import { useAuth } from '../context/Authcontext';
import { Ionicons } from '@expo/vector-icons';

export default function RegisterScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { register } = useAuth();
  const router = useRouter();

  // Animation for spinner
  const spinValue = useRef(new Animated.Value(0)).current;

  const calculatePasswordStrength = (pwd: string): number => {
    let strength = 0;
    if (pwd.length > 7) strength++;
    if (/[A-Z]/.test(pwd)) strength++;
    if (/\d/.test(pwd)) strength++;
    if (/[^A-Za-z0-9]/.test(pwd)) strength++;
    return strength;
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    setPasswordStrength(calculatePasswordStrength(text));
  };

  React.useEffect(() => {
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

  const handleRegister = async () => {
    try {
      if (!email.trim() || !password.trim() || !confirmPassword.trim() || !username.trim() || !name.trim()) {
        throw new Error('Please fill all fields');
      }

      if (password !== confirmPassword) {
        throw new Error('Passwords do not match');
      }

      if (passwordStrength < 3) {
        throw new Error('Use a stronger password with letters, numbers, and symbols');
      }

      setIsLoading(true);
      await register(email, password, name, username);
      router.replace('/(tabs)/home');
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An error occurred';
      Alert.alert('Registration Failed', errorMessage);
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingContainer}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 20}
      >
        <ThemedView style={styles.container}>
          <ThemedText type="title" style={styles.title}>Create Account</ThemedText>

          {isLoading ? (
            <ThemedView style={styles.loadingContainer}>
              <Animated.View style={[styles.spinner, { transform: [{ rotate: spin }] }]}>
                <View style={styles.spinnerInner} />
              </Animated.View>
              <ThemedText style={styles.loadingText}>Creating account...</ThemedText>
            </ThemedView>
          ) : (
            <>
              <ThemedTextInput
                placeholder="Name"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                editable={!isLoading}
              />

              <ThemedTextInput
                placeholder="Username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                editable={!isLoading}
              />

              <ThemedTextInput
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isLoading}
              />

              <View style={styles.inputContainer}>
                <ThemedTextInput
                  placeholder="Password"
                  value={password}
                  onChangeText={handlePasswordChange}
                  secureTextEntry={!showPassword}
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

              <PasswordStrengthIndicator strength={passwordStrength} />

              <View style={styles.inputContainer}>
                <ThemedTextInput
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  style={styles.textInput}
                  editable={!isLoading}
                />
                <TouchableOpacity
                  style={styles.toggleButton}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={isLoading}
                >
                  <Ionicons
                    name={showConfirmPassword ? 'eye-off' : 'eye'}
                    size={24}
                    color={isLoading ? '#A0A0A0' : '#007AFF'}
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.button, isLoading && styles.buttonDisabled]}
                onPress={handleRegister}
                disabled={isLoading}
              >
                <ThemedText style={styles.buttonText}>Register</ThemedText>
              </TouchableOpacity>

              <View style={styles.footer}>
                <ThemedText style={styles.footerText}>Already have an account?</ThemedText>
                <TouchableOpacity onPress={() => router.push('/(auth)/login')} disabled={isLoading}>
                  <ThemedText style={[styles.footerLink, isLoading && styles.textDisabled]}>
                    Login
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ThemedView>
      </KeyboardAvoidingView>
    </ParallaxScrollView>
  );
}

const PasswordStrengthIndicator = ({ strength }: { strength: number }) => {
  const strengthColors = ['#ff3b30', '#ff9500', '#34c759'];
  const strengthLabels = ['Weak', 'Medium', 'Strong'];

  return (
    <View style={styles.strengthContainer}>
      <View style={styles.strengthBarContainer}>
        {[1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              styles.strengthBar,
              {
                backgroundColor: i <= strength ? strengthColors[strength - 1] : '#e5e5ea',
                flex: i <= strength ? strength : 0.5,
              },
            ]}
          />
        ))}
      </View>
      <ThemedText style={styles.strengthText}>
        {strength > 0 ? strengthLabels[strength - 1] : ''}
      </ThemedText>
    </View>
  );
};

const styles = StyleSheet.create({
  keyboardAvoidingContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 15,
  },
  headerImage: {
    height: 180,
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: 'transparent',
  },
  title: {
    marginBottom: 15,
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
    marginLeft: 5,
  },
  textDisabled: {
    color: '#A0A0A0',
  },
  strengthContainer: {
    marginVertical: 10,
  },
  strengthBarContainer: {
    flexDirection: 'row',
    height: 4,
    marginBottom: 4,
    gap: 2,
  },
  strengthBar: {
    height: '100%',
    borderRadius: 2,
  },
  strengthText: {
    fontSize: 12,
    color: '#666',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  spinner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: '#007AFF',
    borderTopColor: '#4DA8FF',
    backgroundColor: 'transparent',
  },
  spinnerInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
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