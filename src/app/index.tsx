// src/app/index.tsx
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DiscoveredPeer, MeshService, RadioStatus } from '../lib/MeshService';
import { getDisplayName, saveDisplayName, getSavedRooms, saveRoom } from '../lib/store';

const getSignalText = (rssi: number) => {
  if (rssi >= -60) return 'Strong signal';
  if (rssi >= -75) return 'Good signal';
  if (rssi >= -90) return 'Fair signal';
  return 'Weak signal';
};

export default function DiscoverScreen() {
  const router = useRouter();

  const [radioState, setRadioState] = useState<RadioStatus>('scanning');
  const [peers, setPeers] = useState<DiscoveredPeer[]>([]);
  const [isPulsing, setIsPulsing] = useState(false);
  const [displayName, setDisplayName] = useState('Anonymous');
  const [editName, setEditName] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const [savedRooms, setSavedRooms] = useState<string[]>([]);
  const [newRoomName, setNewRoomName] = useState('');

  const syncMeshState = useCallback(() => {
    setRadioState(MeshService.getRadioStatus());
    setPeers(MeshService.getDiscoveredPeers());
    getSavedRooms().then(setSavedRooms);
  }, []);

  useEffect(() => {
    getDisplayName().then((name) => {
      setDisplayName(name);
      setEditName(name);
    });

    getSavedRooms().then(setSavedRooms);

    MeshService.initialize().then(() => {
      syncMeshState();
    });

    const unsubscribe = MeshService.subscribe(() => {
      syncMeshState();
    });

    return () => {
      unsubscribe();
    };
  }, [syncMeshState]);

  const handleManualScan = () => {
    setIsPulsing(true);
    MeshService.pulseScanner();
    syncMeshState();
    setTimeout(() => setIsPulsing(false), 1000);
  };

  const openChatWithPeer = (peerId: string) => {
    router.push({ pathname: '/chat' as any, params: { peer: peerId } });
  };

  const handleJoinRoom = async () => {
    const clean = newRoomName.trim().toLowerCase().replace(/^#+/, '');
    if (!clean) return;
    await saveRoom(clean);
    setSavedRooms((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setNewRoomName('');
    router.push({ pathname: '/chat' as any, params: { peer: clean } });
  };

  const handleSaveName = async () => {
    if (editName.trim()) {
      await saveDisplayName(editName);
      setDisplayName(editName.trim());
      MeshService.broadcastPresence();
    }
    setIsEditing(false);
  };

  const getStatusInfo = () => {
    if (radioState === 'off') {
      return {
        dotColor: '#EF4444',
        label: 'Offline • Radio disabled',
      };
    }
    if (radioState === 'connecting') {
      return {
        dotColor: '#F59E0B',
        label: 'Connecting to mesh...',
      };
    }
    if (peers.length > 0) {
      return {
        dotColor: '#10B981',
        label: `${peers.length} peer${peers.length === 1 ? '' : 's'} in range`,
      };
    }
    return {
      dotColor: '#A855F7',
      label: 'Scanning for nearby devices...',
    };
  };

  const statusInfo = getStatusInfo();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={isPulsing}
            onRefresh={handleManualScan}
            tintColor="#C084FC"
            colors={['#7C3AED']}
          />
        }
      >
        {/* HEADER WITH DISCOVER TITLE, STATUS SUBTITLE, AND SCAN BUTTON */}
        <View style={styles.headerRow}>
          <View style={styles.headerTitleColumn}>
            <Text style={styles.screenTitle}>Discover</Text>
            <View style={styles.statusSubtitleRow}>
              <View style={[styles.statusDot, { backgroundColor: statusInfo.dotColor }]} />
              <Text style={styles.statusSubtitleText}>{statusInfo.label}</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.scanButton}
            onPress={handleManualScan}
            disabled={isPulsing}
            activeOpacity={0.7}
          >
            {isPulsing ? (
              <ActivityIndicator size="small" color="#C084FC" />
            ) : (
              <Text style={styles.scanButtonText}>Scan</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* 1. MY PROFILE CARD */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>My Profile</Text>
          {isEditing ? (
            <View style={styles.editNameRow}>
              <TextInput
                style={styles.nameInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Enter display name"
                placeholderTextColor="#6B7280"
                maxLength={20}
                autoFocus={true}
              />
              <TouchableOpacity style={styles.primaryActionBtn} onPress={handleSaveName}>
                <Text style={styles.primaryActionBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.identityRow}>
              <View style={styles.idBadge}>
                <Text style={styles.idBadgeText}>{displayName}</Text>
              </View>
              <TouchableOpacity
                style={styles.secondaryActionBtn}
                onPress={() => setIsEditing(true)}
              >
                <Text style={styles.secondaryActionBtnText}>Edit</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* 2. NEARBY DEVICES */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.cardSectionTitle}>Nearby Devices</Text>
            <Text style={styles.peerCounterText}>{peers.length} detected</Text>
          </View>

          {peers.length === 0 ? (
            <View style={styles.emptyStateBox}>
              <Text style={styles.emptyStateText}>
                No devices in range. Keep devices within 15–30 meters.
              </Text>
            </View>
          ) : (
            peers.map((peer) => (
              <View key={peer.peerId} style={styles.peerRow}>
                <View style={styles.peerInfo}>
                  <Text style={styles.peerTagText}>{peer.tag}</Text>
                  <Text style={styles.peerStatusText}>
                    {peer.status}
                    {typeof peer.rssi === 'number' ? ` • ${getSignalText(peer.rssi)}` : ''}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.messagePeerBtn}
                  onPress={() => openChatWithPeer(peer.peerId)}
                >
                  <Text style={styles.messagePeerBtnText}>Message</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* 3. ROOMS (PUBLIC & PRIVATE) */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>Channels</Text>

          {/* Public Broadcast Room */}
          <TouchableOpacity
            style={styles.channelRow}
            onPress={() => openChatWithPeer('global_mesh_room')}
          >
            <View style={styles.channelInfo}>
              <Text style={styles.channelName}>Public Room</Text>
              <Text style={styles.channelSubtitle}>Open mesh broadcast</Text>
            </View>
            <View style={styles.openChannelBadge}>
              <Text style={styles.openChannelBadgeText}>Open</Text>
            </View>
          </TouchableOpacity>

          {/* Saved Private Rooms */}
          {savedRooms.map((room) => (
            <TouchableOpacity
              key={room}
              style={styles.channelRow}
              onPress={() => openChatWithPeer(room)}
            >
              <View style={styles.channelInfo}>
                <Text style={styles.channelName}>#{room}</Text>
                <Text style={styles.channelSubtitle}>Private channel</Text>
              </View>
              <View style={styles.openChannelBadge}>
                <Text style={styles.openChannelBadgeText}>Open</Text>
              </View>
            </TouchableOpacity>
          ))}

          {/* Join Private Room Input */}
          <View style={styles.joinRoomRow}>
            <TextInput
              style={styles.roomInput}
              placeholder="Join or create channel (e.g. general)"
              placeholderTextColor="#6B7280"
              value={newRoomName}
              onChangeText={setNewRoomName}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity style={styles.joinRoomBtn} onPress={handleJoinRoom}>
              <Text style={styles.joinRoomBtnText}>Join</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0B0C10' },
  scrollView: { flex: 1 },
  contentContainer: { padding: 16, paddingBottom: 90, gap: 16 },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  headerTitleColumn: { gap: 4 },
  screenTitle: { fontSize: 26, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.5 },
  statusSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusSubtitleText: { fontSize: 13, color: '#9CA3AF' },

  scanButton: {
    backgroundColor: '#1E202B',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2F3242',
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanButtonText: { color: '#C084FC', fontSize: 13, fontWeight: '600' },

  card: {
    backgroundColor: '#13141B',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#22232E',
    gap: 12,
  },
  cardSectionTitle: { fontSize: 14, fontWeight: '600', color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 0.5 },

  identityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  editNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameInput: {
    flex: 1,
    backgroundColor: '#1C1D26',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#2E303E',
    color: '#FFFFFF',
  },
  idBadge: {
    backgroundColor: '#1C1D26',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2E303E',
  },
  idBadgeText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  primaryActionBtn: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  primaryActionBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  secondaryActionBtn: {
    backgroundColor: '#1E202B',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2F3242',
  },
  secondaryActionBtnText: { color: '#C084FC', fontWeight: '600', fontSize: 13 },

  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  peerCounterText: { fontSize: 12, color: '#6B7280' },
  emptyStateBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
  emptyStateText: { fontSize: 13, color: '#6B7280', textAlign: 'center' },

  peerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#1E202B',
  },
  peerInfo: { flex: 1 },
  peerTagText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  peerStatusText: { fontSize: 12, color: '#10B981', marginTop: 2 },
  messagePeerBtn: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  messagePeerBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },

  channelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#181922',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#242634',
  },
  channelInfo: { flex: 1, paddingRight: 8 },
  channelName: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  channelSubtitle: { fontSize: 12, color: '#6B7280', marginTop: 1 },
  openChannelBadge: {
    backgroundColor: '#1E202B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#2F3242',
  },
  openChannelBadgeText: { color: '#C084FC', fontSize: 12, fontWeight: '600' },

  joinRoomRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  roomInput: {
    flex: 1,
    backgroundColor: '#181922',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#242634',
    color: '#FFFFFF',
  },
  joinRoomBtn: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  joinRoomBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
});
