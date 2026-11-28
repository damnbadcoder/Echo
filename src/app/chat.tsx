// src/app/chat.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MeshService, RadioStatus } from '../lib/MeshService';
import { MessageRecord, getMessagesForPeer } from '../lib/store';

const DEFAULT_PEER_ID = 'global_mesh_room';

export default function ChatScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ peer?: string }>();
  const activePeerId =
    typeof params.peer === 'string' && params.peer.length > 0
      ? params.peer
      : DEFAULT_PEER_ID;

  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [inputText, setInputText] = useState('');
  const [radioState, setRadioState] = useState<RadioStatus>('scanning');
  const [peerCount, setPeerCount] = useState<number>(0);

  const loadMessages = useCallback(async () => {
    try {
      const storedMessages = await getMessagesForPeer(activePeerId);
      setMessages(storedMessages);
    } catch (err) {
      console.warn('[ChatScreen] Error loading messages from SQLite:', err);
    } finally {
      setRadioState(MeshService.getRadioStatus());
      setPeerCount(MeshService.getDiscoveredPeers().length);
    }
  }, [activePeerId]);

  useEffect(() => {
    MeshService.initialize().then(() => {
      loadMessages();
    });

    const unsubscribe = MeshService.subscribe(() => {
      loadMessages();
    });

    return () => {
      unsubscribe();
    };
  }, [loadMessages]);

  const handleSend = async () => {
    if (inputText.trim() === '') return;

    const textToSend = inputText.trim();
    setInputText('');

    try {
      await MeshService.sendMessage(activePeerId, textToSend, 'me');
      loadMessages();
    } catch (err) {
      console.error('[ChatScreen] Error sending message:', err);
    }
  };

  const getNetworkStatus = () => {
    if (radioState === 'off') {
      return { dotColor: '#EF4444', label: 'Offline' };
    }
    if (radioState === 'connecting') {
      return { dotColor: '#F59E0B', label: 'Connecting' };
    }
    if (peerCount > 0 || radioState === 'connected') {
      return {
        dotColor: '#10B981',
        label: peerCount > 0 ? `${peerCount} online` : 'Connected',
      };
    }
    return { dotColor: '#A855F7', label: 'Scanning' };
  };

  const netStatus = getNetworkStatus();
  const isPublicRoom = activePeerId === 'global_mesh_room';
  const isPrivateRoom = !isPublicRoom && !activePeerId.includes(':') && activePeerId.length < 30;
  const cleanRoomName = isPrivateRoom ? activePeerId.replace(/^#+/, '') : activePeerId;
  const peerObj = !isPublicRoom && !isPrivateRoom ? MeshService.getPeerInfo(activePeerId) : null;
  const peerTitle = peerObj
    ? peerObj.tag
    : activePeerId.length > 12
    ? `${activePeerId.slice(0, 6)}...${activePeerId.slice(-4)}`
    : activePeerId;

  const renderMessage = ({ item }: { item: MessageRecord }) => {
    const isMe = item.sender === 'me';

    return (
      <View style={[styles.messageBubble, isMe ? styles.myMessage : styles.peerMessage]}>
        {!isMe && (
          <Text style={styles.senderLabel}>
            [{item.sender.length > 12
              ? `${item.sender.slice(0, 6)}...${item.sender.slice(-4)}`
              : item.sender}]
          </Text>
        )}

        <Text style={isMe ? styles.myMessageText : styles.peerMessageText}>
          {item.content}
        </Text>

        <Text style={[styles.timestamp, !isMe && styles.peerTimestamp]}>
          {new Date(item.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
          {isMe && (item.status === 'delivered' ? ' ✓✓' : ' ✓')}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* HEADER BAR */}
        <View style={styles.headerContainer}>
          <View style={styles.headerTitleRow}>
            <View style={styles.titleWithBack}>
              <TouchableOpacity
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
                style={styles.backButton}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.backButtonText}>←</Text>
              </TouchableOpacity>
              <View style={styles.titleColumn}>
                <Text style={styles.roomTitle} numberOfLines={1}>
                  {isPublicRoom ? 'Public Room' : isPrivateRoom ? `#${cleanRoomName}` : peerTitle}
                </Text>
                <Text style={styles.roomSubtitle}>
                  {isPublicRoom
                    ? 'Public broadcast channel'
                    : isPrivateRoom
                    ? 'Encrypted channel'
                    : 'Direct peer'}
                </Text>
              </View>
            </View>

            <View style={styles.statusPill}>
              <View style={[styles.statusDot, { backgroundColor: netStatus.dotColor }]} />
              <Text style={styles.statusPillText}>{netStatus.label}</Text>
            </View>
          </View>

          {isPublicRoom && (
            <View style={styles.infoNotice}>
              <Text style={styles.infoNoticeText}>
                Public Room • Messages broadcast to all nearby peers in range
              </Text>
            </View>
          )}

          {isPrivateRoom && (
            <View style={styles.infoNotice}>
              <Text style={styles.infoNoticeText}>
                Encrypted Channel • #{cleanRoomName}
              </Text>
            </View>
          )}
        </View>

        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          inverted={true}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        />

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type a message..."
            placeholderTextColor="#6B7280"
          />
          <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0B0C10' },
  container: { flex: 1, backgroundColor: '#0B0C10' },

  headerContainer: {
    backgroundColor: '#13141B',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#22232E',
    gap: 8,
  },
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWithBack: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  backButton: { paddingRight: 4, paddingVertical: 2 },
  backButtonText: { fontSize: 22, fontWeight: '600', color: '#C084FC' },
  titleColumn: { flex: 1 },
  roomTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  roomSubtitle: { fontSize: 12, color: '#8A8D9F', marginTop: 1 },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#1E202B',
    borderWidth: 1,
    borderColor: '#2F3242',
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusPillText: { fontSize: 12, fontWeight: '500', color: '#9CA3AF' },

  infoNotice: {
    backgroundColor: '#181922',
    borderWidth: 1,
    borderColor: '#242634',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
  },
  infoNoticeText: { fontSize: 11, color: '#8A8D9F' },

  listContent: { paddingHorizontal: 16, paddingBottom: 16 },
  messageBubble: { maxWidth: '80%', padding: 12, borderRadius: 14, marginVertical: 4 },
  myMessage: { alignSelf: 'flex-end', backgroundColor: '#7C3AED', borderBottomRightRadius: 2 },
  peerMessage: { alignSelf: 'flex-start', backgroundColor: '#181922', borderBottomLeftRadius: 2, borderWidth: 1, borderColor: '#242634' },
  senderLabel: { fontSize: 11, fontWeight: '600', color: '#C084FC', marginBottom: 2 },
  myMessageText: { color: '#FFFFFF', fontSize: 15 },
  peerMessageText: { color: '#E4E4E7', fontSize: 15 },
  timestamp: { fontSize: 10, color: 'rgba(255, 255, 255, 0.65)', alignSelf: 'flex-end', marginTop: 4 },
  peerTimestamp: { color: '#71717A' },

  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    marginBottom: Platform.OS === 'web' ? 70 : 60,
    backgroundColor: '#13141B',
    borderTopWidth: 1,
    borderColor: '#22232E',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    backgroundColor: '#181922',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#242634',
  },
  sendButton: {
    marginLeft: 10,
    backgroundColor: '#7C3AED',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  sendButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
});
