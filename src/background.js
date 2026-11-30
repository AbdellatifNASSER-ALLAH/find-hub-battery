
chrome.runtime.onMessage.addListener((message) => {
  if (message.type !== 'BATTERY_UPDATE') return;

  const { percentage } = message.data;

  chrome.action.setBadgeText({
    text: `${percentage}%`,
  });

  chrome.action.setBadgeBackgroundColor({
    color: '#16A34A',
  });

  console.log('[Background] Battery updated:', percentage);
});
