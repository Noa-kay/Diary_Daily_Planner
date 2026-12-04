import { JournalDatabase, Task, IdeaEntry, IdeaCategory, CycleDayLog, DayLog, Habit, AppSettings, EventRecurrence } from '../types';
import { isSameHebrewDayAndMonth } from './hebrewCalendar';

const STORAGE_KEY = 'offline_personal_journal_v1';
const VAULT_KEY = 'journal_emergency_recovery_vault';
const PERMANENT_BACKUP_KEY = 'journal_permanent_vault_backup';
const SNAPSHOTS_KEY = 'journal_automatic_snapshots_v1';
const CORRUPTED_BACKUP_KEY = 'journal_corrupted_raw_backup';

// Request persistent storage from Chrome/browser so Chrome never purges this site's data
if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}

export interface StorageSnapshot {
  id: string;
  timestamp: number;
  dateStr: string;
  taskCount: number;
  ideaCount: number;
  dayLogCount: number;
  cycleLogCount: number;
  description: string;
  data: JournalDatabase;
}

export interface CandidateDatabase {
  sourceKey: string;
  sourceType: 'localStorage' | 'sessionStorage' | 'indexedDB' | 'vault';
  score: number;
  taskCount: number;
  ideaCount: number;
  dayLogCount: number;
  cycleLogCount: number;
  lastUpdated: number;
  db: JournalDatabase;
}

// IndexedDB Helper for dual persistence
const IDB_NAME = 'RoyalPersonalJournalIDB';
const IDB_STORE = 'journal_store';
const IDB_VERSION = 1;

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB not supported in this environment'));
    }
    const request = indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveToIndexedDB(db: JournalDatabase): Promise<void> {
  try {
    const idb = await openIDB();
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    store.put(JSON.stringify(db), 'active_db');
    if (scoreUserData(db) > 0) {
      store.put(JSON.stringify(db), 'permanent_user_db');
      store.put(JSON.stringify(db), `snapshot_${Date.now()}`);
    }
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Could not save to IndexedDB:', err);
  }
}

