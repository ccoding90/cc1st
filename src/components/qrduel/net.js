// 📱 QR 진검승부 - Firestore 실시간 방
// qrduel_rooms/{코드}            : 방 상태 (호스트만 씀)
// qrduel_rooms/{코드}/players/{id}: 참가자 이름·기록 (각 참가자가 자기 문서만 씀)
import { db } from '../../firebase';
import {
  doc, collection, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp,
} from 'firebase/firestore';

const ROOMS = 'qrduel_rooms';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // 헷갈리는 I·O 제외

const roomRef = (code) => doc(db, ROOMS, code);
const playerRef = (code, id) => doc(db, ROOMS, code, 'players', id);

export const NAME_MAX = 10;

// 마지막으로 쓴 닉네임 기억 (다음 방에서도 자동 입력)
const NICK_KEY = 'qrduelNick';
export const loadNick = () => { try { return localStorage.getItem(NICK_KEY) || ''; } catch (e) { return ''; } };
export const saveNick = (n) => { try { localStorage.setItem(NICK_KEY, n); } catch (e) { /* ignore */ } };

export const normalizeCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

// 방장 열쇠: 방을 만든 기기에만 저장. 열쇠가 없으면 방장 주소로 들어와도 참가자 화면으로
const hostKeyName = (code) => `qrduelHost_${code}`;
export function isRoomHost(code, room) {
  if (!room || !room.hostKey) return false;
  try { return localStorage.getItem(hostKeyName(code)) === room.hostKey; } catch (e) { return false; }
}

export async function createRoom(roster) {
  for (let i = 0; i < 12; i++) {
    const code = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
    const snap = await getDoc(roomRef(code));
    if (snap.exists()) continue;
    const hostKey = `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    await setDoc(roomRef(code), {
      status: 'lobby', choice: 'random', game: null, round: 0, seed: 0,
      participants: [], roster, result: null, hostKey, createdAt: serverTimestamp(),
    });
    try { localStorage.setItem(hostKeyName(code), hostKey); } catch (e) { /* ignore */ }
    return code;
  }
  throw new Error('방 코드를 만들지 못했어요. 다시 시도해 주세요.');
}

export function watchRoom(code, onData, onError) {
  return onSnapshot(roomRef(code), (s) => onData(s.exists() ? s.data() : null), onError);
}

export function watchPlayers(code, onData, onError) {
  return onSnapshot(collection(db, ROOMS, code, 'players'), (s) => {
    const list = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
    onData(list);
  }, onError);
}

export function watchPlayer(code, id, onData, onError) {
  return onSnapshot(playerRef(code, id), (s) => onData(s.exists() ? { id: s.id, ...s.data() } : null), onError);
}

export const updateRoom = (code, data) => updateDoc(roomRef(code), data);

export const joinRoom = (code, id, name) =>
  setDoc(playerRef(code, id), { name, joinedAt: Date.now(), round: -1, done: false, score: 0, live: 0 });

export const renamePlayer = (code, id, name) => updateDoc(playerRef(code, id), { name });

export const removePlayer = (code, id) => deleteDoc(playerRef(code, id));

// 진행 중 실시간 점수 (호스트 중계용)
export const reportLive = (code, id, round, live) =>
  updateDoc(playerRef(code, id), { round, live, done: false });

// 최종 기록
export const reportFinal = (code, id, round, record) =>
  updateDoc(playerRef(code, id), { round, done: true, ...record });

// 같은 폰이면 새로고침해도 같은 참가자로 이어서
export function myPlayerId(code) {
  const key = `qrduelPlayer_${code}`;
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch (e) {
    return `p${Math.random().toString(36).slice(2, 10)}`;
  }
}
