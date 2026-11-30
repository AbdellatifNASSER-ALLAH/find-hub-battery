function getDeviceName() {
  return document.querySelector('.CMEZce')
    ?.textContent.trim() || 'Android device';
}

function getBatteryInfo() {
  const batteryElement = document.querySelector(
    '.PFbqoe[data-battery]'
  );

  const percentageElement = document.querySelector(
    '.VLAeBc.Q0DfRb'
  );

  if (!batteryElement || !percentageElement) {
    return null;
  }
  return {
    deviceName: getDeviceName(),
    percentage: percentageElement.textContent.trim().replace('%', ''),
    status: batteryElement.dataset.battery,
    updatedAt: Date.now(),
  };
}

let lastBattery = null;

function observeBattery() {
  const observer = new MutationObserver(() => {
    const battery = getBatteryInfo();

    if (!battery) return;

    const batteryValue = JSON.stringify({
      deviceName: battery.deviceName,
      percentage: battery.percentage,
      status: battery.status,
    });

    if (batteryValue === lastBattery) return;

    lastBattery = batteryValue;

    chrome.runtime.sendMessage({
      type: 'BATTERY_UPDATE',
      data: battery,
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['data-battery'],
  });
}

observeBattery();

