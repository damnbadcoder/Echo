// src/lib/store.web.ts
// Lightweight localStorage-backed fallback for browser UI preview and development.

export interface MessageRecord {
  id: string;
  peer_id: string;
  sender: string;
  content: string;
  timestamp: number;
  status: 'pending' | 'relayed' | 'delivered';
}

const STORAGE_KEY_MESSAGES = 'echo_web_messages';
const STORAGE_KEY_NAME = 'echo_web_display_name';
const STORAGE_KEY_ROOMS = 'echo_web_saved_rooms';

const DEFAULT_DEMO_MESSAGES: MessageRecord[] = [
  {
    id: 'demo-1',
    peer_id: 'global_mesh_room',
    sender: 'Sarah [Node C410]',
    content: 'Welcome to the Echo mesh! Anyone nearby?',
    timestamp: Date.now() - 1000 * 60 * 8,
    status: 'delivered',
  },
  {
    id: 'demo-2',
    peer_id: 'global_mesh_room',
    sender: 'Alex [Node 8F2A]',
    content: 'Hey Sarah! Connected via off-grid BLE from about 15 meters away.',
    timestamp: Date.now() - 1000 * 60 * 5,
    status: 'delivered',
  },
  {
    id: 'demo-3',
    peer_id: 'global_mesh_room',
    sender: 'me',
    content: 'Hey everyone, off-grid signal is strong. Messages are routing fine.',
    timestamp: Date.now() - 1000 * 60 * 2,
    status: 'delivered',
  },
  {
    id: 'demo-4',
    peer_id: 'demo_peer_alex',
    sender: 'Alex [Node 8F2A]',
    content: 'Hey! This is a direct 1-on-1 private chat. Only our two devices can read this.',
    timestamp: Date.now() - 1000 * 60 * 6,
    status: 'delivered',
  },
  {
    id: 'demo-5',
    peer_id: 'demo_peer_alex',
    sender: 'me',
    content: 'Awesome! End-to-end encrypted with XChaCha20-Poly1305.',
    timestamp: Date.now() - 1000 * 60 * 3,
    status: 'delivered',
  },
];

function getStoredMessages(): MessageRecord[] {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY_MESSAGES) : null;
    if (raw) {
      return JSON.parse(raw);
    }
    // Seed default demo messages for previewing the chat UI
    setStoredMessages(DEFAULT_DEMO_MESSAGES);
    return DEFAULT_DEMO_MESSAGES;
  } catch {
    return DEFAULT_DEMO_MESSAGES;
  }
}

function setStoredMessages(messages: MessageRecord[]): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
    }
  } catch {}
}

export function resetDatabase(): void {}

export async function getDatabase(): Promise<any> {
  return null;
}

export async function insertMessage(msg: MessageRecord): Promise<void> {
  const current = getStoredMessages().filter((m) => m.id !== msg.id);
  current.unshift(msg);
  setStoredMessages(current);
}

export async function getMessagesForPeer(peerId: string): Promise<MessageRecord[]> {
  const clean = peerId.trim().toLowerCase().replace(/^#+/, '');
  const withHash = `#${clean}`;
  return getStoredMessages().filter(
    (m) =>
      (m.peer_id === peerId || m.peer_id === clean || m.peer_id === withHash) &&
      !m.id.endsWith('_hash')
  );
}

export async function updateMessageStatus(
  id: string,
  status: 'pending' | 'relayed' | 'delivered'
): Promise<void> {
  const current = getStoredMessages().map((m) =>
    m.id === id ? { ...m, status } : m
  );
  setStoredMessages(current);
}

export async function saveDisplayName(name: string): Promise<void> {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY_NAME, name.trim());
    }
  } catch {}
}

export async function getDisplayName(): Promise<string> {
  try {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(STORAGE_KEY_NAME) || 'Anonymous';
    }
    return 'Anonymous';
  } catch {
    return 'Anonymous';
  }
}

export async function getSavedRooms(): Promise<string[]> {
  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(STORAGE_KEY_ROOMS);
      if (raw) return JSON.parse(raw);
      // Seed a default demo room for web preview
      const demoRooms = ['rescue'];
      window.localStorage.setItem(STORAGE_KEY_ROOMS, JSON.stringify(demoRooms));
      return demoRooms;
    }
    return [];
  } catch {
    return [];
  }
}

export async function saveRoom(name: string): Promise<void> {
  const clean = name.trim().toLowerCase().replace(/^#+/, '');
  if (!clean || clean === 'global_mesh_room') return;
  const rooms = await getSavedRooms();
  if (!rooms.includes(clean)) {
    rooms.push(clean);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY_ROOMS, JSON.stringify(rooms));
      }
    } catch {}
  }
}