export async function loadFromIndexedDB(): Promise<JournalDatabase | null> {
  try {
    const idb = await openIDB();
    const tx = idb.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.get('active_db');
    const permReq = store.get('permanent_user_db');

    return new Promise((resolve) => {
      let activeDb: JournalDatabase | null = null;
      let permDb: JournalDatabase | null = null;

      req.onsuccess = () => {
        if (req.result && typeof req.result === 'string') {
          try {
            activeDb = JSON.parse(req.result) as JournalDatabase;
          } catch {}
        }
      };

      permReq.onsuccess = () => {
        if (permReq.result && typeof permReq.result === 'string') {
          try {
            permDb = JSON.parse(permReq.result) as JournalDatabase;
          } catch {}
        }
      };

      tx.oncomplete = () => {
        const activeScore = scoreUserData(activeDb);
        const permScore = scoreUserData(permDb);
        if (permScore > activeScore) {
          resolve(permDb);
        } else {
          resolve(activeDb);
        }
      };
      tx.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

// Calculate how much real user-written content exists in a database (0 = only dummy starter data, >0 = real user content)
export function scoreUserData(db: JournalDatabase | null | undefined): number {
  if (!db) return 0;
  let score = 0;

  // Initial starter tasks IDs & titles
  const sampleTaskTitles = [
    "Review today's top priorities & goals",
    'Hydrate & drink fresh water throughout the day',
    'Take a gentle 15-minute stretch or walk',
    'Read an inspiring chapter & unwind before bed',
  ];

  if (Array.isArray(db.tasks)) {
    for (const t of db.tasks) {
      if (t && t.title && !sampleTaskTitles.includes(t.title)) {
        score += 10; // Real user task!
      }
    }
  }

  // Initial starter idea titles
  const sampleIdeaTitles = [
    'Welcome to Your Private Daily Planner & Journal! 🎀',
    'Gentle Evening Routine & Creative Calm',
    'ברוכים הבאים ליומן',
    'רעיון לפרויקט חדש',
  ];

  if (Array.isArray(db.ideas)) {
    for (const idea of db.ideas) {
      if (idea && idea.title) {
        const isSample = sampleIdeaTitles.some((s) => idea.title.includes(s));
        if (!isSample) {
          score += 20; // Real user note/idea!
        }
      }
    }
  }

  if (db.dayLogs && typeof db.dayLogs === 'object') {
    for (const dateKey of Object.keys(db.dayLogs)) {
      const log = db.dayLogs[dateKey];
      if (log) {
        if (log.dailyNote || log.dailyThoughts) score += 15;
        if (log.journalEntryNote) score += 5;
        if (log.customMoods && log.customMoods.length > 0) score += 5;
        if (log.gratitude && !log.gratitude.includes('peaceful start to the day')) score += 10;
        if (log.importantEvents && log.importantEvents.length > 0) score += 10 * log.importantEvents.length;
        if (log.witItems && log.witItems.length > 0) score += 10 * log.witItems.length;
        if (log.middayCheckIn) score += 10;
        if (log.schedule && Object.keys(log.schedule).some((k) => (log.schedule as Record<string, string>)[k]?.trim())) {
          score += 15;
        }
      }
    }
  }

  if (db.cycleLogs && typeof db.cycleLogs === 'object') {
    for (const k of Object.keys(db.cycleLogs)) {
      const c = db.cycleLogs[k];
      if (c && c.notes && c.notes !== 'Gentle first day, resting with a cozy hot water bottle') {
        score += 10;
      }
    }
  }

  if (db.settings) {
    if (db.settings.pinCode && db.settings.pinCode !== '2006' && db.settings.pinCode !== '1234') {
      score += 5;
    }
    if (db.settings.userDisplayName && db.settings.userDisplayName !== 'My Planner') {
      score += 5;
    }
    if (db.settings.savedCustomMoods && db.settings.savedCustomMoods.length > 0) {
      score += 5;
    }
  }

  return score;
}

// Deep scanner that scans ALL localStorage and sessionStorage keys for any journal data
export function scanAllStorageForJournals(): CandidateDatabase[] {
  const candidates: CandidateDatabase[] = [];

  function evaluateItem(raw: string | null, key: string, type: CandidateDatabase['sourceType']) {
    if (!raw || typeof raw !== 'string') return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        // Case 1: Standard JournalDatabase object
        const hasTasks = Array.isArray(parsed.tasks);
        const hasIdeas = Array.isArray(parsed.ideas);
        const hasDayLogs = Boolean(parsed.dayLogs && typeof parsed.dayLogs === 'object');
        const hasCycleLogs = Boolean(parsed.cycleLogs && typeof parsed.cycleLogs === 'object');

        if (hasTasks || hasIdeas || hasDayLogs || hasCycleLogs) {
          const validatedDb: JournalDatabase = {
            version: parsed.version || 1,
            tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
            ideas: Array.isArray(parsed.ideas) ? parsed.ideas : [],
            cycleLogs: parsed.cycleLogs || {},
            dayLogs: parsed.dayLogs || {},
            habits: parsed.habits || defaultHabits,
            settings: parsed.settings || defaultSettings,
            lastUpdated: parsed.lastUpdated || Date.now(),
          };

          const score = scoreUserData(validatedDb);
          candidates.push({
            sourceKey: key,
            sourceType: type,
            score,
            taskCount: validatedDb.tasks.length,
            ideaCount: validatedDb.ideas.length,
            dayLogCount: Object.keys(validatedDb.dayLogs).length,
            cycleLogCount: Object.keys(validatedDb.cycleLogs).length,
            lastUpdated: validatedDb.lastUpdated,
            db: validatedDb,
          });
          return;
        }

        // Case 2: Array directly (e.g. array of tasks or array of ideas)
        if (Array.isArray(parsed) && parsed.length > 0) {
          const first = parsed[0];
          if (first && typeof first === 'object') {
            const isTasksArray = 'completed' in first || 'priority' in first;
            const isIdeasArray = 'content' in first || 'tags' in first;

            const validatedDb: JournalDatabase = {
              version: 1,
              tasks: isTasksArray ? parsed : [],
              ideas: isIdeasArray ? parsed : [],
              cycleLogs: {},
              dayLogs: {},
              habits: defaultHabits,
              settings: defaultSettings,
              lastUpdated: Date.now(),
            };
            const score = scoreUserData(validatedDb);
            candidates.push({
              sourceKey: key,
              sourceType: type,
              score: Math.max(score, 10),
              taskCount: validatedDb.tasks.length,
              ideaCount: validatedDb.ideas.length,
              dayLogCount: 0,
              cycleLogCount: 0,
              lastUpdated: Date.now(),
              db: validatedDb,
            });
            return;
          }
        }
      }
    } catch {
      // not JSON, check if it's a raw note text
      if (raw.length > 20 && (raw.includes(' ') || raw.includes('\n'))) {
        const validatedDb: JournalDatabase = {
          version: 1,
          tasks: [],
          ideas: [
            {
              id: `recovered-${Date.now()}`,
              date: formatDateKey(),
              title: `Recovered Note (${key})`,
              content: raw,
              category: 'Reflection',
              tags: ['recovered'],
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
          ],
          cycleLogs: {},
          dayLogs: {},
          habits: defaultHabits,
          settings: defaultSettings,
          lastUpdated: Date.now(),
        };
        candidates.push({
          sourceKey: key,
          sourceType: type,
          score: 15,
          taskCount: 0,
          ideaCount: 1,
          dayLogCount: 0,
          cycleLogCount: 0,
          lastUpdated: Date.now(),
          db: validatedDb,
        });
      }
    }
  }

  // 1. Scan all localStorage keys
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        evaluateItem(localStorage.getItem(key), key, key === VAULT_KEY ? 'vault' : 'localStorage');
      }
    }
  } catch (err) {
    console.warn('Error reading localStorage keys during scan:', err);
  }

  // 2. Scan sessionStorage keys
  try {
    if (typeof sessionStorage !== 'undefined') {
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key) {
          evaluateItem(sessionStorage.getItem(key), key, 'sessionStorage');
        }
      }
    }
  } catch (err) {
    console.warn('Error reading sessionStorage keys during scan:', err);
  }

  // Sort descending by score, then by lastUpdated
  candidates.sort((a, b) => b.score - a.score || b.lastUpdated - a.lastUpdated);
  return candidates;
}

