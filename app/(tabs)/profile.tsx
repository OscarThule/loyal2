import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Feather, Ionicons, MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useAuth } from '../context/Authcontext';

type BiometricType = 'fingerprint' | 'face' | null;

export default function ProfileScreen() {
  const { user, posts, logout, deletePost } = useAuth();
  const router = useRouter();
  const [image, setImage] = useState<string | null>(null);
  const [biometricType, setBiometricType] = useState<BiometricType>(null);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);

  useEffect(() => {
    const loadBiometricStatus = async () => {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (hasHardware && isEnrolled) {
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          setBiometricType('fingerprint');
        } else if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setBiometricType('face');
        }
      }

      const enabled = await SecureStore.getItemAsync('biometricEnabled');
      setIsBiometricEnabled(enabled === 'true');
    };

    loadBiometricStatus();
  }, []);

  useEffect(() => {
    const loadProfileImage = async () => {
      const storedImage = await SecureStore.getItemAsync('userProfileImage');
      if (storedImage) setImage(storedImage);
    };
    loadProfileImage();
  }, []);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Allow photo access to change profile picture.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      const uri = result.assets[0].uri;
      setImage(uri);
      await SecureStore.setItemAsync('userProfileImage', uri);
    }
  };

  const toggleBiometricAuth = async () => {
    try {
      if (isBiometricEnabled) {
        await SecureStore.setItemAsync('biometricEnabled', 'false');
        setIsBiometricEnabled(false);
        Alert.alert('Biometric Login Disabled');
      } else {
        const { success } = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Enable biometric login',
        });

        if (success) {
          await SecureStore.setItemAsync('biometricEnabled', 'true');
          setIsBiometricEnabled(true);
          Alert.alert('Biometric Login Enabled');
        }
      }
    } catch {
      Alert.alert('Error', 'Could not update biometric settings.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    Alert.alert(
      'Delete Post',
      'Are you sure you want to delete this post?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePost(postId);
            } catch (error) {
              Alert.alert('Error', 'Failed to delete post');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const userPosts = posts.filter(post => 
    post.author.id === user?.id || 
    (post.repost && post.repost.originalAuthorId === user?.id)
  );

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.header}>
        <TouchableOpacity onPress={pickImage} activeOpacity={0.7}>
          <View style={styles.profileImageContainer}>
            {image ? (
              <Image source={{ uri: image }} style={styles.profileImage} />
            ) : (
              <View style={[styles.profileImage, styles.placeholder]}>
                <ThemedText style={styles.initial}>
                  {user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                </ThemedText>
              </View>
            )}
            <View style={styles.editIcon}>
              <Feather name="edit-2" size={18} color="#E6F0FF" />
            </View>
          </View>
        </TouchableOpacity>

        <ThemedText type="title" style={styles.name}>
          {user?.name || user?.email?.split('@')[0] || 'User'}
        </ThemedText>
        {user?.username && (
          <ThemedText style={styles.username}>@{user.username}</ThemedText>
        )}
        <ThemedText style={styles.email}>{user?.email}</ThemedText>
      </ThemedView>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>Security</ThemedText>
        {biometricType && (
          <TouchableOpacity
            style={styles.settingItem}
            onPress={toggleBiometricAuth}
            activeOpacity={0.7}
          >
            <View style={styles.settingIcon}>
              {biometricType === 'fingerprint' ? (
                <Ionicons name="finger-print" size={24} color="#1E88E5" />
              ) : (
                <MaterialIcons name="face" size={24} color="#1E88E5" />
              )}
            </View>
            <View style={styles.settingText}>
              <ThemedText style={styles.settingTitle}>
                {biometricType === 'fingerprint' ? 'Fingerprint' : 'Face ID'} Login
              </ThemedText>
              <ThemedText style={styles.settingSubtitle}>
                {isBiometricEnabled ? 'Enabled' : 'Disabled'}
              </ThemedText>
            </View>
            <MaterialIcons
              name={isBiometricEnabled ? 'toggle-on' : 'toggle-off'}
              size={32}
              color={isBiometricEnabled ? '#1E88E5' : '#B0BEC5'}
            />
          </TouchableOpacity>
        )}
      </ThemedView>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Your Posts ({userPosts.length})
        </ThemedText>
        {userPosts.length > 0 ? (
          userPosts.map(post => (
            <ThemedView key={post.id} style={styles.post}>
              <View style={styles.postContent}>
                {post.repost ? (
                  <>
                    <View style={styles.repostHeader}>
                      <Ionicons name="repeat" size={16} color="#42A5F5" />
                      <ThemedText style={styles.repostText}>
                        Reposted
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.postText}>{post.repost.originalContent}</ThemedText>
                  </>
                ) : (
                  <ThemedText style={styles.postText}>{post.content}</ThemedText>
                )}
                <ThemedText style={styles.postDate}>
                  {new Date(post.createdAt).toLocaleString()}
                </ThemedText>
              </View>
              <TouchableOpacity 
                style={styles.deleteButton}
                onPress={() => handleDeletePost(post.id)}
                activeOpacity={0.7}
              >
                <MaterialIcons name="delete" size={22} color="#EF5350" />
              </TouchableOpacity>
            </ThemedView>
          ))
        ) : (
          <ThemedText style={styles.noPosts}>You haven't created any posts yet</ThemedText>
        )}
      </ThemedView>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.7}>
        <ThemedText style={styles.logoutText}>Log Out</ThemedText>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E3F2FD', // Soft blue background
  },
  header: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#1976D2', // Medium blue for header
    borderBottomWidth: 1,
    borderBottomColor: '#1565C0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#42A5F5', // Light blue border
  },
  placeholder: {
    backgroundColor: '#1E88E5', // Vibrant blue for placeholder
    justifyContent: 'center',
    alignItems: 'center',
  },
  initial: {
    fontSize: 36,
    fontWeight: '700',
    color: '#E6F0FF', // Light blue text
  },
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#1565C0', // Darker blue for edit icon
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E6F0FF',
  },
  name: {
    fontSize: 26,
    fontWeight: '700',
    color: '#E6F0FF', // Light blue for contrast
    marginBottom: 4,
  },
  username: {
    fontSize: 18,
    color: '#BBDEFB', // Softer blue for username
    fontWeight: '600',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: '#B3E5FC', // Light blue for email
    fontWeight: '400',
  },
  section: {
    padding: 16,
    backgroundColor: '#E6F0FF', // Very light blue for sections
    marginHorizontal: 12,
    marginVertical: 8,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0D47A1', // Deep blue for titles
    marginBottom: 12,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#F5FAFF', // Subtle blue for settings
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBDEFB',
  },
  settingIcon: {
    width: 36,
    alignItems: 'center',
  },
  settingText: {
    flex: 1,
    marginLeft: 12,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#0D47A1', // Deep blue for setting titles
  },
  settingSubtitle: {
    fontSize: 13,
    color: '#546E7A', // Muted blue-gray for subtitles
    marginTop: 2,
  },
  post: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    marginVertical: 6,
    backgroundColor: '#F5FAFF', // Light blue for posts
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BBDEFB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  postContent: {
    flex: 1,
    marginRight: 12,
  },
  repostHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  repostText: {
    fontSize: 13,
    color: '#42A5F5', // Light blue for repost text
    fontWeight: '500',
    marginLeft: 4,
  },
  postText: {
    fontSize: 15,
    color: '#0D47A1', // Deep blue for post content
    lineHeight: 22,
  },
  postDate: {
    marginTop: 6,
    fontSize: 12,
    color: '#78909C', // Muted blue-gray for dates
    fontWeight: '400',
  },
  deleteButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#FFCDD2', // Soft red for delete button
  },
  noPosts: {
    padding: 16,
    fontSize: 15,
    color: '#546E7A', // Muted blue-gray for no posts text
    textAlign: 'center',
    fontStyle: 'italic',
  },
  logoutButton: {
    margin: 16,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#42A5F5', // Vibrant blue for logout button
    borderWidth: 1,
    borderColor: '#1565C0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  logoutText: {
    color: '#E6F0FF', // Light blue for logout text
    fontWeight: '600',
    fontSize: 16,
  },
});