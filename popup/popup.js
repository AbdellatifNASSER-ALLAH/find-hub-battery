const connectionElement = document.getElementById('connection');
const batteryInfoElement = document.getElementById('battery-info');
const emptyStateElement = document.getElementById('empty-state');

const deviceNameElement = document.getElementById('device-name');
const percentageElement = document.getElementById('percentage');
const statusElement = document.getElementById('status');
const updatedAtElement = document.getElementById('updated-at');

function formatStatus(status) {
  if (status.includes('charging')) {
    return 'Charging';
  }

  return 'Not charging';
}

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleString();
}

async function loadBatteryInfo() {
  const { batteryInfo } = await chrome.storage.local.get('batteryInfo');

  if (!batteryInfo) {
    connectionElement.textContent = 'Not connected';
    batteryInfoElement.hidden = true;
    emptyStateElement.hidden = false;
    return;
  }

  connectionElement.textContent = 'Last known data';
  batteryInfoElement.hidden = false;
  emptyStateElement.hidden = true;

  deviceNameElement.textContent = batteryInfo.deviceName;
  percentageElement.textContent = `${batteryInfo.percentage}%`;
  statusElement.textContent = formatStatus(batteryInfo.status);
  updatedAtElement.textContent = `Last updated: ${formatDate(batteryInfo.updatedAt)}`;
}

loadBatteryInfo();

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.batteryInfo) {
    loadBatteryInfo();
  }
});