// Format Date as YYYY-MM-DD in local time
export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatEnglishDateString(dateStr: string): string {
  const date = parseDateKey(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatHebrewDateString(dateStr: string): string {
  const date = parseDateKey(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export interface ParsedEventItem {
  icon: string;
  title: string;
  recurrence: EventRecurrence;
  repeatDays?: number[]; // [0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat]
  startDate?: string;
  endDate?: string;
  originalDate?: string;
  eventTime?: string; // e.g. "18:00"
  reminderEnabled?: boolean; // true if alert chime is active for eventTime
  raw: string;
}

export function formatEventItem(
  icon: string,
  title: string,
  recurrence: EventRecurrence = 'none',
  originalDate?: string,
  repeatDays?: number[],
  endDate?: string,
  eventTime?: string,
  reminderEnabled: boolean = true
): string {
  const cleanTitle = title
    .replace(/\s*@@repeat:[^\s]+/g, '')
    .replace(/\s*@@time:[^\s]+/g, '')
    .trim();

  const cleanIcon = (icon || '✦').trim().replace(/\s+/g, '') || '✦';
  const parts = [`${cleanIcon} ${cleanTitle}`];

  if (eventTime && eventTime.trim()) {
    parts.push(`@@time:${eventTime.trim()}${reminderEnabled === false ? ':silent' : ''}`);
  }

  if (recurrence && recurrence !== 'none') {
    let specSuffix = '';
    if (recurrence === 'weekly-custom' && repeatDays && repeatDays.length > 0) {
      specSuffix = `:${repeatDays.sort((a, b) => a - b).join(',')}`;
    } else if (recurrence === 'date-range' && endDate) {
      specSuffix = `:${endDate}`;
    }
    const dateSuffix = originalDate ? `@${originalDate}` : '';
    parts.push(`@@repeat:${recurrence}${specSuffix}${dateSuffix}`);
  }

  return parts.join(' ');
}

// Helper to extract event icon, clean title, time and recurrence from raw event string
export function parseEventItem(raw: string): ParsedEventItem {
  if (!raw) return { icon: '✦', title: '', recurrence: 'none', raw: '' };

  let working = raw.trim();
  let recurrence: EventRecurrence = 'none';
  let repeatDays: number[] | undefined = undefined;
  let originalDate: string | undefined = undefined;
  let startDate: string | undefined = undefined;
  let endDate: string | undefined = undefined;
  let eventTime: string | undefined = undefined;
  let reminderEnabled: boolean | undefined = undefined;

  // Extract recurrence tag if present: e.g. @@repeat:weekly-custom:0,2,4@2026-10-12 or @@repeat:date-range:2026-11-02@2026-10-29
  const repeatRegex = /\s*@@repeat:([a-zA-Z0-9-]+)(?::([0-9,-]+))?(?:@(\d{4}-\d{2}-\d{2}))?/;
  const repeatMatch = working.match(repeatRegex);
  if (repeatMatch && repeatMatch.index !== undefined) {
    recurrence = repeatMatch[1] as EventRecurrence;
    if (recurrence === 'date-range') {
      endDate = repeatMatch[2];
      startDate = repeatMatch[3];
    } else if (repeatMatch[2]) {
      repeatDays = repeatMatch[2].split(',').map(Number).filter((n) => !isNaN(n));
    }
    originalDate = repeatMatch[3];
    working = (working.slice(0, repeatMatch.index) + working.slice(repeatMatch.index + repeatMatch[0].length)).trim();
  }

  // Extract time tag if present: e.g. @@time:18:00 or @@time:18:00:silent
  const timeTagRegex = /\s*@@time:(\d{1,2}:\d{2})(?::(silent|remind))?/;
  const timeMatch = working.match(timeTagRegex);
  if (timeMatch && timeMatch.index !== undefined) {
    eventTime = timeMatch[1];
    reminderEnabled = timeMatch[2] !== 'silent';
    working = (working.slice(0, timeMatch.index) + working.slice(timeMatch.index + timeMatch[0].length)).trim();
  }

  // Supports standard emojis, ZWJ sequences, flags, keycaps, and decorative symbols (☀, ❤, ✦, etc.)
  const emojiCluster = '(?:[0-9#*]\\uFE0F?\\u20E3|[\\u{1F1E6}-\\u{1F1FF}]{2}|[\\p{Extended_Pictographic}\\u2600-\\u27BF\\u200D\\uFE0F\\uD83C\\uDFFB-\\uD83C\\uDFFF])+';

  // 1. Leading emoji: e.g. "🎂 Maya's Birthday", "✈️ Flight", "🇮🇱 Holiday"
  const leadingEmojiRegex = new RegExp(`^(${emojiCluster})\\s*`, 'u');
  const leadMatch = working.match(leadingEmojiRegex);
  if (leadMatch) {
    const icon = leadMatch[1];
    const title = working.slice(leadMatch[0].length).trim();
    return { icon, title: title || working, recurrence, repeatDays, startDate, endDate, originalDate, eventTime, reminderEnabled, raw };
  }

  // 2. Trailing emoji: e.g. "Maya's Birthday 🎂" or "Dentist 14:00 🦷"
  const trailingEmojiRegex = new RegExp(`\\s*(${emojiCluster})$`, 'u');
  const trailMatch = working.match(trailingEmojiRegex);
  if (trailMatch && trailMatch.index !== undefined) {
    const icon = trailMatch[1];
    const title = working.slice(0, trailMatch.index).trim();
    return { icon, title: title || working, recurrence, repeatDays, startDate, endDate, originalDate, eventTime, reminderEnabled, raw };
  }

  return { icon: '✦', title: working, recurrence, repeatDays, startDate, endDate, originalDate, eventTime, reminderEnabled, raw };
}

export interface DayEventItem {
  evt: string;
  parsed: ParsedEventItem;
  isRecurringInstance: boolean;
  originalDate: string;
}

export function getEventsForDate(
  targetDateKey: string,
  dayLogs: Record<string, DayLog>
): DayEventItem[] {
  if (!dayLogs) return [];
  const result: DayEventItem[] = [];
  const directEvents = dayLogs[targetDateKey]?.importantEvents || [];
  const targetDate = parseDateKey(targetDateKey);
  const targetDayOfWeek = targetDate.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const targetMonthDay = targetDateKey.slice(5); // "MM-DD"

  for (const raw of directEvents) {
    const parsed = parseEventItem(raw);
    // If weekly-custom was entered here but this specific day of week isn't included, skip on this day
    if (parsed.recurrence === 'weekly-custom' && parsed.repeatDays && parsed.repeatDays.length > 0) {
      if (!parsed.repeatDays.includes(targetDayOfWeek)) {
        continue;
      }
    }
    // If date-range was entered directly, verify targetDateKey is within [startDate, endDate]
    if (parsed.recurrence === 'date-range') {
      const sDate = parsed.startDate || parsed.originalDate || targetDateKey;
      const eDate = parsed.endDate || sDate;
      if (targetDateKey < sDate || targetDateKey > eDate) {
        continue;
      }
    }
    result.push({
      evt: raw,
      parsed,
      isRecurringInstance: false,
      originalDate: parsed.originalDate || targetDateKey,
    });
  }

  // Check recurring events from other dates
  for (const [sourceDateKey, log] of Object.entries(dayLogs)) {
    if (sourceDateKey === targetDateKey) continue;
    const events = log?.importantEvents || [];
    for (const raw of events) {
      const parsed = parseEventItem(raw);
      const originKey = parsed.originalDate || sourceDateKey;

      if (parsed.recurrence === 'date-range') {
        const sDate = parsed.startDate || parsed.originalDate || sourceDateKey;
        const eDate = parsed.endDate || sDate;
        if (targetDateKey >= sDate && targetDateKey <= eDate) {
          if (!result.some((r) => r.parsed.title === parsed.title && r.parsed.icon === parsed.icon)) {
            result.push({
              evt: raw,
              parsed,
              isRecurringInstance: true,
              originalDate: originKey,
            });
          }
        }
      } else if (parsed.recurrence === 'daily') {
        if (!result.some((r) => r.parsed.title === parsed.title && r.parsed.icon === parsed.icon)) {
          result.push({
            evt: raw,
            parsed,
            isRecurringInstance: true,
            originalDate: originKey,
          });
        }
      } else if (parsed.recurrence === 'weekly') {
        const sourceDate = parseDateKey(originKey);
        if (targetDayOfWeek === sourceDate.getDay()) {
          if (!result.some((r) => r.parsed.title === parsed.title && r.parsed.icon === parsed.icon)) {
            result.push({
              evt: raw,
              parsed,
              isRecurringInstance: true,
              originalDate: originKey,
            });
          }
        }
      } else if (parsed.recurrence === 'weekly-custom') {
        const sourceDate = parseDateKey(originKey);
        const activeDays = (parsed.repeatDays && parsed.repeatDays.length > 0)
          ? parsed.repeatDays
          : [sourceDate.getDay()];
        if (activeDays.includes(targetDayOfWeek)) {
          if (!result.some((r) => r.parsed.title === parsed.title && r.parsed.icon === parsed.icon)) {
            result.push({
              evt: raw,
              parsed,
              isRecurringInstance: true,
              originalDate: originKey,
            });
          }
        }
      } else if (parsed.recurrence === 'yearly-gregorian') {
        const sourceMonthDay = originKey.slice(5);
        if (sourceMonthDay === targetMonthDay) {
          if (!result.some((r) => r.parsed.title === parsed.title && r.parsed.icon === parsed.icon)) {
            result.push({
              evt: raw,
              parsed,
              isRecurringInstance: true,
              originalDate: originKey,
            });
          }
        }
      } else if (parsed.recurrence === 'yearly-hebrew') {
        const sourceDate = parseDateKey(originKey);
        if (isSameHebrewDayAndMonth(sourceDate, targetDate)) {
          if (!result.some((r) => r.parsed.title === parsed.title && r.parsed.icon === parsed.icon)) {
            result.push({
              evt: raw,
              parsed,
              isRecurringInstance: true,
              originalDate: originKey,
            });
          }
        }
      }
    }
  }

  return result;
}

export function getEventStringsForDate(
  targetDateKey: string,
  dayLogs: Record<string, DayLog>
): string[] {
  return getEventsForDate(targetDateKey, dayLogs).map((item) => item.evt);
}

export const defaultHabits: Habit[] = [
  { id: 'duolingo', name: 'Duolingo', icon: '🦉', targetPerDay: 1, unit: 'lesson', reminderTime: '19:00' },
  { id: 'reading', name: 'Reading & Learning', icon: '📖', targetPerDay: 1, unit: 'chapter/time' },
  { id: 'walk', name: 'Gentle Walk & Movement', icon: '👟', targetPerDay: 1, unit: 'walk' },
  { id: 'mindfulness', name: 'Mindfulness & Breathing', icon: '✨', targetPerDay: 1, unit: 'session' },
];

const defaultSettings: AppSettings = {
  theme: 'rose',
  enableCycleTracker: true,
  cycleDiscreteMode: true,
  averageCycleLength: 28,
  averagePeriodLength: 5,
  isPinLocked: false,
  pinCode: '2006',
  autoLockMinutes: 20,
  userDisplayName: 'My Planner',
  soundAlertsEnabled: true,
};

function createInitialDatabase(): JournalDatabase {
  const today = formatDateKey(new Date());
  
  // Create realistic welcoming sample tasks for today
  const initialTasks: Task[] = [
    {
      id: 'task-1',
      date: today,
      title: "Review today's top priorities & goals",
      completed: true,
      priority: 'high',
      category: 'Personal',
      time: '09:00',
      createdAt: Date.now() - 3600000,
    },
    {
      id: 'task-2',
      date: today,
      title: 'Hydrate & drink fresh water throughout the day',
      completed: false,
      priority: 'high',
      category: 'Personal',
      time: '11:00',
      createdAt: Date.now() - 2400000,
    },
    {
      id: 'task-3',
      date: today,
      title: 'Take a gentle 15-minute stretch or walk',
      completed: false,
      priority: 'medium',
      category: 'Health',
      time: '14:00',
      createdAt: Date.now() - 1200000,
    },
    {
      id: 'task-4',
      date: today,
      title: 'Read an inspiring chapter & unwind before bed',
      completed: false,
      priority: 'low',
      category: 'Personal',
      createdAt: Date.now() - 600000,
    },
  ];

  const initialIdeas: IdeaEntry[] = [
    {
      id: 'idea-1',
      date: today,
      title: 'Welcome to Your Private Daily Planner & Journal! 🎀',
      content: 'This planner is 100% private and stored locally on your device. It works completely offline with no cloud or tracking. Capture your daily tasks, schedule, thoughts, creative projects, track your habits, and celebrate every little step.',
      category: 'Inspiration',
      mood: 'creative',
      tags: ['welcome', 'fresh-start', 'mindfulness'],
      pinned: true,
      createdAt: Date.now() - 7200000,
      updatedAt: Date.now() - 7200000,
    },
    {
      id: 'idea-2',
      date: today,
      title: 'Gentle Evening Routine & Creative Calm',
      content: 'Spend 20 quiet screen-free minutes in the evening with a warm cup of herbal tea, soft music, and journaling your gratitude. A tranquil sanctuary for your thoughts.',
      category: 'Idea',
      mood: 'calm',
      tags: ['creativity', 'evening-routine', 'peace'],
      pinned: false,
      createdAt: Date.now() - 3600000,
      updatedAt: Date.now() - 3600000,
    },
  ];

  const initialDayLogs: Record<string, DayLog> = {
    [today]: {
      date: today,
      gratitude: '1. ♡ A peaceful start to the day\n2. ♡ A quiet moment for myself\n3. ♡ My lovely daily planner',
      topPriorities: [
        'Focus on what truly matters today',
        'Take gentle mindful breaks',
        'Celebrate accomplishments',
      ],
      habitsProgress: {
        water: 3,
        reading: 1,
        walk: 0,
        mindfulness: 1,
      },
    },
  };

  // Sample cycle log from last cycle for prediction demonstration
  const prevCycleStart = new Date();
  prevCycleStart.setDate(prevCycleStart.getDate() - 25);
  const cycleLogs: Record<string, CycleDayLog> = {};

  for (let i = 0; i < 5; i++) {
    const d = new Date(prevCycleStart);
    d.setDate(d.getDate() + i);
    const key = formatDateKey(d);
    cycleLogs[key] = {
      date: key,
      isPeriod: true,
      flow: i === 0 ? 'light' : i < 3 ? 'heavy' : i === 3 ? 'medium' : 'spotting',
      symptoms: i === 1 ? ['Cramps', 'Fatigue'] : ['Tender'],
      notes: i === 1 ? 'Gentle first day, resting with a cozy hot water bottle' : '',
    };
  }

  return {
    version: 1,
    tasks: initialTasks,
    ideas: initialIdeas,
    cycleLogs,
    dayLogs: initialDayLogs,
    habits: defaultHabits,
    settings: defaultSettings,
    lastUpdated: Date.now(),
  };
}

export function getAutomaticSnapshots(): StorageSnapshot[] {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as StorageSnapshot[];
  } catch {
    return [];
  }
}

function recordSnapshot(db: JournalDatabase, description: string = 'Auto-Save'): void {
  try {
    const snapshots = getAutomaticSnapshots();
    const newSnapshot: StorageSnapshot = {
      id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      dateStr: new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      taskCount: db.tasks.length,
      ideaCount: db.ideas.length,
      dayLogCount: Object.keys(db.dayLogs || {}).length,
      cycleLogCount: Object.keys(db.cycleLogs || {}).length,
      description,
      data: db,
    };
    // Keep max 10 recent snapshots
    const updated = [newSnapshot, ...snapshots.slice(0, 9)];
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Could not record snapshot:', err);
  }
}

export function loadJournalDatabase(): JournalDatabase {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    let parsed: JournalDatabase | null = null;

    if (raw) {
      try {
        parsed = JSON.parse(raw) as JournalDatabase;
      } catch (parseErr) {
        console.error('Failed to parse STORAGE_KEY, saving corrupt text to vault:', parseErr);
        try {
          localStorage.setItem(CORRUPTED_BACKUP_KEY, raw);
        } catch {
          // ignore
        }
      }
    }

    // If current active DB has no user data (or is missing), check if we have older candidate databases in localStorage/sessionStorage
    const currentScore = scoreUserData(parsed);
    if (currentScore <= 0) {
      const candidates = scanAllStorageForJournals();
      const bestCandidate = candidates.find((c) => c.score > 0);
      if (bestCandidate) {
        console.info(`Found previous user journal in '${bestCandidate.sourceKey}' with score ${bestCandidate.score}. Auto-recovering!`);
        parsed = bestCandidate.db;
        // Resave to primary storage key so it stays permanently active
        saveJournalDatabase(parsed);
      }
    }

    if (!parsed) {
      // Check permanent backup key before initial
      try {
        const permRaw = localStorage.getItem(PERMANENT_BACKUP_KEY);
        if (permRaw) {
          parsed = JSON.parse(permRaw) as JournalDatabase;
        }
      } catch {}
    }

    if (!parsed) {
      const embedded = (window as unknown as { __STANDALONE_EMBEDDED_DATA__?: JournalDatabase }).__STANDALONE_EMBEDDED_DATA__;
      const initial = embedded || createInitialDatabase();
      saveJournalDatabase(initial);
      return initial;
    }

    // ensure migrations or missing fields without overwriting user data
    if (!parsed.settings) parsed.settings = defaultSettings;
    if (!parsed.settings.pinCode) {
      parsed.settings.pinCode = '2006';
    }
    if (!parsed.settings.userDisplayName || parsed.settings.userDisplayName === 'יומני המלכותי' || parsed.settings.userDisplayName === 'My Daily Planner') {
      parsed.settings.userDisplayName = 'My Planner';
    }
    if (!parsed.habits) {
      parsed.habits = defaultHabits;
    } else {
      parsed.habits = parsed.habits.map((h) =>
        h.id === 'duolingo' || h.name.toLowerCase().includes('duolingo')
          ? { ...h, name: 'Duolingo', icon: h.icon || '🦉', reminderTime: h.reminderTime || '19:00' }
          : h
      );
    }
    if (!parsed.cycleLogs) parsed.cycleLogs = {};
    if (!parsed.dayLogs) parsed.dayLogs = {};
    if (!parsed.tasks) parsed.tasks = [];
    if (!parsed.ideas) parsed.ideas = [];

    return parsed;
  } catch (err) {
    console.error('Failed to read from localStorage:', err);
    // Before returning initial, check if permanent vault has data
    try {
      const permRaw = localStorage.getItem(PERMANENT_BACKUP_KEY) || localStorage.getItem(VAULT_KEY);
      if (permRaw) {
        const vaultDb = JSON.parse(permRaw) as JournalDatabase;
        return vaultDb;
      }
    } catch {
      // ignore
    }
    return createInitialDatabase();
  }
}

export function saveJournalDatabase(db: JournalDatabase): void {
  try {
    db.lastUpdated = Date.now();
    const jsonStr = JSON.stringify(db);
    localStorage.setItem(STORAGE_KEY, jsonStr);
    // Always guard with permanent redundancy keys
    localStorage.setItem(VAULT_KEY, jsonStr);
    localStorage.setItem(PERMANENT_BACKUP_KEY, jsonStr);
    recordSnapshot(db, `Auto-saved (${db.tasks.length} tasks, ${db.ideas.length} notes)`);

    // Also persist asynchronously to IndexedDB
    saveToIndexedDB(db).catch(() => {});
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
    // If localStorage quota exceeded, try to still save into IndexedDB
    saveToIndexedDB(db).catch(() => {});
  }
}

export async function copyDatabaseToClipboard(db: JournalDatabase): Promise<boolean> {
  try {
    const payload = JSON.stringify({
      appName: 'MyRoyalJournalBackup',
      version: db.version || 1,
      exportedAt: Date.now(),
      database: db,
    });
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(payload);
      return true;
    }
    return false;
  } catch (err) {
    console.error('Error copying to clipboard:', err);
    return false;
  }
}

export function importDatabaseFromText(text: string): JournalDatabase {
  if (!text || !text.trim()) {
    throw new Error('הטקסט שהוזן ריק');
  }
  const clean = text.trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(clean);
  } catch {
    throw new Error('פורמט לא תקין. יש לוודא שהעתקת את כל נתוני היומן במלואם');
  }

  // Check if wrapped in payload
  let targetDb: unknown = parsed;
  if (parsed && typeof parsed === 'object' && 'database' in parsed) {
    targetDb = (parsed as { database: unknown }).database;
  }

  if (!targetDb || typeof targetDb !== 'object') {
    throw new Error('מבנה נתוני היומן לא מזוהה');
  }

  const rawDb = targetDb as Partial<JournalDatabase>;
  if (!Array.isArray(rawDb.tasks) && !Array.isArray(rawDb.ideas) && !rawDb.dayLogs) {
    throw new Error('הקובץ אינו מכיל משימות, רעיונות או רשומות יומן');
  }

  const completeDb: JournalDatabase = {
    version: rawDb.version || 1,
    tasks: Array.isArray(rawDb.tasks) ? rawDb.tasks : [],
    ideas: Array.isArray(rawDb.ideas) ? rawDb.ideas : [],
    cycleLogs: rawDb.cycleLogs || {},
    dayLogs: rawDb.dayLogs || {},
    habits: rawDb.habits || defaultHabits,
    settings: rawDb.settings || defaultSettings,
    lastUpdated: Date.now(),
  };

  return completeDb;
}

