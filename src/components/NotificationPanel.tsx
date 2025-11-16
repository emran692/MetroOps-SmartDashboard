import { useState, useEffect, useRef } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQuery, useMutation } from "@/convex/React";

import { useAuth } from "@/hooks/use-auth";
import { pushNotificationService } from "@/lib/pushNotifications";

export default function NotificationPanel() {
  const { user } = useAuth();
  const notifications = useQuery(api.pipeline.listNotifications, {});
  const markSeen = useMutation(api.pipeline.markNotificationSeen);
  const [pushEnabled, setPushEnabled] = useState(false);
  const previousNotificationCount = useRef(0);

  // Request push notification permission on mount
  useEffect(() => {
    const initPushNotifications = async () => {
      if (pushNotificationService.isSupported()) {
        const granted = await pushNotificationService.requestPermission();
        setPushEnabled(granted);
      }
    };
    initPushNotifications();
  }, []);

  // Monitor for new notifications and trigger push notifications
  useEffect(() => {
    if (!notifications || !pushEnabled) return;

    const unseenNotifications = notifications.filter((n) => {
      const seenBy = n.seenBy || [];
      return !seenBy.some((id) => id === user?._id);
    });

    // Only trigger push for new notifications (not on initial load)
    if (
      previousNotificationCount.current > 0 &&
      unseenNotifications.length > previousNotificationCount.current
    ) {
      const newNotifications = unseenNotifications.slice(
        0,
        unseenNotifications.length - previousNotificationCount.current,
      );

      newNotifications.forEach((notification) => {
        // Only push for critical and warning types
        if (
          notification.type === "critical" ||
          notification.type === "occ" ||
          notification.type === "maintenance"
        ) {
          pushNotificationService.showNotification({
            title: `KMRL-RISE Alert: ${notification.type.toUpperCase()}`,
            body: notification.message,
            tag: notification._id,
            requireInteraction: notification.type === "critical",
            data: {
              link: notification.link || "/dashboard",
              notificationId: notification._id,
            },
          });
        }
      });
    }

    previousNotificationCount.current = unseenNotifications.length;
  }, [notifications, pushEnabled, user?._id]);

  const unseenCount =
    notifications?.filter((n) => {
      const seenBy = n.seenBy || [];
      return !seenBy.some((id) => id === user?._id);
    }).length || 0;

  const handleMarkSeen = async (notificationId: string) => {
    try {
      await markSeen({ id: notificationId as any });
    } catch (error) {
      console.error("Failed to mark notification as seen:", error);
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-white hover:bg-white/10"
        >
          <Bell className="h-5 w-5" />
          {unseenCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-red-500 text-white text-xs">
              {unseenCount > 9 ? "9+" : unseenCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-96 bg-slate-900 border-white/20 text-white p-0"
        align="end"
      >
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Notifications</h3>
              {unseenCount > 0 && (
                <p className="text-xs text-white/60 mt-1">
                  {unseenCount} unread
                </p>
              )}
            </div>
            {pushNotificationService.isSupported() && (
              <div className="flex items-center gap-2">
                <Bell className="h-3 w-3 text-white/60" />
                <span className="text-xs text-white/60">
                  {pushEnabled ? "Push enabled" : "Push disabled"}
                </span>
              </div>
            )}
          </div>
        </div>
        <ScrollArea className="h-96">
          {!notifications || notifications.length === 0 ? (
            <div className="p-8 text-center text-white/50 text-sm">
              No notifications
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {notifications.map((notification) => {
                const seenBy = notification.seenBy || [];
                const isSeen = seenBy.some((id) => id === user?._id);
                return (
                  <div
                    key={notification._id}
                    className={`p-4 hover:bg-white/5 cursor-pointer transition-colors ${
                      !isSeen ? "bg-blue-500/5" : ""
                    }`}
                    onClick={() => !isSeen && handleMarkSeen(notification._id)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge
                            className={
                              notification.type === "critical"
                                ? "bg-red-500/20 text-red-300 border-red-500/30"
                                : notification.type === "warning"
                                  ? "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"
                                  : "bg-blue-500/20 text-blue-300 border-blue-500/30"
                            }
                          >
                            {notification.type}
                          </Badge>
                          {!isSeen && (
                            <div className="h-2 w-2 rounded-full bg-blue-400" />
                          )}
                        </div>
                        <p className="text-sm text-white/90">
                          {notification.message}
                        </p>
                        <p className="text-xs text-white/50 mt-1">
                          {new Date(
                            notification._creationTime,
                          ).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
