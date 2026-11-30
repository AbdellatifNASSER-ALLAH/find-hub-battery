const BADGE_COLOR = '#16A34A';

async function updateBadge(battery) {
  await chrome.storage.local.set({
    batteryInfo: battery,
  });

  await chrome.action.setBadgeText({
    text: `${battery.percentage}%`,
  });

  await chrome.action.setBadgeBackgroundColor({
    color: BADGE_COLOR,
  });
}

// Restore the last saved battery when the service worker starts.
async function restoreBattery() {
  const { batteryInfo } = await chrome.storage.local.get('batteryInfo');

  if (batteryInfo) {
    await chrome.action.setBadgeText({
      text: `${batteryInfo.percentage}%`,
    });

    await chrome.action.setBadgeBackgroundColor({
      color: BADGE_COLOR,
    });
  }
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.type !== 'BATTERY_UPDATE') return;

  updateBadge(message.data);

  console.log('[Background] Battery updated:', message.data);
});

restoreBattery();