export function exportToJsonFile(db: JournalDatabase): void {
  const jsonStr = JSON.stringify(db, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStr = formatDateKey(new Date());
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `my_planner_backup_${dateStr}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportStandaloneHtmlFile(db: JournalDatabase): Promise<void> {
  let template = '';
  try {
    const res = await fetch('/standalone-planner.html');
    if (res.ok) {
      template = await res.text();
    }
  } catch (err) {
    console.warn('Could not fetch /standalone-planner.html', err);
  }

  if (!template) {
    throw new Error('Standalone template is currently preparing. Please try again in a moment or use the JSON backup file.');
  }

  // Embed database into template
  const embeddedDataStr = JSON.stringify(db).replace(/<\/script>/gi, '<\\/script>');
  const injectedScript = `<script>window.__STANDALONE_EMBEDDED_DATA__ = ${embeddedDataStr};</script>`;

  const finalHtml = template.replace('</head>', `${injectedScript}</head>`);

  const blob = new Blob([finalHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const dateStr = formatDateKey(new Date());

  const link = document.createElement('a');
  link.href = url;
  link.download = `My_Planner_Standalone_${dateStr}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function importFromJsonFile(file: File): Promise<JournalDatabase> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid backup file');
        }
        // Minimal integrity check
        if (!Array.isArray(parsed.tasks) && !Array.isArray(parsed.ideas)) {
          throw new Error('Unrecognized journal backup structure');
        }
        resolve(parsed as JournalDatabase);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file from computer'));
    reader.readAsText(file);
  });
}

