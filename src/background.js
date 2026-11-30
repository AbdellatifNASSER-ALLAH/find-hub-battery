

const BADGE_COLOR = '#16A34A';
const ALARM_NAME = 'battery-sync';
const TIMEOUT_ALARM = 'battery-sync-timeout';
const SYNC_INTERVAL = 2;

async function updateBadge(battery) {
  await chrome.storage.local.set({ batteryInfo: battery });

  await chrome.action.setBadgeText({
    text: `${battery.percentage}%`,
  });

  await chrome.action.setBadgeBackgroundColor({
    color: BADGE_COLOR,
  });
}

async function restoreBattery() {
  const { batteryInfo } = await chrome.storage.local.get('batteryInfo');

  if (!batteryInfo) return;

  await chrome.action.setBadgeText({
    text: `${batteryInfo.percentage}%`,
  });

  await chrome.action.setBadgeBackgroundColor({
    color: BADGE_COLOR,
  });
}

// Create the periodic alarm, correcting the old interval if necessary.
async function setupBatterySync() {
  const alarm = await chrome.alarms.get(ALARM_NAME);

  if (!alarm || alarm.periodInMinutes !== SYNC_INTERVAL) {
    await chrome.alarms.clear(ALARM_NAME);

    chrome.alarms.create(ALARM_NAME, {
      periodInMinutes: SYNC_INTERVAL,
    });
  }
}

async function syncBattery() {
  const { findHubUrl, activeSyncTabId } =
    await chrome.storage.local.get([
      'findHubUrl',
      'activeSyncTabId',
    ]);

  if (!findHubUrl) {
    console.log('[Background] No selected device URL.');
    return;
  }

  // Do not open another tab while one is already syncing.
  if (activeSyncTabId !== undefined) {
    try {
      await chrome.tabs.get(activeSyncTabId);
      console.log('[Background] Sync already running.');
      return;
    } catch {
      await chrome.storage.local.remove('activeSyncTabId');
    }
  }

  let tab;

  try {
    // Create a blank tab first so we can save its ID before loading Find Hub.
    tab = await chrome.tabs.create({
      url: 'about:blank',
      active: false,
    });

    await chrome.storage.local.set({
      activeSyncTabId: tab.id,
    });

    chrome.alarms.create(TIMEOUT_ALARM, {
      delayInMinutes: 1,
    });

    await chrome.tabs.update(tab.id, {
      url: findHubUrl,
    });

    console.log('[Background] Started sync in tab:', tab.id);
  } catch (error) {
    console.error('[Background] Sync failed:', error);

    if (tab?.id !== undefined) {
      await chrome.tabs.remove(tab.id).catch(() => { });
    }

    await chrome.storage.local.remove('activeSyncTabId');
    await chrome.alarms.clear(TIMEOUT_ALARM);
  }
}

// Handle messages from content.js.
chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type === 'FIND_HUB_URL') {
    chrome.storage.local.get([
      'findHubUrl',
      'activeSyncTabId',
      'batteryInfo',
    ]).then(async (data) => {
      // Ignore URL messages coming from our temporary sync tab.
      if (sender.tab?.id === data.activeSyncTabId) return;

      const isNewUrl = data.findHubUrl !== message.url;

      if (isNewUrl) {
        await chrome.storage.local.set({
          findHubUrl: message.url,
        });

        console.log('[Background] Device URL saved:', message.url);
      }

      // Trigger the initial sync when a device is first selected.
      if (isNewUrl || !data.batteryInfo) {
        syncBattery();
      }
    });

    return;
  }

  if (message.type === 'BATTERY_UPDATE') {
    updateBadge(message.data);

    console.log('[Background] Battery updated:', message.data);

    chrome.storage.local.get('activeSyncTabId').then(async (data) => {
      // Only close the tab created for automatic synchronization.
      if (sender.tab?.id !== data.activeSyncTabId) return;

      await chrome.alarms.clear(TIMEOUT_ALARM);
      await chrome.storage.local.remove('activeSyncTabId');

      await chrome.tabs.remove(sender.tab.id).catch(() => { });

      console.log('[Background] Sync completed. Temporary tab closed.');
    });
  }
});

// Periodic synchronization.
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    console.log('[Background] Starting scheduled sync...');
    await syncBattery();
  }

  if (alarm.name === TIMEOUT_ALARM) {
    const { activeSyncTabId } =
      await chrome.storage.local.get('activeSyncTabId');

    if (activeSyncTabId === undefined) return;

    console.log('[Background] Sync timed out.');

    await chrome.storage.local.remove('activeSyncTabId');
    await chrome.tabs.remove(activeSyncTabId).catch(() => { });
  }
});

// Clean up if the temporary tab is closed manually.
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const { activeSyncTabId } =
    await chrome.storage.local.get('activeSyncTabId');

  if (tabId !== activeSyncTabId) return;

  await chrome.storage.local.remove('activeSyncTabId');
  await chrome.alarms.clear(TIMEOUT_ALARM);
});

chrome.runtime.onInstalled.addListener(setupBatterySync);
chrome.runtime.onStartup.addListener(setupBatterySync);

restoreBattery();
setupBatterySync();

