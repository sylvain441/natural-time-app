// Simple notification manager to avoid leaking dynamically mounted apps
import { createApp } from 'vue';

// Dynamic imports to keep initial bundles small
let UpdateNotificationComp = null;

let updateAppInstance = null;
let updateContainer = null; // Top-right notification container

export async function showUpdateNotification(props = {}, i18nInstance) {
  if (!UpdateNotificationComp) {
    UpdateNotificationComp = (await import('@/components/UpdateNotification.vue')).default;
  }

  // Try to use the container that exists in App.vue; fallback to creating one
  updateContainer = document.getElementById('notification-container');
  if (!updateContainer) {
    updateContainer = document.createElement('div');
    updateContainer.id = 'notification-container';
    document.body.appendChild(updateContainer);
  }

  if (updateAppInstance) {
    try { updateAppInstance.unmount(); } catch (_) {}
    updateAppInstance = null;
  }

  updateAppInstance = createApp(UpdateNotificationComp, props);
  if (i18nInstance) updateAppInstance.use(i18nInstance);
  const vm = updateAppInstance.mount(updateContainer);
  if (typeof vm?.open === 'function') vm.open();
  return vm;
}

export function hideUpdateNotification() {
  if (updateAppInstance) {
    try { updateAppInstance.unmount(); } catch (_) {}
    updateAppInstance = null;
  }
  // Do not remove the container; App.vue may own it
}


