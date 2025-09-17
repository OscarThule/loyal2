import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { Alert, Platform } from 'react-native';

// Type definitions
type User = {
  id: string;
  email: string;
  token: string;
  role?: string;
  name?: string;
  username?: string;
  profilePicture?: string | null;
  bio?: string | null;
};

type Comment = {
  id: string;
  content: string;
  author: { id: string; name: string; username?: string; profilePicture?: string | null };
  createdAt: string;
};

type Repost = {
  id: string;
  originalPostId: string;
  originalAuthor: string;
  originalAuthorId: string;
  originalContent: string;
  originalMedia?: string | null;
  createdAt: string;
};

type Post = {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    username?: string;
    profilePicture?: string | null;
  };
  likes: string[];
  comments: Comment[];
  shares: string[];
  media?: string | null;
  repost?: Repost;
  isShared?: boolean;
  sharedBy?: string;
};

type ApiResponse<T = any> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
};

type AuthContextType = {
  user: User | null;
  posts: Post[];
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<ApiResponse>;
  register: (email: string, password: string, name: string, username: string) => Promise<ApiResponse>;
  logout: () => Promise<void>;
  biometricAuth: () => Promise<ApiResponse>;
  createPost: (content: string, media?: string | null) => Promise<ApiResponse<Post>>;
  fetchUserPosts: () => Promise<ApiResponse<Post[]>>;
  likePost: (postId: string) => Promise<ApiResponse>;
  addComment: (postId: string, content: string) => Promise<ApiResponse>;
  sharePost: (postId: string) => Promise<ApiResponse<Post>>;
  deletePost: (postId: string) => Promise<ApiResponse>;
  fetchProfile: () => Promise<ApiResponse<User>>;
  clearError: () => void;
  refreshPosts: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Error types for better error handling
enum ErrorType {
  NETWORK_ERROR = 'NETWORK_ERROR',
  SERVER_ERROR = 'SERVER_ERROR',
  AUTH_ERROR = 'AUTH_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

interface AppError {
  type: ErrorType;
  message: string;
  code?: number;
  originalError?: any;
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // API base URL
  const API_URL = process.env.API_URL || 'https://loyalserver-3.onrender.com/api';

  // Generate unique IDs for client-side operations
  const generateUniqueId = useCallback(() => {
    return `post_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }, []);

  // Load auth state on mount
  useEffect(() => {
    const loadSession = async () => {
      try {
        setLoading(true);
        const token = await SecureStore.getItemAsync('userToken');
        if (token) {
          const profileResult = await fetchProfile();
          if (profileResult.success) {
            await fetchUserPosts();
          }
        }
      } catch (error) {
        console.error('Session load error:', error);
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, []);

  const clearError = useCallback(() => setError(null), []);

  // Enhanced error handler with detailed error types
  const handleError = useCallback((error: any, context: string): AppError => {
    console.error(`${context}:`, error);

    let errorType = ErrorType.UNKNOWN_ERROR;
    let errorMessage = 'An unexpected error occurred';
    let errorCode: number | undefined;

    if (error instanceof TypeError && error.message === 'Network request failed') {
      errorType = ErrorType.NETWORK_ERROR;
      errorMessage = 'Network connection failed. Please check your internet connection.';
    } else if (error.response) {
      errorType = ErrorType.SERVER_ERROR;
      errorCode = error.response?.status;
      if (errorCode === undefined) {
        errorMessage = 'Server response is missing status. Please try again.';
      } else if (errorCode === 401 || errorCode === 403) {
        errorType = ErrorType.AUTH_ERROR;
        errorMessage = 'Authentication failed. Please login again.';
      } else if (errorCode === 400) {
        errorType = ErrorType.VALIDATION_ERROR;
        errorMessage = error.response.data?.message || 'Invalid request data';
      } else if (errorCode === 404) {
        errorMessage = 'Resource not found';
      } else if (errorCode >= 500) {
        errorMessage = 'Server error. Please try again later.';
      } else {
        errorMessage = error.response.data?.message || `Server error (${errorCode})`;
      }
    } else if (error.request) {
      errorType = ErrorType.NETWORK_ERROR;
      errorMessage = 'No response from server. Please check your connection.';
    } else if (error instanceof Error) {
      errorMessage = error.message;
    } else if (typeof error === 'string') {
      errorMessage = error;
    }

    const appError: AppError = {
      type: errorType,
      message: errorMessage,
      code: errorCode,
      originalError: error
    };

    setError(errorMessage);
    return appError;
  }, []);

  // Safe JSON parsing with error handling
  const safeJsonParse = useCallback(async (response: Response): Promise<any> => {
    try {
      const text = await response.text();
      if (!text.trim()) {
        return {};
      }
      return JSON.parse(text);
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      throw new Error(`Invalid JSON response: ${response.status} ${response.statusText}`);
    }
  }, []);

  // Enhanced fetch wrapper with timeout and retry
  const fetchWithTimeout = useCallback(async (url: string, options: RequestInit & { timeout?: number } = {}): Promise<Response> => {
    const { timeout = 15000, ...fetchOptions } = options;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }, []);

  const handleAuthSuccess = useCallback(async (token: string, userData: any): Promise<User> => {
    try {
      await SecureStore.setItemAsync('userToken', token);
      
      const userObject: User = {
        id: userData.id,
        email: userData.email,
        token,
        role: userData.role || 'user',
        name: userData.name,
        username: userData.username,
        profilePicture: userData.profilePicture || null,
        bio: userData.bio || null
      };

      setUser(userObject);
      return userObject;
    } catch (error) {
      throw new Error('Failed to save authentication data');
    }
  }, []);

  const register = useCallback(async (email: string, password: string, name: string, username: string): Promise<ApiResponse> => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetchWithTimeout(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
          password,
          name: name.trim(),
          username: username.toLowerCase().trim()
        }),
        timeout: 10000
      });

      const data = await safeJsonParse(response);

      if (!response.ok) {
        throw new Error(data.message || `Registration failed: ${response.status}`);
      }

      if (!data?.token || !data?.user) {
        throw new Error('Invalid server response format');
      }

      await handleAuthSuccess(data.token, data.user);
      await fetchUserPosts();

      return { success: true, data: data.user };
    } catch (error: any) {
      const appError = handleError(error, 'Registration failed');
      return { success: false, error: appError.message };
    } finally {
      setLoading(false);
    }
  }, [API_URL, fetchWithTimeout, safeJsonParse, handleAuthSuccess, handleError]);

  const login = useCallback(async (email: string, password: string): Promise<ApiResponse> => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetchWithTimeout(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
          password
        }),
        timeout: 10000
      });

      const data = await safeJsonParse(response);

      if (!response.ok) {
        throw new Error(data.message || `Login failed: ${response.status}`);
      }

      if (!data?.token || !data?.user) {
        throw new Error('Invalid server response format');
      }

      await handleAuthSuccess(data.token, data.user);
      await fetchUserPosts();

      return { success: true, data: data.user };
    } catch (error: any) {
      const appError = handleError(error, 'Login failed');
      return { success: false, error: appError.message };
    } finally {
      setLoading(false);
    }
  }, [API_URL, fetchWithTimeout, safeJsonParse, handleAuthSuccess, handleError]);

  const fetchProfile = useCallback(async (): Promise<ApiResponse<User>> => {
    try {
      setLoading(true);
      setError(null);

      const token = await SecureStore.getItemAsync('userToken');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetchWithTimeout(`${API_URL}/auth/profile`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        timeout: 10000
      });

      const data = await safeJsonParse(response);

      if (!response.ok) {
        throw new Error(data.message || `Failed to load profile: ${response.status}`);
      }

      const userData: User = {
        id: data.id,
        email: data.email,
        token: token,
        role: data.role,
        name: data.name,
        username: data.username,
        profilePicture: data.profilePicture || null,
        bio: data.bio || null
      };

      setUser(userData);
      return { success: true, data: userData };
    } catch (error: any) {
      const appError = handleError(error, 'Failed to load profile');
      
      if (appError.type === ErrorType.AUTH_ERROR) {
        await SecureStore.deleteItemAsync('userToken');
        setUser(null);
      }
      
      return { success: false, error: appError.message };
    } finally {
      setLoading(false);
    }
  }, [API_URL, fetchWithTimeout, safeJsonParse, handleError]);

  const fetchUserPosts = useCallback(async (): Promise<ApiResponse<Post[]>> => {
    try {
      const token = await SecureStore.getItemAsync('userToken');
      if (!token) {
        setPosts([]);
        return { success: false, error: 'No authentication token' };
      }

      const response = await fetchWithTimeout(`${API_URL}/posts/my-posts`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        timeout: 15000
      });

      const data = await safeJsonParse(response);

      if (!response.ok) {
        throw new Error(data.message || `Failed to load posts: ${response.status}`);
      }

      const postsData: Post[] = Array.isArray(data.posts) ? data.posts : [];
      setPosts(postsData);
      return { success: true, data: postsData };
    } catch (error: any) {
      const appError = handleError(error, 'Failed to fetch posts');
      setPosts([]);
      return { success: false, error: appError.message };
    }
  }, [API_URL, fetchWithTimeout, safeJsonParse, handleError]);

  const refreshPosts = useCallback(async () => {
    try {
      await fetchUserPosts();
    } catch (error) {
      console.error('Refresh posts failed:', error);
    }
  }, [fetchUserPosts]);

  const createPost = useCallback(async (content: string, media?: string | null): Promise<ApiResponse<Post>> => {
    try {
      if (!user) throw new Error('Not authenticated');
      if (!content.trim() && !media) throw new Error('Post must have content or media');
      
      setLoading(true);
      setError(null);

      const token = await SecureStore.getItemAsync('userToken');
      if (!token) throw new Error('No authentication token found');

      const formData = new FormData();
      formData.append('content', content.trim());

      if (media) {
        let filename = media.split('/').pop();
        if (!filename) filename = `post-${Date.now()}.jpg`;
        
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';

        formData.append('media', {
          uri: Platform.OS === 'ios' ? media.replace('file://', '') : media,
          name: filename,
          type
        } as any);
      }

      const response = await fetchWithTimeout(`${API_URL}/posts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
        timeout: 30000
      });

      const data = await safeJsonParse(response);

      if (!response.ok) {
        throw new Error(data.message || `Failed to create post: ${response.status}`);
      }

      if (!data.post) {
        throw new Error('Invalid post response format');
      }

      const completePost: Post = {
        id: data.post.id || generateUniqueId(),
        content: data.post.content,
        createdAt: data.post.createdAt || new Date().toISOString(),
        author: {
          id: user.id,
          name: user.name || '',
          username: user.username,
          profilePicture: user.profilePicture
        },
        likes: data.post.likes || [],
        comments: data.post.comments?.map((c: any) => ({
          id: c.id,
          content: c.content,
          author: {
            id: c.author.id,
            name: c.author.name,
            username: c.author.username,
            profilePicture: c.author.profilePicture
          },
          createdAt: c.createdAt || new Date().toISOString()
        })) || [],
        shares: data.post.shares || [],
        media: data.post.media || null,
        repost: data.post.repost ? {
          id: data.post.repost.id || generateUniqueId(),
          originalPostId: data.post.repost.originalPostId,
          originalAuthor: data.post.repost.originalAuthor,
          originalAuthorId: data.post.repost.originalAuthorId,
          originalContent: data.post.repost.originalContent,
          originalMedia: data.post.repost.originalMedia || null,
          createdAt: data.post.repost.createdAt || new Date().toISOString()
        } : undefined
      };

      setPosts(prev => [completePost, ...prev]);
      return { success: true, data: completePost };
    } catch (error: any) {
      const appError = handleError(error, 'Failed to create post');
      return { success: false, error: appError.message };
    } finally {
      setLoading(false);
    }
  }, [API_URL, user, generateUniqueId, fetchWithTimeout, safeJsonParse, handleError]);

  const likePost = useCallback(async (postId: string): Promise<ApiResponse> => {
    try {
      if (!postId) throw new Error('Post ID is required');
      setLoading(true);

      const token = await SecureStore.getItemAsync('userToken');
      if (!token) throw new Error('No authentication token found');
      if (!user) throw new Error('User not authenticated');

      const response = await fetchWithTimeout(`${API_URL}/posts/${postId}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000
      });

      const data = await safeJsonParse(response);

      if (!response.ok) {
        throw new Error(data.message || `Failed to like post: ${response.status}`);
      }

      const updatedPost = data.post || data.updatedPost;
      
      if (!updatedPost) {
        throw new Error('Invalid response format');
      }

      setPosts(prev => prev.map(post => 
        post.id === postId ? {
          ...post,
          likes: updatedPost.likes || post.likes,
          comments: updatedPost.comments || post.comments
        } : post
      ));

      return { success: true };
    } catch (error: any) {
      const appError = handleError(error, 'Failed to like post');
      return { success: false, error: appError.message };
    } finally {
      setLoading(false);
    }
  }, [API_URL, user, fetchWithTimeout, safeJsonParse, handleError]);

  const addComment = useCallback(async (postId: string, content: string): Promise<ApiResponse> => {
    try {
      if (!postId || !content.trim()) throw new Error('Post ID and content are required');
      setLoading(true);

      const token = await SecureStore.getItemAsync('userToken');
      if (!token) throw new Error('No authentication token found');
      if (!user) throw new Error('User not authenticated');

      const response = await fetchWithTimeout(`${API_URL}/posts/${postId}/comments`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: content.trim() }),
        timeout: 10000
      });

      const data = await safeJsonParse(response);

      if (!response.ok) {
        throw new Error(data.message || `Failed to add comment: ${response.status}`);
      }

      const updatedPost = data.post || data.updatedPost;
      
      if (!updatedPost) {
        throw new Error('Invalid response format');
      }

      setPosts(prev => prev.map(post => 
        post.id === postId ? {
          ...post,
          comments: updatedPost.comments || post.comments
        } : post
      ));

      return { success: true };
    } catch (error: any) {
      const appError = handleError(error, 'Failed to add comment');
      return { success: false, error: appError.message };
    } finally {
      setLoading(false);
    }
  }, [API_URL, user, fetchWithTimeout, safeJsonParse, handleError]);

  const sharePost = useCallback(async (postId: string): Promise<ApiResponse<Post>> => {
    try {
      if (!postId) throw new Error('Post ID is required');
      setLoading(true);

      const token = await SecureStore.getItemAsync('userToken');
      if (!token) throw new Error('No authentication token found');
      if (!user) throw new Error('User not authenticated');

      const originalPost = posts.find(post => post.id === postId);
      if (!originalPost) throw new Error('Original post not found');

      const response = await fetchWithTimeout(`${API_URL}/posts/${postId}/share`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000
      });

      const data = await safeJsonParse(response);

      if (!response.ok) {
        throw new Error(data.message || `Failed to share post: ${response.status}`);
      }

      const sharedPost = data.post || data.sharedPost;
      
      if (!sharedPost) {
        throw new Error('Invalid response format');
      }

      const newPostId = generateUniqueId();
      
      const completeSharedPost: Post = {
        ...sharedPost,
        id: newPostId,
        repost: sharedPost.repost ? {
          ...sharedPost.repost,
          id: generateUniqueId(),
          originalPostId: postId
        } : undefined
      };

      setPosts(prev => [completeSharedPost, ...prev]);
      
      Alert.alert('Success', 'Post shared successfully');
      return { success: true, data: completeSharedPost };
    } catch (error: any) {
      if (error.message.includes('already shared')) {
        Alert.alert('Already Shared', 'You have already shared this post');
        return { success: false, error: 'Already shared' };
      }
      const appError = handleError(error, 'Failed to share post');
      return { success: false, error: appError.message };
    } finally {
      setLoading(false);
    }
  }, [API_URL, user, posts, generateUniqueId, fetchWithTimeout, safeJsonParse, handleError]);

  const deletePost = useCallback(async (postId: string): Promise<ApiResponse> => {
    try {
      setLoading(true);
      const token = await SecureStore.getItemAsync('userToken');
      if (!token) throw new Error('No authentication token found');

      const response = await fetchWithTimeout(`${API_URL}/posts/${postId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        timeout: 10000
      });

      if (!response.ok) {
        const data = await safeJsonParse(response);
        throw new Error(data.message || `Failed to delete post: ${response.status}`);
      }

      setPosts(prev => prev.filter(post => post.id !== postId));

      return { success: true };
    } catch (error: any) {
      const appError = handleError(error, 'Failed to delete post');
      return { success: false, error: appError.message };
    } finally {
      setLoading(false);
    }
  }, [API_URL, fetchWithTimeout, safeJsonParse, handleError]);

  const biometricAuth = useCallback(async (): Promise<ApiResponse> => {
    try {
      setLoading(true);
      const { success } = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to login',
      });
      
      if (success) {
        const token = await SecureStore.getItemAsync('userToken');
        if (token) {
          const profileResult = await fetchProfile();
          if (profileResult.success) {
            await fetchUserPosts();
            return { success: true };
          }
          return { success: false, error: 'Failed to fetch profile' };
        }
        return { success: false, error: 'No authentication token found' };
      }
      return { success: false, error: 'Biometric authentication failed' };
    } catch (error: any) {
      const appError = handleError(error, 'Biometric authentication failed');
      return { success: false, error: appError.message };
    } finally {
      setLoading(false);
    }
  }, [fetchProfile, fetchUserPosts, handleError]);

  const logout = useCallback(async () => {
    try {
      setLoading(true);
      await SecureStore.deleteItemAsync('userToken');
      setUser(null);
      setPosts([]);
      setError(null);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const contextValue: AuthContextType = {
    user,
    posts,
    loading,
    error,
    login,
    register,
    logout,
    biometricAuth,
    createPost,
    fetchUserPosts,
    likePost,
    addComment,
    sharePost,
    deletePost,
    fetchProfile,
    clearError,
    refreshPosts
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};