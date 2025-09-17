import { useAuth } from '@/app/context/Authcontext';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';

// Enhanced Post interface with all required properties
interface Post {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    username?: string;
    email?: string;
  };
  likes: string[];
  comments: {
    id: string;
    content: string;
    author: {
      id: string;
      name: string;
    };
    createdAt?: string;  // Make this optional
  }[];
  shares: string[];
  media?: string | null;
  repost?: {
    originalPostId: string;
    originalAuthor: string;
    originalContent: string;
    originalMedia?: string | null;
  };
}



// Helper function to ensure post data is complete
const ensureCompletePost = (post: Partial<Post>): Post => {
  return {
    id: post.id || '',
    content: post.content || '',
    createdAt: post.createdAt || new Date().toISOString(),
    author: post.author || {
      id: '',
      name: 'Unknown',
      username: 'unknown',
      email: 'unknown@example.com'
    },
    likes: post.likes || [],
    comments: post.comments?.map(comment => ({
      id: comment.id || '',
      content: comment.content || '',
      author: comment.author || { id: '', name: 'Unknown' },
      createdAt: comment.createdAt || new Date().toISOString() // Provide default if missing
    })) || [],
    shares: post.shares || [],
    media: post.media || null,
    repost: post.repost
  };
};

export default function PostsScreen() {
  const colorScheme = useColorScheme();
  const { 
    user, 
    posts, 
    createPost, 
    fetchUserPosts, 
    likePost, 
    addComment, 
    sharePost,
    loading
  } = useAuth();
  
  const [postContent, setPostContent] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [mediaUri, setMediaUri] = useState<string | null>(null);

  const pickMedia = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (!permissionResult.granted) {
      Alert.alert('Permission required', 'We need access to your media library to upload images/videos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      setMediaUri(result.assets[0].uri);
    }
  };

const handleCreatePost = async () => {
  if (!postContent.trim() && !mediaUri) {
    Alert.alert('Error', 'Post content or media is required');
    return;
  }
  try {
    await createPost(postContent, mediaUri);
    setPostContent('');
    setMediaUri(null);
  } catch (error) {
    Alert.alert('Error', 'Failed to create post');
  }
};

  const handleLikePost = async (postId: string) => {
    try {
      await likePost(postId);
    } catch (error) {
      Alert.alert('Error', 'Failed to like post');
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!commentContent.trim()) {
      Alert.alert('Error', 'Comment cannot be empty');
      return;
    }
    try {
      await addComment(postId, commentContent);
      setCommentContent('');
      setActiveCommentPostId(null);
      await fetchUserPosts();
    } catch (error) {
      Alert.alert('Error', 'Failed to add comment');
    }
  };

  const handleSharePost = async (postId: string) => {
    try {
      await sharePost(postId);
      await fetchUserPosts();
    } catch (error) {
      Alert.alert('Error', 'Failed to share post');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchUserPosts();
    } catch (error) {
      Alert.alert('Error', 'Failed to refresh posts');
    } finally {
      setRefreshing(false);
    }
  }, [fetchUserPosts]);

  const loadMorePosts = useCallback(async () => {
    if (loadingMore || posts.length < 5) return;
    setLoadingMore(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      await fetchUserPosts();
    } catch (error) {
      Alert.alert('Error', 'Failed to load more posts');
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, posts.length, fetchUserPosts]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  };

  const renderPost = ({ item }: { item: Post }) => {
    const completePost = ensureCompletePost(item);
    return (
      <View
        style={[
          styles.postContainer,
          { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#fff' },
        ]}
        key={completePost.id} // Add key prop here
      >
        {completePost.repost && (
          <View style={styles.repostHeader}>
            <Ionicons name="repeat" size={16} color="#888" />
            <ThemedText style={styles.repostText}>
              Reposted by {completePost.author.name || completePost.author.email?.split('@')[0] || 'User'}
            </ThemedText>
          </View>
        )}
        
        <View style={styles.postHeader}>
          <View style={styles.userAvatar}>
            <ThemedText style={styles.avatarText}>
              {completePost.repost ? 
                completePost.repost.originalAuthor?.charAt(0).toUpperCase() || 'U' : 
                completePost.author.name?.charAt(0).toUpperCase() || completePost.author.email?.charAt(0).toUpperCase() || 'U'}
            </ThemedText>
          </View>
          <View style={styles.userInfo}>
            <ThemedText type="defaultSemiBold" style={styles.username}>
              {completePost.repost ? completePost.repost.originalAuthor : completePost.author.name || completePost.author.email?.split('@')[0] || 'User'}
            </ThemedText>
            <ThemedText
              style={[
                styles.postTime,
                { color: colorScheme === 'dark' ? '#ccc' : '#999' },
              ]}
            >
              {formatDate(completePost.createdAt)}
            </ThemedText>
          </View>
        </View>
        
        {completePost.repost ? (
          <>
            <ThemedText
              style={[
                styles.postContent,
                { color: colorScheme === 'dark' ? '#e0e0e0' : '#000' },
              ]}
            >
              {completePost.repost.originalContent}
            </ThemedText>
            {completePost.repost.originalMedia && (
              <Image 
                source={{ uri: completePost.repost.originalMedia }} 
                style={styles.media} 
                resizeMode="contain"
              />
            )}
          </>
        ) : (
          <>
            <ThemedText
              style={[
                styles.postContent,
                { color: colorScheme === 'dark' ? '#e0e0e0' : '#000' },
              ]}
            >
              {completePost.content}
            </ThemedText>
            {completePost.media && (
              <Image 
                source={{ uri: completePost.media }} 
                style={styles.media} 
                resizeMode="contain"
              />
            )}
          </>
        )}
        
        <View style={styles.statsContainer}>
          <ThemedText style={styles.statText}>
            {completePost.likes.length} {completePost.likes.length === 1 ? 'like' : 'likes'}
          </ThemedText>
          <ThemedText style={styles.statText}>
            {completePost.comments.length} {completePost.comments.length === 1 ? 'comment' : 'comments'}
          </ThemedText>
          <ThemedText style={styles.statText}>
            {completePost.shares.length} {completePost.shares.length === 1 ? 'share' : 'shares'}
          </ThemedText>
        </View>
        
        {activeCommentPostId === completePost.id && (
          <View style={styles.commentsSection}>
            <FlatList
              data={completePost.comments}
              renderItem={({ item: comment }) => (
                <View style={styles.commentContainer} key={comment.id}>
                  <ThemedText type="defaultSemiBold" style={styles.commentAuthor}>
                    {comment.author.name || 'User'}:
                  </ThemedText>
                  <ThemedText style={styles.commentText}>{comment.content}</ThemedText>
                  <ThemedText style={styles.commentTime}>
                   {formatDate(comment.createdAt || new Date().toISOString())}
                  </ThemedText>
                </View>
              )}
              keyExtractor={(comment) => comment.id}
            />
            <View style={styles.commentInputContainer}>
              <TextInput
                style={[
                  styles.commentInput,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#1e1e1e' : '#fff',
                    color: colorScheme === 'dark' ? '#fff' : '#000',
                    borderColor: colorScheme === 'dark' ? '#333' : '#ddd',
                  },
                ]}
                placeholder="Write a comment..."
                placeholderTextColor={colorScheme === 'dark' ? '#888' : '#999'}
                value={commentContent}
                onChangeText={setCommentContent}
              />
              <TouchableOpacity
                style={styles.commentButton}
                onPress={() => handleAddComment(completePost.id)}
                disabled={!commentContent.trim()}
              >
                <Ionicons name="send" size={16} color="#007AFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}
        
        <View style={styles.postFooter}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleLikePost(completePost.id)}
          >
            <Ionicons
              name={completePost.likes.includes(user?.id || '') ? "heart" : "heart-outline"}
              size={20}
              color={completePost.likes.includes(user?.id || '') ? "#ff0000" : (colorScheme === 'dark' ? '#ccc' : '#666')}
            />
            <ThemedText
              style={[
                styles.actionText,
                { 
                  color: completePost.likes.includes(user?.id || '') 
                    ? "#ff0000" 
                    : (colorScheme === 'dark' ? '#ccc' : '#666') 
                },
              ]}
            >
              Like
            </ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => setActiveCommentPostId(
              activeCommentPostId === completePost.id ? null : completePost.id
            )}
          >
            <Ionicons
              name="chatbubble-outline"
              size={20}
              color={colorScheme === 'dark' ? '#ccc' : '#666'}
            />
            <ThemedText
              style={[
                styles.actionText,
                { color: colorScheme === 'dark' ? '#ccc' : '#666' },
              ]}
            >
              Comment
            </ThemedText>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleSharePost(completePost.id)}
          >
            <Ionicons
              name="repeat"
              size={20}
              color={colorScheme === 'dark' ? '#ccc' : '#666'}
            />
            <ThemedText
              style={[
                styles.actionText,
                { color: colorScheme === 'dark' ? '#ccc' : '#666' },
              ]}
            >
              Repost
            </ThemedText>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Ensure all posts are complete before rendering
  const completePosts = posts.map(post => ensureCompletePost(post));

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        { backgroundColor: colorScheme === 'dark' ? '#000' : '#f5f5f5' },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {user ? (
        <ThemedView
          style={[
            styles.createPostContainer,
            { backgroundColor: colorScheme === 'dark' ? '#121212' : '#fff' },
          ]}
        >
          <View style={styles.inputRow}>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colorScheme === 'dark' ? '#1e1e1e' : '#fff',
                  color: colorScheme === 'dark' ? '#fff' : '#000',
                  borderColor: colorScheme === 'dark' ? '#333' : '#ddd',
                },
              ]}
              placeholder="What's on your mind?"
              placeholderTextColor={colorScheme === 'dark' ? '#888' : '#999'}
              value={postContent}
              onChangeText={setPostContent}
              multiline
            />
            <TouchableOpacity
              style={[
                styles.postButton,
                (!postContent.trim() && !mediaUri) && styles.disabledButton,
              ]}
              onPress={handleCreatePost}
              disabled={!postContent.trim() && !mediaUri}
            >
              <Ionicons name="send" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.mediaButtons}>
            <TouchableOpacity 
              style={styles.mediaButton}
              onPress={pickMedia}
            >
              <Ionicons name="image-outline" size={20} color="#007AFF" />
              <ThemedText style={styles.mediaButtonText}>Add Media</ThemedText>
            </TouchableOpacity>
            
            {mediaUri && (
              <View style={styles.mediaPreview}>
                <Image source={{ uri: mediaUri }} style={styles.mediaThumbnail} />
                <TouchableOpacity 
                  style={styles.removeMediaButton}
                  onPress={() => setMediaUri(null)}
                >
                  <Ionicons name="close" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ThemedView>
      ) : (
        <ThemedView style={styles.authContainer}>
          <ThemedText style={styles.authMessage}>
            Please sign in to create and view posts
          </ThemedText>
        </ThemedView>
      )}

      {loading && !refreshing && !loadingMore ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
        </View>
      ) : (
        <FlatList
          data={completePosts}
          renderItem={renderPost}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#007AFF"
            />
          }
          onEndReached={loadMorePosts}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={
            <ThemedView style={styles.emptyContainer}>
              <ThemedText style={styles.emptyText}>
                {user
                  ? 'No posts yet. Create your first post!'
                  : 'Sign in to view posts'}
              </ThemedText>
            </ThemedView>
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.loadingMoreContainer}>
                <ActivityIndicator size="small" color="#007AFF" />
                <ThemedText style={styles.loadingText}>
                  Loading more posts...
                </ThemedText>
              </View>
            ) : null
          }
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  createPostContainer: {
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    minHeight: 40,
    maxHeight: 100,
  },
  postButton: {
    backgroundColor: '#007AFF',
    marginLeft: 8,
    padding: 10,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  authContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authMessage: {
    marginVertical: 20,
    textAlign: 'center',
    fontSize: 16,
  },
  listContent: {
    paddingBottom: 20,
  },
  postContainer: {
    marginTop: 8,
    padding: 16,
    borderRadius: 10,
    marginHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  repostHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  repostText: {
    fontSize: 12,
    color: '#888',
    marginLeft: 4,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
  },
  postTime: {
    fontSize: 12,
    marginTop: 2,
  },
  postContent: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 12,
  },
  media: {
    width: '100%',
    height: 250,
    borderRadius: 8,
    marginBottom: 12,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  statText: {
    fontSize: 14,
    color: '#666',
  },
  commentsSection: {
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#eee',
    paddingTop: 8,
  },
  commentContainer: {
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  commentAuthor: {
    fontWeight: '600',
    marginBottom: 4,
  },
  commentText: {
    fontSize: 14,
    marginBottom: 4,
  },
  commentTime: {
    fontSize: 12,
    color: '#888',
  },
  commentInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
  },
  commentButton: {
    marginLeft: 8,
  },
  postFooter: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#eee',
    paddingTop: 12,
    justifyContent: 'space-between',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  actionText: {
    marginLeft: 6,
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#888',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingMoreContainer: {
    padding: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  loadingText: {
    marginLeft: 8,
    color: '#888',
  },
  mediaButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  mediaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    marginRight: 10,
  },
  mediaButtonText: {
    marginLeft: 5,
    color: '#007AFF',
    fontSize: 14,
  },
  mediaPreview: {
    position: 'relative',
    marginTop: 8,
  },
  mediaThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  removeMediaButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'red',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});