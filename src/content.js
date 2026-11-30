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
    percentage: percentageElement.textContent.trim().replace('%', ''),
    status: batteryElement.dataset.battery,
  };
}

let lastBattery = null;

function observeBattery() {
  const observer = new MutationObserver(() => {
    const battery = getBatteryInfo();

    if (!battery) return;

    const batteryValue = JSON.stringify(battery);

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

