// Push notification utility for browser notifications

export interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
  data?: any;
}

class PushNotificationService {
  private permission: NotificationPermission = "default";

  constructor() {
    if ("Notification" in window) {
      this.permission = Notification.permission;
    }
  }

  async requestPermission(): Promise<boolean> {
    if (!("Notification" in window)) {
      console.warn("This browser does not support notifications");
      return false;
    }

    if (this.permission === "granted") {
      return true;
    }

    if (this.permission !== "denied") {
      const permission = await Notification.requestPermission();
      this.permission = permission;
      return permission === "granted";
    }

    return false;
  }

  async showNotification(options: NotificationOptions): Promise<void> {
    if (!("Notification" in window)) {
      console.warn("This browser does not support notifications");
      return;
    }

    if (this.permission !== "granted") {
      const granted = await this.requestPermission();
      if (!granted) {
        console.warn("Notification permission denied");
        return;
      }
    }

    const notification = new Notification(options.title, {
      body: options.body,
      icon: options.icon || "/logo.png",
      badge: options.badge || "/logo.png",
      tag: options.tag,
      requireInteraction: options.requireInteraction || false,
      data: options.data,
    });

    // Auto-close after 10 seconds unless requireInteraction is true
    if (!options.requireInteraction) {
      setTimeout(() => notification.close(), 10000);
    }

    // Handle notification click
    notification.onclick = () => {
      window.focus();
      notification.close();
      if (options.data?.link) {
        window.location.href = options.data.link;
      }
    };
  }

  isSupported(): boolean {
    return "Notification" in window;
  }

  getPermission(): NotificationPermission {
    return this.permission;
  }
}

export const pushNotificationService = new PushNotificationService();
