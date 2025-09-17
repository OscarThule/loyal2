import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import * as LocalAuthentication from 'expo-local-authentication';
import { useRouter } from 'expo-router';
import LoginScreen from '../(auth)/login';
import { useAuth } from '../context/Authcontext';


// Mock dependencies
jest.mock('expo-local-authentication');
jest.mock('expo-router', () => ({
  useRouter: jest.fn(),
}));
jest.mock('@/context/Authcontext', () => ({
  useAuth: jest.fn(),
}));

// Mock Alert for testing alert behavior
jest.spyOn(Alert, 'alert');

// Mock image require to avoid Jest asset issues
jest.mock('@/assets/images/partial-react-logo.png', () => 'mocked-image-path');

describe('LoginScreen', () => {
  // Setup mocks before each test
  const mockLogin = jest.fn();
  const mockBiometricAuth = jest.fn();
  const mockRouter = { replace: jest.fn(), push: jest.fn() };

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue(mockRouter);
    (useAuth as jest.Mock).mockReturnValue({
      login: mockLogin,
      biometricAuth: mockBiometricAuth,
    });
  });

  it('renders correctly with all UI elements', async () => {
    // Mock biometrics to return fingerprint support
    (LocalAuthentication.hasHardwareAsync as jest.Mock).mockResolvedValue(true);
    (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(true);
    (LocalAuthentication.supportedAuthenticationTypesAsync as jest.Mock).mockResolvedValue([
      LocalAuthentication.AuthenticationType.FINGERPRINT,
    ]);

    render(<LoginScreen />);

    // Wait for biometric check to resolve
    await waitFor(() => {
      expect(screen.getByText('Welcome Back')).toBeOnTheScreen();
      expect(screen.getByPlaceholderText('Email')).toBeOnTheScreen();
      expect(screen.getByPlaceholderText('Password')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Log In' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Use Fingerprint' })).toBeOnTheScreen();
      expect(screen.getByText(/Don't have an account\?/)).toBeOnTheScreen();
      expect(screen.getByRole('link', { name: 'Sign Up' })).toBeOnTheScreen();
    });
  });

  it('handles login with valid email and password', async () => {
    // Mock successful login
    mockLogin.mockResolvedValue(undefined);

    render(<LoginScreen />);

    // Simulate typing into inputs
    fireEvent.changeText(screen.getByPlaceholderText('Email'), 'test@example.com');
    fireEvent.changeText(screen.getByPlaceholderText('Password'), 'password123');

    // Simulate pressing Log In button
    fireEvent.press(screen.getByRole('button', { name: 'Log In' }));

    // Verify login was called with correct args and navigation happened
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123');
      expect(mockRouter.replace).toHaveBeenCalledWith('/(tabs)/home');
    });
  });

  it('shows alert when login fields are empty', async () => {
    render(<LoginScreen />);

    // Simulate pressing Log In without filling fields
    fireEvent.press(screen.getByRole('button', { name: 'Log In' }));

    // Verify alert was shown
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Login Failed', 'Please fill all fields');
    });
  });

  it('shows alert when login fails', async () => {
    // Mock login to throw error
    mockLogin.mockRejectedValue(new Error('Invalid credentials'));

    render(<LoginScreen />);

    // Simulate typing and pressing Log In
    fireEvent.changeText(screen.getByPlaceholderText('Email'), 'test@example.com');
    fireEvent.changeText(screen.getByPlaceholderText('Password'), 'wrong');
    fireEvent.press(screen.getByRole('button', { name: 'Log In' }));

    // Verify alert was shown
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Login Failed', 'Invalid credentials');
    });
  });

  it('handles biometric login with fingerprint', async () => {
    // Mock biometrics to return fingerprint support
    (LocalAuthentication.hasHardwareAsync as jest.Mock).mockResolvedValue(true);
    (LocalAuthentication.isEnrolledAsync as jest.Mock).mockResolvedValue(true);
    (LocalAuthentication.supportedAuthenticationTypesAsync as jest.Mock).mockResolvedValue([
      LocalAuthentication.AuthenticationType.FINGERPRINT,
    ]);
    mockBiometricAuth.mockResolvedValue(undefined);

    render(<LoginScreen />);

    // Wait for biometric button to appear
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Use Fingerprint' })).toBeOnTheScreen();
    });

    // Simulate pressing biometric button
    fireEvent.press(screen.getByRole('button', { name: 'Use Fingerprint' }));

    // Verify biometric auth and navigation
    await waitFor(() => {
      expect(mockBiometricAuth).toHaveBeenCalled();
      expect(mockRouter.replace).toHaveBeenCalledWith('/(tabs)/home');
    });
  });

  it('navigates to register screen when Sign Up is pressed', async () => {
    render(<LoginScreen />);

    // Simulate pressing Sign Up link
    fireEvent.press(screen.getByRole('link', { name: 'Sign Up' }));

    // Verify navigation
    expect(mockRouter.push).toHaveBeenCalledWith('/(auth)/register');
  });
});