// Prediction calculations for menstrual cycle
export interface CyclePrediction {
  lastPeriodStart?: string;
  nextPeriodStart?: string;
  nextPeriodEnd?: string;
  fertileWindowStart?: string;
  fertileWindowEnd?: string;
  ovulationDay?: string;
  daysUntilNext?: number;
  currentCycleDay?: number;
}

export function calculateCyclePrediction(
  cycleLogs: Record<string, CycleDayLog>,
  avgCycleLength: number = 28,
  avgPeriodLength: number = 5
): CyclePrediction {
  const periodDates = Object.keys(cycleLogs)
    .filter((k) => cycleLogs[k]?.isPeriod && !cycleLogs[k]?.didNotOccur)
    .sort();

  if (periodDates.length === 0) {
    return {};
  }

  // Find period streaks / distinct starts
  const periodStarts: string[] = [];
  let prevDate: Date | null = null;

  for (const dateStr of periodDates) {
    const curDate = parseDateKey(dateStr);
    if (!prevDate) {
      periodStarts.push(dateStr);
    } else {
      const diffDays = Math.round((curDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays > 3) {
        // New period cycle started
        periodStarts.push(dateStr);
      }
    }
    prevDate = curDate;
  }

  const lastStartStr = periodStarts[periodStarts.length - 1];
  const lastStartDate = parseDateKey(lastStartStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const daysSinceLast = Math.round((today.getTime() - lastStartDate.getTime()) / (1000 * 60 * 60 * 24));
  const currentCycleDay = daysSinceLast >= 0 ? daysSinceLast + 1 : undefined;

  const nextStartDate = new Date(lastStartDate);
  nextStartDate.setDate(nextStartDate.getDate() + avgCycleLength);

  const nextEndDate = new Date(nextStartDate);
  nextEndDate.setDate(nextEndDate.getDate() + avgPeriodLength - 1);

  // Ovulation typically ~14 days before next period
  const ovulationDate = new Date(nextStartDate);
  ovulationDate.setDate(ovulationDate.getDate() - 14);

  const fertileStart = new Date(ovulationDate);
  fertileStart.setDate(fertileStart.getDate() - 4);

  const fertileEnd = new Date(ovulationDate);
  fertileEnd.setDate(fertileEnd.getDate() + 1);

  const daysUntilNext = Math.round((nextStartDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  return {
    lastPeriodStart: lastStartStr,
    nextPeriodStart: formatDateKey(nextStartDate),
    nextPeriodEnd: formatDateKey(nextEndDate),
    ovulationDay: formatDateKey(ovulationDate),
    fertileWindowStart: formatDateKey(fertileStart),
    fertileWindowEnd: formatDateKey(fertileEnd),
    daysUntilNext,
    currentCycleDay,
  };
}
